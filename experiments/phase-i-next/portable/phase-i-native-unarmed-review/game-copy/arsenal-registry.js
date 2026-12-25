// Original fictional inventory records. The equipment id is separate from its
// existing motion/physics family; retired starter art is no longer selectable.
import {WEAPONS} from './combat-core.js';
import {FORGE_MOVES,forgeMoveFor} from './forge-moves.js';
const row=(id,name,family,role,affinity,story,parts,cost,damage,spells=null)=>Object.freeze({id,name,family,role,affinity,story,parts:Object.freeze(parts.map(Object.freeze)),cost,damage,spells:spells?Object.freeze(spells):null,concept:'./arsenal/concepts/'+id+'.webp'});
export const NEW_ARSENAL=Object.freeze([
 row('sunken-crown','Sunken Crown','rivet','Compact relic greatblade','waltz','Dredged from beneath the silent western gate, this scarlet crown was carried back upright by the forge apprentices.',[['Pierced bronze lattice','Four open voids distinguish the crown from a solid slab.'],['Scarlet armor cheeks','Weathered overlapping plates flank its pale tapered silhouette.'],['Circular crown seal','A bronze halo marks the recovered relic.']],1.13,1.10),
 row('ashglass-crescent','Ashglass Crescent','rivet','Curved relic blade','waltz','A kiln cooled around a crescent of azure glass. Its light never quite went out.',[['Azure glass crescent','A luminous translucent-looking field follows the ornamented curve.'],['Fan-shaped bronze collar','Ivory fan plates edged in bronze frame the hand lane.'],['Curved black grip','Dark binding contrasts with the copper-colored fittings.']],.92,.91),
 row('oathglass-rapier','Oathglass Rapier','rivet','Duelist relic · original point protocol','halo','A duelist of the eastern gallery sealed an oath inside a fragment of luminous glass.',[['Crystal cage','An open geometric guard frames the luminous oath crest.'],['Narrow silver profile','A fine tapered decorative silhouette reads against the arena floor.'],['Roman bust finial','A marble-colored sculpted effigy tops the dark grip.']],.84,.80),
 row('eclipse-talon','Eclipse Talon','weavers','Paired crescent relics','waltz','The Loom Room recovered these twin crescents after the eclipse. Their violet light returns when both are together.',[['Matched curved silhouettes','The right and left halves are distinct mirrored pieces.'],['Bronze circular centers','Bright hubs separate the dark body layers.'],['Magenta veins','Small luminous magenta accents follow the carved profile.']],1.05,1.03),
 row('thornwheel','Thornwheel','survey','Long ornamental reaper','halo','A ruined garden observatory offered its thorn-shaped relic to the ring.',[['Open wheel ornament','The bronze ring keeps its interior visible.'],['Sweeping segmented crescent','Ivory-metal and dark carved sections with cyan head insets define the tall silhouette.'],['Long red-bound stave','The crimson wrapping distinguishes the carrying section.']],1.12,1.08),
 row('carillon-maul','Carillon Maul','anvil','Twin-bell heavy relic','waltz','Two ceremonial bells recovered from the South Gate still carry the sound of the last shift.',[['Twin bronze bells','Separate bronze bell silhouettes with laurel relief make its visual mass legible.'],['Architectural yoke','Arched dark supports and an open crown link the bells visually.'],['Circular pommel','A ring ornament completes the silhouette.']],1.17,1.13),
 row('caldera-axe','Caldera Axe','anvil','Volcanic crescent heavy relic','waltz','The caldera yielded blackened ceramic and a seam of orange light; the forge kept both in its memorial.',[['Magma crescent','Broken warm highlights travel through the dark sculpted surface.'],['Pale terrace edging','Layered chipped-colored details break the solid outline.'],['Ember medallion','A bright circular seal identifies its heated core.']],1.06,1.04),
 row('lantern-glaive','Lantern Glaive','survey','Shrine-stave · two-hand gesture','halo','A long lantern shrine guided night crews through the ash before being carried into the Proving Ring.',[['Jade shard','A glowing green relic is framed by a curved shrine.'],['Open crescent architecture','The Roman bust and arched colonnade leave visible negative space within the crescent.'],['Metal-banded stave','Long dark segments and golden bands establish scale.']],.94,.90),
 row('gateward','Gateward','aegis','Octagonal ward plate','halo','The iron gate’s lost seal was remade as an amber-centered ward to honor its keepers.',[['Octagonal segmented frame','Eight dark relief panels are bordered by stepped ivory, burgundy and bronze tones.'],['Amber spiral seal','A luminous circular boss crowns the design.'],['Sculpted rear face','Rear framing remains visible from the side and back.']],1.08,1.06),
 row('rift-talons','Rift Talons','weavers','Paired spectral cuffs','sparks','Two ceramic cuffs light the edge of a sealed doorway with violet projections.',[['Layered cuff silhouette','Ivory, bronze and violet shapes contrast at the wrist.'],['Spectral projections','Three clear violet forms read in the front concept; angle and overlapping projections vary.'],['Circular core detail','The matching violet anchors link the pair visually.']],.88,.87),
 row('glass-choir','Glass Choir','rivet','Crescent wand · cast-only focus','sparks','A sea-colored shard remembers the tone of an abandoned kiln choir.',[['Aquamarine crescent','Faceted translucent-looking glass sits in a suspended curved outline.'],['Bronze cradle','Warm curved framing catches the arena light.'],['Dark short grip','Tactile material contrast preserves the focus silhouette.']],1,1,['sparks','arc','halo']),
 row('cinder-orrery','Cinder Orrery','rivet','Orbiting ember scepter · cast-only focus','halo','An abandoned astrolabe charts the embers of the old foundry sky.',[['Amber sphere','Its luminous central orb glows within the rings.'],['Copper orbit rings','Several layered arcs read from all sides.'],['Scepter body','Dark panels and bronze fittings ground the floating geometry.']],1,1,['halo','sparks','shell']),
 row('null-canticle','Null Canticle','survey','Violet stave · cast-only focus','halo','A silent observatory keeps its violet star inside ivory and graphite arcs.',[['Suspended violet crystal','A bright faceted chamber hangs in the open crown.'],['Ivory crescent frame','Contrasting dark pillars cradle the violet center.'],['Long ceremonial body','Pale and dark bands form a readable long silhouette.']],1,1,['halo','flux','arc']),
 row('sable-codex','Sable Codex','aegis','Floating stone codex · cast-only focus','halo','The ledger of lost artisans opens on a page that is never the same at dusk.',[['Open dark pages','Curved layered slabs evoke a suspended archival book.'],['Bronze borders','Warm ornamental bands trace the edges of the page silhouettes.'],['Ember glyphs','Light marks the imaginary record without readable real-world inscriptions.']],1,1,['halo','shell','flux']),
 row('thunder-reliquary','Thunder Reliquary','weavers','Paired storm orbs · cast-only focus','sparks','The two cobalt reliquaries carry a remembered storm inside their orbiting bronze ribs.',[['Asymmetric cobalt orbs','A large and smaller sphere distinguish the paired silhouettes.'],['Bronze curved ribs','Warm surrounding channels frame the luminous dark blue surfaces.'],['Cyan seals','Bright circular accents and branching cyan fissures signal their stored fictional magic.']],1,1,['sparks','arc','shell']),
]);
const newById=Object.fromEntries(NEW_ARSENAL.map(x=>[x.id,x]));
// These five ids remain internal motion/physics families, not equipment.
// Map old saved choices at the preference boundary only; live selection
// and the Armory operate exclusively on the fifteen authored relics.
export const ARSENAL=NEW_ARSENAL;
export const DEFAULT_EQUIPMENT='sunken-crown';
const retired=Object.freeze({rivet:'sunken-crown',anvil:'carillon-maul',survey:'lantern-glaive',weavers:'eclipse-talon',aegis:'gateward'});
export const normalizeEquipmentChoice=id=>typeof id==='string'?(Object.hasOwn(newById,id)?id:Object.hasOwn(retired,id)?retired[id]:DEFAULT_EQUIPMENT):DEFAULT_EQUIPMENT;
const byId=new Map(ARSENAL.map(x=>[x.id,x]));
export const arsenalEntry=id=>byId.get(id)??null;
export const arsenalFamily=id=>arsenalEntry(id)?.family??id;
export const arsenalIsNew=id=>Object.hasOwn(newById,id);
export const arsenalIsFocus=id=>!!arsenalEntry(id)?.spells;
export const arsenalFocusSlots=id=>arsenalEntry(id)?.spells??null;
const FOCUS_DAMAGE_PROTOCOLS=new Set(['arc','sparks','waltz','halo']);
export function focusCastCooldownFactor(equipment,id){const slots=arsenalFocusSlots(equipment);return slots?.includes(id)&&FOCUS_DAMAGE_PROTOCOLS.has(id) ? .8 : 1;}
// Measured local lens/core/leaf centers on the versioned authored packets.
const focusPoints=Object.freeze({'glass-choir':[0,.464,.079],'cinder-orrery':[0,.666,0],'null-canticle':[0,1.263,0],'sable-codex':[0,.015,.299],'thunder-reliquary':[0,.355,.183]});
export const arsenalFocusPoint=id=>Object.hasOwn(focusPoints,id)?focusPoints[id]:null;
// Preserve family and original clocks. Oathglass opts into a new fictional
// narrow light-point presentation; other props keep family footprint.
// Cached by original move object to avoid per-frame allocations.
const variants=new WeakMap();
// One authored flourish per relic gives the shared motion families an
// original anticipation/recovery accent without changing contact clocks.
const signatureActions=Object.freeze({
 'sunken-crown':['rivet-cleave','crown-rise'],
 'ashglass-crescent':['rivet-return','ash-orbit'],
 'eclipse-talon':['weavers-double','eclipse-open'],
 'thornwheel':['survey-rake','thorn-wheel'],
 'carillon-maul':['anvil-drop','carillon-toll'],
 'caldera-axe':['anvil-upper','caldera-bloom'],
 'lantern-glaive':['survey-thrust','lantern-guide'],
 gateward:['aegis-drop','gateward-seal'],
 'rift-talons':['weavers-shear','rift-glimmer']
});
const moveLabels=Object.freeze({
 'sunken-crown':['Crown Sweep','Falling Crown','Royal Return'],
 'ashglass-crescent':['Ash Sweep','Glassfall','Cinder Return'],
 'oathglass-rapier':['Oath Point','Shard Fall','Vow Return'],
 'eclipse-talon':['Eclipse Cross','Night Shear','Twin Return'],
 'thornwheel':['Thorn Extension','Wheel Rake','Briar Check'],
 'carillon-maul':['Great Toll','Bell Drive','Resonant Lift'],
 'caldera-axe':['Caldera Drop','Crater Drive','Ember Lift'],
 'lantern-glaive':['Lantern Line','Beacon Rake','Guide Check'],
 'gateward':['Bastion Shove','Ward Sweep','Seal Drop'],
 'rift-talons':['Rift Cross','Fracture Shear','Echo Sweep']
});
export function arsenalMove(id,base){
 if(!base||!arsenalIsNew(id)||arsenalIsFocus(id))return base;
 const item=newById[id];
 if(base.id!==item.family)return base;
 let entries=variants.get(base);if(!entries){entries=new Map();variants.set(base,entries);}
 if(!entries.has(id)){
  const slot=FORGE_MOVES[item.family]?.indexOf(base)??-1,name=slot>=0?moveLabels[id]?.[slot]:null;
  const skill=signatureActions[id];
  const gesture=id==='oathglass-rapier'&&base.action==='rivet-sweep'?{arsenalGesture:'oath-point',short:'Point',pose:'thrust',angle:.50,width:.48}:skill&&skill[0]===base.action?{arsenalGesture:skill[1]}:{};
  entries.set(id,Object.freeze({...base,...(name?{name}:{}),...gesture,cost:Math.max(1,Math.round(base.cost*item.cost)),damage:Math.max(1,Math.round(base.damage*item.damage))}));
 }
 return entries.get(id);
}
export const arsenalMoveFor=(id,slot=0)=>arsenalMove(id,forgeMoveFor(arsenalFamily(id),slot));
export const arsenalMoves=id=>FORGE_MOVES[arsenalFamily(id)]?.map((m)=>arsenalMove(id,m))??[];
export const arsenalBase=id=>arsenalMove(id,WEAPONS[arsenalFamily(id)]);
