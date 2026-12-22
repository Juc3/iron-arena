// Optional exact real-state lifecycle matrix. The original heavy ordinary-ready
// occupied-arm limitation is not presented as a pass: for dock-only families
// this gate covers actual rolling, prop/floor, hidden edges and reset, while
// the separate ready-parity and dock-equivalence tests compare old outcomes.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('./audit-gait-roll-ready-lifecycle.mjs',import.meta.url));
for(const tier of ['standard','ultra'])for(const id of ['rivet','anvil','survey','weavers','aegis']){
 const dockOnly=['anvil','survey','aegis'].includes(id),env={...process.env,IRON_LIFECYCLE_TIER:tier,IRON_LIFECYCLE_WEAPON:id,IRON_LIFECYCLE_MODE:process.env.IRON_LIFECYCLE_MODE??'runroll',IRON_LIFECYCLE_BODY:'1',IRON_LIFECYCLE_ALL_FRAMES:'1',IRON_LIFECYCLE_DOCK_ONLY:dockOnly?'1':'0',IRON_LIFECYCLE_ROLL_ONLY:dockOnly?'1':'0'};
 const result=spawnSync(process.execPath,[script],{cwd:fileURLToPath(new URL('.',import.meta.url)),env,stdio:'inherit'});
 if(result.status!==0)process.exit(result.status??1);
}
