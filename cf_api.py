#!/usr/bin/env python3
"""Cloudflare API helper for the Pots and Pans Bible build.
Credential via surrogate exchange (dynamic_credentials) - never printed."""
import json, sys, urllib.request, urllib.error
sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response

BASE = "https://api.cloudflare.com/client/v4"
ACCOUNT = "25b6606adb037d75556166f348bf48b8"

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
    with urllib.request.build_opener(NoRedirect()).open(req, data=data, timeout=60) as resp:
        return resp.read() if raw else read_json_response(resp)

def main():
    cmd = sys.argv[1]
    try:
        if cmd == "d1_list":
            out = call("GET", f"/accounts/{ACCOUNT}/d1/database")
            print(json.dumps(out, indent=2)[:4000])
        elif cmd == "d1_create":
            out = call("POST", f"/accounts/{ACCOUNT}/d1/database", {"name": sys.argv[2]})
            print(json.dumps(out, indent=2)[:4000])
        elif cmd == "d1_query":
            db = sys.argv[2]
            with open(sys.argv[3]) as f:
                sql = f.read()
            out = call("POST", f"/accounts/{ACCOUNT}/d1/database/{db}/query", {"sql": sql, "params": []})
            print(json.dumps(out, indent=2)[:4000])
        elif cmd == "worker_list":
            out = call("GET", f"/accounts/{ACCOUNT}/workers/scripts")
            print(json.dumps(out, indent=2)[:4000])
        else:
            print("unknown command", cmd); sys.exit(2)
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")
        print(f"HTTP {e.code}: {body[:2000]}"); sys.exit(1)
    except Exception as e:
        print(f"ERROR: {e}"); sys.exit(1)

if __name__ == "__main__":
    main()
