<div align="center">

# 🔬 Frida iOS Arsenal

**A modular, batteries-included framework for iOS dynamic instrumentation, API analysis & reverse engineering.**

_Built for authorized mobile security research, app pentesting, and learning._

![Platform](https://img.shields.io/badge/platform-iOS-black?logo=apple)
![Frida](https://img.shields.io/badge/Frida-16%2B-ff6f00)
![Python](https://img.shields.io/badge/python-3.8%2B-blue?logo=python&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)
![PRs](https://img.shields.io/badge/PRs-welcome-brightgreen)

</div>

---

## ⚡ Why this exists

Most Frida scripts live as scattered gists you copy-paste and tweak. **Arsenal** turns them into a real framework:

- 🧩 **Modular** — every capability is a self-contained module you toggle on/off.
- 🎛️ **Config-driven** — one `CONFIG` object controls the whole session.
- 📡 **Host bridge** — a Python CLI receives structured events and writes them to disk for offline analysis.
- 🧰 **REPL helpers** — interactive `arsenal.*` helpers for live exploration.
- 📚 **Documented** — each module explains what it hooks and why.

## 🗺️ Architecture

```
          ┌─────────────────────────────────────────────┐
          │             Python CLI (host)               │
          │   arsenal.py  —  spawn / attach / logging   │
          └────────────────────▲────────────────────────┘
                               │  structured events (send)
          ┌────────────────────▼────────────────────────┐
          │             core/agent.js (loader)           │
          │   reads CONFIG → wires modules → REPL API    │
          └────────────────────▲────────────────────────┘
   ┌──────────┬────────────┬─▼──────────┬───────────────┬──────────┐
   ▼          ▼            ▼            ▼               ▼          ▼
 ssl-     jailbreak-   anti-      api-          crypto-    reverse
 bypass    bypass      debug     capture        monitor      .js
```

## 🚀 Quick start

```bash
# 1) install host tooling
pip install -r python/requirements.txt

# 2) make sure frida-server is running on the jailbroken device
#    (Sileo/Cydia repo: https://build.frida.re)

# 3) launch against an app (spawn)
python3 python/arsenal.py -f com.example.app -o ./out

# or attach to a running app
python3 python/arsenal.py -n "App Name" -o ./out
```

Prefer the raw Frida CLI? You can load the bundle directly:

```bash
frida -U -f com.example.app -l core/agent.js --no-pause
```

## 🧩 Modules

| Module | Purpose |
|---|---|
| `ssl-bypass` | Defeats TLS pinning (NSURLSession, SecTrust, Alamofire, low-level BoringSSL) |
| `jailbreak-bypass` | Hides the jailbreak from detection routines |
| `anti-debug` | Neutralizes `ptrace`, `sysctl`, `getppid`, anti-Frida thread checks |
| `api-capture` | Captures full HTTP(S) requests/responses + WebSocket frames |
| `crypto-monitor` | Surfaces plaintext around CommonCrypto / CCHmac calls |
| `reverse` | class-dump, method tracing, symbol & module enumeration |

See [`docs/MODULES.md`](docs/MODULES.md) for details on each.

## 🧰 Live REPL helpers

Once attached, drive the session interactively:

```javascript
arsenal.find("login")          // search loaded ObjC classes
arsenal.dump("LoginManager")   // class-dump a class
arsenal.trace("APIClient")     // trace every method of a class
arsenal.methods("NSURLSession")// list methods
arsenal.modules()              // list loaded modules
```

## 📁 Output

The Python bridge writes structured artifacts to your `-o` folder:

- `traffic.jsonl` — one JSON line per request / response / crypto / websocket event
- `classdump.txt` — generated ObjC headers for app classes

## ⚖️ Legal & ethics

This project is for **authorized security research and education only** — use it strictly on devices and applications **you own or are explicitly permitted to test**. You are responsible for complying with all applicable laws and agreements. The maintainers assume no liability for misuse.

## 📜 License

[MIT](LICENSE)
