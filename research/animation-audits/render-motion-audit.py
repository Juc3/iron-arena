#!/usr/bin/env python3
"""Render actual project meshes in a local, deterministic Three.js pose harness.
Run from checkout parent containing baseline/candidate and this research folder.
This studio fixture omits gameplay lighting/effects and cannot certify iPhone FPS.
"""
from pathlib import Path
import base64,io,json,sys,threading,os
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import numpy as np
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
root=sys.argv[1] if len(sys.argv)>1 else "."
root=Path(root).resolve().relative_to(Path.cwd().resolve()).as_posix()
from urllib.parse import quote
fixture=Path(__file__).with_name("visual-audit.html").resolve().relative_to(Path.cwd().resolve()).as_posix()
out=Path(sys.argv[2] if len(sys.argv)>2 else "motion-audit-output");out.mkdir(parents=True,exist_ok=True)
class QuietHandler(SimpleHTTPRequestHandler):
 def log_message(self,format,*a):pass
server=ThreadingHTTPServer(("127.0.0.1",0),QuietHandler)
port=server.server_address[1]
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("IRON_AUDIT_CHROME"),args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 page=browser.new_page(viewport={"width":300,"height":300})
 page.on("pageerror",lambda msg: print('PAGE ERROR',msg,file=sys.stderr))
 page.goto(f"http://127.0.0.1:{port}/{quote(fixture)}?root={quote(root)}")
 page.wait_for_function("window.audit",timeout=120000)
 moves=page.evaluate("window.audit.moves")
 print("renderer revision:",page.evaluate("window.audit.three"),flush=True)
 results=[]
 for m in moves:
  name=m["action"];w,a,r=m["windup"],m["active"],m["recovery"]
  center=(m.get("contactFrom",.4)+m.get("contactTo",.8))/2
  phases=[("ready",0),("windup",.6*w),("load",w),("contact",w+a*center),("follow",w+a),("settle",w+a+.45*r),("rest",w+a+r)]
  row={"action":name,"views":{}}
  for angle in ("iso","side"):
   page.evaluate("window.audit.reset()")
   masks=[]
   contactSheet=Image.new("RGB",(len(phases)*300,326),"#1c252d")
   dr=ImageDraw.Draw(contactSheet)
   for i,(label,t) in enumerate(phases):
    v=page.evaluate("([n,t,a])=>window.audit.render(n,t,a,false)",[name,t,angle])
    im=Image.open(io.BytesIO(base64.b64decode(v["img"].split(",",1)[1]))).convert("RGB")
    contactSheet.paste(im,(i*300,0));dr.text((i*300+5,304),f"{label} {t:.3f}s",fill="white")
    v=page.evaluate("([n,t,a])=>window.audit.render(n,t,a,true)",[name,t,angle])
    ma=np.array(Image.open(io.BytesIO(base64.b64decode(v["img"].split(",",1)[1]))).convert("RGB"))[:,:,0]>128
    masks.append(ma)
    if not np.any(ma):raise RuntimeError("Empty mask")
   contactSheet.save(out/f"{name}-{angle}.png")
   np.savez_compressed(out/f"{name}-{angle}-masks.npz",masks=np.array(masks))
   row["views"][angle]={"areas":[int(x.sum()) for x in masks],"sequenceIoU":[float(np.logical_and(masks[i],masks[i+1]).sum()/np.logical_or(masks[i],masks[i+1]).sum()) for i in range(len(masks)-1)],"renderInfo":v["info"]}
  results.append(row)
  print(name,"done",flush=True)
 (out/"results.json").write_text(json.dumps(results,indent=2))
 browser.close()
