"""화면에 쓰는 글자만 담은 글꼴을 만든다. 문구를 고쳤으면 다시 돌린다.

    python frontend/scripts/subset-font.py           # app/fonts/lumos-sans.woff2 를 새로 만든다
    python frontend/scripts/subset-font.py --check   # 빠진 글자가 있는지만 본다

원본은 앱이 쓰는 Pretendard(OFL 1.1)다. 라이선스에 따라 줄인 글꼴은 다른 이름(Lumos Sans)으로 싣는다.
필요한 것: pip install fonttools brotli
"""
import re
import sys
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

WEB = Path(__file__).resolve().parents[1]
SOURCE = WEB.parent / "mobile/assets/fonts/PretendardVariable.ttf"
OUT = WEB / "app/fonts/lumos-sans.woff2"
sys.stdout.reconfigure(encoding="utf-8")


def used() -> set[str]:
    chars = {chr(c) for c in range(0x20, 0x7F)} | set("‘’“”…–—−×·%°")
    for folder in ("app", "components", "lib"):
        for path in (WEB / folder).rglob("*"):
            if path.suffix in (".ts", ".tsx", ".json", ".css"):
                text = path.read_text(encoding="utf-8")
                text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
                text = re.sub(r"(?<![:\"'])//.*", "", text)
                chars |= set(text)
    return {c for c in chars if c.isprintable()}


source = TTFont(SOURCE)
want = {c for c in used() if ord(c) in source.getBestCmap()}
if "--check" in sys.argv:
    have = {chr(c) for c in TTFont(OUT).getBestCmap()}
    missing = sorted(want - have)
    print(f"글자 {len(want)}개 가운데 빠진 것 {len(missing)}개", "".join(missing))
    sys.exit(1 if missing else 0)

font = instantiateVariableFont(source, {"wght": (300, 700)})
options = Options()
options.layout_features = ["kern", "calt", "ccmp", "locl", "liga", "mark", "mkmk", "tnum"]
options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
options.flavor = "woff2"
subset = Subsetter(options)
subset.populate(text="".join(want))
subset.subset(font)
for record in list(font["name"].names):
    if record.nameID in (1, 3, 4, 6):
        record.string = "LumosSans" if record.nameID == 6 else "Lumos Sans"
OUT.parent.mkdir(exist_ok=True)
font.flavor = "woff2"
font.save(OUT)
print(f"글자 {len(want)}개 · {OUT.stat().st_size // 1024} KB · {OUT}")
