#!/usr/bin/env python3
"""Actual roster+signature render at matched fixed-clock landmarks.
Side/front views preserve ground line; iso game camera tests readability."""
from pathlib import Path
from urllib.parse import quote
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
import base64,os,sys,threading
root=Path(sys.argv[1]).resolve().relative_to(Path.cwd().resolve()).as_posix();out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
names=sys.argv[3:] or ['ray-sweep','ray-fold','rook-nod']
fixture=Path(__file__).with_name('visual-enemy-audit.html').resolve().relative_to(Path.cwd().resolve()).as_posix()
class QuietHandler(SimpleHTTPRequestHandler):
 def log_message(self,format,*a):pass
server=ThreadingHTTPServer(("127.0.0.1",0),QuietHandler);threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("IRON_AUDIT_CHROME"),args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 page=browser.new_page(viewport={"width":390,"height":844})
 page.goto(f"http://127.0.0.1:{server.server_address[1]}/{quote(fixture)}?root={quote(root)}")
 page.wait_for_function("window.audit",timeout=120000)
 moves={x['action']:x for x in page.evaluate("window.audit.moves")}
 for name in names:
  m=moves[name];w,a,r=m['windup'],m['active'],m['recovery']
  stages=[0,.85*w,w+.333*a,w+.642*a,w+a,w+a+.5*r,m['duration']]
  for angle in ['front','game']:
   page.evaluate("window.audit.reset()")
   for i,t in enumerate(stages):
    v=page.evaluate("([n,t,a])=>window.audit.render(n,t,a,false)",[name,t,angle])
    (out/f"{name}-{angle}-{i}.png").write_bytes(base64.b64decode(v['img'].split(',',1)[1]))
  print(name,flush=True)
 browser.close()
