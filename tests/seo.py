"""Run python3 tests/seo.py after npm run build."""
import json
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

root = Path("dist/client")
domain = json.loads(Path("src/data/site.json").read_text())["domain"]
assert f"Sitemap: {domain}/sitemap-index.xml" in (root / "robots.txt").read_text()


def locations(filename):
    return [node.text for node in ET.parse(root / filename).iterfind(".//{*}loc")]


class Head(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.meta = {}
        self.canonical = []
        self.schema = None
        self.in_schema = False
        self.feed(html.split("</head>")[0])

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "meta":
            self.meta[values.get("name") or values.get("property")] = values.get("content")
        if tag == "link" and values.get("rel") == "canonical":
            self.canonical.append(values["href"])
        if tag == "script":
            self.in_schema = values.get("type") == "application/ld+json"

    def handle_endtag(self, tag):
        if tag == "script":
            self.in_schema = False

    def handle_data(self, data):
        if self.in_schema:
            self.schema = json.loads(data)


pages = set()
descriptions = {}
for file in root.rglob("*.html"):
    path = "/" + file.relative_to(root).as_posix().removesuffix("index.html")
    head = Head(file.read_text())
    meta = head.meta
    if path.startswith("/admin/") or path in {"/404.html", "/appeal-success/"}:
        assert "noindex" in meta.get("robots", ""), path
        continue
    if path == "/yaroslav/":
        assert head.canonical == [domain + "/ostapenko/"]
        continue
    assert "noindex" not in meta.get("robots", ""), path
    pages.add(domain + path)
    assert head.canonical == [domain + path] == [meta["og:url"]], path
    description = meta["description"]
    assert description.strip() and description == meta["og:description"], path
    assert description not in descriptions, (path, descriptions.get(description))
    descriptions[description] = path
    image = meta["og:image"]
    if image.startswith(domain + "/"):
        assert (root / unquote(urlsplit(image).path.lstrip("/"))).is_file(), image
    if path == "/":
        assert head.schema["@type"] == "School"
    if path.startswith("/news/") and path != "/news/":
        assert meta["og:type"] == "article"
        assert head.schema["@type"] == "NewsArticle"
        assert head.schema["image"] == image
        assert head.schema["datePublished"] == meta["article:published_time"]

urls = []
for sitemap in locations("sitemap-index.xml"):
    assert sitemap.startswith(domain + "/")
    urls.extend(locations(sitemap.removeprefix(domain + "/")))
assert pages and sorted(pages) == sorted(urls), pages.symmetric_difference(urls)
print(f"SEO checks passed for {len(pages)} canonical pages.")
