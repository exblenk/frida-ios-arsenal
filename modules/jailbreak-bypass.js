/* modules/jailbreak-bypass.js — hide the jailbreak from detection routines. */
'use strict';
function install(ctx) {
    const { log } = ctx;
    log.info("jailbreak-bypass loading...");

    const JB_PATHS = [
        "/Applications/Cydia.app", "/Applications/Sileo.app", "/bin/bash", "/bin/sh",
        "/usr/sbin/sshd", "/etc/apt", "/private/var/lib/apt", "/usr/bin/ssh",
        "/var/jb", "/Library/MobileSubstrate/MobileSubstrate.dylib"
    ];
    const isJB = (p) => { for (let i = 0; i < JB_PATHS.length; i++) if (p && p.indexOf(JB_PATHS[i]) !== -1) return true; return false; };

    // NSFileManager fileExistsAtPath:
    if (ObjC.available) {
        try {
            const m = ObjC.classes.NSFileManager["- fileExistsAtPath:"];
            Interceptor.attach(m.implementation, {
                onEnter: function (a) { this.spoof = isJB(new ObjC.Object(a[2]).toString()); },
                onLeave: function (r) { if (this.spoof) r.replace(ptr(0)); }
            });
            log.ok("hooked fileExistsAtPath:");
        } catch (e) { log.dim(e.message); }

        // canOpenURL: (cydia:// etc.)
        try {
            const m = ObjC.classes.UIApplication["- canOpenURL:"];
            Interceptor.attach(m.implementation, {
                onEnter: function (a) { try { this.spoof = new ObjC.Object(a[2]).absoluteString().toString().indexOf("cydia") !== -1; } catch (e) {} },
                onLeave: function (r) { if (this.spoof) r.replace(ptr(0)); }
            });
            log.ok("hooked canOpenURL:");
        } catch (e) { log.dim(e.message); }
    }

    // libc: stat / lstat / access / fopen
    ["stat", "lstat", "access", "fopen"].forEach(function (fn) {
        try {
            const f = Module.findExportByName(null, fn);
            if (!f) return;
            Interceptor.attach(f, {
                onEnter: function (a) { try { this.spoof = isJB(a[0].readUtf8String()); } catch (e) {} },
                onLeave: function (r) { if (this.spoof) r.replace(fn === "fopen" ? ptr(0) : ptr(-1)); }
            });
        } catch (e) {}
    });
    log.ok("hooked stat/lstat/access/fopen");

    // getenv(DYLD_INSERT_LIBRARIES)
    try {
        const f = Module.findExportByName(null, "getenv");
        Interceptor.attach(f, {
            onEnter: function (a) { try { this.q = a[0].readUtf8String(); } catch (e) {} },
            onLeave: function (r) { if (this.q === "DYLD_INSERT_LIBRARIES" && !r.isNull()) r.replace(ptr(0)); }
        });
        log.ok("hooked getenv");
    } catch (e) { log.dim(e.message); }

    log.ok("jailbreak-bypass ✓");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("jailbreak-bypass", { install: install });
