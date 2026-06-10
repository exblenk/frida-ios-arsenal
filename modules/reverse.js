/* modules/reverse.js — class-dump, tracing, symbol enumeration + REPL API. */
'use strict';
function install(ctx) {
    const { log, emit } = ctx;
    log.info("reverse loading...");

    function classDump(name) {
        if (!ObjC.available) return null;
        const cls = ObjC.classes[name];
        if (!cls) { log.err("no class " + name); return null; }
        const out = { name: name, superclass: null, methods: [] };
        try { out.superclass = cls.$superClass ? cls.$superClass.$className : null; } catch (e) {}
        try { cls.$ownMethods.forEach(function (m) { out.methods.push(m); }); } catch (e) {}
        console.log("@interface " + name + (out.superclass ? " : " + out.superclass : ""));
        out.methods.forEach((m) => console.log("  " + m + ";"));
        console.log("@end  (" + out.methods.length + " methods)");
        emit("classdump", out);
        return out;
    }

    function dumpAll() {
        if (!ObjC.available) return 0;
        const all = [];
        for (const n in ObjC.classes) {
            if (n.indexOf("NS") === 0 || n.indexOf("UI") === 0 || n.indexOf("CA") === 0 ||
                n.indexOf("CF") === 0 || n.indexOf("_") === 0) continue;
            try { all.push({ name: n, methods: ObjC.classes[n].$ownMethods }); } catch (e) {}
        }
        emit("classdump_all", { count: all.length, classes: all });
        log.ok("dumped " + all.length + " app classes → host");
        return all.length;
    }

    function traceClass(name) {
        if (!ObjC.available) return;
        const cls = ObjC.classes[name];
        if (!cls) { log.err("no class " + name); return; }
        let n = 0;
        cls.$ownMethods.forEach(function (mn) {
            try { Interceptor.attach(cls[mn].implementation, { onEnter: function () { console.log("▶ " + name + " " + mn); } }); n++; } catch (e) {}
        });
        log.ok("tracing " + name + " (" + n + " methods)");
    }

    function symbols(modName, filter) {
        const mod = Process.findModuleByName(modName);
        if (!mod) { log.err("no module " + modName); return; }
        let shown = 0;
        mod.enumerateExports().forEach(function (e) {
            if (!filter || e.name.toLowerCase().indexOf(filter.toLowerCase()) !== -1) { console.log("  " + e.type + "  " + e.name + " @ " + e.address); shown++; }
        });
        log.ok(modName + ": " + shown + " symbols");
    }

    globalThis.arsenal = Object.assign(globalThis.arsenal || {}, {
        dump: classDump,
        dumpAll: dumpAll,
        trace: traceClass,
        symbols: symbols,
        find: function (kw) { for (const n in ObjC.classes) if (n.toLowerCase().indexOf(kw.toLowerCase()) !== -1) console.log("  " + n); },
        methods: function (cls) { try { ObjC.classes[cls].$ownMethods.forEach((m) => console.log("  " + m)); } catch (e) { log.err(e.message); } },
        modules: function () { Process.enumerateModules().forEach((m) => console.log("  " + m.name + " @ " + m.base)); },
    });

    if (typeof rpc !== "undefined") {
        rpc.exports = Object.assign(rpc.exports || {}, {
            classdump: function (c) { const r = classDump(c); return r ? r.methods.length : 0; },
            dumpall: function () { return dumpAll(); },
            traceclass: function (c) { traceClass(c); return true; },
        });
    }

    log.ok("reverse ✓ — use arsenal.find / dump / trace / symbols");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("reverse", { install: install });
