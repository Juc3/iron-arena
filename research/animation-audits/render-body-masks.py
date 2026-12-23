#!/usr/bin/env python3
"""Body-only silhouette analysis at matched actual gameplay camera and side view,
excluding visible held props to isolate limb and chassis movement. Use separately
from full-assembly mask fixture. Software WebGL, not physical iPhone."""
from pathlib import Path
from urllib.parse import quote
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
import base64,io,json,os,sys,threading,itertools
import numpy as np
from PIL import Image
root=Path(sys.argv[1]).resolve().relative_to(Path.cwd().resolve()).as_posix()
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
fixture=Path(__file__).with_name('visual-audit.html').resolve().relative_to(Path.cwd().resolve()).as_posix()
class QuietHandler(SimpleHTTPRequestHandler):
 def log_message(self,format,*a):pass
server=ThreadingHTTPServer(("127.0.0.1",0),QuietHandler);threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("IRON_AUDIT_CHROME"),args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 page=browser.new_page(viewport={"width":390,"height":844})
 page.goto(f"http://127.0.0.1:{server.server_address[1]}/{quote(fixture)}?root={quote(root)}")
 page.wait_for_function("window.audit",timeout=120000)
 moves=page.evaluate("window.audit.moves")
 for m in moves:
  name=m["action"];w,a,r=m["windup"],m["active"],m["recovery"]
  center=(m.get("contactFrom",.4)+m.get("contactTo",.8))/2
  phases=[.6*w,w,w+a*center,w+a,w+a+.45*r]
  for angle in ('game','side'):
   page.evaluate("window.audit.reset()")
   masks=[]
   for t in phases:
    v=page.evaluate("([n,t,a])=>window.audit.render(n,t,a,'body')",[name,t,angle])
    mask=np.array(Image.open(io.BytesIO(base64.b64decode(v["img"].split(",",1)[1]))).convert("RGB"))[:,:,0]>128
    assert mask.any()
    masks.append(mask)
   np.savez_compressed(out/f"{name}-{angle}-masks.npz",masks=np.array(masks))
  print(name,flush=True)
 browser.close()
