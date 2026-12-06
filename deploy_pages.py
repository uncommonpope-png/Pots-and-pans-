#!/usr/bin/env python3
"""Deploy a folder of static files to Cloudflare Pages via Direct Uploads.

Usage: python3 deploy_pages.py <project-name> <site-directory>

Uses the surrogate-credential pattern from cf_api.py (dynamic_credentials).
No credential value is ever printed or logged.
Prints only a short JSON summary on stdout.
"""
import hashlib
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.request
import uuid

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response

BASE = "https://api.cloudflare.com/client/v4"
ACCOUNT = "25b6606adb037d75556166f348bf48b8"

CONTENT_TYPES = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".webp": "image/webp",
    ".json": "application/json",
    ".png": "image/png",
    ".svg": "image/svg+xml",
}

SKIP_DIRS = {".git", "node_modules"}
SKIP_SUFFIXES = (".py", ".md")


def collect(site_dir):
    """Walk site_dir recursively. Returns list of (url_path, fs_path, sha256_hex)."""
    files = []
    for root, dirs, names in os.walk(site_dir):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and not d.startswith(".")]
        for name in sorted(names):
            if name.startswith("."):
                continue
            if name.endswith(SKIP_SUFFIXES) or name == ".admin_token":
                continue
            fs_path = os.path.join(root, name)
            rel = os.path.relpath(fs_path, site_dir).replace(os.sep, "/")
            url_path = "/" + rel
            with open(fs_path, "rb") as f:
                data = f.read()
            files.append((url_path, fs_path, hashlib.sha256(data).hexdigest(), data))
    return files


def call_json(method, path, body=None):
    req = urllib.request.Request(BASE + path, method=method)
    add_surrogate_to_request(req, "custom.cloudflare", allowed_hosts=["api.cloudflare.com"])
    data = None
    if isinstance(body, (dict, list)):
        data = json.dumps(body).encode()
        req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req, data=data, timeout=120) as resp:
        return read_json_response(resp)


def ensure_project(project):
    try:
        return call_json(
            "POST",
            f"/accounts/{ACCOUNT}/pages/projects",
            {"name": project, "production_branch": "main"},
        )
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")
        low = body.lower()
        if e.code == 400 and ("duplicate" in low or "already exists" in low
                              or "8000002" in body):
            return {"success": True, "result": {"name": project, "exists": True}}
        # Re-raise as a fresh error carrying the body: the original
        # HTTPError's body is already consumed and would print empty.
        raise RuntimeError(f"HTTP {e.code}: {body[:500]}") from None


def build_multipart(files):
    """Direct Uploads body: 'manifest' JSON field + one 'file' part per file."""
    boundary = "----pagesdeploy" + uuid.uuid4().hex
    parts = []
    manifest = {url_path: {"hash": sha} for url_path, _, sha, _ in files}
    parts.append(
        b"--" + boundary.encode() + b"\r\n"
        b'Content-Disposition: form-data; name="manifest"\r\n'
        b"Content-Type: application/json\r\n\r\n"
        + json.dumps(manifest).encode() + b"\r\n"
    )
    for url_path, _fs_path, _sha, data in files:
        ext = os.path.splitext(url_path)[1].lower()
        ctype = CONTENT_TYPES.get(ext) or mimetypes.guess_type(url_path)[0] \
            or "application/octet-stream"
        header = (
            b"--" + boundary.encode() + b"\r\n"
            b'Content-Disposition: form-data; name="file"; filename="'
            + url_path.encode() + b'"\r\n'
            b"Content-Type: " + ctype.encode() + b"\r\n\r\n"
        )
        parts.append(header + data + b"\r\n")
    parts.append(b"--" + boundary.encode() + b"--\r\n")
    return boundary, b"".join(parts)


def deploy(project, site_dir):
    files = collect(site_dir)
    if not files:
        return {"ok": False, "project": project,
                "url": f"https://{project}.pages.dev",
                "deployment_id": None, "error": "no files found in site directory"}
    ensure_project(project)
    boundary, body = build_multipart(files)
    req = urllib.request.Request(
        BASE + f"/accounts/{ACCOUNT}/pages/projects/{project}/deployments",
        method="POST",
    )
    add_surrogate_to_request(req, "custom.cloudflare", allowed_hosts=["api.cloudflare.com"])
    req.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    with urllib.request.urlopen(req, data=body, timeout=300) as resp:
        result = read_json_response(resp)
    if not result.get("success"):
        errors = result.get("errors") or []
        msg = "; ".join(
            str(e.get("message", e)) for e in errors) or "deployment failed"
        return {"ok": False, "project": project,
                "url": f"https://{project}.pages.dev",
                "deployment_id": None, "error": msg}
    dep = result.get("result") or {}
    return {"ok": True, "project": project,
            "url": f"https://{project}.pages.dev",
            "deployment_id": dep.get("id"),
            "error": None}


def main():
    if len(sys.argv) != 3:
        print(json.dumps({"ok": False, "project": None, "url": None,
                          "deployment_id": None,
                          "error": "usage: deploy_pages.py <project-name> <site-directory>"}))
        sys.exit(1)
    project, site_dir = sys.argv[1], sys.argv[2]
    try:
        summary = deploy(project, site_dir)
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")
        print(f"HTTP {e.code}: {body[:500]}", file=sys.stderr)
        print(json.dumps({"ok": False, "project": project,
                          "url": f"https://{project}.pages.dev",
                          "deployment_id": None,
                          "error": f"HTTP {e.code}: {body[:500]}"}))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"ok": False, "project": project,
                          "url": f"https://{project}.pages.dev",
                          "deployment_id": None, "error": str(e)}))
        sys.exit(1)
    print(json.dumps(summary))
    sys.exit(0 if summary["ok"] else 1)


if __name__ == "__main__":
    main()
