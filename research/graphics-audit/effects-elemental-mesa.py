from pathlib import Path
HERE=Path(__file__).resolve().parent
import os,ctypes as c,numpy as np,json
os.environ['EGL_PLATFORM']='surfaceless'
E=c.CDLL('libEGL.so.1'); G=c.CDLL('libGLESv2.so.2')
def bind(L,n,typ,*args):
 f=getattr(L,n);f.restype=typ;f.argtypes=list(args);return f
I=c.c_int;UI=c.c_uint;P=c.c_void_p;F=c.c_float;CP=c.c_char_p
disp=bind(E,'eglGetDisplay',P,P)(None)
a,b=I(),I();assert bind(E,'eglInitialize',UI,P,c.POINTER(I),c.POINTER(I))(disp,c.byref(a),c.byref(b))
assert bind(E,'eglBindAPI',UI,UI)(0x30a0)
attrs=(I*15)(0x3033,1,0x3040,0x0040,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,0,0x3038)
conf=P();cnt=I();assert bind(E,'eglChooseConfig',UI,P,c.POINTER(I),c.POINTER(P),I,c.POINTER(I))(disp,attrs,c.byref(conf),1,c.byref(cnt)) and cnt.value
ctxattrs=(I*3)(0x3098,3,0x3038)
C=bind(E,'eglCreateContext',P,P,P,P,c.POINTER(I))(disp,conf,None,ctxattrs);assert C
surfaceattrs=(I*5)(0x3057,160,0x3056,160,0x3038)
S=bind(E,'eglCreatePbufferSurface',P,P,P,c.POINTER(I))(disp,conf,surfaceattrs);assert S
assert bind(E,'eglMakeCurrent',UI,P,P,P,P)(disp,S,S,C)
getstr=bind(G,'glGetString',CP,UI); print('Renderer',getstr(0x1f01),'Version',getstr(0x1f02))
create_shader=bind(G,'glCreateShader',UI,UI); source=bind(G,'glShaderSource',None,UI,I,c.POINTER(CP),c.POINTER(I)); compile_shader=bind(G,'glCompileShader',None,UI); get_sh=bind(G,'glGetShaderiv',None,UI,UI,c.POINTER(I)); get_log=bind(G,'glGetShaderInfoLog',None,UI,I,c.POINTER(I),P)
def shader(kind,src):
 s=create_shader(kind); ptr=CP(src.encode());source(s,1,c.byref(ptr),None);compile_shader(s)
 ok=I();get_sh(s,0x8b81,c.byref(ok))
 if not ok.value:
  log=c.create_string_buffer(8192);get_log(s,len(log),None,log);raise RuntimeError(log.value.decode())
 return s
mkprog=bind(G,'glCreateProgram',UI);attach=bind(G,'glAttachShader',None,UI,UI);link=bind(G,'glLinkProgram',None,UI);get_p=bind(G,'glGetProgramiv',None,UI,UI,c.POINTER(I)); log_p=bind(G,'glGetProgramInfoLog',None,UI,I,c.POINTER(I),P)

import sys
from PIL import Image,ImageDraw
src=json.load(open(sys.argv[1] if len(sys.argv)>1 else '/tmp/iron-elemental-real-shaders.json'))
v=shader(0x8b31,src['vertex']);f=shader(0x8b30,src['fragment'])
p=mkprog();attach(p,v);attach(p,f);link(p);ok=I();get_p(p,0x8b82,c.byref(ok))
if not ok.value:
 l=c.create_string_buffer(8192);log_p(p,len(l),None,l);raise RuntimeError(l.value.decode())
print('COMPILED exact decorated Three.js r180 no-map, no-fog material shaders')
for entry in src.get('variants',[]):
 v2=shader(0x8b31,entry['vertex']);f2=shader(0x8b30,entry['fragment'])
 pp=mkprog();attach(pp,v2);attach(pp,f2);link(pp);ok=I();get_p(pp,0x8b82,c.byref(ok))
 if not ok.value:
  l=c.create_string_buffer(8192);log_p(pp,len(l),None,l);raise RuntimeError(entry['name']+': '+l.value.decode())
 print('COMPILED runtime shader variant',entry['name'])

gen=bind(G,'glGenBuffers',None,I,c.POINTER(UI));bb=UI();gen(1,c.byref(bb));bindbuf=bind(G,'glBindBuffer',None,UI,UI);bindbuf(0x8892,bb)
vertices=np.array([[-.9,-.9,0,0,0],[.9,-.9,0,1,0],[.9,.9,0,1,1],[-.9,-.9,0,0,0],[.9,.9,0,1,1],[-.9,.9,0,0,1]],np.float32)
bind(G,'glBufferData',None,UI,c.c_ssize_t,P,UI)(0x8892,vertices.nbytes,vertices.ctypes.data,0x88e4)
genvao=bind(G,'glGenVertexArrays',None,I,c.POINTER(UI));vao=UI();genvao(1,c.byref(vao));bind(G,'glBindVertexArray',None,UI)(vao)
at=bind(G,'glGetAttribLocation',I,UI,CP);ena=bind(G,'glEnableVertexAttribArray',None,UI);attrib=bind(G,'glVertexAttribPointer',None,UI,I,UI,UI,I,P)
for name,dim,off in ((b'position',3,0),(b'uv',2,12)):
 q=at(p,name);assert q>=0;ena(q);attrib(q,dim,0x1406,0,20,P(off))
use=bind(G,'glUseProgram',None,UI);use(p)
loc=bind(G,'glGetUniformLocation',I,UI,CP);setf=bind(G,'glUniform1f',None,I,F);set3=bind(G,'glUniform3f',None,I,F,F,F);setmat=bind(G,'glUniformMatrix4fv',None,I,I,UI,P)
ident=np.eye(4,dtype=np.float32)
for k in (b'modelMatrix',b'modelViewMatrix',b'projectionMatrix',b'viewMatrix'):setmat(loc(p,k),1,0,ident.ctypes.data)
viewport=bind(G,'glViewport',None,I,I,I,I);viewport(0,0,160,160)
clearc=bind(G,'glClearColor',None,F,F,F,F);clear=bind(G,'glClear',None,UI)
bind(G,'glEnable',None,UI)(0x0be2);bind(G,'glBlendFunc',None,UI,UI)(0x0302,0x0303)
draw=bind(G,'glDrawArrays',None,UI,I,I);read=bind(G,'glReadPixels',None,I,I,I,I,UI,UI,P)
geterror=bind(G,'glGetError',UI)
def render(shape,palette,phase,quiet,ink):
 clearc(.08,.085,.10,1);clear(0x4000)
 for k,val in {'opacity':.93,'elementShape':shape,'elementTheme':palette['kind'],'elementPhase':phase,'elementQuiet':quiet,'elementInk':ink}.items():setf(loc(p,k.encode()),val)
 for k,val in {'diffuse':palette['middle'],'elementOuter':palette['outer'],'elementCore':palette['core']}.items():set3(loc(p,k.encode()),*val)
 draw(4,0,6);assert not geterror()
 out=np.empty((160,160,4),np.uint8);read(0,0,160,160,0x1908,0x1401,out.ctypes.data);assert not geterror();return out[::-1].copy()
shapes=list(src['shapes']);palettes=list(src['palettes']);sheet=Image.new('RGB',(160*len(palettes),180*len(shapes)),(16,17,20));label=ImageDraw.Draw(sheet)
rows=[]
for i,name in enumerate(shapes):
 for j,pal in enumerate(palettes):
  a=render(src['shapes'][name],src['palettes'][pal],.18,0,0)
  b=render(src['shapes'][name],src['palettes'][pal],.72,0,0)
  q=render(src['shapes'][name],src['palettes'][pal],0,1,0)
  q2=render(src['shapes'][name],src['palettes'][pal],.7,1,0)
  ink=render(src['shapes'][name],src['palettes'][pal],.18,0,1)
  # No rectangular frame, blank shader, or quiet temporal variation.
  pixels=(a[:,:,:3].max(2)>60);assert pixels.sum()>40,(name,pal,pixels.sum())
  assert np.array_equal(q,q2),(name,pal,'quiet phase changes')
  rows.append({'shape':name,'palette':pal,'litPixels':int(pixels.sum()),'peakRGB':int(a[:,:,:3].max()),'motionPixels':int((np.abs(a[:,:,:3].astype(int)-b[:,:,:3].astype(int)).max(2)>8).sum()),'inkPixels':int((ink[:,:,:3].max(2)>60).sum())})
  sheet.paste(Image.fromarray(a[:,:,:3]),(j*160,i*180));label.text((j*160+3,i*180+160),name+' / '+pal,fill='white')
sheet.save('/tmp/iron-elemental-mesa-preview.jpg',quality=92)
print(json.dumps({'shaderCases':len(rows)*5,'shapeCount':len(shapes),'paletteCount':len(palettes),'rows':rows}))
