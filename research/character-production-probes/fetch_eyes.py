"""Extract only explicitly CC0 aged-human diffuse metadata from official public ZIP.
No execution of external files; verify CRC via zipfile. Research only.
"""
import urllib.request,io,zipfile,pathlib,hashlib
url='https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip'
root=pathlib.Path(__file__).resolve().parent
with urllib.request.urlopen(urllib.request.Request(url,method='HEAD'),timeout=20) as r:size=int(r.headers['Content-Length'])
class RemoteZip(io.RawIOBase):
 def __init__(self):self.pos=0
 def seekable(self):return True
 def readable(self):return True
 def tell(self):return self.pos
 def seek(self,offset,whence=0):
  if whence==0:self.pos=offset
  elif whence==1:self.pos+=offset
  elif whence==2:self.pos=size+offset
  return self.pos
 def read(self,n=-1):
  if n<0:n=size-self.pos
  n=min(n,size-self.pos)
  if n<=0:return b''
  end=self.pos+n-1
  req=urllib.request.Request(url,headers={'Range':f'bytes={self.pos}-{end}'})
  with urllib.request.urlopen(req,timeout=30) as r:
   if r.status!=206:raise ValueError(f'expected range, got {r.status}')
   content_range=r.headers.get('Content-Range','')
   if not content_range.startswith(f'bytes {self.pos}-{end}/'):raise ValueError(content_range)
   d=r.read()
  if len(d)!=n:raise ValueError(f'range length mismatch {len(d)} {n}')
  self.pos+=n;return d
with zipfile.ZipFile(RemoteZip()) as z:
  for n in ['eyes/high-poly/high-poly.obj','eyes/high-poly/high-poly.mhclo','eyes/materials/brownlight_eye.png','eyes/materials/brownlight.mhmat']:
   data=z.read(n);p=root/('public-eye-'+pathlib.Path(n).name);p.write_bytes(data);print(n,len(data),hashlib.sha256(data).hexdigest(),flush=True)
