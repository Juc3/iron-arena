// These are art-directed starting points, not weather simulations.
// Sun is a world-space direction; fog density assumes the arena's metre scale.
export const SKY_PRESETS = [
 {
  id:'golden-dawn', name:'Golden Dawn', description:'Copper clouds catch the first light over a cool, clear arena.',
  horizon:'#ffc291', zenith:'#4e6296', low:'#a76569', high:'#ffca99',
  fogColor:'#d5a38e', fogDensity:.015, sunColor:'#ffbf81', sunIntensity:2.42, sun:[-19,10,-24],
  clouds:.52, altitude:44, depth:28, wind:.37, kind:'none', FX:0
 },
 {
  id:'clear-noon', name:'Clear Noon', description:'Hard sunlight and a cobalt sky, with only a few bright streaks overhead.',
  horizon:'#c0e0ef', zenith:'#2675be', low:'#c7dce9', high:'#fff7e7',
  fogColor:'#c4dce4', fogDensity:.006, sunColor:'#fff5e1', sunIntensity:2.85, sun:[-9,32,-12],
  clouds:.18, altitude:66, depth:18, wind:.27, kind:'none', FX:0
 },
 {
  id:'pewter-overcast', name:'Pewter Overcast', description:'High silver cloud layers flatten the sun but leave the far wall visible.',
  horizon:'#c3c9c9', zenith:'#697982', low:'#75828d', high:'#d1d5d4',
  fogColor:'#b0b9bc', fogDensity:.016, sunColor:'#dce4ee', sunIntensity:1.28, sun:[-18,25,-14],
  clouds:.86, altitude:55, depth:35, wind:.48, kind:'none', FX:0
 },
 {
  id:'rain-squall', name:'Rain Squall', description:'A fast low ceiling, slanting rain, and cool gray-blue daylight.',
  horizon:'#8a9da1', zenith:'#344658', low:'#394b59', high:'#b8c8c9',
  fogColor:'#869ca4', fogDensity:.028, sunColor:'#bdcddd', sunIntensity:.98, sun:[-18,18,-22],
  clouds:.92, altitude:25, depth:33, wind:1.31, kind:'rain', FX:.72
 },
 {
  id:'distant-thunder', name:'Distant Thunder', description:'Deep violet storm banks with intermittent flashes beyond the arches.',
  horizon:'#88849d', zenith:'#302c47', low:'#372f4a', high:'#968aa6',
  fogColor:'#79778a', fogDensity:.022, sunColor:'#c9c3e0', sunIntensity:1.16, sun:[19,15,-23],
  clouds:.96, altitude:36, depth:43, wind:1.55, kind:'storm', FX:.66
 },
 {
  id:'rolling-fog', name:'Rolling Fog', description:'Ivory mist swallows the upper galleries while the training floor stays legible.',
  horizon:'#d3d9c5', zenith:'#8faaa8', low:'#929f93', high:'#e7e5d1',
  fogColor:'#b8c3b2', fogDensity:.049, sunColor:'#efe9ce', sunIntensity:1.42, sun:[-24,14,-22],
  clouds:.68, altitude:16, depth:17, wind:.21, kind:'none', FX:0
 },
 {
  id:'sirocco', name:'Sirocco', description:'Amber dust races across the arena under a filtered, sand-colored sun.',
  horizon:'#e7b783', zenith:'#808287', low:'#9a766b', high:'#e1ad7e',
  fogColor:'#c39168', fogDensity:.034, sunColor:'#ffd19a', sunIntensity:1.94, sun:[-25,15,-9],
  clouds:.40, altitude:33, depth:20, wind:1.78, kind:'dust', FX:.7
 },
 {
  id:'winter-snow', name:'Winter Snow', description:'Pale blue light and slow snowflakes under a thick, bright winter sky.',
  horizon:'#d0dfeb', zenith:'#718cac', low:'#899bb1', high:'#e8edf4',
  fogColor:'#c8d7e6', fogDensity:.029, sunColor:'#e6efff', sunIntensity:1.37, sun:[-12,18,-28],
  clouds:.79, altitude:29, depth:30, wind:.39, kind:'snow', FX:.82
 },
 {
  id:'blue-hour', name:'Blue Hour', description:'Indigo overhead, a fading rose horizon, and a clear view across the coliseum.',
  horizon:'#d099af', zenith:'#222f66', low:'#493e68', high:'#d093b0',
  fogColor:'#83819e', fogDensity:.013, sunColor:'#e3abc2', sunIntensity:1.27, sun:[19,9,-27],
  clouds:.42, altitude:58, depth:23, wind:.49, kind:'none', FX:0, arenaLights:.42
 },
 {
  id:'moonlit-night', name:'Moonlit Night', description:'A blue-silver moon cuts through thin clouds; braziers stay warm against the stone.',
  horizon:'#536585', zenith:'#121c3d', low:'#394667', high:'#9ba9cc',
  fogColor:'#526386', fogDensity:.012, sunColor:'#bed2ff', sunIntensity:1.09, sun:[-15,23,-24],
  clouds:.29, altitude:65, depth:22, wind:.26, kind:'none', FX:0, arenaLights:.73
 },
 {
  id:'foundry-midnight', name:'Foundry Midnight',
  description:'A near-black sky over indigo stone. Amber and blue arc lamps light the galleries, cutting small beams through the haze.',
  horizon:'#213450', zenith:'#030817', low:'#101c33', high:'#334b76',
  fogColor:'#192b45', fogDensity:.021, sunColor:'#9fbaff', sunIntensity:.37, sun:[-14,16,-24],
  clouds:.36, altitude:64, depth:22, wind:.24, kind:'none', FX:0, arenaLights:1,
  lightBalance:{fill:.37,rim:.47,probe:.30,gate:.41,exposure:1.03}
 }
];
