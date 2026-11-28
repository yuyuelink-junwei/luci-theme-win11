#!/usr/bin/env python3
"""Regenerate preview.html from preview-template.html.

- Inlines htdocs/luci-static/win11/win11.css at /*__WIN11_CSS__*/
- The CSS default wallpaper (wallpaper-default.jpg, relative to the
  theme's css dir) cannot resolve from a standalone preview file,
  so it is embedded as a base64 data URI, both in the inlined CSS
  and in the JS placeholder __WALLPAPER_DEFAULT_DATA_URI__.

Run from the theme root:  python3 make-preview.py
The script itself is NOT part of the distributed zip.
"""
import base64
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))


def main():
    jpg_path = os.path.join(ROOT, "htdocs", "luci-static", "win11",
                            "wallpaper-default.jpg")
    with open(jpg_path, "rb") as f:
        data_uri = ("data:image/jpeg;base64," +
                    base64.b64encode(f.read()).decode("ascii"))

    css_path = os.path.join(ROOT, "htdocs", "luci-static", "win11",
                            "win11.css")
    with open(css_path, "r", encoding="utf-8") as f:
        css = f.read()
    if 'url("wallpaper-default.jpg")' not in css:
        sys.exit("win11.css does not reference wallpaper-default.jpg")
    css = css.replace('url("wallpaper-default.jpg")',
                      'url("%s")' % data_uri)

    tpl_path = os.path.join(ROOT, "preview-template.html")
    with open(tpl_path, "r", encoding="utf-8") as f:
        tpl = f.read()
    if "/*__WIN11_CSS__*/" not in tpl:
        sys.exit("preview-template.html has no /*__WIN11_CSS__*/ marker")
    if "__WALLPAPER_DEFAULT_DATA_URI__" not in tpl:
        sys.exit("preview-template.html has no __WALLPAPER_DEFAULT_DATA_URI__ marker")
    out = tpl.replace("/*__WIN11_CSS__*/", css)
    out = out.replace("__WALLPAPER_DEFAULT_DATA_URI__", data_uri)

    out_path = os.path.join(ROOT, "preview.html")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(out)
    print("wrote %s (%d bytes)" % (out_path, len(out.encode("utf-8"))))


if __name__ == "__main__":
    main()
