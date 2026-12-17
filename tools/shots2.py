import pathlib, sys, json, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path('/workspace/signon')
OUT = pathlib.Path('/workspace/tmp/shots-%d' % int(time.time()*1000)); OUT.mkdir(parents=True, exist_ok=True)
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg=ctx.new_page()
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto("file://"+str(ROOT/"index.html"), wait_until="networkidle")
    pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(1400)
    for name, sel in [("siggrid","#sigGrid"),("sigmain",".sig-paper")]:
        el=pg.query_selector(sel); el.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
        (OUT/f"{name}.png").write_bytes(el.screenshot())
    for tab in ["symbol","stamp","lib"]:
        pg.click(f'.tab[data-tab="{tab}"]'); pg.wait_for_timeout(900)
        for name, sel in [("symgrid","#symGrid"),("symmain",".sym-paper"),("stgrid","#stGrid"),("stmain","#stPaper")]:
            el=pg.query_selector(sel)
            if el and el.is_visible():
                el.scroll_into_view_if_needed(); pg.wait_for_timeout(350)
                (OUT/f"{tab}-{name}.png").write_bytes(el.screenshot())
        pg.screenshot(path=str(OUT/f"{tab}-page.png"))
    print("OUT", OUT)
    print("ERR", json.dumps(errors[:5]))
    b.close()
