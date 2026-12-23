/** Actual WebGLProgram-generated r180 prefixes captured on WebKitGTK,
 * not a manually assembled subset. Rebuild current production shader body
 * and resolve vendor chunk names, then compile/link using GLES 3.2 Mesa.
 * This catches the duplicate luminance() regression that mock tests missed.
 * Usage: node research/graphics-audit/audit-post-browser-prefix.mjs [dist]
 */
import * as T from '../../dist/vendor/three.module.min.js';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url)),dist=resolve(process.argv[2]??'dist');
const src=readFileSync(resolve(dist,'cinematic-post.js'),'utf8');
const prefixF=readFileSync(resolve(here,'post-webgl-r180-prefix.frag.glsl'),'utf8');
const prefixV=readFileSync(resolve(here,'post-webgl-r180-prefix.vert.glsl'),'utf8');
const vendor=readFileSync(resolve(dist,'vendor/three.module.min.js'),'utf8');
assert(vendor.includes('float luminance( const in vec3 rgb ) {'),'vendor prefix generator no longer matches fixture');
assert(prefixF.includes('float luminance( const in vec3 rgb ) {'),'actual generated function missing from regression prefix');
const body=src.match(/const OUTPUT\s*=\s*`([\s\S]*?)`;/)?.[1];
const quad=src.match(/const QUAD\s*=\s*'([^']+)'/)?.[1];
assert(body&&quad,'post source constants changed; update shader fixture');
const resolveChunks=s=>s.replace(/#include\s+<([^>]+)>/g,(_m,k)=>{assert(T.ShaderChunk[k],k);return resolveChunks(T.ShaderChunk[k]);});
const shader={vertex:prefixV+resolveChunks(quad),fragment:prefixF+resolveChunks(body)};
const out=spawnSync('python',[resolve(here,'compile-post-browser-prefix.py')],{input:JSON.stringify(shader),encoding:'utf8',maxBuffer:1e6});
if(out.stdout)process.stdout.write(out.stdout);if(out.stderr)process.stderr.write(out.stderr);
assert.equal(out.status,0,'actual prefix shader failed to compile/link');
