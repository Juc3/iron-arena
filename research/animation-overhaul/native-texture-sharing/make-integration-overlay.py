from pathlib import Path
import os,hashlib,difflib
base=Path('../phase-i-next-review/portable').resolve()
out=Path('integration').resolve()
# Link untouched dependency directories/files; copy only the three changed JS
# files and the new plugin. No big asset copies, no frozen project writes.
modified={
 'phase-i-native-unarmed-review/game-copy/game.js',
 'phase-i-native-unarmed-review/game-copy/native-private-loader.mjs',
 'phase-i-native-unarmed-review/game-copy/candidate-reference/model-loader.mjs'
}
def walk(src,dst,prefix=''):
 dst.mkdir(parents=True,exist_ok=True)
 for x in src.iterdir():
  rel=prefix+x.name; target=dst/x.name
  if target.exists() or target.is_symlink():continue
  if rel in modified:target.write_bytes(x.read_bytes())
  elif x.is_dir() and any(m.startswith(rel+'/') for m in modified):walk(x,target,rel+'/')
  else:target.symlink_to(x)
walk(base,out)
g=out/'phase-i-native-unarmed-review/game-copy'
plugin=Path('verified-shared-embedded-images.mjs')
(g/plugin.name).write_bytes(plugin.read_bytes())
def patch(p,subs):
 original=(base/p).read_text()
 s=original
 for a,b in subs:
  if a not in s:raise Exception('missing '+p+' '+a)
  s=s.replace(a,b)
 (out/p).write_text(s)
patch('phase-i-native-unarmed-review/game-copy/candidate-reference/model-loader.mjs',[
 ('...(retainBytes?{sourceBytes:bytes}:{} )','...(retainBytes?{sourceBytes:bytes,sourceTextures:maps}:{})')
])
patch('phase-i-native-unarmed-review/game-copy/game.js',[
 ('nativeRawOriginal=null,nativeBindRoot=null','nativeRawOriginal=null,nativeSourceTextures=null,nativeBindRoot=null'),
 ('nativeRawOriginal=null;nativeBindRoot=null;','nativeRawOriginal=null;nativeSourceTextures=null;nativeBindRoot=null;'),
 ('nativeFailed=e.message;nativeRawOriginal=null;','nativeFailed=e.message;nativeRawOriginal=null;nativeSourceTextures=null;nativeBindRoot=null;'),
 ('!nativeRawOriginal||!nativeBindRoot','!nativeRawOriginal||!nativeSourceTextures||!nativeBindRoot'),
 ('originalBytes:nativeRawOriginal,weaponPose','originalBytes:nativeRawOriginal,sourceTextures:nativeSourceTextures,weaponPose'),
 ('nativeRawOriginal=m.sourceBytes;nativeBindRoot','nativeRawOriginal=m.sourceBytes;nativeSourceTextures=m.sourceTextures;nativeBindRoot')
])
p='phase-i-native-unarmed-review/game-copy/native-private-loader.mjs'
old=(base/p).read_text()
start=old.index('function disposeOwnedModel(');end=old.index('export async function prepareNativeUnarmed',start)
oldfn=old[start:end]
patch(p,[
 ("import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';","import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';\nimport {verifiedSharedImagePlugin,disposeNativeModelShared} from './verified-shared-embedded-images.mjs';"),
 (oldfn,"function disposeOwnedModel(gltf,maps,shared){return disposeNativeModelShared(gltf,maps,shared?.protectedSources,shared?.protectedImages,shared?.protectedTextures);}\n"),
 ('originalBytes,weaponPose,renderer','originalBytes,sourceTextures,weaponPose,renderer'),
 ('let nativeGltf=null,maps=[],adapter=null,mount=null,bridge=null;','let nativeGltf=null,maps=[],adapter=null,mount=null,bridge=null,shared=null;'),
 ("nativeGltf=await new GLTFLoader().parseAsync(raw.buffer,new URL(nativeAssets,import.meta.url).href);maps=await nativeGltf.parser.getDependencies('texture');","shared=verifiedSharedImagePlugin(T,originalBytes,raw,sourceTextures);\n  nativeGltf=await new GLTFLoader().register(shared.register).parseAsync(raw.buffer,new URL(nativeAssets,import.meta.url).href);maps=await nativeGltf.parser.getDependencies('texture');"),
 ('raw=null;abort(signal);','raw=null;originalBytes=null;sourceTextures=null;abort(signal);'),
 ('applyNativeShadowPolicy(sourceRoot,adapter,mount,spec);','applyNativeShadowPolicy(sourceRoot,adapter,mount,spec);\n  // All actual geometry/texture/association-dependent adapters are now initialized.\n  // No later sync uses GLTF parser; release its BIN/cache and the plugin callback.\n  shared.releaseParser();nativeGltf.parser=null;'),
 ('disposeOwnedModel(nativeGltf,maps);nativeGltf=null;maps=[];','disposeOwnedModel(nativeGltf,maps,shared);nativeGltf=null;maps=[];shared=null;'),
 ('disposeOwnedModel(nativeGltf,maps);throw e;','if(nativeGltf){const disposed=disposeOwnedModel(nativeGltf,maps,shared);await shared?.cleanupIncomplete(disposed);}else await shared?.cleanupIncomplete();originalBytes=null;sourceTextures=null;throw e;')
])
# Save minimal applicable unified delta, includes plugin as new file.
with Path('native-texture-sharing-v1.patch').open('w') as f:
 for p in sorted(modified|{'phase-i-native-unarmed-review/game-copy/'+plugin.name}):
  a=(base/p).read_text().splitlines(keepends=True) if (base/p).exists() else []
  b=(out/p).read_text().splitlines(keepends=True)
  f.writelines(difflib.unified_diff(a,b,fromfile='a/'+p if a else '/dev/null',tofile='b/'+p))
for p in sorted(modified|{'phase-i-native-unarmed-review/game-copy/'+plugin.name}):print(hashlib.sha256((out/p).read_bytes()).hexdigest(),p)
