/* modules/userdefaults-monitor.js — observe NSUserDefaults reads/writes. */
'use strict';
function install(ctx) {
    const { log, emit } = ctx;
    if (!ObjC.available) { log.warn("userdefaults-monitor needs ObjC"); return; }
    log.info("userdefaults-monitor loading...");

    const writeSels = ["- setObject:forKey:", "- setBool:forKey:", "- setInteger:forKey:"];
    writeSels.forEach(function (sel) {
        try {
            const m = ObjC.classes.NSUserDefaults[sel];
            if (!m) return;
            Interceptor.attach(m.implementation, {
                onEnter: function (a) {
                    try {
                        const key = new ObjC.Object(a[3]).toString();
                        let val;
                        try { val = new ObjC.Object(a[2]).toString(); } catch (e) { val = "<scalar>"; }
                        log.info("DEFAULTS set " + key + " = " + val);
                        emit("userdefaults", { ts: Date.now(), op: "set", key: key, value: val });
                    } catch (e) {}
                }
            });
        } catch (e) {}
    });
    try {
        const m = ObjC.classes.NSUserDefaults["- objectForKey:"];
        if (m) {
            Interceptor.attach(m.implementation, {
                onEnter: function (a) { try { this.key = new ObjC.Object(a[2]).toString(); } catch (e) {} },
                onLeave: function (r) {
                    try {
                        if (!r.isNull()) {
                            emit("userdefaults", { ts: Date.now(), op: "get", key: this.key });
                            log.dim("DEFAULTS get " + this.key);
                        }
                    } catch (e) {}
                }
            });
        }
    } catch (e) {}
    log.ok("userdefaults-monitor ✓");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("userdefaults-monitor", { install: install });
