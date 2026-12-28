"""Run after npm run build. Check generated links and fragments offline."""
from html.parser import HTMLParser
import json
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote

root = Path("dist/client")
refs = set()
anchors = {}

class Links(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key == "data-sizes":
                raise AssertionError(f"Unprocessed image in {file}")
            if key == "srcset" and value and value.startswith("/_astro/"):
                for pair in value.split(","):
                    src, width = pair.split()
                    assert src.endswith("-" + width[:-1] + ".webp") and width.endswith("w"), pair
                    refs.add((file, src))
            if key == "id":
                anchors[file].add(value)
            if key in {"src", "poster", "href"} and value:
                refs.add((file, value))

for file in root.rglob("*.html"):
    anchors[file] = set()
    Links().feed(file.read_text())

index = json.loads((root / "search-index.json").read_text())
for item in index:
    refs.add((root / "search-index.json", item["url"]))

missing = []
external = set()
internal = set()
for file, value in sorted(refs):
    url = urlsplit(urljoin("https://lubny-ukg.co.ua/" + str(file.relative_to(root)), value))
    if url.hostname != "lubny-ukg.co.ua":
        if url.scheme in {"http", "https"}:
            external.add(value)
        continue
    target = root / unquote(url.path).lstrip("/")
    if target.is_dir():
        target /= "index.html"
    internal.add(target)
    if not target.is_file() or not target.stat().st_size:
        missing.append((str(file), value))
    elif target in anchors and url.fragment and not url.fragment.startswith("/collections/"):
        if unquote(url.fragment) not in anchors[target]:
            missing.append((str(file), value))
print(len(anchors), "HTML files,", len(internal), "local targets,", len(index), "search entries,", len(external), "external URLs skipped")
assert not missing, missing[:20]
