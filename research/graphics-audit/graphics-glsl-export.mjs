import {readFileSync,writeFileSync} from 'node:fs';
import * as T from '../../dist/vendor/three.module.min.js';
const src=readFileSync(new URL('../../dist/cinematic-post.js',import.meta.url),'utf8');
const chunks=Object.fromEntries([...src.matchAll(/const (BRIGHT|BLUR|OUTPUT)\s*=\s*`([\s\S]*?)`;/g)].map(m=>[m[1],m[2]]));
const vert=src.match(/const QUAD\s*=\s*'([^']+)'/)[1];
const vp='#version 300 es\nprecision highp float;\n#define varying out\nin vec3 position;\n'+vert;
let output={vertex:vp};
for(const [k,f] of Object.entries(chunks)){
 let prefix='#version 300 es\nprecision highp float;\n#define varying in\n#define texture2D texture\nout highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n';
 if(k==='OUTPUT')prefix+='#define TONE_MAPPING\n'+T.ShaderChunk.tonemapping_pars_fragment+'\nvec3 toneMapping(vec3 color){return ACESFilmicToneMapping(color);}\n'+T.ShaderChunk.colorspace_pars_fragment+'\nvec4 linearToOutputTexel(vec4 value){return sRGBTransferOETF(value);}\n';
 output[k]=prefix+f.replace(/#include\s+<([^>]+)>/g,(_,c)=>T.ShaderChunk[c]);
}
writeFileSync(new URL('./graphics-glsl-export.json',import.meta.url),JSON.stringify(output));
