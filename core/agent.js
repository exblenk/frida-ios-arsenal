/*
 * core/agent.js — Frida iOS Arsenal loader
 * ----------------------------------------
 * Reads CONFIG, wires enabled modules, and exposes the `arsenal.*` REPL API.
 * For authorized security research only.
 */
'use strict';

// ── Session configuration ───────────────────────────────────────────────
const CONFIG = {
    sslBypass:         true,
    jailbreakBypass:   true,
    antiDebug:         true,
    apiCapture:        true,
    cryptoMonitor:     true,
    reverse:           true,
    keychainDump:      true,
    biometricBypass:   true,
    webviewMonitor:    true,
    pasteboardMonitor: true,
    fileMonitor:       true,
    nslogMonitor:      true,
    userDefaultsMonitor: true,
    sendToHost:        true,   // emit structured events to the Python bridge
    verbose:           true,
};

// ── Tiny colored logger ─────────────────────────────────────────────────
const C = { g:"\x1b[32m", c:"\x1b[36m", y:"\x1b[33m", r:"\x1b[31m", gray:"\x1b[90m", b:"\x1b[1m", x:"\x1b[0m" };
const log = {
    ok:   (s) => console.log(C.g + "[+]" + C.x + " " + s),
    info: (s) => console.log(C.c + "[*]" + C.x + " " + s),
    warn: (s) => console.log(C.y + "[!]" + C.x + " " + s),
    err:  (s) => console.log(C.r + "[-]" + C.x + " " + s),
    dim:  (s) => { if (CONFIG.verbose) console.log(C.gray + "[.] " + s + C.x); },
};

function emit(channel, data) {
    if (CONFIG.sendToHost) { try { send({ channel: channel, data: data }); } catch (e) {} }
}

const ctx = { log: log, emit: emit, CONFIG: CONFIG };

// ── Module registry ─────────────────────────────────────────────────────
const MODULES = [
    ["sslBypass",           "ssl-bypass"],
    ["jailbreakBypass",     "jailbreak-bypass"],
    ["antiDebug",           "anti-debug"],
    ["apiCapture",          "api-capture"],
    ["cryptoMonitor",       "crypto-monitor"],
    ["reverse",             "reverse"],
    ["keychainDump",        "keychain-dump"],
    ["biometricBypass",     "biometric-bypass"],
    ["webviewMonitor",      "webview-monitor"],
    ["pasteboardMonitor",   "pasteboard-monitor"],
    ["fileMonitor",         "file-monitor"],
    ["nslogMonitor",        "nslog-monitor"],
    ["userDefaultsMonitor", "userdefaults-monitor"],
];

function boot() {
    console.log(C.g + C.b +
        "\n=================================================\n" +
        "        Frida iOS Arsenal  —  loaded\n" +
        "=================================================" + C.x);
    try { log.info("App: " + ObjC.classes.NSBundle.mainBundle().bundleIdentifier()); } catch (e) {}
    log.info("Frida " + Frida.version + " | " + Process.arch + " | PID " + Process.id);

    MODULES.forEach(function (entry) {
        const flag = entry[0], name = entry[1];
        if (!CONFIG[flag]) { log.dim("skip " + name); return; }
        const mod = (globalThis.__arsenal_modules || {})[name];
        if (mod && typeof mod.install === "function") {
            try { mod.install(ctx); }
            catch (e) { log.err(name + " failed: " + e.message); }
        } else {
            log.dim(name + " not registered (load its file too)");
        }
    });

    log.ok("ready — use arsenal.* helpers in the REPL");
}

globalThis.__arsenal_modules = globalThis.__arsenal_modules || {};
globalThis.__arsenal_register = function (name, mod) {
    globalThis.__arsenal_modules[name] = mod;
};
globalThis.__arsenal_ctx = ctx;

if (typeof ObjC !== "undefined" && ObjC.available) setImmediate(boot);
else {
    let tries = 0;
    const iv = setInterval(function () {
        if ((typeof ObjC !== "undefined" && ObjC.available) || tries++ > 40) {
            clearInterval(iv); setImmediate(boot);
        }
    }, 50);
}
