import json,numpy as np
from PIL import Image,ImageDraw
p=json.load(open('/tmp/rvr-pose-export.json'));geos=[]
for g in p['geos']:
  v=np.asarray(g['verts']);ix=np.asarray(g['indices']);m=np.zeros(len(ix),dtype=int)
  for q in g['groups']:m[q['start']//3:(q['start']+q['count'])//3]=q['materialIndex']
  geos.append((v,ix,m))
colors=np.array([x['color'] for x in p['materials']]);W,H=210,225
norm=lambda x:x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-8)
for view,cam in [('side',np.array([-1.,0.05,0.])),('iso',np.array([-1.,.80,-1.]))]:
 cam=norm(cam);right=norm(np.cross([0.,1.,0.],cam));up=norm(np.cross(cam,right));light=norm(cam*.4+np.array([.2,1,.6]));sheet=Image.new('RGB',(W*8,(H+24)*4),(17,26,34));ds=ImageDraw.Draw(sheet)
 for f in p['frames']:
  fs=[];cs=[];depths=[]
  for item in f['items']:
   v,ix,m=geos[item['geo']];M=np.asarray(item['mat']).reshape(4,4).T;vv=v@M[:3,:3].T+M[:3,3]-[0.,1.06,0.];tri=vv[ix];n=norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]));front=n@cam>-.03;tri=tri[front];n=n[front];m=m[front]
   xy=np.stack([tri@right,tri@up],axis=-1)*87.;xy[:,:,0]+=W*.5;xy[:,:,1]=H*.5-xy[:,:,1];shad=np.clip(.47+.58*(n@light),.25,1.05)
   col=colors[np.asarray(item['mats'])[np.minimum(m,len(item['mats'])-1)]]
   c=np.clip((col*shad[:,None])**(1/2.2)*255,0,255).astype(np.uint8);fs.append(xy);cs.append(c);depths.append(tri.mean(1)@cam)
  xy=np.concatenate(fs);cs=np.concatenate(cs);depth=np.concatenate(depths);im=Image.new('RGB',(W,H),(28,41,52));di=ImageDraw.Draw(im);y=H*.5+1.06*up[1]*87;di.line((10,y,W-10,y),fill=(83,99,108))
  for k in np.argsort(depth):di.polygon([tuple(x) for x in xy[k]],fill=tuple(cs[k]))
  x=f['col']*W;y=f['row']*(H+24);sheet.paste(im,(x,y+24));ds.text((x+5,y+5),f'{["Before unarmed","After unarmed","Before Sunken Crown","After Sunken Crown"][f["row"]]} +{f["col"]*4}f',fill=(197,216,222))
 sheet.save('/tmp/rvr-actual-'+view+'.png')
 print('Rendered',view)
