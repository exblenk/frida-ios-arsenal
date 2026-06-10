# Examples

Short end-to-end walkthroughs. All examples assume an app **you are authorized
to test** and a working `frida-server` on a jailbroken device.

## 1. Capture an app's API traffic

```bash
python3 python/arsenal.py -f com.example.app -o ./out
```

Use the app normally, then inspect `out/traffic.jsonl`:

```bash
cat out/traffic.jsonl | jq 'select(.channel=="request") | {method, url}'
```

## 2. Map the app's classes

```bash
python3 python/arsenal.py -n "Example" -o ./out --dumpall
# → out/classdump.txt
```

Then grep for interesting areas:

```bash
grep -i -E "login|token|auth|crypt" out/classdump.txt
```

## 3. Trace a suspicious class live

In the Frida REPL after attaching:

```javascript
arsenal.find("Login")        // locate the class
arsenal.dump("LoginManager") // inspect its methods
arsenal.trace("LoginManager")// watch calls in real time
```

## 4. Understand an encrypted payload

Enable `cryptoMonitor` (on by default). When the app encrypts a request body,
you'll see the **plaintext** in the console just before it hits the network —
correlate it with the matching `request` event in `traffic.jsonl`.
