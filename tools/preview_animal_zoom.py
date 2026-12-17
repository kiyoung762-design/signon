import pathlib, sys, time
from playwright.sync_api import sync_playwright
OUT = pathlib.Path('/workspace/tmp/animals'); OUT.mkdir(parents=True, exist_ok=True)
ids = sys.argv[1:] or ['eagle', 'dragon', 'tiger', 'owl']
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1100, "height": 320}, device_scale_factor=2)
    pg.goto("file:///workspace/signon/index.html", wait_until="networkidle"); pg.wait_for_timeout(900)
    pg.evaluate("""(ids)=>{
      document.body.innerHTML=''; document.body.style.background='#fbf8f1';
      const wrap=document.createElement('div');
      wrap.style.cssText='display:flex;gap:8px;padding:10px';
      document.body.appendChild(wrap);
      ids.forEach(id=>{
        const c=document.createElement('canvas'); c.width=520;c.height=520; c.style.width='260px'; c.style.height='260px';
        const x=c.getContext('2d'); x.fillStyle='#fffdf8'; x.fillRect(0,0,520,520);
        x.strokeStyle='#ddd6c6'; x.strokeRect(0.5,0.5,519,519);
        Stamp.animal(x, id, 260, 265, 420, '#b3271f');
        wrap.appendChild(c);
      });
    }""", ids)
    pg.wait_for_timeout(500)
    name = "zoom-%d.png" % int(time.time()*1000)
    pg.screenshot(path=str(OUT / name), full_page=True)
    print(OUT / name)
    b.close()
print("ok")
