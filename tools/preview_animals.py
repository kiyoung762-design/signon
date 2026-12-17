import pathlib
from playwright.sync_api import sync_playwright
OUT = pathlib.Path('/workspace/tmp/animals'); OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1000, "height": 520}, device_scale_factor=2)
    pg.goto("file:///workspace/signon/index.html", wait_until="networkidle"); pg.wait_for_timeout(900)
    pg.evaluate("""()=>{
      document.body.innerHTML='';
      document.body.style.background='#fbf8f1';
      const wrap=document.createElement('div');
      wrap.style.cssText='display:flex;flex-wrap:wrap;gap:6px;padding:8px';
      document.body.appendChild(wrap);
      Stamp.ANIMALS.forEach(a=>{
        const d=document.createElement('div');
        d.style.cssText='width:230px;text-align:center;font:12px sans-serif';
        const c=document.createElement('canvas'); c.width=460;c.height=460; c.style.width='230px'; c.style.height='230px';
        const x=c.getContext('2d'); x.fillStyle='#fffdf8'; x.fillRect(0,0,460,460);
        x.strokeStyle='#c9c2b2'; x.strokeRect(0.5,0.5,459,459);
        Stamp.animal(x, a.id, 230, 240, 340, '#b3271f');
        d.appendChild(c); d.appendChild(document.createTextNode(a.name));
        wrap.appendChild(d);
      });
    }""")
    pg.wait_for_timeout(600)
    pg.screenshot(path=str(OUT / "sheet.png"), full_page=True)
    b.close()
print("ok")
