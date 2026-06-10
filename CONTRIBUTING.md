# Contributing

Contributions are welcome! A few guidelines:

1. **One capability per module.** Keep modules focused and self-contained.
2. Follow the `install(ctx)` contract — use `ctx.log`, `ctx.emit`, `ctx.CONFIG`.
3. Prefer `ObjC.available` / `Module.findExportByName` guards so the agent
   degrades gracefully when a symbol is missing.
4. Document new modules in `docs/MODULES.md`.
5. Only submit techniques intended for **authorized** research use.

## Module template

```javascript
function install(ctx) {
    const { log, emit, CONFIG } = ctx;
    log.info("my-module loading...");
    // ... hooks ...
    log.ok("my-module ✓");
}
module.exports = { install };
```
