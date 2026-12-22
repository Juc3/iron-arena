#!/usr/bin/env python3
"""Native-duration matched, actual-mesh, project-camera playback fixture.
Produces lossless PNG frames and MP4 review clips at selected tempo. 
This is isolated visual QA; it does not use the complete playable scene.
"""
from pathlib import Path
from urllib.parse import quote
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
import base64,os,sys,threading,subprocess,math
base=Path(sys.argv[1]).resolve().relative_to(Path.cwd().resolve()).as_posix();dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
fps=int(sys.argv[3] if len(sys.argv)>3 else 24);tempo=float(sys.argv[4] if len(sys.argv)>4 else 1.15)
names=sys.argv[5:] or ['rivet-cleave','anvil-drop','survey-thrust','weavers-double','aegis-drop']
fixture=Path(__file__).with_name('visual-audit.html').resolve().relative_to(Path.cwd().resolve()).as_posix()
class QuietHandler(SimpleHTTPRequestHandler):
 def log_message(self,format,*a):pass
server=ThreadingHTTPServer(("127.0.0.1",0),QuietHandler);threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("IRON_AUDIT_CHROME"),args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 page=browser.new_page(viewport={"width":390,"height":844})
 page.goto(f"http://127.0.0.1:{server.server_address[1]}/{quote(fixture)}?root={quote(base)}")
 page.wait_for_function("window.audit",timeout=120000)
 moves={x["action"]:x for x in page.evaluate("window.audit.moves")}
 for name in names:
  duration=moves[name]["duration"]
  temp=dest/(name+"-frames");temp.mkdir(exist_ok=True)
  page.evaluate("window.audit.reset()")
  for i in range(math.ceil((duration/tempo+.25)*fps)+1):
   # Match presentation against fixed tick advancement rather than inventing
   # sub-tick phase changes. Hold first/last rest for visual readability.
   t=min(duration,math.floor(i/fps*tempo*60+1e-9)/60)
   r=page.evaluate("([n,t])=>window.audit.render(n,t,'game',false)",[name,t])
   (temp/f"{i:04d}.png").write_bytes(base64.b64decode(r["img"].split(",",1)[1]))
  subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate",str(fps),"-i",str(temp/"%04d.png"),"-c:v","libx264","-crf","20","-pix_fmt","yuv420p",str(dest/(name+".mp4"))],check=True)
  print(name,'frames',i+1,'duration',round((i+1)/fps,3),flush=True)
 browser.close()
