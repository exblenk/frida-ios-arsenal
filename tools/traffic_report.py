#!/usr/bin/env python3
"""Generate a readable Markdown report from an Arsenal traffic.jsonl file.

Usage:
    python3 tools/traffic_report.py out/traffic.jsonl -o report.md
"""
import argparse
import json
import collections


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input", help="path to traffic.jsonl")
    ap.add_argument("-o", "--out", default="report.md")
    args = ap.parse_args()

    events = []
    with open(args.input, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                events.append(json.loads(line))
            except json.JSONDecodeError:
                pass

    by_channel = collections.Counter(e.get("channel") for e in events)
    requests = [e for e in events if e.get("channel") == "request"]
    responses = [e for e in events if e.get("channel") == "response"]
    hosts = collections.Counter()
    for r in requests:
        url = r.get("url", "")
        if "://" in url:
            hosts[url.split("://", 1)[1].split("/", 1)[0]] += 1

    lines = []
    lines.append("# Arsenal Traffic Report\n")
    lines.append(f"Total events: **{len(events)}**\n")
    lines.append("## Event breakdown\n")
    for ch, n in by_channel.most_common():
        lines.append(f"- `{ch}`: {n}")
    lines.append("\n## Top hosts\n")
    for host, n in hosts.most_common(20):
        lines.append(f"- {host} — {n} request(s)")
    lines.append("\n## Requests\n")
    for r in requests[:200]:
        lines.append(f"### {r.get('method','?')} {r.get('url','')}")
        headers = r.get("headers") or {}
        if headers:
            lines.append("```")
            for k, v in headers.items():
                lines.append(f"{k}: {v}")
            lines.append("```")
        if r.get("body"):
            lines.append("Body:\n```\n" + str(r["body"])[:2000] + "\n```")
        lines.append("")

    with open(args.out, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"[+] wrote {args.out} ({len(events)} events, {len(requests)} requests, {len(responses)} responses)")


if __name__ == "__main__":
    main()
