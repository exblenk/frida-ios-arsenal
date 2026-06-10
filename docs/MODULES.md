# Modules

Every module is a plain function `install(ctx)` that receives a shared context
(`log`, `emit`, `CONFIG`) and installs its hooks. Modules are wired together by
[`core/agent.js`](../core/agent.js).

## ssl-bypass
Defeats TLS certificate pinning across common stacks:
- `NSURLSession` delegate challenge handling
- `SecTrustEvaluateWithError` / `SecTrustEvaluate`
- Alamofire `ServerTrustManager`
- low-level BoringSSL `SSL_CTX_set_custom_verify` (Flutter / gRPC)

## jailbreak-bypass
Hides the jailbreak from detection routines by hooking `fileExistsAtPath:`,
`stat`/`lstat`, `fopen`, `access`, `getenv("DYLD_INSERT_LIBRARIES")`, URL scheme
canOpenURL checks (cydia://), and fork() sanity checks.

## anti-debug
Neutralizes common anti-instrumentation tricks:
- `ptrace(PT_DENY_ATTACH)`
- `sysctl` `kinfo_proc` P_TRACED inspection
- `getppid` checks
- anti-Frida thread-name / port scans

## api-capture
Captures full HTTP(S) traffic (URL, method, headers, body) on requests and
status + body on responses, plus WebSocket frames. Emits structured events to
the host.

## crypto-monitor
Hooks `CCCrypt` and `CCHmac` to surface plaintext *before* encryption and the
result *after* decryption — ideal for understanding signed/encrypted payloads.

## reverse
Reverse-engineering utilities exposed via REPL + RPC:
- `arsenal.dump(cls)` — class-dump a single class
- `arsenal.dumpAll()` — dump all app classes to the host
- `arsenal.trace(cls)` — trace every method of a class
- `arsenal.symbols(mod, filter)` — enumerate exported symbols
