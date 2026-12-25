// Isolated visual-only contract for ORIGINAL fictional in-game props.
// All positions refer to authored game-scene coordinates; no real-world dimensions.
// The historical driver slots use +1 => Marshal hand_l, -1 => hand_r.
const f=(...x)=>Object.freeze(x), Y=f(0,1,0),X=f(1,0,0),O=f(0,0,0);
const station=(bone,lane,position,axis,role)=>Object.freeze({marshalBoneSide:bone,driverSide:bone==='l'?1:-1,lane,position,axis,role});
const lead=(role='held',axis=Y)=>station('l',0,O,axis,role);
const shield=()=>station('r',0,O,X,'held');
const pair=(role='held')=>f(station('l',0,O,Y,role),station('r',1,O,Y,role));
const shared=(offset)=>f(lead('shared-primary'),station('r',0,f(0,offset,0),Y,'shared-support'));
const row=(id,family,kind,stations,shape,qualification,conceptNote)=>Object.freeze({id,family,kind,stations,shape,qualification,conceptNote,concept:'./arsenal/concepts/'+id+'.webp'});
export const RELIC_PIVOT_SCHEMA=Object.freeze([
 row('sunken-crown','rivet','single',f(lead()),'compact axial shaft, closed grasp','unqualified','Original crown below isolated dark grip; preserve relative crown silhouette'),
 row('ashglass-crescent','rivet','single',f(lead()),'curved axial shaft, distinct contact','unqualified','Curved short binding behind fan guard; straight cylindrical hand fixture is not automatically compatible'),
 row('oathglass-rapier','rivet','single',f(lead()),'narrow axial shaft, candidate thumb-along-shaft avatar shape','unqualified','Dark narrow binding between cage and sculpted finial'),
 row('eclipse-talon','weavers','paired',pair(),'paired curved axial grips, independent mirrored hand poses','unqualified','Distinct mirrored crescents, one independent hand anchor each'),
 row('thornwheel','survey','shared',shared(.31),'two stations on long axial shaft','unqualified','Long red-bound shaft; support must match the one rigid prop, no second independently rotated copy'),
 row('carillon-maul','anvil','shared',shared(-.23),'two axial shaft stations, support near finial','unqualified','Two bells and ornamental lower ring; large local radial changes near support'),
 row('caldera-axe','anvil','shared',shared(-.23),'two axial shaft stations','unqualified','Wrapped shaft with changing ornamental lower geometry; distinct support pose'),
 row('lantern-glaive','survey','shared',shared(.31),'two fixed metal-banded axial grip stations','unqualified','Long metal band shaft; independent support pose or withheld'),
 row('gateward','aegis','single',f(shield()),'transverse rear grip / plate carry','unqualified','Rear transverse handle centered behind octagonal plate; separate hand shape from shaft'),
 row('rift-talons','weavers','paired',pair('cuff-anchor'),'paired cuff attachment; separate cuff/palm visual shape','unqualified','Original cuff surrounds an underlying short grip rod; not a rigid ordinary handle assumption'),
 row('glass-choir','rivet','single',f(lead()),'short axial focus hold; separate open/cast transition','unqualified','Actual dark short handle and crescent; cast-only item still hand-attached'),
 row('cinder-orrery','rivet','single',f(lead()),'short axial focus hold; separate open/cast transition','unqualified','Handle under ember rings; preserve internal animation node transforms'),
 row('null-canticle','survey','shared',shared(.31),'two axial long focus stations; separate cast presentation','unqualified','Long ceremonial body, current driver two stations; do not assume support release'),
 row('sable-codex','aegis','hover',f(station('r',0,O,X,'display-anchor')),'open palm / magic hover, no grasp','unqualified','No authored handle; current invisible anchor only, hover hierarchy preserved'),
 row('thunder-reliquary','weavers','paired-hover',pair('display-anchor'),'two open palms / asymmetric magic hover, no grasp','unqualified','No authored handle; paired models geometrically asymmetric, not simple mirrored duplicates')
]);
const byId=new Map(RELIC_PIVOT_SCHEMA.map(x=>[x.id,x]));
export function relicPivotSpec(id){const x=byId.get(id);if(!x)throw Error('Unknown original relic '+id);return x;}
export function relicPivotStation(id,side){const x=relicPivotSpec(id).stations.find(s=>s.marshalBoneSide===side);return x??null;}
