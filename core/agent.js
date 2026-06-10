/*
 * core/agent.js — Frida iOS Arsenal loader
 * ----------------------------------------
 * Reads CONFIG, wires enabled modules, and exposes the `arsenal.*` REPL API.
 * For authorized security research only.
 */
'use strict';

// ── Session configuration ───────────────────────────────────────────────
const CONFIG = {
    sslBypass:       true,
    jailbreakBypass: true,
    antiDebug:       true,
    apiCapture:      true,
    cryptoMonitor:   true,
    reverse:         true,
    sendToHost:      true,   // emit structured events to the Python bridge
    verbose:         true,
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
// In a real Frida bundle these are concatenated/compiled together. Each
// module file exports install(ctx). Here we reference them by global name
// so the agent works both bundled and via simple -l loading.
const MODULES = [
    ["sslBypass",       "ssl-bypass"],
    ["jailbreakBypass", "jailbreak-bypass"],
    ["antiDebug",       "anti-debug"],
    ["apiCapture",      "api-capture"],
    ["cryptoMonitor",   "crypto-monitor"],
    ["reverse",         "reverse"],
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

// Registration hook used by module files when loaded separately.
globalThis.__arsenal_modules = globalThis.__arsenal_modules || {};
globalThis.__arsenal_register = function (name, mod) {
    globalThis.__arsenal_modules[name] = mod;
};

// Expose shared ctx so module files loaded after agent.js can grab it.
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
