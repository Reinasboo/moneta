"""Export the bundled Manrope font as paths for portable brand artwork.

Run with FontTools available. Generated assets do not need FontTools at runtime.
"""
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
temporary_tools = root / ".brand-tools"
if temporary_tools.is_dir():
    sys.path.insert(0, str(temporary_tools))

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen

font_path = root / "public/fonts/manrope-variable.ttf"
result = {}
characters = set(chr(i) for i in range(32, 127)) | set("’·—©")

for weight in (450, 550, 650):
    font = instantiateVariableFont(TTFont(font_path), {"wght": weight})
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    data = {}
    for character in characters:
        glyph_name = cmap.get(ord(character))
        if not glyph_name:
            continue
        pen = SVGPathPen(glyphs)
        glyphs[glyph_name].draw(pen)
        data[character] = {"path": pen.getCommands(), "advance": glyphs[glyph_name].width}
    result[str(weight)] = {"units": font["head"].unitsPerEm, "glyphs": data}

destination = root / "scripts/brand-type-outlines.json"
destination.write_text(json.dumps(result, separators=(",", ":")), encoding="utf-8")
print(f"Outlined Manrope at three weights: {destination.name}")
