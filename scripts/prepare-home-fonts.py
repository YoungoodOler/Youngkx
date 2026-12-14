"""Run after a Next export with fonttools and brotli installed, then rebuild."""
from fontTools import subset
from fontTools.ttLib import TTFont
from pathlib import Path
from runpy import run_path

reading = run_path(str(Path(__file__).with_name("prepare-reading-fonts.py")))
Copy, EXPORT, DEST = (reading[key] for key in ("Copy", "EXPORT", "DEST"))

home = Copy()
home.feed((EXPORT / "index.html").read_text("utf-8"))
chars = home.chars | set(map(chr, range(32, 127))) | set("搜索文章暂无结果加载失败重试关闭")
for weight in (400, 600, 700):
    with TTFont(DEST / f"youngkx-sans-{weight}.woff2", recalcTimestamp=False) as font:
        options = subset.Options()
        options.name_IDs = ["*"]
        tool = subset.Subsetter(options=options)
        tool.populate(text="".join(sorted(chars)))
        tool.subset(font)
        font.save(DEST / f"youngkx-home-{weight}.woff2")

