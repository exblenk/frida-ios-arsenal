/* modules/webview-monitor.js — observe WKWebView navigation + injected JS. */
'use strict';
function install(ctx) {
    const { log, emit } = ctx;
    if (!ObjC.available) { log.warn("webview-monitor needs ObjC"); return; }
    log.info("webview-monitor loading...");

    // WKWebView loadRequest:
    try {
        const sel = "- loadRequest:";
        if (ObjC.classes.WKWebView && ObjC.classes.WKWebView[sel]) {
            Interceptor.attach(ObjC.classes.WKWebView[sel].implementation, {
                onEnter: function (a) {
                    try {
                        const url = new ObjC.Object(a[2]).URL().absoluteString().toString();
                        log.info("WEBVIEW load → " + url);
                        emit("webview", { ts: Date.now(), kind: "load", url: url });
                    } catch (e) {}
                }
            });
            log.ok("hooked WKWebView loadRequest:");
        }
    } catch (e) { log.dim(e.message); }

    // evaluateJavaScript:completionHandler:
    try {
        const sel = "- evaluateJavaScript:completionHandler:";
        if (ObjC.classes.WKWebView && ObjC.classes.WKWebView[sel]) {
            Interceptor.attach(ObjC.classes.WKWebView[sel].implementation, {
                onEnter: function (a) {
                    try {
                        const js = new ObjC.Object(a[2]).toString();
                        log.info("WEBVIEW js: " + js.substring(0, 200));
                        emit("webview", { ts: Date.now(), kind: "js", script: js });
                    } catch (e) {}
                }
            });
            log.ok("hooked evaluateJavaScript:");
        }
    } catch (e) { log.dim(e.message); }

    log.ok("webview-monitor ✓");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("webview-monitor", { install: install });
