import pathlib, sys, json
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/shot")
OUT.mkdir(parents=True, exist_ok=True)
URL = "file://" + str(ROOT / "index.html")

errors = []

def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.goto(URL, wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(1500)

        info = page.evaluate("""() => {
            const c = document.querySelector('#sigMain');
            return {
              fonts: document.fonts.status,
              loadedFam: ['Great Vibes','Nanum Myeongjo','Cinzel','Gowun Batang'].map(f => document.fonts.check(`100px \"${f}\"`, '김기영 A')),
              sigCanvas: c ? [c.width, c.height, c.getBoundingClientRect().width, c.getBoundingClientRect().height] : null,
              cards: document.querySelectorAll('#sigGrid .style-card').length,
              symCards: document.querySelectorAll('#symGrid .style-card').length,
              stampCards: document.querySelectorAll('#stGrid .style-card').length,
              innerW: document.documentElement.clientWidth
            };
        }""")
        print(json.dumps(info, ensure_ascii=False, indent=1))

        page.screenshot(path=str(OUT / "sign-top.png"))
        page.screenshot(path=str(OUT / "sign-full.png"), full_page=True)

        for tab in ["symbol", "stamp", "lib"]:
            page.click(f'.tab[data-tab="{tab}"]')
            page.wait_for_timeout(900)
            page.screenshot(path=str(OUT / f"{tab}-top.png"))
            page.screenshot(path=str(OUT / f"{tab}-full.png"), full_page=True)

        # 연습 화면
        page.click('.tab[data-tab="sign"]')
        page.wait_for_timeout(500)
        page.click("#practiceBtn")
        page.wait_for_timeout(700)
        page.screenshot(path=str(OUT / "practice.png"))

        print("ERRORS:", json.dumps(errors, ensure_ascii=False))
        b.close()

main()
