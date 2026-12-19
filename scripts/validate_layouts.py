"""Check deployed stylesheets against the page markup, without a browser."""
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import re
import sys

ROOT = Path(__file__).resolve().parents[1]


class Layout(HTMLParser):
    def __init__(self):
        super().__init__()
        self.styles = set()
        self.classes = set()
        self.in_paragraph = False
        self.inline_link = False

    def handle_starttag(self, tag, attrs):
        props = dict(attrs)
        classes = props.get("class", "").split()
        self.classes.update(classes)
        if tag == "link" and (props.get("rel") == "stylesheet" or
                              (props.get("as") == "style" and "stylesheet" in props.get("onload", ""))):
            url = urlsplit(props["href"])
            if not url.netloc:
                self.styles.add(url.path.lstrip("/"))
        if tag == "p":
            self.in_paragraph = True
        if tag == "a" and self.in_paragraph and "text-link" in classes:
            self.inline_link = True

    def handle_endtag(self, tag):
        if tag == "p":
            self.in_paragraph = False


@lru_cache(None)
def stylesheet(path):
    return (ROOT / path).read_text(encoding="utf-8")


def check(path):
    page = Layout()
    page.feed(path.read_text(encoding="utf-8"))
    css = ""
    for name in sorted(page.styles):
        if not (ROOT / name).is_file():
            yield f"missing stylesheet {name}"
        else:
            css += stylesheet(name)
    # Check the rules actually linked from the page, including minified builds.
    selectors = set(re.findall(r"\.([a-zA-Z][\w-]*)", css))
    for name in sorted(page.classes - selectors):
        if name.endswith(("-grid", "-console")) or name in {
                "hqcp-ladder", "hqcp-level", "production-stage", "proof-method-ghost"}:
            yield f"no styles for .{name}"
    if page.inline_link and not re.search(
            r"p\s*>\s*\.text-link\s*\{[^}]*position:\s*static\b", css):
        yield "paragraph links need inline positioning"


if __name__ == "__main__":
    files = sorted(ROOT.rglob("index.html"))
    errors = [f"{p.relative_to(ROOT)}: {e}" for p in files for e in check(p)]
    print(f"Layout checks on {len(files)} pages, {len(errors)} errors")
    for error in errors:
        print(error)
    sys.exit(bool(errors))
