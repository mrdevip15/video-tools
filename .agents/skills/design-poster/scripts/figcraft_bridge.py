#!/usr/bin/env python3
"""FigCraft adapter: export a poster frame's layer tree and review PNGs.

Usage:
  python3 figcraft_bridge.py tree <frame-id> [--out tree.json]
      → the layer tree for poster_lint.py (stdout when --out is omitted)
  python3 figcraft_bridge.py lint <frame-id> [--min-text PX]
      → tree + poster_lint.py in one step
  python3 figcraft_bridge.py snap <frame-id> --out <prefix> [--art]
      → <prefix>-full.png (longest side 1600) and <prefix>-thumb.png (360);
        with --art also <prefix>-art-<id>.png at 2x for every artwork
        container (layers named Ilustrasi… / Illustration… / Art… / Mockup…)
        plus a -silhouette.png of each

Common options: --document ID|PATH, --port (default 7777), --cli PATH.

It talks to the running FigCraft app through `figcraft-cli mcp --attach
<port>`. The CLI is found from --cli, $FIGCRAFT_CLI, or figcraft-cli(.exe) on
PATH. Calls are retried, because the app drops connections when several
agents use it at once. When the CLI is a Windows binary called from a Linux
shell, output paths are converted with `wslpath -w` automatically.

The app may only be allowed to write inside its works folder, so put --out
there.
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from poster_lint import ART_RE, FIELDS  # noqa: E402


# ---------------------------------------------------------------- transport
def find_cli(explicit=None):
    for c in (explicit, os.environ.get("FIGCRAFT_CLI")):
        if c and os.path.exists(c):
            return c
    for name in ("figcraft-cli", "figcraft-cli.exe"):
        found = shutil.which(name)
        if found:
            return found
    return None


def call_tool(cli, port, name, arguments, tries=6):
    """One MCP tools/call through the CLI, retried while the app is busy."""
    last = None
    for attempt in range(tries):
        try:
            return _call_once(cli, port, name, arguments)
        except Exception as e:  # noqa: BLE001
            last = e
            if "1005" not in str(e) and "no response" not in str(e) \
                    and "reset" not in str(e).lower():
                raise
            time.sleep(2 + 2 * attempt)
    raise last


def _call_once(cli, port, name, arguments):
    msgs = [
        {"jsonrpc": "2.0", "id": 1, "method": "initialize",
         "params": {"protocolVersion": "2025-03-26", "capabilities": {},
                    "clientInfo": {"name": "design-poster", "version": "1"}}},
        {"jsonrpc": "2.0", "method": "notifications/initialized"},
        {"jsonrpc": "2.0", "id": 2, "method": "tools/call",
         "params": {"name": name, "arguments": arguments}},
    ]
    data = "\n".join(json.dumps(m) for m in msgs) + "\n"
    proc = subprocess.run([cli, "mcp", "--attach", str(port)], input=data.encode(),
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=120)
    for line in proc.stdout.decode("utf-8", "replace").splitlines():
        try:
            msg = json.loads(line)
        except ValueError:
            continue
        if msg.get("id") != 2:
            continue
        if "error" in msg:
            raise RuntimeError(msg["error"])
        res = msg["result"]
        text = "".join(c.get("text", "") for c in res.get("content", [])
                       if c.get("type") == "text")
        if res.get("isError"):
            raise RuntimeError(text)
        return json.loads(text) if text.strip().startswith(("{", "[")) else text
    raise RuntimeError("no response from figcraft-cli: "
                       + proc.stderr.decode("utf-8", "replace")[:500])


def app_path(cli, path):
    """Convert a local path to the form the app understands."""
    path = os.path.abspath(path)
    if cli.lower().endswith(".exe") and os.name != "nt" and shutil.which("wslpath"):
        try:
            return subprocess.run(["wslpath", "-w", path], capture_output=True,
                                  text=True, check=True).stdout.strip()
        except subprocess.CalledProcessError:
            pass
    return path


# ---------------------------------------------------------------- commands
def get_tree(cli, a, frame):
    args = {"id": frame, "depth": 40, "fields": FIELDS}
    if a.document:
        args["document"] = a.document
    return call_tool(cli, a.port, "get_node", args)


def snap(cli, a, frame):
    doc = {"document": a.document} if a.document else {}
    out_dir = os.path.dirname(os.path.abspath(a.out))
    os.makedirs(out_dir, exist_ok=True)
    node = call_tool(cli, a.port, "get_node",
                     {"id": frame, "depth": 0, "fields": ["width", "height"], **doc})
    longest = max(node["width"], node["height"])
    done = {}
    for tag, px in (("full", 1600), ("thumb", 360)):
        out = f"{a.out}-{tag}.png"
        call_tool(cli, a.port, "export",
                  {"ids": [frame], "format": "png", "path": app_path(cli, out),
                   "scale": min(1.0, px / longest), **doc})
        done[tag] = out
    if a.art:
        from silhouette import silhouette
        tree = call_tool(cli, a.port, "get_node",
                         {"id": frame, "depth": 8,
                          "fields": ["name", "type", "width", "height"], **doc})
        found = []

        def walk(n):
            for c in n.get("children") or []:
                if c.get("type") != "TEXT" and ART_RE.search(c.get("name") or ""):
                    found.append(c)
                else:
                    walk(c)
        walk(tree)
        for c in found:
            out = f"{a.out}-art-{c['id']}.png"
            longest_art = max(c.get("width") or 1, c.get("height") or 1)
            call_tool(cli, a.port, "export",
                      {"ids": [c["id"]], "format": "png", "path": app_path(cli, out),
                       "scale": max(1.0, min(2.0, 2400 / longest_art)), **doc})
            done[f"art {c['id']} {c.get('name')}"] = out
            sil = silhouette(out)
            if sil:
                done[f"silhouette {c['id']}"] = sil
    return done


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["tree", "lint", "snap"])
    ap.add_argument("frame")
    ap.add_argument("--out")
    ap.add_argument("--art", action="store_true")
    ap.add_argument("--min-text", type=float)
    ap.add_argument("--document")
    ap.add_argument("--port", type=int, default=7777)
    ap.add_argument("--cli")
    a = ap.parse_args()
    cli = find_cli(a.cli)
    if not cli:
        print("figcraft-cli not found: pass --cli or set FIGCRAFT_CLI", file=sys.stderr)
        return 2
    if a.document and a.document.isdigit():
        a.document = int(a.document)
    frame = int(a.frame) if a.frame.isdigit() else a.frame
    try:
        if a.cmd == "snap":
            if not a.out:
                print("snap needs --out <prefix>", file=sys.stderr)
                return 2
            print(json.dumps(snap(cli, a, frame), indent=2, ensure_ascii=False))
            return 0
        tree = get_tree(cli, a, frame)
    except Exception as e:  # noqa: BLE001
        print(f"could not reach FigCraft: {e}", file=sys.stderr)
        return 2
    if a.cmd == "tree":
        text = json.dumps(tree, ensure_ascii=False)
        if a.out:
            with open(a.out, "w", encoding="utf-8") as f:
                f.write(text)
            print(a.out)
        else:
            print(text)
        return 0
    from poster_lint import report
    a.json = False
    return report(tree, a)


if __name__ == "__main__":
    sys.exit(main())
