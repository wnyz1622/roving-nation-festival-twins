#!/usr/bin/env python3
"""Build the two pages from src/ + data/lineup.json.

  src/screen/index.html  ->  index.html    big screen (projector / LED)
  src/phone/submit.html  ->  submit.html   audience phone form (submit.html?day=1|2|3)

Each page pulls in files with  /*#include path*/  (path relative to src/),
and the lineup JSON goes in at  /*LINEUP_JSON*/.  Output is one self-contained file per page.
Run after editing anything in src/ or data/:  python3 build.py"""
import pathlib, re

root = pathlib.Path(__file__).parent
src = root / "src"
PAGES = {"screen/index.html": "index.html", "phone/submit.html": "submit.html"}
INCLUDE = re.compile(r"/\*#include\s+(\S+?)\s*\*/")
lineup = (root / "data/lineup.json").read_text(encoding="utf-8").strip()

def include(m):
    path = src / m.group(1)
    assert path.is_file(), f"missing include: src/{m.group(1)}"
    return path.read_text(encoding="utf-8").rstrip("\n")

for page, out in PAGES.items():
    html = INCLUDE.sub(include, (src / page).read_text(encoding="utf-8"))
    assert "/*LINEUP_JSON*/" in html, f"{page}: placeholder /*LINEUP_JSON*/ missing"
    html = html.replace("/*LINEUP_JSON*/", lineup)
    (root / out).write_text(html, encoding="utf-8")
    print(f"built {out}")
