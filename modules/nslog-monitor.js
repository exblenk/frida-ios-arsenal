/* modules/nslog-monitor.js — capture NSLog / os_log output. */
'use strict';
function install(ctx) {
    const { log, emit } = ctx;
    log.info("nslog-monitor loading...");

    // NSLog goes through CFLog / _CFLogvEx; hook NSLogv-friendly path via
    // the ObjC-friendly NSLog symbol when present.
    try {
        const f = Module.findExportByName("Foundation", "NSLog");
        if (f) {
            Interceptor.attach(f, {
                onEnter: function (a) {
                    try {
                        const fmt = new ObjC.Object(a[0]).toString();
                        log.info("NSLog: " + fmt);
                        emit("nslog", { ts: Date.now(), message: fmt });
                    } catch (e) {}
                }
            });
            log.ok("hooked NSLog");
        }
    } catch (e) { log.dim(e.message); }

    log.ok("nslog-monitor ✓");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("nslog-monitor", { install: install });
