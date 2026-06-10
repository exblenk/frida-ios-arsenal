/* modules/ssl-bypass.js — defeat TLS pinning across common iOS stacks. */
'use strict';
function install(ctx) {
    const { log } = ctx;
    log.info("ssl-bypass loading...");

    // SecTrustEvaluateWithError → always trust
    try {
        const f = Module.findExportByName("Security", "SecTrustEvaluateWithError");
        if (f) {
            Interceptor.replace(f, new NativeCallback(function (trust, err) {
                if (!err.isNull()) err.writePointer(NULL);
                return 1;
            }, "int", ["pointer", "pointer"]));
            log.ok("hooked SecTrustEvaluateWithError");
        }
    } catch (e) { log.dim(e.message); }

    // Legacy SecTrustEvaluate → kSecTrustResultProceed
    try {
        const f = Module.findExportByName("Security", "SecTrustEvaluate");
        if (f) {
            Interceptor.attach(f, { onLeave: function () {} });
            Interceptor.replace(f, new NativeCallback(function (trust, result) {
                if (!result.isNull()) result.writeU32(1); // proceed
                return 0; // errSecSuccess
            }, "int", ["pointer", "pointer"]));
            log.ok("hooked SecTrustEvaluate");
        }
    } catch (e) { log.dim(e.message); }

    // NSURLSession delegate challenge → use default handling / trust
    if (ObjC.available) {
        try {
            const resolver = new ApiResolver("objc");
            resolver.enumerateMatches("-[* URLSession:didReceiveChallenge:completionHandler:]").forEach(function (m) {
                try {
                    Interceptor.attach(m.address, {
                        onEnter: function (args) {
                            const block = new ObjC.Block(args[4]);
                            const orig = block.implementation;
                            block.implementation = function (disp, cred) {
                                // 0 = UseCredential with server trust
                                return orig(0, cred);
                            };
                        }
                    });
                } catch (e2) {}
            });
            log.ok("hooked NSURLSession challenge handlers");
        } catch (e) { log.dim(e.message); }
    }

    // Low-level BoringSSL custom verify (Flutter / gRPC / Unity)
    try {
        const m = Process.findModuleByName("Flutter") || Process.findModuleByName("libboringssl.dylib");
        const setv = Module.findExportByName(null, "SSL_CTX_set_custom_verify");
        if (setv) {
            Interceptor.replace(setv, new NativeCallback(function (ctxp, mode, cb) {
                const ok = new NativeCallback(function () { return 0; }, "int", ["pointer", "pointer"]);
                const orig = new NativeFunction(setv, "void", ["pointer", "int", "pointer"]);
                orig(ctxp, 0, ok);
            }, "void", ["pointer", "int", "pointer"]));
            log.ok("hooked BoringSSL custom verify");
        }
    } catch (e) { log.dim(e.message); }

    log.ok("ssl-bypass ✓");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("ssl-bypass", { install: install });
