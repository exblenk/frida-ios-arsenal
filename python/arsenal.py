#!/usr/bin/env python3
"""Frida iOS Arsenal — host bridge / CLI.

Spawns or attaches to a target, loads the agent + modules, and writes
structured events (traffic, class dumps) to an output folder.

For authorized security research only.

Usage:
    pip install -r python/requirements.txt
    python3 python/arsenal.py -f com.example.app -o ./out
    python3 python/arsenal.py -n "App Name" -o ./out --dumpall
"""
import argparse
import json
import os
import sys
import time

import frida

AGENT_FILES = [
    "core/agent.js",
    "modules/ssl-bypass.js",
    "modules/jailbreak-bypass.js",
    "modules/anti-debug.js",
    "modules/api-capture.js",
    "modules/crypto-monitor.js",
    "modules/reverse.js",
]


class Bridge:
    def __init__(self, out_dir):
        self.out_dir = out_dir
        os.makedirs(out_dir, exist_ok=True)
        self.traffic = open(os.path.join(out_dir, "traffic.jsonl"), "a", encoding="utf-8")
        self.events = 0
        self.classes = 0

    def on_message(self, message, data):
        if message.get("type") == "error":
            print("[error]", message.get("stack", message))
            return
        payload = message.get("payload")
        if not isinstance(payload, dict):
            return
        channel = payload.get("channel")
        body = payload.get("data") or {}

        if channel in ("request", "response", "crypto", "hmac", "ws_send"):
            rec = {"channel": channel, "recv_ts": time.time(), **body}
            self.traffic.write(json.dumps(rec, ensure_ascii=False) + "\n")
            self.traffic.flush()
            self.events += 1
            label = body.get("url") or body.get("op") or body.get("data") or ""
            print(f"[{channel}] {label}")
        elif channel == "classdump_all":
            self._dump_all(body)
        elif channel == "classdump":
            self._dump_one(body)

    def _dump_all(self, body):
        classes = body.get("classes", [])
        path = os.path.join(self.out_dir, "classdump.txt")
        with open(path, "w", encoding="utf-8") as f:
            for c in classes:
                f.write("@interface %s\n" % c.get("name"))
                for m in c.get("methods", []):
                    f.write("  %s;\n" % m)
                f.write("@end\n\n")
        self.classes = len(classes)
        print(f"[+] class-dump saved: {path} ({len(classes)} classes)")

    def _dump_one(self, body):
        path = os.path.join(self.out_dir, "classdump.txt")
        with open(path, "a", encoding="utf-8") as f:
            f.write("@interface %s\n" % body.get("name"))
            for m in body.get("methods", []):
                f.write("  %s;\n" % m)
            f.write("@end\n\n")
        print("[+] appended class-dump")


def load_agent_source(root):
    parts = []
    for rel in AGENT_FILES:
        p = os.path.join(root, rel)
        if os.path.exists(p):
            with open(p, "r", encoding="utf-8") as f:
                parts.append("// === %s ===\n%s" % (rel, f.read()))
        else:
            print(f"[!] missing {rel}")
    return "\n\n".join(parts)


def main():
    ap = argparse.ArgumentParser(description="Frida iOS Arsenal host bridge")
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("-f", "--spawn", help="bundle id to spawn")
    g.add_argument("-n", "--name", help="name of a running app")
    ap.add_argument("-o", "--out", default="./out")
    ap.add_argument("--dumpall", action="store_true", help="class-dump all app classes on start")
    ap.add_argument("--root", default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                    help="repo root (defaults to parent of this script)")
    args = ap.parse_args()

    bridge = Bridge(args.out)
    device = frida.get_usb_device(timeout=10)

    if args.spawn:
        pid = device.spawn([args.spawn])
        session = device.attach(pid)
        resume = True
    else:
        session = device.attach(args.name)
        pid, resume = None, False

    source = load_agent_source(args.root)
    script = session.create_script(source)
    script.on("message", bridge.on_message)
    script.load()

    if resume and pid is not None:
        device.resume(pid)

    if args.dumpall:
        try:
            time.sleep(1.5)
            n = script.exports_sync.dumpall()
            print(f"[*] dumpall requested {n} classes")
        except Exception as e:
            print("[!] dumpall error:", e)

    print("[*] Arsenal running. Use the app, then Ctrl+C to stop.")
    try:
        sys.stdin.read()
    except KeyboardInterrupt:
        print(f"\n[+] done. events={bridge.events} classes={bridge.classes} → {args.out}/")


if __name__ == "__main__":
    main()
