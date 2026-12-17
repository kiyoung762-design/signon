import pathlib, json, re
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path('/workspace/signon')
DL = pathlib.Path('/workspace/tmp/dl'); DL.mkdir(parents=True, exist_ok=True)
errors, logs = [], []

def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width":390,"height":844}, device_scale_factor=1,
                            is_mobile=True, has_touch=True, accept_downloads=True)
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        pg.on("console", lambda m: errors.append("console." + m.type + ": " + m.text) if m.type == "error" else None)
        pg.goto("file://" + str(ROOT/"index.html"), wait_until="networkidle")
        pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(1200)

        def ink_ratio(sel):
            return pg.evaluate("""(sel)=>{const c=document.querySelector(sel); const x=c.getContext('2d');
              const d=x.getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=4) if(d[i]>20) n++;
              return n/(c.width*c.height);}""", sel)

        # 1) 싸인 스타일 전환
        for i in range(8):
            pg.click(f'#sigGrid .style-card:nth-child({i+1})')
            pg.wait_for_timeout(120)
        logs.append(("sig main ink", round(ink_ratio("#sigMain"), 3)))

        # 2) 이름 변경
        pg.fill("#sigName", "이서준")
        pg.wait_for_timeout(250)
        logs.append(("cards after name change", pg.eval_on_selector_all("#sigGrid .style-card canvas", "els=>els.length")))

        # 3) 투명 PNG 다운로드
        with pg.expect_download() as dl:
            pg.click("#sigPngTrans")
        d = dl.value; d.save_as(DL / "sig.png")
        logs.append(("sig png bytes", (DL/"sig.png").stat().st_size))

        # 4) 흰 배경
        with pg.expect_download() as dl2:
            pg.click("#sigPngWhite")
        dl2.value.save_as(DL/"sig-white.png")
        logs.append(("sig white bytes", (DL/"sig-white.png").stat().st_size))

        # 5) 연습: 그리기 + 저장
        pg.click("#practiceBtn"); pg.wait_for_timeout(600)
        box = pg.query_selector("#pad").bounding_box()
        pg.mouse.move(box["x"]+60, box["y"]+box["height"]/2)
        pg.mouse.down()
        for k in range(1, 26):
            pg.mouse.move(box["x"]+60+k*9, box["y"]+box["height"]/2 + (12 if k%2 else -12))
        pg.mouse.up()
        pg.click("#prSave"); pg.wait_for_timeout(400)
        logs.append(("lib count after practice", pg.inner_text("#libCount")))

        # 6) 심볼
        pg.click('.tab[data-tab="symbol"]'); pg.wait_for_timeout(600)
        pg.fill("#symMono", "KE"); pg.fill("#symName", "케이에너지"); pg.fill("#symSub", "SOLAR & HVAC")
        pg.wait_for_timeout(500)
        pg.click('#symColors .swatch:nth-child(3)')
        pg.click('#symIcons .chip:nth-child(3)')
        pg.wait_for_timeout(500)
        with pg.expect_download() as dl3:
            pg.click("#symPng")
        dl3.value.save_as(DL/"sym.png")
        with pg.expect_download() as dl4:
            pg.click("#symSvg")
        dl4.value.save_as(DL/"sym.svg")
        logs.append(("sym png", (DL/"sym.png").stat().st_size, "svg", (DL/"sym.svg").stat().st_size))
        logs.append(("sym svg head", (DL/"sym.svg").read_text()[:180].replace("\n"," ")))

        # 가로형
        pg.click('#symShapeSeg button[data-v="wide"]'); pg.wait_for_timeout(600)
        with pg.expect_download() as dl5:
            pg.click("#symPng")
        dl5.value.save_as(DL/"sym-wide.png")
        logs.append(("sym wide png", (DL/"sym-wide.png").stat().st_size))
        pg.click("#symSave"); pg.wait_for_timeout(300)

        # 7) 도장
        pg.click('.tab[data-tab="stamp"]'); pg.wait_for_timeout(700)
        pg.click('#stGrid .style-card:nth-child(4)'); pg.wait_for_timeout(700)
        pg.click('#stColors .swatch:nth-child(2)'); pg.wait_for_timeout(500)
        pg.click('#stAnimals .chip:nth-child(4)'); pg.wait_for_timeout(600)
        with pg.expect_download() as dl6:
            pg.click("#stPng")
        dl6.value.save_as(DL/"stamp.png")
        logs.append(("stamp png", (DL/"stamp.png").stat().st_size))
        logs.append(("stamp main ink", round(ink_ratio("#stMain"), 3)))
        pg.click("#stSave"); pg.wait_for_timeout(300)

        # 8) 보관함
        pg.click('.tab[data-tab="lib"]'); pg.wait_for_timeout(500)
        logs.append(("lib count", pg.inner_text("#libCount")))
        pg.click('.lib-card:first-child'); pg.wait_for_timeout(700)
        with pg.expect_download() as dl7:
            pg.click("#dtPng")
        dl7.value.save_as(DL/"detail.png")
        logs.append(("detail png", (DL/"detail.png").stat().st_size))
        pg.click("#dtClose"); pg.wait_for_timeout(300)

        # 9) 비교
        pg.click("#libCompare"); pg.wait_for_timeout(200)
        pg.click('.lib-card:nth-child(1)'); pg.wait_for_timeout(150)
        pg.click('.lib-card:nth-child(2)'); pg.wait_for_timeout(600)
        logs.append(("compare visible", pg.is_visible("#compareModal.is-on")))
        pg.screenshot(path=str(DL/"compare.png"))

        # 10) 새로고침 후 보관함 유지
        pg.reload(wait_until="networkidle"); pg.wait_for_timeout(900)
        logs.append(("lib after reload", pg.inner_text("#libCount")))

        print(json.dumps({"logs": logs, "errors": errors[:10], "error_count": len(errors)}, ensure_ascii=False, indent=1))
        b.close()

main()
