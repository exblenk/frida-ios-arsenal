/* modules/file-monitor.js — observe file I/O (open/read/write + NSFileManager). */
'use strict';
function install(ctx) {
    const { log, emit } = ctx;
    log.info("file-monitor loading...");

    const SKIP = [".car", ".nib", ".ttf", "/System/", "/usr/lib/"];
    const skip = (p) => { for (let i = 0; i < SKIP.length; i++) if (p && p.indexOf(SKIP[i]) !== -1) return true; return false; };

    try {
        const f = Module.findExportByName(null, "open");
        if (f) {
            Interceptor.attach(f, {
                onEnter: function (a) {
                    try {
                        const path = a[0].readUtf8String();
                        if (path && !skip(path)) {
                            log.dim("open " + path);
                            emit("file", { ts: Date.now(), op: "open", path: path });
                        }
                    } catch (e) {}
                }
            });
            log.ok("hooked open()");
        }
    } catch (e) { log.dim(e.message); }

    // NSData writeToFile: (catch secrets being persisted)
    if (ObjC.available) {
        try {
            const sel = "- writeToFile:atomically:";
            if (ObjC.classes.NSData[sel]) {
                Interceptor.attach(ObjC.classes.NSData[sel].implementation, {
                    onEnter: function (a) {
                        try {
                            const path = new ObjC.Object(a[2]).toString();
                            log.info("FILE write → " + path);
                            emit("file", { ts: Date.now(), op: "write", path: path });
                        } catch (e) {}
                    }
                });
                log.ok("hooked NSData writeToFile:");
            }
        } catch (e) { log.dim(e.message); }
    }

    log.ok("file-monitor ✓");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("file-monitor", { install: install });
