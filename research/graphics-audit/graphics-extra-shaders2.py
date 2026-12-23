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

for name in ('contact','lock','machine'):
 j=json.load(open(HERE/('graphics-'+name+'-shader.json')))
 vi=shader(0x8b31,j['vertex']);fi=shader(0x8b30,j['fragment']);p=mkprog();attach(p,vi);attach(p,fi);link(p);ok=I();get_p(p,0x8b82,c.byref(ok))
 if not ok.value:
  l=c.create_string_buffer(8192);log_p(p,len(l),None,l);raise RuntimeError(l.value.decode())
 print('COMPILED',name)
