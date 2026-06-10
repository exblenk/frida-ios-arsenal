/* modules/api-capture.js — capture HTTP(S) requests/responses + WebSocket. */
'use strict';
function install(ctx) {
    const { log, emit } = ctx;
    if (!ObjC.available) { log.warn("api-capture needs ObjC"); return; }
    log.info("api-capture loading...");

    function dataToStr(d) {
        try {
            if (!d || d.isNull()) return null;
            const s = ObjC.classes.NSString.alloc().initWithData_encoding_(d, 4);
            return s ? s.toString() : "<" + d.length() + " bytes>";
        } catch (e) { return null; }
    }

    const resolver = new ApiResolver("objc");

    // requests
    try {
        resolver.enumerateMatches("-[NSURLSession dataTaskWithRequest:*]").forEach(function (m) {
            try {
                Interceptor.attach(m.address, {
                    onEnter: function (a) {
                        try {
                            const req = new ObjC.Object(a[2]);
                            const rec = { ts: Date.now(), url: req.URL().absoluteString().toString(),
                                method: req.HTTPMethod ? req.HTTPMethod().toString() : "GET", headers: {}, body: null };
                            const h = req.allHTTPHeaderFields();
                            if (h) { const k = h.allKeys(); for (let i = 0; i < k.count(); i++) {
                                const key = k.objectAtIndex_(i).toString(); rec.headers[key] = h.objectForKey_(key).toString(); } }
                            const b = req.HTTPBody();
                            if (b && !b.isNull()) rec.body = dataToStr(b);
                            log.info("REQ " + rec.method + " → " + rec.url);
                            emit("request", rec);
                        } catch (e) {}
                    }
                });
            } catch (e2) {}
        });
        log.ok("hooked requests");
    } catch (e) { log.dim(e.message); }

    // responses via completion handler
    try {
        resolver.enumerateMatches("-[NSURLSession dataTaskWithRequest:completionHandler:]").forEach(function (m) {
            try {
                Interceptor.attach(m.address, {
                    onEnter: function (a) {
                        try {
                            const block = new ObjC.Block(a[3]);
                            const orig = block.implementation;
                            block.implementation = function (data, response, error) {
                                try {
                                    const rec = { ts: Date.now(), status: null, url: null, body: null };
                                    if (response && !response.isNull()) {
                                        const r = new ObjC.Object(response);
                                        if (r.respondsToSelector_(ObjC.selector("statusCode"))) rec.status = r.statusCode();
                                        if (r.respondsToSelector_(ObjC.selector("URL"))) rec.url = r.URL().absoluteString().toString();
                                    }
                                    if (data && !data.isNull()) rec.body = dataToStr(new ObjC.Object(data));
                                    log.info("RESP " + (rec.status || "?") + " ← " + (rec.url || "?"));
                                    emit("response", rec);
                                } catch (e) {}
                                return orig(data, response, error);
                            };
                        } catch (e) {}
                    }
                });
            } catch (e2) {}
        });
        log.ok("hooked responses");
    } catch (e) { log.dim(e.message); }

    // websocket
    try {
        if (ObjC.classes.NSURLSessionWebSocketTask) {
            const sel = "- sendMessage:completionHandler:";
            if (ObjC.classes.NSURLSessionWebSocketTask[sel]) {
                Interceptor.attach(ObjC.classes.NSURLSessionWebSocketTask[sel].implementation, {
                    onEnter: function (a) {
                        try {
                            const msg = new ObjC.Object(a[2]);
                            const s = msg.string ? msg.string() : null;
                            const out = s ? s.toString() : "<binary>";
                            log.info("WS → " + out);
                            emit("ws_send", { ts: Date.now(), data: out });
                        } catch (e) {}
                    }
                });
                log.ok("hooked websocket");
            }
        }
    } catch (e) { log.dim(e.message); }

    log.ok("api-capture ✓");
}
module.exports = { install: install };
if (globalThis.__arsenal_register) globalThis.__arsenal_register("api-capture", { install: install });
