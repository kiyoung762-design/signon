import pathlib, json, time
from playwright.sync_api import sync_playwright

OUT = pathlib.Path('/workspace/downloads/signon'); OUT.mkdir(parents=True, exist_ok=True)
URL = "https://kiyoung762-design.github.io/signon/"
errors = []

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, accept_downloads=True)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    pg.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)
    r = pg.goto(URL, wait_until="networkidle")
    print("status", r.status, r.url)
    pg.evaluate("document.fonts.ready")
    pg.wait_for_timeout(2200)

    info = pg.evaluate("""()=>({
      title: document.title,
      sw: !!navigator.serviceWorker,
      swReg: navigator.serviceWorker ? navigator.serviceWorker.controller !== null : false,
      fonts: document.fonts.status,
      sigCards: document.querySelectorAll('#sigGrid .style-card canvas').length,
      symCards: document.querySelectorAll('#symGrid .style-card canvas').length,
      stampCards: document.querySelectorAll('#stGrid .style-card canvas').length,
      manifest: document.querySelector('link[rel=manifest]').getAttribute('href')
    })""")
    print(json.dumps(info, ensure_ascii=False))

    # 1) 싸인 화면
    pg.screenshot(path=str(OUT / "01-싸인-추천.png"))
    pg.evaluate("window.scrollTo(0, 520)")
    pg.wait_for_timeout(500)
    pg.screenshot(path=str(OUT / "02-싸인-8종.png"))

    # 2) 연습 화면 (가이드 위에 몇 획)
    pg.evaluate("window.scrollTo(0,0)")
    pg.wait_for_timeout(300)
    pg.click("#practiceBtn")
    pg.wait_for_timeout(900)
    box = pg.query_selector("#pad").bounding_box()
    cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    pg.mouse.move(cx - 120, cy + 10)
    pg.mouse.down()
    for k in range(30):
        pg.mouse.move(cx - 120 + k * 8, cy + 10 + (18 if k % 3 == 0 else -10 if k % 3 == 1 else 2))
    pg.mouse.up()
    pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / "03-따라그리기-연습.png"))
    pg.click("#prClose")
    pg.wait_for_timeout(400)

    # 3) 심볼
    pg.click('.tab[data-tab="symbol"]')
    pg.wait_for_timeout(1000)
    pg.evaluate("document.querySelector('#panel-symbol .preview-card').scrollIntoView({block:'center'})")
    pg.wait_for_timeout(500)
    pg.screenshot(path=str(OUT / "04-심볼-로고.png"))
    pg.evaluate("window.scrollTo(0, 640)")
    pg.wait_for_timeout(500)
    pg.screenshot(path=str(OUT / "05-심볼-8종.png"))

    # 4) 도장
    pg.click('.tab[data-tab="stamp"]')
    pg.evaluate("window.scrollTo(0,0)")
    pg.wait_for_timeout(1200)
    pg.evaluate("document.querySelector('#panel-stamp .preview-card').scrollIntoView({block:'center'})")
    pg.wait_for_timeout(600)
    pg.screenshot(path=str(OUT / "06-전자도장.png"))
    pg.evaluate("document.querySelector('#stGrid').scrollIntoView({block:'center'})")
    pg.wait_for_timeout(800)
    pg.screenshot(path=str(OUT / "07-도장-8종.png"))

    # 5) 보관함(저장 후)
    pg.click('#stSave')
    pg.wait_for_timeout(600)
    pg.click('.tab[data-tab="lib"]')
    pg.wait_for_timeout(700)
    pg.screenshot(path=str(OUT / "08-보관함.png"))

    # 6) 다운로드 동작 (도장 PNG)
    pg.click('.tab[data-tab="stamp"]')
    pg.wait_for_timeout(900)
    with pg.expect_download() as dl:
        pg.click("#stPng")
    path = dl.value.path()
    print("download ok:", dl.value.suggested_filename, pathlib.Path(path).stat().st_size if path else "n/a")

    print("ERRORS", json.dumps(errors[:8], ensure_ascii=False), len(errors))
    b.close()
