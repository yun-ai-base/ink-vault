#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""墨匣 · 部署到 GitHub Pages（Git Data API，不依赖 git 协议）

用法:
    python tools/deploy_github.py [--owner yun-ai-base] [--repo ink-vault] [--message "更新手记"] [--no-wait]

安全约定:
    - token 仅通过 `gh auth token` 在内存中读取，不打印、不写盘；
    - 推送前重新读取远端 HEAD 与 tree，若期间有并发提交则基于最新 HEAD 重放一次；
    - 失败时退出码非 0，可直接重跑（幂等，无改动时不产生新提交）。
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = "https://api.github.com"
EXCLUDE_DIRS = {".git", ".github", "node_modules", "__pycache__", ".tmp_ocr", ".tmp_test", "dist"}
EXCLUDE_FILES = {".DS_Store", "Thumbs.db"}
EXCLUDE_SUFFIX = (".pyc", ".pyo", ".tmp", ".log")


class GitHubError(RuntimeError):
    def __init__(self, method: str, path: str, code: int, body: str):
        self.code = code
        self.body = body
        super().__init__(f"{method} {path} -> HTTP {code}: {body[:600]}")


def get_token() -> str:
    try:
        r = subprocess.run(["gh", "auth", "token"], capture_output=True, text=True, check=True)
    except FileNotFoundError:
        sys.exit("未找到 gh CLI。请先安装 GitHub CLI 并执行 gh auth login。")
    except subprocess.CalledProcessError as exc:
        sys.exit("无法通过 gh auth token 读取凭据，请先在终端执行 gh auth login。" + (f"\n{exc.stderr.strip()}" if exc.stderr else ""))
    token = r.stdout.strip()
    if not token:
        sys.exit("gh auth token 返回为空，请先 gh auth login。")
    return token


class GitHub:
    def __init__(self, token: str):
        self._token = token
        self._opener = urllib.request.build_opener()

    def call(self, method: str, path: str, body: dict | None = None, allow_404: bool = False):
        url = path if path.startswith("http") else API + path
        data = None
        headers = {
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "ink-vault-deployer/1.0",
            "Authorization": f"Bearer {self._token}",
        }
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json; charset=utf-8"
        req = urllib.request.Request(url, data=data, method=method, headers=headers)
        try:
            with self._opener.open(req, timeout=40) as resp:
                raw = resp.read().decode("utf-8") or "{}"
                return json.loads(raw) if raw.strip() else {}
        except urllib.error.HTTPError as e:
            text = e.read().decode("utf-8", "replace")
            if allow_404 and e.code == 404:
                return None
            raise GitHubError(method, path, e.code, text) from None


def collect_files() -> list[tuple[str, Path]]:
    out: list[tuple[str, Path]] = []
    for p in sorted(ROOT.rglob("*")):
        if not p.is_file():
            continue
        rel = p.relative_to(ROOT)
        parts = set(rel.parts[:-1])
        if parts & EXCLUDE_DIRS or rel.name in EXCLUDE_FILES or rel.name.endswith(EXCLUDE_SUFFIX):
            continue
        out.append((rel.as_posix(), p))
    return out


def ensure_repo(gh: GitHub, owner: str, repo: str, description: str, homepage: str) -> dict:
    existing = gh.call("GET", f"/repos/{owner}/{repo}", allow_404=True)
    if existing:
        patch = {}
        if existing.get("description") != description:
            patch["description"] = description
        if existing.get("homepage") != homepage:
            patch["homepage"] = homepage
        if patch:
            existing = gh.call("PATCH", f"/repos/{owner}/{repo}", patch)
        return existing

    payload = {
        "name": repo,
        "description": description,
        "homepage": homepage,
        "private": False,
        "has_issues": True,
        "has_wiki": False,
        "auto_init": True,
    }
    try:
        r = gh.call("POST", f"/orgs/{owner}/repos", payload)
    except GitHubError as e:
        if e.code in (404, 403):
            r = gh.call("POST", "/user/repos", payload)
        else:
            raise
    print(f"已创建仓库 {owner}/{repo}")
    time.sleep(1.5)
    return r


def ensure_ref(gh: GitHub, owner: str, repo: str, branch: str) -> str:
    ref = gh.call("GET", f"/repos/{owner}/{repo}/git/ref/heads/{branch}", allow_404=True)
    if ref:
        return ref["object"]["sha"]
    # 空仓库兜底：用一个种子提交建立分支
    blob = gh.call("POST", f"/repos/{owner}/{repo}/git/blobs", {"content": base64.b64encode(b"# ink-vault\n").decode(), "encoding": "base64"})
    tree = gh.call("POST", f"/repos/{owner}/{repo}/git/trees", {"tree": [{"path": "README.md", "mode": "100644", "type": "blob", "sha": blob["sha"]}]})
    commit = gh.call("POST", f"/repos/{owner}/{repo}/git/commits", {"message": "chore: init repository", "tree": tree["sha"], "parents": []})
    gh.call("POST", f"/repos/{owner}/{repo}/git/refs", {"ref": f"refs/heads/{branch}", "sha": commit["sha"]})
    return commit["sha"]


def upload_blobs(gh: GitHub, owner: str, repo: str, files: list[tuple[str, Path]]) -> list[dict]:
    def one(item: tuple[str, Path]) -> dict:
        rel, path = item
        raw = path.read_bytes()
        blob = gh.call(
            "POST",
            f"/repos/{owner}/{repo}/git/blobs",
            {"content": base64.b64encode(raw).decode("ascii"), "encoding": "base64"},
        )
        return {"path": rel, "mode": "100644", "type": "blob", "sha": blob["sha"]}

    with ThreadPoolExecutor(max_workers=6) as pool:
        return list(pool.map(one, files))


def commit_all(gh: GitHub, owner: str, repo: str, branch: str, files: list[tuple[str, Path]], message: str) -> tuple[str, bool]:
    """返回 (commit_sha, changed)。若并发更新则基于最新 HEAD 重试。"""
    for attempt in range(1, 4):
        head = gh.call("GET", f"/repos/{owner}/{repo}/git/ref/heads/{branch}")["object"]["sha"]
        head_commit = gh.call("GET", f"/repos/{owner}/{repo}/git/commits/{head}")
        base_tree = head_commit["tree"]["sha"]

        tree_items = upload_blobs(gh, owner, repo, files)
        new_tree = gh.call("POST", f"/repos/{owner}/{repo}/git/trees", {"base_tree": base_tree, "tree": tree_items})
        if new_tree["sha"] == base_tree:
            return head, False

        commit = gh.call(
            "POST",
            f"/repos/{owner}/{repo}/git/commits",
            {"message": message, "tree": new_tree["sha"], "parents": [head]},
        )
        try:
            gh.call("PATCH", f"/repos/{owner}/{repo}/git/refs/heads/{branch}", {"sha": commit["sha"], "force": False})
            return commit["sha"], True
        except GitHubError as e:
            if e.code in (409, 422) and attempt < 3:
                print(f"检测到远端并发更新，基于最新 HEAD 重放（第 {attempt} 次重试）…")
                time.sleep(1.2)
                continue
            raise
    raise RuntimeError("提交重试次数耗尽")


def ensure_pages(gh: GitHub, owner: str, repo: str, branch: str) -> None:
    pages = gh.call("GET", f"/repos/{owner}/{repo}/pages", allow_404=True)
    payload = {"source": {"branch": branch, "path": "/"}}
    if pages is None:
        try:
            gh.call("POST", f"/repos/{owner}/{repo}/pages", payload)
            print("已开启 GitHub Pages（legacy source: /）")
            return
        except GitHubError as e:
            if e.code == 409:
                print("Pages 已存在或正在初始化，继续。")
                return
            # 某些账号要求显式 build_type
            try:
                gh.call("POST", f"/repos/{owner}/{repo}/pages", {"build_type": "legacy", **payload})
                print("已开启 GitHub Pages（build_type=legacy）")
                return
            except GitHubError as e2:
                raise RuntimeError(f"开启 Pages 失败：{e}\n兜底也失败：{e2}") from None
    src = pages.get("source") or {}
    if src.get("branch") != branch or src.get("path") != "/":
        gh.call("PUT", f"/repos/{owner}/{repo}/pages", payload)
        print(f"已校正 Pages 源为 {branch}:/")


def wait_for_pages(gh: GitHub, owner: str, repo: str, url: str, timeout: int = 240) -> bool:
    deadline = time.time() + timeout
    last_note = 0
    while time.time() < deadline:
        build = gh.call("GET", f"/repos/{owner}/{repo}/pages/builds/latest", allow_404=True)
        status = (build or {}).get("status", "pending")
        if status == "errored":
            print(f"Pages 构建失败：{(build or {}).get('error', {}).get('message', '未知错误')}")
            return False
        try:
            req = urllib.request.Request(url + "?cb=" + str(int(time.time())), headers={"User-Agent": "ink-vault-deployer"})
            with urllib.request.urlopen(req, timeout=20) as r:
                html = r.read(6000)
                if r.status == 200 and "墨匣".encode("utf-8") in html:
                    return True
        except Exception:
            pass
        if time.time() - last_note > 12:
            print(f"  等待 Pages 构建… 状态={status}")
            last_note = time.time()
        time.sleep(4)
    return False


def verify_live(owner: str, repo: str, files: list[tuple[str, Path]]) -> bool:
    base = f"https://{owner}.github.io/{repo}/"
    checks = ["index.html", "assets/js/app.js", "assets/css/tokens.css", "data/entries.json"]
    local = {rel: path for rel, path in files}
    ok = True
    for rel in checks:
        if rel not in local:
            continue
        want = hashlib.sha256(local[rel].read_bytes()).hexdigest()[:12]
        try:
            req = urllib.request.Request(base + rel + "?v=" + str(int(time.time())), headers={"User-Agent": "ink-vault-deployer"})
            with urllib.request.urlopen(req, timeout=25) as r:
                got = hashlib.sha256(r.read()).hexdigest()[:12]
            mark = "✓" if got == want else "…"
            print(f"  {mark} {rel}  local={want} live={got}")
            if got != want:
                ok = False
        except Exception as e:
            print(f"  ✗ {rel} 拉取失败：{e}")
            ok = False
    return ok


def main() -> int:
    ap = argparse.ArgumentParser(description="部署《墨匣》到 GitHub Pages")
    ap.add_argument("--owner", default="yun-ai-base")
    ap.add_argument("--repo", default="ink-vault")
    ap.add_argument("--branch", default=None, help="默认使用仓库默认分支（通常 main）")
    ap.add_argument("--message", default="chore: 更新墨匣手记与站点")
    ap.add_argument("--no-wait", action="store_true", help="只推送，不等待 Pages 构建")
    args = ap.parse_args()

    token = get_token()
    gh = GitHub(token)
    owner, repo = args.owner, args.repo
    homepage = f"https://{owner}.github.io/{repo}/"
    description = "墨匣 · 一册手记的六卷人间：30 页手写札记的数字归档（六卷 · 八维 · 41 词条 · 词条星图）"

    who = gh.call("GET", "/user")
    print(f"部署身份：{who.get('login')} → {owner}/{repo}")

    info = ensure_repo(gh, owner, repo, description, homepage)
    branch = args.branch or info.get("default_branch") or "main"

    files = collect_files()
    total = sum(p.stat().st_size for _, p in files)
    print(f"待上传 {len(files)} 个文件，共 {total / 1024:.1f} KB · 分支 {branch}")

    ensure_ref(gh, owner, repo, branch)
    sha, changed = commit_all(gh, owner, repo, branch, files, args.message)
    if changed:
        print(f"已提交：{sha[:10]} · {args.message}")
    else:
        print(f"远端内容与本地一致，无需新提交（HEAD {sha[:10]}）")

    ensure_pages(gh, owner, repo, branch)
    if args.no_wait:
        print(f"Pages 正在构建，稍后访问：{homepage}")
        return 0

    print("等待 Pages 构建与传播…")
    if not wait_for_pages(gh, owner, repo, homepage):
        print(f"未在等待时间内确认上线，请稍后手动打开：{homepage}")
        return 2

    print("线上内容校验（sha256 前 12 位）：")
    ok = verify_live(owner, repo, files)
    print(f"\n线上地址：{homepage}")
    print(f"仓库地址：https://github.com/{owner}/{repo}")
    if not ok:
        print("注意：部分资源 hash 尚未一致，通常是 CDN 缓存；请稍后强刷（Ctrl+Shift+R）或隐身模式复核。")
        return 3
    print("全部校验通过 ✓")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except GitHubError as exc:
        print(f"GitHub API 调用失败：{exc}", file=sys.stderr)
        sys.exit(1)
    except KeyboardInterrupt:
        sys.exit(130)
