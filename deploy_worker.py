#!/usr/bin/env python3
"""Deploy the pots-pans-bible-api Worker + set ADMIN_TOKEN secret.
Credential via surrogate exchange - never printed."""
import json, sys, urllib.request, urllib.error, uuid
sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response

BASE = "https://api.cloudflare.com/client/v4"
ACCOUNT = "25b6606adb037d75556166f348bf48b8"
D1_ID = "e5fe38b8-e190-4590-a19c-d7dcdc2fe6f3"
SCRIPT = "pots-pans-bible-api"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused")

def call(method, path, body=None, headers=None, raw=False):
    req = urllib.request.Request(BASE + path, method=method)
    add_surrogate_to_request(req, "custom.cloudflare", allowed_hosts=["api.cloudflare.com"])
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    data = body
    if isinstance(body, (dict, list)):
        data = json.dumps(body).encode()
        req.add_header("Content-Type", "application/json")
    elif isinstance(body, str):
        data = body.encode()
    with urllib.request.build_opener(NoRedirect()).open(req, data=data, timeout=120) as resp:
        return resp.read() if raw else read_json_response(resp)

def put_multipart(path, parts):
    """parts: list of (name, filename, content_type, bytes)."""
    boundary = "----cf" + uuid.uuid4().hex
    body = b""
    for name, filename, ctype, data in parts:
        body += f"--{boundary}\r\n".encode()
        disp = f'Content-Disposition: form-data; name="{name}"'
        if filename:
            disp += f'; filename="{filename}"'
        body += f"{disp}\r\nContent-Type: {ctype}\r\n\r\n".encode()
        body += data + b"\r\n"
    body += f"--{boundary}--\r\n".encode()
    req = urllib.request.Request(BASE + path, method="PUT")
    add_surrogate_to_request(req, "custom.cloudflare", allowed_hosts=["api.cloudflare.com"])
    req.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    with urllib.request.build_opener(NoRedirect()).open(req, data=body, timeout=120) as resp:
        return read_json_response(resp)

def main():
    with open("worker/index.js", "rb") as f:
        worker_js = f.read()
    metadata = {
        "main_module": "worker.js",
        "compatibility_date": "2026-12-05",
        "bindings": [{"type": "d1", "name": "DB", "id": D1_ID}],
    }
    try:
        out = put_multipart(f"/accounts/{ACCOUNT}/workers/scripts/{SCRIPT}", [
            ("metadata", None, "application/json", json.dumps(metadata).encode()),
            ("worker.js", "worker.js", "application/javascript+module", worker_js),
        ])
        print("DEPLOY:", json.dumps(out)[:1500])
        if not out.get("success"):
            sys.exit(1)
    except urllib.error.HTTPError as e:
        print(f"HTTP {e.code}: {e.read().decode(errors='replace')[:1500]}"); sys.exit(1)

    with open(".admin_token") as f:
        token = f.read().strip()
    try:
        out = call("PUT", f"/accounts/{ACCOUNT}/workers/scripts/{SCRIPT}/secrets",
                   {"name": "ADMIN_TOKEN", "text": token, "type": "secret_text"})
        print("SECRET:", json.dumps(out)[:500])
    except urllib.error.HTTPError as e:
        print(f"SECRET HTTP {e.code}: {e.read().decode(errors='replace')[:1000]}"); sys.exit(1)

if __name__ == "__main__":
    main()
