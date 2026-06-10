# Changelog

All notable changes to this project are documented here.

## [0.3.0]
### Added
- `file-monitor` module — logs file I/O (`open`, `NSData writeToFile:`).
- `nslog-monitor` module — captures `NSLog` output.
- `userdefaults-monitor` module — logs `NSUserDefaults` reads/writes.
- `tools/traffic_report.py` — turns `traffic.jsonl` into a Markdown report.
- `docs/ARCHITECTURE.md` — module contract + event channel reference.

## [0.2.0]
### Added
- `keychain-dump` module — hooks `SecItem*` to log keychain access.
- `biometric-bypass` module — forces `LAContext` evaluatePolicy success.
- `webview-monitor` module — logs `WKWebView` navigation + injected JS.
- `pasteboard-monitor` module — logs `UIPasteboard` reads/writes.
- GitHub Actions CI (ESLint for JS, py_compile for Python).
- `package.json`, `.eslintrc.json` for linting + `frida-compile` bundling.
- `examples/` walkthrough.

## [0.1.0]
### Added
- Initial framework: `core/agent.js` loader + config-driven module registry.
- Modules: ssl-bypass, jailbreak-bypass, anti-debug, api-capture, crypto-monitor, reverse.
- Python host bridge (`python/arsenal.py`) with traffic + class-dump output.
- Documentation: README, GETTING_STARTED, MODULES, CONTRIBUTING.
