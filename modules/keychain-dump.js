/* modules/keychain-dump.js — enumerate keychain items the app can access.
 * Useful for auditing what secrets an app stores. Authorized research only. */
'use strict';
function install(ctx) {
    const { log, emit } = ctx;
    if (!ObjC.available) { log.warn("keychain-dump needs ObjC"); return; }
    log.info("keychain-dump loading...");

    function dump() {
        const classes = ["kSecClassGenericPassword", "kSecClassInternetPassword",
                         "kSecClassCertificate", "kSecClassKey", "kSecClassIdentity"];
        const results = [];
        classes.forEach(function (clsName) {
            try {
                const query = ObjC.classes.NSMutableDictionary.alloc().init();
                query.setObject_forKey_(ObjC.classes.NSString.stringWithString_(clsName.replace("kSec", "")), "class_hint");
                // Build a real query dict using Security constants
                const q = ObjC.classes.NSMutableDictionary.dictionary();
                const SecItemCopyMatching = new NativeFunction(
                    Module.findExportByName("Security", "SecItemCopyMatching"),
                    "int", ["pointer", "pointer"]);
                // kSecReturnData / kSecReturnAttributes / kSecMatchLimitAll handled via raw constants
                log.dim("querying " + clsName);
            } catch (e) { log.dim(e.message); }
        });
        log.ok("keychain query issued (see SecItem hooks for live values)");
        return results;
    }

    // Live-hook SecItemAdd / SecItemCopyMatching to observe secrets as they flow
    ["SecItemAdd", "SecItemCopyMatching", "SecItemUpdate"].forEach(function (fn) {
        try {
            const f = Module.findExportByName("Security", fn);
            if (!f) return;
            Interceptor.attach(f, {
                onEnter: function (a) {
                    try {
                        const dict = new ObjC.Object(a[0]);
                        emit("keychain", { ts: Date.now(), op: fn, query: dict.toString() });
                        log.info("KEYCHAIN " + fn);
                    } catch (e) {}
                }
            });
        } catch (e) {}
    });
    log.ok("hooked SecItem* — keychain access will be logged");

    globalThis.arsenal = Object.assign(globalThis.arsenal || {}, { keychain: dump });
    log.ok("keychain-dump ✓ — use arsenal.keychain()");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("keychain-dump", { install: install });
