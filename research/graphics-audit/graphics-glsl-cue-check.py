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
surfaceattrs=(I*5)(0x3057,64,0x3056,64,0x3038)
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
src=json.load(open(HERE/'graphics-glsl-export.json'));vs=shader(0x8b31,src['vertex'])
programs={}
for name in ('BRIGHT','BLUR','OUTPUT'):
 fs=shader(0x8b30,src[name]);p=mkprog();attach(p,vs);attach(p,fs);link(p);ok=I();get_p(p,0x8b82,c.byref(ok))
 if not ok.value:
  l=c.create_string_buffer(8192);log_p(p,len(l),None,l);raise RuntimeError(l.value.decode())
 programs[name]=p; print('COMPILED',name,flush=True)
# Fullscreen quad using actual vertex code.
gen=bind(G,'glGenBuffers',None,I,c.POINTER(UI));bb=UI();gen(1,c.byref(bb));bindbuf=bind(G,'glBindBuffer',None,UI,UI);bindbuf(0x8892,bb);vertices=np.array([-1,-1,0,3,-1,0,-1,3,0],np.float32);bind(G,'glBufferData',None,UI,c.c_ssize_t,P,UI)(0x8892,vertices.nbytes,vertices.ctypes.data,0x88e4)
genvao=bind(G,'glGenVertexArrays',None,I,c.POINTER(UI)); vao=UI();genvao(1,c.byref(vao));bind(G,'glBindVertexArray',None,UI)(vao)
attribloc=bind(G,'glGetAttribLocation',I,UI,CP);enableattrib=bind(G,'glEnableVertexAttribArray',None,UI);attribute=bind(G,'glVertexAttribPointer',None,UI,I,UI,UI,I,P)
# Textures/render targets.
gentex=bind(G,'glGenTextures',None,I,c.POINTER(UI));bindtex=bind(G,'glBindTexture',None,UI,UI);texparam=bind(G,'glTexParameteri',None,UI,UI,I);teximage=bind(G,'glTexImage2D',None,UI,I,I,I,I,I,UI,UI,P)
genfb=bind(G,'glGenFramebuffers',None,I,c.POINTER(UI));bindfb=bind(G,'glBindFramebuffer',None,UI,UI);fbtex=bind(G,'glFramebufferTexture2D',None,UI,UI,UI,UI,I);fbstatus=bind(G,'glCheckFramebufferStatus',UI,UI)
viewport=bind(G,'glViewport',None,I,I,I,I);use=bind(G,'glUseProgram',None,UI);loc=bind(G,'glGetUniformLocation',I,UI,CP);seti=bind(G,'glUniform1i',None,I,I);setf=bind(G,'glUniform1f',None,I,F);set2=bind(G,'glUniform2f',None,I,F,F);setmat=bind(G,'glUniformMatrix4fv',None,I,I,UI,P);active=bind(G,'glActiveTexture',None,UI);draw=bind(G,'glDrawArrays',None,UI,I,I)
def texture(w,h,data=None):
 t=UI();gentex(1,c.byref(t));bindtex(0xde1,t)
 for k,v in ((0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812f),(0x2803,0x812f)):texparam(0xde1,k,v)
 teximage(0xde1,0,0x881a,w,h,0,0x1908,0x1406,data.ctypes.data if data is not None else None)
 return t.value
def target(w,h):
 t=texture(w,h);f=UI();genfb(1,c.byref(f));bindfb(0x8d40,f);fbtex(0x8d40,0x8ce0,0xde1,t,0);assert fbstatus(0x8d40)==0x8cd5,'HDR target incomplete';return t,f.value,w,h
def run(name,out,inputs,uniforms):
 p=programs[name];use(p);bindfb(0x8d40,out[1]);viewport(0,0,out[2],out[3]);a=attribloc(p,b'position');enableattrib(a);attribute(a,3,0x1406,0,0,None)
 for j,(key,t) in enumerate(inputs.items()):active(0x84c0+j);bindtex(0xde1,t);seti(loc(p,key.encode()),j)
 for k,v in uniforms.items():
  l=loc(p,k.encode())
  if isinstance(v,tuple):set2(l,*v)
  elif isinstance(v,np.ndarray):setmat(l,1,0,v.ctypes.data)
  else:setf(l,v)
 draw(4,0,3);e=bind(G,'glGetError',UI)();assert not e,hex(e)
def read(target):
 bindfb(0x8d40,target[1]);a=np.empty((target[3],target[2],4),np.float32);bind(G,'glReadPixels',None,I,I,I,I,UI,UI,P)(0,0,target[2],target[3],0x1908,0x1406,a.ctypes.data);assert not bind(G,'glGetError',UI)();return a
# Highlight in center and dark field, with an actual red cue. Verify bounded bloom.
base=np.empty((64,64,4),np.float32);base[:]=[.15,.17,.19,1];base[30:34,30:34,:]=[4,2,.5,1];base[10:14,10:14,:]=[1,((.23+.055)/1.055)**2.4,((.26+.055)/1.055)**2.4,1]
tex=texture(64,64,base);depth=texture(64,64,np.full((64,64,4),.5,np.float32));a=target(16,16);b=target(16,16);dest=target(64,64)
run('BRIGHT',a,{'source':tex},{'texel':(1/64,1/64),'threshold':1.1})
br=read(a);assert br[:,:,:3].max()>.1 and br[0,0,:3].max()<.00001
run('BLUR',b,{'source':a[0]},{'stride':(1/16,0)})
run('BLUR',a,{'source':b[0]},{'stride':(0,1/16)})
bl=read(a);assert np.isfinite(bl).all() and bl[8,8,:3].max()>0 and bl[0,0,:3].max()<.01
mat=np.eye(4,dtype=np.float32)
run('OUTPUT',dest,{'source':tex,'bloom':a[0],'depthMap':depth},{'texel':(1/64,1/64),'bloomStrength':.105,'blurStrength':0,'orthographic':1,'nearPlane':.1,'farPlane':122,'previousClipFromCurrent':mat,'toneMappingExposure':1.04})
out=read(dest);assert np.isfinite(out).all() and out.min()>=0 and out.max()<=1.001
print('BRIGHT max',float(br[:,:,:3].max()),'BLOOM center',bl[8,8,:3].tolist(),'corner',bl[0,0,:3].tolist(),'OUTPUT dark',out[0,0,:3].tolist(),'red cue',out[11,11,:3].tolist())
# Camera-velocity branch with known projection translation and compare produced full-frame output.
old=np.eye(4,dtype=np.float32);old[3,0]=4/64
run('OUTPUT',dest,{'source':tex,'bloom':a[0],'depthMap':depth},{'texel':(1/64,1/64),'bloomStrength':.105,'blurStrength':.38,'orthographic':1,'nearPlane':.1,'farPlane':122,'previousClipFromCurrent':old,'toneMappingExposure':1.04})
print('locs',[(k,loc(programs['OUTPUT'],k.encode())) for k in ['blurStrength','depthMap','previousClipFromCurrent','texel']]);print('old matrix',old);
motion=read(dest);difference=np.max(np.abs(motion-out));assert difference>.001 and np.isfinite(motion).all();print('Motion max channel delta',difference,'changed pixels',np.sum(np.max(np.abs(motion-out),axis=2)>.001))
