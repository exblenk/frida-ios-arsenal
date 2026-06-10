/* modules/biometric-bypass.js — bypass LocalAuthentication (Face/Touch ID)
 * for testing apps that gate logic behind biometric success. Authorized research only. */
'use strict';
function install(ctx) {
    const { log } = ctx;
    if (!ObjC.available) { log.warn("biometric-bypass needs ObjC"); return; }
    log.info("biometric-bypass loading...");

    try {
        const LAContext = ObjC.classes.LAContext;
        if (!LAContext) { log.warn("LAContext not present"); return; }

        const sel = "- evaluatePolicy:localizedReason:reply:";
        if (LAContext[sel]) {
            Interceptor.attach(LAContext[sel].implementation, {
                onEnter: function (a) {
                    try {
                        const block = new ObjC.Block(a[4]);
                        const orig = block.implementation;
                        block.implementation = function (success, err) {
                            log.ok("biometric → forcing SUCCESS");
                            return orig(1, NULL);
                        };
                    } catch (e) { log.dim(e.message); }
                }
            });
            log.ok("hooked evaluatePolicy:localizedReason:reply:");
        }
    } catch (e) { log.dim(e.message); }

    log.ok("biometric-bypass ✓");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("biometric-bypass", { install: install });
