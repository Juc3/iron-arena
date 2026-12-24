"""Extract only explicitly CC0 aged-human diffuse metadata from official public ZIP.
No execution of external files; verify CRC via zipfile. Research only.
"""
import urllib.request,io,zipfile,pathlib,hashlib
url='https://files.makehumancommunity.org/asset_packs/skins02/skins02_cc0.zip'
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
 files=[i for i in z.infolist() if 'onlytheghosts_old_eurasian_male/' in i.filename and not i.is_dir()]
 for i in files:
  if i.filename.endswith(('.png','.mhmat','.txt')) and not i.filename.endswith('thumb.png'):
   data=z.read(i);name=pathlib.Path(i.filename).name
   (root/name).write_bytes(data);print('EXTRACT',i.filename,len(data),hex(i.CRC),hashlib.sha256(data).hexdigest(),flush=True)
