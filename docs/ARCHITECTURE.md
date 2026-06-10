# Architecture

## Overview

Arsenal has two halves:

1. **Agent (device side)** — JavaScript that runs inside the target process via
   Frida. `core/agent.js` is the loader; everything in `modules/` is an
   optional capability.
2. **Host bridge (computer side)** — `python/arsenal.py` spawns/attaches the
   target, concatenates the agent + modules into one script, loads it, and
   persists structured events to disk.

## The module contract

Every module exports a single function:

```javascript
function install(ctx) { /* ctx = { log, emit, CONFIG } */ }
module.exports = { install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("name", { install });
```

- `ctx.log` — leveled, colored console logger (`ok/info/warn/err/dim`).
- `ctx.emit(channel, data)` — send a structured event to the host bridge.
- `ctx.CONFIG` — the session config object.

The loader reads `CONFIG`, and for each enabled flag looks up the registered
module and calls `install(ctx)`. Modules fail independently — one throwing does
not stop the others.

## Event channels

| Channel | Emitted by | Shape |
|---|---|---|
| `request` / `response` | api-capture | url, method, headers, body / status |
| `ws_send` | api-capture | data |
| `crypto` / `hmac` | crypto-monitor | op, len |
| `keychain` | keychain-dump | op, query |
| `webview` | webview-monitor | kind, url/script |
| `pasteboard` | pasteboard-monitor | kind, value |
| `file` | file-monitor | op, path |
| `nslog` | nslog-monitor | message |
| `userdefaults` | userdefaults-monitor | op, key, value |
| `classdump` / `classdump_all` | reverse | name, methods |

## Host outputs

- `traffic.jsonl` — every emitted event, one JSON object per line.
- `classdump.txt` — generated ObjC headers.

Use `tools/traffic_report.py` to turn `traffic.jsonl` into a readable Markdown
report.

## Extending

Add a file under `modules/`, register it, add a `CONFIG` flag + a row in the
`MODULES` table in `core/agent.js`, and document it in `MODULES.md`.
