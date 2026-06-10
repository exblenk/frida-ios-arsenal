/* modules/crypto-monitor.js — surface plaintext around CommonCrypto. */
'use strict';
function install(ctx) {
    const { log, emit } = ctx;
    log.info("crypto-monitor loading...");

    // CCCrypt(op, alg, options, key, keyLen, iv, dataIn, dataInLen, ...)
    try {
        const f = Module.findExportByName("libcommonCrypto.dylib", "CCCrypt");
        if (f) {
            Interceptor.attach(f, {
                onEnter: function (a) {
                    const op = a[0].toInt32();
                    const len = a[7].toInt32();
                    if (len > 0 && len <= 4096) {
                        log.info("CRYPTO " + (op === 0 ? "ENCRYPT (plaintext↓)" : "DECRYPT (input↓)"));
                        try { console.log(hexdump(a[6], { length: Math.min(len, 256), header: false })); } catch (e) {}
                        emit("crypto", { ts: Date.now(), op: op === 0 ? "encrypt" : "decrypt", len: len });
                    }
                }
            });
            log.ok("hooked CCCrypt");
        }
    } catch (e) { log.dim(e.message); }

    // CCHmac(algorithm, key, keyLength, data, dataLength, macOut)
    try {
        const f = Module.findExportByName("libcommonCrypto.dylib", "CCHmac");
        if (f) {
            Interceptor.attach(f, {
                onEnter: function (a) {
                    const len = a[4].toInt32();
                    if (len > 0 && len <= 4096) {
                        log.info("HMAC data↓");
                        try { console.log(hexdump(a[3], { length: Math.min(len, 256), header: false })); } catch (e) {}
                        emit("hmac", { ts: Date.now(), len: len });
                    }
                }
            });
            log.ok("hooked CCHmac");
        }
    } catch (e) { log.dim(e.message); }

    log.ok("crypto-monitor ✓");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("crypto-monitor", { install: install });
