#!/usr/bin/env python3
"""Assemble src/ + assets/ into one self-contained, offline-playable index.html"""
import base64, html, pathlib

r = pathlib.Path(__file__).parent


def b64(path, mime):
    return f"data:{mime};base64," + base64.b64encode((r / path).read_bytes()).decode()


css = (r / "src/style.css").read_text()
for placeholder, path in (
    ("__PIXEL_FONT__", "assets/pixelify-sans.ttf"),
    ("__THAI_FONT_REGULAR__", "assets/chakra-petch-regular.ttf"),
    ("__THAI_FONT_BOLD__", "assets/chakra-petch-bold.ttf"),
):
    css = css.replace(placeholder, b64(path, "font/ttf"))

t = (r / "src/index.template.html").read_text()
t = t.replace("/*__CSS__*/", css).replace("/*__JS__*/", (r / "src/game.js").read_text())
t = t.replace("__SPR__", (r / "assets/sprites.json").read_text())
t = t.replace("__MAPL__", b64("assets/map.png", "image/png"))
t = t.replace("__MASK__", b64("assets/walk_mask_1364x768.png", "image/png"))
t = t.replace("__NAV__", b64("assets/navigation_icons.png", "image/png"))
licenses = "\n\n".join(
    (r / path).read_text()
    for path in ("assets/OFL-Pixelify-Sans.txt", "assets/OFL-Chakra-Petch.txt")
)
t = t.replace("__FONT_LICENSE__", html.escape(licenses))
(r / "index.html").write_text(t)
print("built index.html", len(t) // 1000, "KB")
