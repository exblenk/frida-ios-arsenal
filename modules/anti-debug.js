/* modules/anti-debug.js — neutralize anti-instrumentation tricks. */
'use strict';
function install(ctx) {
    const { log } = ctx;
    log.info("anti-debug loading...");

    // ptrace(PT_DENY_ATTACH) → no-op
    try {
        const p = Module.findExportByName(null, "ptrace");
        if (p) {
            Interceptor.replace(p, new NativeCallback(function () { return 0; }, "int", ["int", "int", "pointer", "int"]));
            log.ok("neutralized ptrace");
        }
    } catch (e) { log.dim(e.message); }

    // sysctl → clear P_TRACED flag
    try {
        const f = Module.findExportByName(null, "sysctl");
        if (f) {
            Interceptor.attach(f, {
                onEnter: function (a) { this.info = a[2]; },
                onLeave: function () {
                    try {
                        if (this.info && !this.info.isNull()) {
                            // kinfo_proc.kp_proc.p_flag is at offset 32; P_TRACED = 0x800
                            const flags = this.info.add(32);
                            flags.writeU32(flags.readU32() & ~0x800);
                        }
                    } catch (e) {}
                }
            });
            log.ok("sanitized sysctl P_TRACED");
        }
    } catch (e) { log.dim(e.message); }

    // getppid → 1 (defeat "launched by debugger" checks)
    try {
        const f = Module.findExportByName(null, "getppid");
        if (f) {
            Interceptor.replace(f, new NativeCallback(function () { return 1; }, "int", []));
            log.ok("hooked getppid");
        }
    } catch (e) { log.dim(e.message); }

    log.ok("anti-debug ✓");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("anti-debug", { install: install });
