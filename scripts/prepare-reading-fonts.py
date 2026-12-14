"""Optional refresh after a Next export: pip install fonttools brotli
then python scripts/prepare-reading-fonts.py. Normal builds use the checked-in
WOFF2s. The original variable fonts remain available for all other glyphs.
"""

from html.parser import HTMLParser
from pathlib import Path
import re

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
EXPORT = ROOT / "out"
DEST = ROOT / "public/fonts"


class Copy(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hidden = False
        self.chars = set()
        self.titles = set()
        self.heading = False

    def handle_starttag(self, tag, attrs):
        if tag in ("h1", "h2", "h3", "h4", "button"):
            self.heading = True
        if tag in ("style", "script"):
            self.hidden = True

    def handle_endtag(self, tag):
        if tag in ("h1", "h2", "h3", "h4", "button"):
            self.heading = False
        if tag in ("style", "script"):
            self.hidden = False

    def handle_data(self, data):
        if not self.hidden:
            self.chars.update(data)
            if self.heading:
                self.titles.update(data)


def characters():
    body = set()
    titles = set("目录登录留言评论浏览文章")
    for page in EXPORT.rglob("*.html"):
        copy = Copy()
        copy.feed(page.read_text("utf-8"))
        body.update(copy.chars)
        titles.update(copy.titles)
    if not body:
        raise RuntimeError("Run the Next.js export first.")
    # Keep math, icons and other scripts in their own font families.
    chars = set(range(32, 127))
    chars.update(map(ord, "，。？！：；、·《》「」【】“”‘’（）—…～＋－％／"))
    return [chars | {ord(c) for c in text if "\u3400" <= c <= "\u9fff"} for text in (body, titles)]


def make_face(kind, weight, glyphs, metrics, original):
    family = f"Youngkx {kind} SC"
    style = {400: "Regular", 500: "Medium", 600: "SemiBold", 650: "DemiBold", 700: "Bold"}[weight]
    full_name = f"{family} {style}"
    path = DEST / f"youngkx-{kind.lower()}-{weight}.woff2"
    fb = FontBuilder(original["head"].unitsPerEm, isTTF=True)
    order = sorted(glyphs)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({int(n[3:], 16): n for n in order if n != ".notdef"})
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(**{k: getattr(original["hhea"], k) for k in ("ascent", "descent", "lineGap")})
    fb.setupNameTable({
        "familyName": family, "styleName": style, "fullName": full_name,
        "psName": family.replace(" ", "") + "-" + style,
        "version": "Version 1.000", "uniqueFontIdentifier": f"1.000;{full_name}",
        "copyright": original["name"].getDebugName(0),
        "description": f"Static subset of Noto {kind} SC for Youngkx.",
        "licenseDescription": (DEST / f"noto-{kind.lower()}-sc-OFL.txt").read_text("utf-8"),
        "licenseInfoURL": "https://openfontlicense.org",
    })
    keys = ("sTypoAscender", "sTypoDescender", "sTypoLineGap", "usWinAscent",
            "usWinDescent", "sxHeight", "sCapHeight")
    fb.setupOS2(usWeightClass=weight, **{k: getattr(original["OS/2"], k) for k in keys})
    fb.setupPost()
    fb.setupMaxp()
    fb.font.flavor = "woff2"
    fb.font.recalcTimestamp = False
    fb.font["head"].created = fb.font["head"].modified = original["head"].modified
    fb.save(path)
    print(path.name, len(order) - 1, "characters,", path.stat().st_size, "bytes")


def generate(kind, weights, css, chars):
    paths = re.findall(
        rf"""@font-face\s*\{{[^}}]*font-family:\s*["']?Noto {kind} SC["']?;[^}}]*?url\(["']?/(_next/static/media/[^'")]+\.woff2)""",
        css,
    )
    if not paths:
        raise ValueError(f"Noto {kind} SC missing from exported CSS")
    glyphs = {w: {".notdef": TTGlyphPen(None).glyph()} for w in weights}
    metrics = {w: {".notdef": (1000, 0)} for w in weights}
    remaining = chars.copy()
    for path in sorted(set(paths)):
        with TTFont(EXPORT / path, lazy=True) as font:
            cmap = font.getBestCmap()
            found = remaining.intersection(cmap)
            if not found:
                continue
            for weight in weights:
                source = font.getGlyphSet(location={"wght": weight})
                for cp in sorted(found):
                    name = f"uni{cp:04X}"
                    outline = source[cmap[cp]]
                    drawing = DecomposingRecordingPen(source)
                    outline.draw(drawing)
                    pen = TTGlyphPen(None)
                    drawing.replay(pen)
                    glyph = pen.glyph()
                    glyph.recalcBounds(None)
                    glyphs[weight][name] = glyph
                    metrics[weight][name] = (round(outline.width), getattr(glyph, "xMin", 0))
            remaining.difference_update(found)
    if remaining:
        print("Outside the source character set:", "".join(map(chr, sorted(remaining))))
    with TTFont(EXPORT / paths[0], lazy=True) as original:
        for weight in weights:
            make_face(kind, weight, glyphs[weight], metrics[weight], original)


if __name__ == "__main__":
    styles = "\n".join(f.read_text("utf-8") for f in (EXPORT / "_next/static/css").glob("*.css"))
    copy_chars, headings = characters()
    generate("Sans", [400, 500, 600, 700], styles, copy_chars)
    generate("Serif", [400, 500, 650], styles, headings)
