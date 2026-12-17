import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
ASSETS.mkdir(exist_ok=True)

HTML = """<!doctype html><html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@700&display=swap" rel="stylesheet">
<style>
  html,body{margin:0;padding:0;background:transparent;}
  svg{display:block}
</style></head><body>
<svg id="ic" xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.55" y2="1">
      <stop offset="0" stop-color="#152541"/>
      <stop offset="0.55" stop-color="#0a1526"/>
      <stop offset="1" stop-color="#060b15"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="16%" r="72%">
      <stop offset="0" stop-color="#c8a24a" stop-opacity="0.34"/>
      <stop offset="1" stop-color="#c8a24a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="0.9" y2="1">
      <stop offset="0" stop-color="#f6e8bf"/>
      <stop offset="0.5" stop-color="#c8a24a"/>
      <stop offset="1" stop-color="#e7cd8f"/>
    </linearGradient>
  </defs>
  <rect id="plate" width="512" height="512" rx="112" fill="url(#bg)"/>
  <rect id="plate2" width="512" height="512" fill="url(#glow)"/>
  <circle cx="256" cy="256" r="171" fill="none" stroke="url(#gold)" stroke-width="5.5" stroke-opacity="0.9"/>
  <circle cx="256" cy="256" r="152" fill="none" stroke="url(#gold)" stroke-width="1.6" stroke-opacity="0.45"/>
  <text x="256" y="322" text-anchor="middle" font-family="'Gowun Batang','Noto Serif CJK KR',serif"
        font-weight="700" font-size="188" fill="url(#gold)">이</text>
  <path d="M256 92 l7 15 15 7 -15 7 -7 15 -7 -15 -15 -7 15 -7 z" fill="url(#gold)" opacity="0.9"/>
</svg>
</body></html>"""

def shoot(page, path, size, maskable):
    page.set_viewport_size({"width": size, "height": size})
    page.evaluate(
        """(maskable) => {
            const svg = document.getElementById('ic');
            svg.setAttribute('width', 512);
            svg.setAttribute('height', 512);
            const plate = document.getElementById('plate');
            const plate2 = document.getElementById('plate2');
            if (maskable) {
              plate.setAttribute('rx', 0);
            } else {
              plate.setAttribute('rx', 112);
            }
            plate2.setAttribute('rx', maskable ? 0 : 112);
        }""",
        maskable,
    )
    page.wait_for_timeout(350)
    page.screenshot(path=str(path), omit_background=True, clip={"x": 0, "y": 0, "width": 512, "height": 512})

def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(viewport={"width": 512, "height": 512}, device_scale_factor=1)
        page.set_content(HTML, wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(1200)
        shoot(page, ASSETS / "icon-512.png", 512, False)
        shoot(page, ASSETS / "icon-maskable-512.png", 512, True)
        shoot(page, ASSETS / "icon-192.png", 192, False)
        shoot(page, ASSETS / "apple-touch-icon.png", 180, True)
        b.close()
    print("icons done")

if __name__ == "__main__":
    main()
