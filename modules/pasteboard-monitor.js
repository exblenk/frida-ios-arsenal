/* modules/pasteboard-monitor.js — observe UIPasteboard reads/writes. */
'use strict';
function install(ctx) {
    const { log, emit } = ctx;
    if (!ObjC.available) { log.warn("pasteboard-monitor needs ObjC"); return; }
    log.info("pasteboard-monitor loading...");

    ["- string", "- setString:", "- setValue:forPasteboardType:"].forEach(function (sel) {
        try {
            const m = ObjC.classes.UIPasteboard[sel];
            if (!m) return;
            Interceptor.attach(m.implementation, {
                onEnter: function (a) {
                    try {
                        if (sel !== "- string") {
                            const v = new ObjC.Object(a[2]).toString();
                            log.info("PASTEBOARD write: " + v.substring(0, 120));
                            emit("pasteboard", { ts: Date.now(), kind: "write", value: v });
                        }
                    } catch (e) {}
                },
                onLeave: function (r) {
                    try {
                        if (sel === "- string" && !r.isNull()) {
                            const v = new ObjC.Object(r).toString();
                            log.info("PASTEBOARD read: " + v.substring(0, 120));
                            emit("pasteboard", { ts: Date.now(), kind: "read", value: v });
                        }
                    } catch (e) {}
                }
            });
        } catch (e) {}
    });
    log.ok("pasteboard-monitor ✓");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("pasteboard-monitor", { install: install });
