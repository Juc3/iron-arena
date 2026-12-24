import urllib.request, json, pathlib, concurrent.futures, gzip,hashlib
r=pathlib.Path(__file__).resolve().parent;d=r/'targets';d.mkdir(exist_ok=True)
targets={
'head':{'head-age-incr':.45,'head-fat-decr':.85,'head-diamond':.4,'head-scale-vert-incr':.30,'head-scale-horiz-decr':.2},
'cheek':{f'{s}-cheek-{n}':v for s in ['l','r']for n,v in [('bones-incr',.65),('volume-decr',.85),('inner-decr',.65)]},
'eyes':{f'{s}-eye-{n}':v for s in ['l','r']for n,v in [('height1-decr',.40),('height2-decr',.38),('height3-decr',.40),('eyefold-down',.32),('push1-in',.30),('push2-in',.30),('bag-incr',.35)]},
'eyebrows':{'eyebrows-angle-down':.55,'eyebrows-trans-down':.55,'eyebrows-trans-forward':.30},
'nose':{'nose-scale-vert-incr':.55,'nose-scale-depth-incr':.48,'nose-hump-incr':.80,'nose-point-down':.52,'nose-width2-decr':.35,'nose-width3-decr':.25},
'mouth':{'mouth-angles-down':.40,'mouth-upperlip-volume-decr':.65,'mouth-lowerlip-volume-decr':.42,'mouth-scale-horiz-decr':.30,'mouth-philtrum-volume-incr':.32,'mouth-laugh-lines-in':.30},
'chin':{'chin-triangle':.42,'chin-width-decr':.30,'chin-prominent-incr':.35}}
def get(item):
 cat,name,strength=item;p=d/(name+'.target.gz');url=f'https://raw.githubusercontent.com/makehumancommunity/mpfb2/master/src/mpfb/data/targets/{cat}/{name}.target.gz'
 try:
  if not p.exists():p.write_bytes(urllib.request.urlopen(url,timeout=25).read())
  raw=gzip.decompress(p.read_bytes());lines=len(raw.splitlines());return {'category':cat,'name':name,'strength':strength,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'lines':lines,'url':url}
 except Exception as e:return {'name':name,'error':str(e)}
items=[(c,n,v)for c,df in targets.items()for n,v in df.items()]
with concurrent.futures.ThreadPoolExecutor(8)as ex:out=list(ex.map(get,items))
(r/'target-manifest.json').write_text(json.dumps(out,indent=2));print('fetched',sum('error'not in x for x in out),'errors',[x for x in out if 'error'in x])
