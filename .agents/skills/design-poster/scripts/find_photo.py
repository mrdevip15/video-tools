#!/usr/bin/env python3
"""Find reusable photos on Wikimedia Commons and download one.

Search (prints numbered candidates with size, licence and the credit line):
  python3 find_photo.py search "iced coffee glass" [--min-width 1200] [--limit 12]

Download candidate <number> of that same search (writes the file and a .credit.txt):
  python3 find_photo.py get "iced coffee glass" <number> --out <project>/assets/<name>.jpg

Then LOOK at the photo before using it (render it after placing, or open
the file with an image viewer tool). Commons search is literal: try several
queries (English and local-language names, "close-up", "top view", the dish's
Latin/Indonesian name). Only freely licensed files are listed: public domain,
CC0, CC BY, CC BY-SA. BY and BY-SA need the printed credit line on the poster.
"""

import argparse
import html
import json
import os
import re
import sys
import tempfile
import time
import urllib.parse
import urllib.request

API = "https://commons.wikimedia.org/w/api.php"
UA = "design-poster-skill/1.0 (poster layout tool)"
CACHE_DIR = os.path.join(tempfile.gettempdir(), "design_poster_photo_search")


def cache_path(query, min_width):
    key = re.sub(r"[^a-z0-9]+", "-", query.lower()).strip("-")[:60]
    return os.path.join(CACHE_DIR, f"{key}-{min_width}.json")
OK_LICENCE = re.compile(r"^(public domain|pd|cc0|cc[ -]by([ -]sa)?([ -][0-9.]+)?)", re.I)


def fetch(url, timeout=60, tries=4):
    """GET with retries (DNS and rate limits fail now and then)."""
    last = None
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(2 * (attempt + 1))
    raise SystemExit(f"download failed after {tries} tries: {last}")


def get_json(url):
    return json.loads(fetch(url))


def strip_tags(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def search(query, min_width, limit, width):
    params = {
        "action": "query", "format": "json", "generator": "search",
        "gsrnamespace": 6, "gsrsearch": f"{query} filetype:bitmap",
        "gsrlimit": 50, "prop": "imageinfo",
        "iiprop": "url|size|extmetadata|mime", "iiurlwidth": width,
    }
    data = get_json(API + "?" + urllib.parse.urlencode(params))
    pages = sorted(data.get("query", {}).get("pages", {}).values(),
                   key=lambda p: p.get("index", 0))
    out = []
    for p in pages:
        ii = (p.get("imageinfo") or [{}])[0]
        m = ii.get("extmetadata", {})
        lic = strip_tags(m.get("LicenseShortName", {}).get("value", ""))
        if not OK_LICENCE.match(lic):
            continue
        if ii.get("mime") not in ("image/jpeg", "image/png", "image/webp"):
            continue
        if ii.get("width", 0) < min_width:
            continue
        artist = strip_tags(m.get("Artist", {}).get("value", "")) or "Unknown"
        artist = re.sub(r"\s+", " ", artist)[:60]
        needs_credit = not re.match(r"^(public domain|pd|cc0)", lic, re.I)
        out.append({
            "title": p["title"].removeprefix("File:"),
            "width": ii["width"], "height": ii["height"],
            "licence": lic, "artist": artist,
            "credit": f"Foto: {artist} · {lic} · Wikimedia Commons" if needs_credit else "",
            "download": ii.get("thumburl") or ii.get("url"),
            "page": ii.get("descriptionurl"),
            "description": strip_tags(m.get("ImageDescription", {}).get("value", ""))[:140],
        })
        if len(out) >= limit:
            break
    os.makedirs(CACHE_DIR, exist_ok=True)
    with open(cache_path(query, min_width), "w") as f:
        json.dump(out, f)
    if not out:
        print("no freely licensed results; try other words (English, local name, "
              "'close up', 'top view', 'food')")
    for i, c in enumerate(out, 1):
        print(f"{i:2}. {c['title']}  {c['width']}x{c['height']}  [{c['licence']}]")
        if c["description"]:
            print(f"    {c['description']}")
        print(f"    credit: {c['credit'] or '(none required)'}")
        print(f"    page:   {c['page']}")


def get(query, n, out, width, min_width):
    path = cache_path(query, min_width)
    if not os.path.exists(path):
        search(query, min_width, 12, 2000)
    with open(path) as f:
        cands = json.load(f)
    c = cands[n - 1]
    url = c["download"]
    if width and "/thumb/" in url:
        url = re.sub(r"/(\d+)px-", f"/{width}px-", url)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    data = fetch(url, timeout=120)
    with open(out, "wb") as f:
        f.write(data)
    with open(os.path.splitext(out)[0] + ".credit.txt", "w") as f:
        f.write(f"{c['credit'] or 'No credit required'}\n{c['page']}\n")
    print(json.dumps({"saved": os.path.abspath(out), "credit": c["credit"],
                      "source_size": [c["width"], c["height"]], "page": c["page"]},
                     indent=2))


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("search")
    s.add_argument("query")
    s.add_argument("--min-width", type=int, default=1200)
    s.add_argument("--limit", type=int, default=12)
    s.add_argument("--width", type=int, default=2000, help="download width")
    g = sub.add_parser("get")
    g.add_argument("query")
    g.add_argument("n", type=int)
    g.add_argument("--min-width", type=int, default=1200)
    g.add_argument("--out", required=True)
    g.add_argument("--width", type=int, default=0)
    a = ap.parse_args()
    if a.cmd == "search":
        search(a.query, a.min_width, a.limit, a.width)
    else:
        get(a.query, a.n, a.out, a.width, a.min_width)


if __name__ == "__main__":
    sys.exit(main())
