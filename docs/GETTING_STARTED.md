# Getting Started

## 1. Prerequisites

- A **jailbroken iOS device** on the same network / connected via USB.
- **frida-server** installed and running on the device.
  - Add the repo `https://build.frida.re` in Sileo/Cydia and install *Frida*.
  - Verify from your computer: `frida-ps -U` should list running processes.
- **Python 3.8+** on your computer.

## 2. Install host tooling

```bash
pip install -r python/requirements.txt
```

## 3. Find your target

```bash
frida-ps -Uai      # list installed apps + bundle ids
```

## 4. Run Arsenal

Spawn the app from launch (best for catching early init / pinning):

```bash
python3 python/arsenal.py -f com.example.app -o ./out
```

Or attach to an already-running app:

```bash
python3 python/arsenal.py -n "App Name" -o ./out
```

## 5. Toggle modules

Edit the `CONFIG` block at the top of [`core/agent.js`](../core/agent.js) to turn
modules on/off for your session.

## 6. Explore live

Drop into the Frida REPL and use the `arsenal.*` helpers documented in
[`MODULES.md`](MODULES.md).
