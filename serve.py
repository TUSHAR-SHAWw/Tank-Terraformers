#!/usr/bin/env python3
"""
Tank Terraformers: local test server and pre-submission checker.  (Python 3.9+, no extra packages)

WHY A SERVER?  The game has a sitelock: it only runs on CrazyGames, on localhost, and on the sites listed in index.html.
Opening index.html by double-click (file://) is therefore blocked. This script serves the game on http://localhost instead.

USAGE
  python serve.py                          serve the game folder next to this script (or the newest .zip next to it)
  python serve.py path/to/game_folder      serve a folder that contains index.html
  python serve.py Tank_Terraformers_CrazyGames_v10.zip     serve a zip (unpacked to a temp folder, deleted when you stop)

OPTIONS
  --port 8000       port to use (if it is busy the next free one is used)
  --no-browser      do not open the browser automatically
  --plain           open http://localhost:PORT/ instead of ...?useLocalSdk=true (the project README says to use that
                    parameter to test the CrazyGames SDK locally; needs internet for sdk.crazygames.com)
  --perfmon         add &perfmon=1 (turns on the F3 performance panel, off in the shipping build)
  --lan             also serve on your Wi-Fi so a phone can open it. The sitelock would block that address, so the served
                    copy of index.html (in memory only, your files are not touched) gets your PC's address added to its allow list.
                    The CrazyGames SDK is off on a LAN address (not localhost), so ads/saves do not run: use it for layout and touch tests.
  --check           only run the pre-submission checks, then exit

Stop the server with Ctrl+C.
"""
import argparse
import atexit
import http.server
import json
import mimetypes
import os
import re
import shutil
import signal
import socket
import socketserver
import subprocess
import sys
import tempfile
import threading
import time
import webbrowser
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent

# ---------------------------------------------------------------- finding the game

def find_game(target):
    """Return (folder, cleanup_dir_or_None, description)."""
    if target:
        p = Path(target).expanduser().resolve()
        if not p.exists():
            sys.exit(f"Not found: {p}")
        if p.is_dir():
            root = game_root(p)
            return root, None, str(root)
        if p.suffix.lower() == ".zip":
            return unpack(p)
        sys.exit("Give a game folder or a .zip file.")
    for base in (HERE, Path.cwd()):
        if (base / "index.html").is_file():
            return base, None, str(base)
    zips = sorted([z for b in {HERE, Path.cwd()} for z in b.glob("*.zip")], key=lambda z: z.stat().st_mtime, reverse=True)
    for z in zips:
        try:
            with zipfile.ZipFile(z) as zf:
                if any(n.endswith("index.html") for n in zf.namelist()):
                    return unpack(z)
        except zipfile.BadZipFile:
            continue
    sys.exit("No game found. Put serve.py in the game folder (next to index.html) or next to the game's .zip, or pass a path.")


def game_root(p):
    if (p / "index.html").is_file():
        return p
    subs = [d for d in p.iterdir() if d.is_dir() and (d / "index.html").is_file()]
    if len(subs) == 1:
        return subs[0]
    sys.exit(f"No index.html found in {p}")


def unpack(zpath):
    tmp = Path(tempfile.mkdtemp(prefix="tank_terraformers_"))
    atexit.register(shutil.rmtree, tmp, True)
    with zipfile.ZipFile(zpath) as zf:
        for m in zf.namelist():                       # refuse paths that would escape the temp folder
            if not (tmp / m).resolve().is_relative_to(tmp.resolve()):
                sys.exit(f"Unsafe path in zip: {m}")
        zf.extractall(tmp)
    root = game_root(tmp)
    return root, tmp, f"{zpath.name} (unpacked to a temporary folder)"

# ---------------------------------------------------------------- checks

class Report:
    def __init__(self):
        self.fails = 0
        self.warns = 0

    def ok(self, msg):
        print(f"  PASS  {msg}")

    def warn(self, msg):
        self.warns += 1
        print(f"  WARN  {msg}")

    def fail(self, msg):
        self.fails += 1
        print(f"  FAIL  {msg}")


def run_checks(root):
    r = Report()
    print(f"\nChecking {root}\n")
    html_path = root / "index.html"
    if not html_path.is_file():
        r.fail("index.html is not at the top level of the game folder")
        return r
    r.ok("index.html is at the top level")
    html = html_path.read_text(encoding="utf-8", errors="replace")

    files = [f for f in root.rglob("*") if f.is_file()]
    size = sum(f.stat().st_size for f in files)
    (r.ok if size <= 20 * 1024 * 1024 else r.warn)(f"{len(files)} files, {size / 1024 / 1024:.2f} MB total" + ("" if size <= 20 * 1024 * 1024 else " (over 20 MB: check CrazyGames' size limits)"))

    # every local script / stylesheet / font that the page or the CSS points at must exist
    missing, absolute = [], []
    refs = re.findall(r'(?:src|href)=["\']([^"\']+)["\']', html)
    css_files = [root / h for h in refs if h.endswith(".css") and not h.startswith("http")]
    for cf in css_files:
        if cf.is_file():
            for u in re.findall(r"url\(([^)]+)\)", cf.read_text(encoding="utf-8", errors="replace")):
                u = u.strip("\"' ")
                if u.startswith("data:"):
                    continue
                if u.startswith("/") or u.startswith("http"):
                    absolute.append(f"{cf.name}: {u}")
                elif not (cf.parent / u.split("?")[0].split("#")[0]).resolve().is_file():
                    missing.append(f"{cf.name}: {u}")
    for ref in refs:
        if ref.startswith(("http://", "https://", "data:", "#", "mailto:")):
            if ref.startswith("http") and "sdk.crazygames.com" not in ref:
                absolute.append(f"index.html: {ref}")
            continue
        if ref.startswith("/"):
            absolute.append(f"index.html: {ref}")
        elif not (root / ref.split("?")[0].split("#")[0]).is_file():
            missing.append(f"index.html: {ref}")
    (r.ok if not missing else r.fail)("every script, stylesheet and font file that is referenced exists" if not missing else "missing files: " + ", ".join(missing))
    (r.ok if not absolute else r.fail)("only relative paths and the CrazyGames SDK are used (no other external requests)" if not absolute else "absolute or external references: " + ", ".join(absolute))

    sdk_tag = re.search(r'<script[^>]+sdk\.crazygames\.com/crazygames-sdk-v3\.js', html)
    (r.ok if sdk_tag else r.fail)("CrazyGames SDK v3 script tag is present")

    # JavaScript syntax (needs Node.js; skipped politely when it is not installed)
    node = shutil.which("node")
    js_files = sorted((root / "js").rglob("*.js")) if (root / "js").is_dir() else []
    if node and js_files:
        bad = []
        for jf in js_files:
            p = subprocess.run([node, "--check", str(jf)], capture_output=True, text=True)
            if p.returncode != 0:
                bad.append(f"{jf.relative_to(root)}: {p.stderr.strip().splitlines()[0] if p.stderr.strip() else 'syntax error'}")
        (r.ok if not bad else r.fail)(f"JavaScript syntax OK in {len(js_files)} files" if not bad else "syntax errors: " + "; ".join(bad))
    elif js_files:
        r.warn("Node.js not found: JavaScript syntax was not checked (install Node.js to enable this check)")

    # the loader counts its scripts
    n_local = len(re.findall(r'<script src="js/[^"]+"', html))
    m = re.search(r"var L = \{[^}]*\bn:\s*(\d+)", html)
    hooked = len(re.findall(r'<script src="js/[^"]+" onload="Loading\.s\(\)"', html))
    if m:
        (r.ok if int(m.group(1)) == n_local == hooked else r.warn)(
            f"loading bar knows all {n_local} game scripts" if int(m.group(1)) == n_local == hooked else f"loading bar is set for {m.group(1)} scripts, index.html has {n_local} ({hooked} with the onload hook): update n / add onload=\"Loading.s()\"")

    # sitelock
    if "var Sitelock" in html:
        r.ok("sitelock block is present")
        ph = [p for p in ("your-website.example", "your-game.itch.zone") if p in html]
        if ph:
            r.warn("sitelock still has placeholder sites (" + ", ".join(ph) + "): replace or delete them before submitting")
        else:
            r.ok("sitelock placeholder sites are replaced")
        g = re.search(r"var GAME_URL = '([^']*)'", html)
        if g and re.fullmatch(r"https://www\.crazygames\.com/?", g.group(1)):
            r.warn("sitelock GAME_URL is still the generic https://www.crazygames.com/ : put your game's CrazyGames page there once it is live")
    else:
        r.fail("sitelock block is missing from index.html")
    boot = root / "js" / "boot.js"
    if boot.is_file() and "Sitelock" not in boot.read_text(encoding="utf-8", errors="replace"):
        r.fail("js/boot.js no longer checks the sitelock")

    # shipping-build switches
    pm = root / "js" / "ui" / "perf-monitor.js"
    if pm.is_file():
        t = pm.read_text(encoding="utf-8", errors="replace")
        (r.ok if re.search(r"enabled:\s*/\[\?&\]perfmon=1", t) else r.warn)("performance monitor is off unless ?perfmon=1" if re.search(r"enabled:\s*/\[\?&\]perfmon=1", t) else "performance monitor may be on for players: check js/ui/perf-monitor.js")

    print(f"\n  Result: {r.fails} failed, {r.warns} warning(s)\n")
    return r

# ---------------------------------------------------------------- server

class Handler(http.server.SimpleHTTPRequestHandler):
    extra_allowed_host = None   # set by --lan

    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
                      ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".html": "text/html"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")   # always the newest files while you edit
        super().end_headers()

    def do_GET(self):
        path = self.path.split("?")[0]
        if Handler.extra_allowed_host and path in ("/", "/index.html"):
            body = (Path(self.directory) / "index.html").read_text(encoding="utf-8")
            patched = body.replace("var EXTRA = [", f"var EXTRA = ['{Handler.extra_allowed_host}', ", 1)   # in memory only
            data = patched.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()

    def log_message(self, fmt, *args):
        code = str(args[1]) if len(args) > 1 else ""
        if code.startswith(("4", "5")):                          # only problems: 404 etc.
            sys.stderr.write(f"  [{code}] {self.path}\n")


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except OSError:
        return None
    finally:
        s.close()


def start(root, host, port):
    handler = lambda *a, **k: Handler(*a, directory=str(root), **k)
    for p in range(port, port + 21):
        try:
            return Server((host, p), handler), p
        except OSError:
            continue
    sys.exit(f"No free port between {port} and {port + 20}.")

# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser(description="Serve and check the Tank Terraformers game locally.", formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__)
    ap.add_argument("target", nargs="?", help="game folder or .zip (default: the folder/zip next to this script)")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--no-browser", action="store_true")
    ap.add_argument("--plain", action="store_true", help="open without ?useLocalSdk=true")
    ap.add_argument("--perfmon", action="store_true", help="add &perfmon=1")
    ap.add_argument("--lan", action="store_true", help="also serve on the local network (phone testing)")
    ap.add_argument("--check", action="store_true", help="run the checks and exit")
    a = ap.parse_args()

    root, tmp, desc = find_game(a.target)
    print(f"\nGame: {desc}")
    rep = run_checks(root)
    if a.check:
        sys.exit(1 if rep.fails else 0)
    if rep.fails:
        print("  The checks above found problems. Serving anyway so you can look.\n")

    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))   # also clean up the temporary folder when the process is terminated
    host = "0.0.0.0" if a.lan else "127.0.0.1"
    server, port = start(root, host, a.port)
    q = []
    if not a.plain:
        q.append("useLocalSdk=true")
    if a.perfmon:
        q.append("perfmon=1")
    qs = ("?" + "&".join(q)) if q else ""
    url = f"http://localhost:{port}/{qs}"

    print("  Open in your browser:")
    print(f"    {url}")
    other = f"http://localhost:{port}/" + ("?useLocalSdk=true" if a.plain else "")
    print(f"    {other}    (the other variant)")
    if a.lan:
        ip = lan_ip()
        if ip:
            Handler.extra_allowed_host = ip
            print(f"    http://{ip}:{port}/    (phone on the same Wi-Fi; sitelock allows this address only in this served copy; SDK features are off there)")
        else:
            print("    (could not work out the LAN address)")
    print("\n  Press Ctrl+C to stop.\n")

    if not a.no_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
