/**
 * Iron Arena: original fictional game props projected from the approved
 * generated model-art references. The front and side images govern shape,
 * color and ornament. These geometry values are visual game-scene units only.
 * This factory produces true indexed volumetric, closed-surface meshes,
 * including the ornamental open spaces; never screen-facing art billboards.
 * PBR atlases are loaded lazily, with a solid fallback for non-browser audits.
 */
const ART={"sunken-crown":{"source":"01-sunken-crown.png","front":[1090,15,1355,995],"side":[1360,15,1522,995],"origin":[136,120],"xScale":0.00163,"flip":1,"yMap":[[0,-0.175],[60,-0.115],[120,0],[180,0.119],[212,0.16],[965,1.1],[980,1.118]],"grip":[[0,1.1],[52,1.35],[67,2.05],[155,2.05],[177,1.45],[194,1.0],[980,1.0]],"outline":[[136,8],[144,10],[151,16],[155,27],[156,38],[152,50],[145,58],[144,64],[145,77],[146,95],[147,116],[147,145],[148,176],[154,184],[166,195],[175,185],[183,176],[186,188],[198,204],[215,219],[235,232],[249,250],[255,268],[253,295],[247,292],[238,283],[228,286],[219,302],[215,327],[214,347],[222,361],[211,360],[211,409],[214,431],[225,449],[227,456],[218,458],[210,517],[209,551],[203,585],[204,612],[202,628],[195,679],[190,738],[183,770],[172,810],[161,866],[151,913],[139,970],[128,917],[113,864],[97,810],[84,776],[77,743],[70,684],[66,635],[65,611],[61,583],[59,548],[54,522],[53,484],[48,458],[45,452],[51,447],[57,432],[59,408],[59,356],[48,363],[53,343],[54,323],[49,304],[38,287],[30,286],[18,296],[17,274],[21,255],[29,240],[40,229],[54,219],[71,205],[80,191],[86,177],[89,185],[96,196],[111,192],[121,186],[125,176],[125,147],[125,122],[125,97],[125,70],[127,64],[124,57],[118,50],[114,39],[114,27],[119,16],[126,10]],"holes":[[[84,366],[84,354],[90,340],[99,332],[108,329],[116,334],[124,347],[125,359],[125,430],[120,443],[112,451],[103,454],[94,450],[87,441],[84,428]],[[148,359],[151,347],[157,336],[167,329],[176,333],[185,342],[191,354],[191,366],[191,428],[187,442],[180,451],[171,454],[160,450],[152,443],[148,430]],[[103,492],[106,478],[113,471],[120,470],[125,475],[126,486],[126,558],[123,574],[117,579],[110,576],[105,568],[103,555]],[[147,486],[151,474],[158,471],[167,475],[172,486],[172,556],[170,568],[164,578],[156,579],[150,571],[147,559]]],"thickness":[[0,0.014],[20,0.039],[45,0.037],[64,0.043],[90,0.046],[151,0.046],[178,0.049],[192,0.064],[225,0.078],[250,0.082],[280,0.071],[310,0.057],[356,0.055],[450,0.045],[500,0.045],[550,0.038],[600,0.041],[700,0.034],[766,0.032],[850,0.014],[930,0.005],[980,0.001]],"sideC":[[0,83],[200,83],[380,84],[600,85],[980,87]],"sideW":[[0,9],[20,15],[45,15],[75,9],[150,9],[180,11],[225,24],[250,29],[280,24],[356,17],[450,16],[550,17],[650,11],[766,8],[850,5],[930,2],[980,1]],"palette":"#75746b","bodyDepth":0.74,"wrapRange":[63,179]},"ashglass-crescent":{"source":"02-ashglass-crescent.png","front":[1087,35,1327,925],"side":[1370,35,1513,925],"origin":[157,106],"xScale":0.00144,"flip":1,"yMap":[[0,-0.16],[28,-0.145],[106,0],[169,0.118],[187,0.142],[881,1.016],[890,1.03]],"grip":[[0,1.1],[30,1.4],[65,1.67],[130,1.67],[160,1.35],[177,1.0],[890,1.0]],"outline":[[211,6],[222,9],[228,18],[228,29],[222,39],[211,47],[199,48],[190,58],[183,72],[177,88],[174,104],[174,128],[174,147],[173,162],[182,164],[184,172],[184,181],[198,190],[213,203],[225,217],[217,219],[202,220],[187,225],[174,241],[163,256],[157,283],[156,307],[159,325],[168,346],[174,355],[166,359],[164,373],[167,399],[169,435],[172,474],[172,520],[167,578],[161,618],[150,664],[137,713],[120,750],[100,787],[83,814],[64,837],[43,856],[19,878],[43,847],[64,817],[82,786],[95,752],[103,719],[112,679],[117,633],[121,589],[119,549],[114,504],[108,465],[100,431],[89,399],[77,373],[68,359],[50,352],[55,337],[58,319],[65,308],[70,280],[60,272],[53,267],[47,257],[40,269],[34,248],[28,228],[27,201],[30,178],[35,160],[42,148],[67,163],[79,174],[77,157],[78,145],[88,128],[96,122],[99,143],[106,157],[120,171],[139,178],[142,165],[142,144],[141,127],[144,106],[149,89],[157,68],[166,50],[177,35],[185,23],[198,10]],"holes":[],"thickness":[[0,0.01],[15,0.039],[36,0.04],[55,0.045],[100,0.045],[140,0.045],[172,0.05],[199,0.077],[225,0.067],[260,0.049],[320,0.048],[350,0.045],[420,0.04],[520,0.035],[620,0.027],[720,0.02],[800,0.011],[890,0.001]],"sideC":[[0,82],[55,77],[125,71],[200,70],[280,63],[350,62],[500,64],[700,65],[890,60]],"sideW":[[0,6],[20,15],[40,13],[80,13],[145,12],[178,28],[215,29],[250,20],[320,19],[350,20],[440,16],[560,14],[720,8],[800,5],[890,1]],"palette":"#9d7958","bodyDepth":0.84,"wrapRange":[47,163]},"oathglass-rapier":{"source":"03-oathglass-rapier.png","front":[1198,25,1379,967],"side":[1430,25,1525,967],"origin":[91,124],"xScale":0.00168,"flip":1,"yMap":[[0,-0.175],[68,-0.104],[124,0],[177,0.116],[208,0.16],[942,1.11]],"grip":[[0,1.0],[60,1.3],[82,2.25],[165,2.25],[181,1.15],[207,1],[942,1]],"outline":[[92,7],[103,9],[109,16],[113,29],[112,42],[108,60],[103,68],[101,74],[104,81],[102,92],[101,114],[102,166],[106,169],[107,178],[102,182],[118,193],[138,201],[152,211],[165,222],[167,247],[172,252],[169,257],[157,254],[128,272],[111,285],[105,297],[108,315],[113,331],[108,342],[102,370],[101,410],[99,450],[99,550],[98,650],[94,809],[91,928],[87,809],[84,650],[82,550],[81,450],[80,410],[79,370],[73,342],[73,331],[79,315],[78,297],[71,285],[57,272],[31,258],[18,256],[10,257],[12,250],[17,246],[18,221],[31,208],[54,196],[77,185],[82,179],[76,177],[77,169],[80,167],[80,139],[79,114],[80,91],[78,83],[80,73],[79,68],[75,60],[71,45],[70,30],[75,15],[82,10]],"holes":[[[24,224],[36,214],[57,207],[77,199],[76,223],[67,233],[57,235],[30,245],[24,244]],[[25,252],[52,243],[64,240],[78,242],[78,268],[72,280],[58,269],[44,263]],[[105,199],[127,208],[145,215],[159,224],[160,243],[153,245],[125,237],[114,234],[106,224]],[[105,243],[117,240],[130,243],[157,251],[145,258],[127,269],[113,278],[105,269]]],"thickness":[[0,0.014],[20,0.045],[43,0.045],[70,0.029],[90,0.046],[158,0.046],[180,0.046],[208,0.057],[236,0.066],[251,0.057],[273,0.047],[300,0.026],[335,0.024],[400,0.014],[500,0.011],[650,0.009],[800,0.005],[942,0.001]],"sideC":[[0,49],[30,43],[70,45],[120,46],[190,46],[236,47],[275,45],[340,45],[942,47]],"sideW":[[0,10],[22,22],[50,19],[70,11],[90,9],[166,9],[200,17],[235,25],[250,25],[275,12],[335,8],[400,6],[550,5],[700,3],[850,2],[942,1]],"palette":"#aaa9a0","bodyDepth":0.66,"wrapRange":[84,169]},"eclipse-talon":{"source":"04-eclipse-talon.png","front":[1105,190,1345,795],"side":[1355,190,1430,795],"origin":[104,125],"xScale":0.00178,"flip":-1,"yMap":[[0,-0.175],[47,-0.115],[125,0],[184,0.112],[205,0.151],[597,0.676],[605,0.685]],"grip":[[0,1.0],[58,1.2],[75,1.4],[165,1.4],[183,1.18],[205,1],[605,1]],"outline":[[111,16],[122,25],[125,35],[117,31],[105,27],[102,36],[95,42],[99,54],[112,75],[121,97],[127,119],[131,144],[133,166],[137,179],[135,193],[144,201],[139,218],[146,230],[157,236],[172,234],[190,224],[200,210],[205,196],[203,181],[198,165],[184,152],[169,143],[183,147],[198,159],[211,179],[219,200],[225,218],[223,247],[219,266],[210,296],[200,313],[212,285],[212,267],[203,249],[191,245],[180,249],[172,263],[174,275],[171,287],[177,318],[181,349],[179,373],[173,396],[174,414],[164,400],[156,387],[149,404],[147,430],[132,466],[118,488],[94,521],[61,554],[28,580],[8,594],[27,571],[46,544],[63,516],[80,480],[86,448],[91,415],[94,385],[84,371],[85,348],[84,325],[79,301],[69,288],[62,281],[45,267],[41,250],[42,242],[34,237],[31,231],[42,225],[61,217],[75,206],[80,193],[81,184],[78,176],[81,165],[82,148],[80,128],[76,111],[69,91],[61,74],[58,67],[51,72],[48,61],[43,63],[35,72],[29,63],[34,53],[47,37],[65,24],[84,17],[98,14]],"holes":[],"thickness":[[0,0.008],[23,0.031],[50,0.04],[78,0.045],[150,0.045],[175,0.052],[205,0.05],[235,0.064],[260,0.075],[285,0.071],[315,0.054],[375,0.043],[440,0.033],[507,0.023],[555,0.011],[605,0.001]],"sideC":[[0,47],[55,47],[145,47],[210,47],[260,48],[330,47],[440,46],[605,47]],"sideW":[[0,5],[30,10],[65,13],[150,12],[175,13],[225,23],[268,28],[315,21],[400,16],[500,7],[605,1]],"palette":"#60564f","bodyDepth":0.78,"wrapRange":[66,181]},"thornwheel":{"source":"05-thornwheel.png","front":[935,65,1375,899],"side":[1400,65,1480,899],"origin":[141,447],"xScale":0.002,"flip":1,"yMap":[[0,1.53],[25,1.49],[145,1.21],[300,0.73],[370,0.44],[385,0.37],[447,0],[476,-0.15],[520,-0.22],[690,-0.45],[817,-0.65],[834,-0.67]],"grip":[[0,1],[295,1],[340,1.33],[377,1.85],[475,1.85],[500,1.3],[834,1]],"outline":[[60,65],[80,40],[95,32],[119,23],[142,23],[168,28],[191,35],[208,43],[224,45],[246,50],[273,60],[303,73],[330,93],[355,112],[375,133],[395,157],[410,180],[419,208],[424,235],[423,261],[420,282],[419,254],[412,222],[400,198],[380,180],[362,164],[344,153],[329,148],[312,150],[320,141],[298,138],[280,140],[261,148],[247,159],[253,143],[247,132],[239,125],[225,120],[209,121],[199,124],[191,130],[185,140],[186,148],[195,151],[185,158],[183,171],[181,180],[177,180],[174,193],[167,204],[166,207],[152,218],[151,236],[150,260],[150,280],[148,290],[153,295],[155,312],[149,322],[149,365],[149,375],[150,388],[150,474],[154,478],[153,492],[149,500],[149,620],[153,636],[154,650],[149,656],[149,720],[145,744],[153,752],[153,761],[159,770],[158,781],[152,790],[148,800],[142,819],[137,800],[131,790],[125,781],[125,770],[132,760],[128,751],[137,741],[132,720],[132,657],[126,652],[126,639],[132,631],[132,502],[126,494],[126,481],[131,475],[131,385],[131,365],[132,322],[125,312],[126,296],[132,290],[131,277],[126,253],[125,232],[118,213],[112,209],[101,216],[102,203],[87,198],[72,205],[78,193],[74,177],[56,177],[67,169],[74,164],[76,150],[68,142],[84,145],[95,130],[98,115],[108,120],[104,94],[102,80],[95,67],[83,60],[70,59]],"holes":[[[109,87],[110,76],[117,70],[124,70],[131,78],[131,98],[125,108],[117,111],[112,105]],[[101,139],[113,132],[125,130],[130,136],[131,156],[131,187],[126,200],[112,200],[100,193],[92,185],[86,176],[86,165],[90,152]],[[153,164],[158,151],[164,157],[168,167],[165,180],[159,189],[153,192],[152,184]]],"thickness":[[0,0.007],[25,0.032],[55,0.059],[95,0.069],[145,0.068],[180,0.058],[210,0.047],[260,0.042],[295,0.051],[330,0.044],[380,0.043],[475,0.043],[500,0.036],[620,0.033],[650,0.044],[700,0.032],[750,0.044],[780,0.052],[834,0.002]],"sideC":[[0,43],[100,40],[180,31],[245,29],[300,32],[420,31],[500,32],[650,32],[834,37]],"sideW":[[0,7],[25,13],[60,23],[100,22],[170,24],[210,20],[270,9],[300,14],[380,11],[475,11],[500,8],[620,8],[650,11],[700,8],[750,11],[780,18],[834,1]],"palette":"#837a61","bodyDepth":0.66,"wrapRange":[324,743]}};
export const BLADE_PROP_IDS=Object.freeze(Object.keys(ART));
const caches=new WeakMap();
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function sample(rows,y){
 if(y<=rows[0][0])return rows[0][1];
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i];
  if(y<=b[0])return lerp(a[1],b[1],(y-a[0])/(b[0]-a[0]));
 }
 return rows.at(-1)[1];
}
const ringKey=(a,b)=>a<b?a+','+b:b+','+a;
function intervals(rings,y){
 const intersections=[];
 for(const ring of rings)for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length];
  if((a[1]>y)===(b[1]>y))continue;
  intersections.push(lerp(a[0],b[0],(y-a[1])/(b[1]-a[1])));
 }
 intersections.sort((a,b)=>a-b);
 const spans=[];
 for(let j=0;j+1<intersections.length;j+=2)spans.push([intersections[j],intersections[j+1]]);
 return spans;
}
function closestSpan(rings,x,y){
 let spans=intervals(rings,y);if(!spans.length)spans=intervals(rings,y+.01);if(!spans.length)spans=intervals(rings,y-.01);
 if(!spans.length)return [x,x];
 let best=spans[0],d=Infinity;
 for(const s of spans){
  const dist=Math.max(0,s[0]-x,x-s[1]);
  if(dist<d){best=s;d=dist;}if(!dist)return s;
 }
 return best;
}
function wrapSpan(spec,y){return closestSpan([spec.outline,...spec.holes],spec.origin[0],y);}
function isWrap(spec,p){
 const [x,y]=p,[lo,hi]=spec.wrapRange;
 if(y<lo||y>hi)return false;
 const span=wrapSpan(spec,y);
 return x>=span[0]-.2&&x<=span[1]+.2;
}
function edgeDistance(rings,x,y){
 let d=Infinity;
 for(const r of rings)for(let i=0;i<r.length;i++){
  const a=r[i],b=r[(i+1)%r.length],dx=b[0]-a[0],dy=b[1]-a[1];
  const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/Math.max(dx*dx+dy*dy,1e-8),0,1);
  d=Math.min(d,Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t));
 }
 return d;
}
function transformedPoint(spec,point){
 const [x,y]=point, factor=sample(spec.grip,y),span=closestSpan([spec.outline,...spec.holes],x,y);
 const center=(span[0]+span[1])*.5;
 const xx=factor>1.001?center+(x-center)*factor:x;
 let gx=(xx-spec.origin[0])*spec.xScale*spec.flip,gy=sample(spec.yMap,y);
 // Fit the paired props to the actual game hand's compact sleeve. This
 // localized contour fit leaves the artist's head and crescent intact.
 if(spec.source.startsWith('04-')){
  gx*=1-.23*(1-smooth((Math.abs(gy)-.055)/.068));
  // Taper the heel where the armored cuff closes during the return.
  if(gy<-.048)gx*=1-.38*smooth((-gy-.048)/.037);
  // Compact the inward decorated cheek only where its paired visual
  // presentation crosses the mirrored prop; preserve the outer crescent.
  if(gx<0&&gy>.14&&gy<.59)gx*=1-.31*smooth((gy-.14)/.045)*(1-smooth((gy-.48)/.11));
 }
 if(spec.source.startsWith('02-')&&gy<-.058)gx*=1-.26*smooth((-gy-.058)/.048);
 return [gx,gy];
}
function relief(id,x,y){
 function medal(cx,cy,r,amp){
  const t=Math.hypot((x-cx)/r,(y-cy)/r);
  return amp*(Math.exp(-(((t-.83)/.075)**2))+.35*Math.exp(-(((t-.36)/.33)**2)));
 }
 switch(id){
 case 'sunken-crown':return medal(136,257,47,.014)+medal(136,33,18,.006);
 case 'ashglass-crescent':return medal(174,205,25,.013)+medal(74,338,8,.006)+medal(210,22,14,.005);
 case 'oathglass-rapier':{
  let tx=Math.abs(x-91)/21,ty=Math.abs(y-241)/35;
  return Math.max(0,1-tx-ty)*.035+medal(91,30,19,.004);
 }
 case 'eclipse-talon':return medal(102,266,29,.016);
 case 'thornwheel':return medal(130,165,49,.009)+medal(140,776,15,.007);
 }
 return 0;
}
function depthAt(spec,id,p,boundary){
 const [x,y]=p,ring=[spec.outline,...spec.holes];
 let half=sample(spec.thickness,y);const gy=sample(spec.yMap,y);
 if(id==='eclipse-talon'&&gy<-.048)half*=1-.40*smooth((-gy-.048)/.039);
 if(id==='ashglass-crescent'&&gy<-.058)half*=1-.31*smooth((-gy-.058)/.048);
 if(id==='oathglass-rapier'&&gy<-.090)half*=1-.36*smooth((-gy-.090)/.044);
 // Actual source side references show thinner outskirts of the ivory fan,
 // bronze hook and long crescent than at the central shoulders.
 if(id==='ashglass-crescent'&&x<141&&y>119&&y<267){
  const taper=smooth((141-x)/24)*smooth((y-119)/9)*smooth((267-y)/11);
  half*=1-.49*taper;
 }
 if(id==='eclipse-talon'&&x>154&&y>141&&y<315)half*=1-.44*smooth((x-154)/36);
 if(id==='thornwheel'&&x>190&&y<285)half*=1-.73*smooth((x-190)/218);
 const s=closestSpan(ring,x,y);
 const width=Math.max(.01,s[1]-s[0]);
 const tx=clamp((x-s[0])/width,0,1);
 // Broad central raised face, tapered chamfer near each actual outline
 // and negative-space boundary, with shape-dependent surface curvature.
 const d=edgeDistance(ring,x,y);
 const roll=boundary?0:Math.max(0,1-Math.abs(2*tx-1)**1.65);
 const edgeRise=smooth(d/Math.max(5,Math.min(13,width*.24)));
 const profile=smooth(Math.max(0,roll))*edgeRise;
 const sideEdge=clamp(.20+spec.bodyDepth*.09,.2,.3);
 const grip=sample(spec.grip,y)>1.25;
 const rise=grip?Math.sin(Math.PI*tx)**.62*edgeRise:profile;
 const e=boundary?0:edgeRise;
 let zmax=half*(sideEdge+(1-sideEdge)*rise)+relief(id,x,y)*e;
 if(isWrap(spec,p)){
  const [lo,hi]=spec.wrapRange,blend=smooth((y-lo)/5)*smooth((hi-y)/5);
  // A round/elliptical sleeve cross section replaces the flat edge at the
  // palm. It remains narrow at the traced silhouette and has no step at
  // the exposed ends of the collar.
  const round=half*Math.sqrt(Math.max(0,1-(2*tx-1)**2));
  zmax=lerp(zmax,Math.max(.0005,round),blend);
 }
 // Solid low domes for the illustrated medallion centers, bounded
 // by the measured overall side silhouette. These are geometric relief,
 // not duplicated image stickers.
 function boss(cx,cy,r,base,amp){
  const q=Math.hypot((x-cx)/r,(y-cy)/r),mix=(1-smooth((q-.87)/.20))*edgeRise;
  const dome=base+amp*(.35*Math.max(0,1-q*q)+.65*Math.exp(-(((q-.77)/.10)**2)));
  zmax=lerp(zmax,dome,mix);
 }
 if(id==='sunken-crown')boss(136,257,44,.066,.020);
 if(id==='ashglass-crescent')boss(174,205,22,.060,.013);
 if(id==='eclipse-talon')boss(102,266,25,.063,.012);
 if(id==='thornwheel'){
  const q=Math.hypot((x-132)/49,(y-165)/49);
  const raised=Math.exp(-(((q-.92)/.08)**2))*edgeRise;
  zmax=lerp(zmax,.043+.009*raised,raised*.72);
 }
 if(id==='ashglass-crescent'&&x<147&&y>120&&y<270){
  const segs=[[[42,149],[144,186]],[[27,201],[134,208]],[[36,250],[129,231]]];
  for(const [a,b] of segs){
   const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1);
   const dist=Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t);
   zmax+=.0054*Math.exp(-((dist/3)**2))*edgeRise;
  }
 }
 let center=(sample(spec.sideC,y)-sample(spec.sideC,spec.origin[1]))*spec.xScale*.25;
 if(id==='oathglass-rapier'&&y>13&&y<71){
  // A small sculpted effigy face on the upper finial, rather than a flat
  // face with a surrounding rectangle. Rear cross-section stays rounded.
  const nose=Math.exp(-(((x-91)/5)**2+((y-43)/8)**2))*edgeRise*.008;
  zmax+=nose*.5;center+=nose*.5;
 }
 return [Math.max(.00048,zmax),center];
}
function geometry(T,spec,id){
 const rings=[spec.outline,...spec.holes];
 const pts=rings.flat().map(p=>p.slice());
 const mapped=pts.map((p,i)=>{const q=transformedPoint(spec,p);q[0]+=Math.sin(i*13.127)*.000012;q[1]+=Math.cos(i*9.413)*.000012;return q;});
 let offset=0;const vectors=rings.map(r=>r.map(()=>new T.Vector2(...mapped[offset++])));
 let triangles=T.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1));
 // Ensure stable front orientation; mirrored artist references still make
 // correctly wound faces and nonnegative indexed areas.
 function orient(t){const a=mapped[t[0]],b=mapped[t[1]],c=mapped[t[2]],cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(cross<0)return[t[0],t[2],t[1]];return t;}
 triangles=triangles.map(orient);
 // Conforming edge refinement: shared edge midpoint indexes prevent
 // T-junctions along curved surfaces and preserve every traced aperture.
 const maxLen=id==='thornwheel'?.052:id==='sunken-crown'?.035:id==='oathglass-rapier'?.050:.035;
 for(let pass=0;pass<10;pass++){
  const marks=new Map();
  for(const tri of triangles)for(let i=0;i<3;i++){
   const a=tri[i],b=tri[(i+1)%3],u=mapped[a],v=mapped[b],key=ringKey(a,b);
   const p=[(pts[a][0]+pts[b][0])*.5,(pts[a][1]+pts[b][1])*.5];
   const wrapped=isWrap(spec,p),dx=Math.abs(u[0]-v[0]),dy=Math.abs(u[1]-v[1]);
   const local=id==='sunken-crown'?Math.hypot(p[0]-136,p[1]-257)<50:id==='ashglass-crescent'?Math.hypot(p[0]-174,p[1]-205)<28:id==='eclipse-talon'?Math.hypot(p[0]-102,p[1]-266)<33:id==='oathglass-rapier'?p[1]<71:false;
   const refine=wrapped?(dx>.013||dy>(id==='thornwheel'?.095:.032)):Math.hypot(dx,dy)>(local?.015:maxLen);
   if(marks.has(key)||!refine)continue;
   const mp=[(u[0]+v[0])*.5,(u[1]+v[1])*.5];
   marks.set(key,pts.length);pts.push(p);mapped.push(mp);
  }
  if(!marks.size)break;
  const next=[];
  for(const [a,b,c] of triangles){
   const ab=marks.get(ringKey(a,b)),bc=marks.get(ringKey(b,c)),ca=marks.get(ringKey(c,a));
   if(ab!==undefined&&bc!==undefined&&ca!==undefined){next.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);}
   else if(ab!==undefined&&bc!==undefined){next.push([b,bc,ab],[a,ab,c],[ab,bc,c]);}
   else if(bc!==undefined&&ca!==undefined){next.push([c,ca,bc],[b,bc,a],[bc,ca,a]);}
   else if(ca!==undefined&&ab!==undefined){next.push([a,ab,ca],[c,ca,b],[ca,ab,b]);}
   else if(ab!==undefined){next.push([a,ab,c],[ab,b,c]);}
   else if(bc!==undefined){next.push([b,bc,a],[bc,c,a]);}
   else if(ca!==undefined){next.push([c,ca,b],[ca,a,b]);}
   else next.push([a,b,c]);
  }
  triangles=next.map(orient);
 }
 // Exact directed boundary edges emerge from the same triangulation.
 const edges=new Map();
 for(const tri of triangles)for(let i=0;i<3;i++){
  const a=tri[i],b=tri[(i+1)%3],key=ringKey(a,b);
  if(edges.has(key))edges.get(key).count++;
  else edges.set(key,{a,b,count:1});
 }
 const boundaryEdges=[...edges.values()].filter(e=>e.count===1);
 const boundaryIds=new Set(boundaryEdges.flatMap(e=>[e.a,e.b]));
 const z=pts.map((p,i)=>depthAt(spec,id,p,boundaryIds.has(i)));
 const fw=spec.front[2]-spec.front[0],fh=spec.front[3]-spec.front[1];
 const sw=spec.side[2]-spec.side[0];
 const [fp,fu,fi]=[[],[],[]],V=pts.length;
 for(const sign of [1,-1])for(let i=0;i<pts.length;i++){
  const [x,y]=mapped[i], [m,center]=z[i];
  fp.push(x,y,center+sign*m);fu.push(pts[i][0]/fw,1-pts[i][1]/fh);
 }
 for(const [a,b,c] of triangles)fi.push(a,b,c,a+V,c+V,b+V);
 // Separate material assignment for narrow side-surface loops, but the
 // wall and face coordinates remain identical along the stitched seam.
 const edgeSlots={outer:{p:[],u:[],i:[],slots:new Map()},inner:{p:[],u:[],i:[],slots:new Map()}};
 function ev(target,i,frac){
  const {p:ep,u:eu,slots}=target,key=i+':'+frac;
  if(slots.has(key))return slots.get(key);
  const [x,y]=mapped[i],[[,rawY],[m,center]]=[pts[i],z[i]];
  const idx=ep.length/3;ep.push(x,y,center+frac*m);
  const u=sample(spec.sideC,rawY)+frac*sample(spec.sideW,rawY);
  eu.push(clamp(u/sw,0,1),1-rawY/fh);slots.set(key,idx);return idx;
 }
 const walls=[1,0,-1];
 for(const {a,b} of boundaryEdges){
  const mid=[(pts[a][0]+pts[b][0])*.5,(pts[a][1]+pts[b][1])*.5];
  // Inner apertures are restrained exposed metal. The artist's side
  // panels are not projected repeatedly across every Gothic window.
  const inner=spec.holes.length&&edgeDistance(spec.holes,...mid)<edgeDistance([spec.outline],...mid);
  const target=edgeSlots[inner?'inner':'outer'];
  for(let i=0;i<walls.length-1;i++){
   const u=walls[i],v=walls[i+1],a0=ev(target,a,u),a1=ev(target,a,v),b0=ev(target,b,u),b1=ev(target,b,v);
   target.i.push(a0,a1,b1,a0,b1,b0);
  }
 }
 function out(pos,uv,index,normals=null){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  if(normals)g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));else g.computeVertexNormals();
  g.computeBoundingBox();g.computeBoundingSphere();return g;
 }
 // Calculate continuous front/back surface normals before the material
 // split so round sleeves and ceramic/metal shoulders transition cleanly.
 const all=out(fp,fu,fi),ns=all.getAttribute('normal');
 const body={p:[],u:[],i:[],n:[],map:new Map()},wrap={p:[],u:[],i:[],n:[],map:new Map()},rear={p:[],u:[],i:[],n:[],map:new Map()};
 function uvWrap(index){
  const i=index%V,sign=index<V?1:-1,[x,y]=pts[i],s=wrapSpan(spec,y);
  const sn=clamp(2*(x-s[0])/Math.max(.01,s[1]-s[0])-1,-1,1),cs=sign*Math.sqrt(Math.max(0,1-sn*sn));
  return [(Math.atan2(sn,cs)+Math.PI)/(2*Math.PI),1-y/fh];
 }
 function add(target,index,uv,key){
  if(!target.map.has(key)){
   target.map.set(key,target.p.length/3);target.p.push(fp[index*3],fp[index*3+1],fp[index*3+2]);target.u.push(...uv);
   target.n.push(ns.getX(index),ns.getY(index),ns.getZ(index));
  }target.i.push(target.map.get(key));
 }
 for(let k=0;k<fi.length;k+=3){
  const tri=[fi[k],fi[k+1],fi[k+2]];
  if(tri.every(i=>isWrap(spec,pts[i%V]))){
   const uv=tri.map(uvWrap),spread=Math.max(...uv.map(v=>v[0]))-Math.min(...uv.map(v=>v[0]));
   for(let j=0;j<3;j++){const u=uv[j];if(spread>.5&&u[0]<.5)u[0]+=1;add(wrap,tri[j],u,tri[j]+'|'+(u[0]>=1?1:0));}
  }else {const target=id==='oathglass-rapier'&&tri.every(i=>i>=V&&pts[i%V][1]<78)?rear:body;for(const i of tri)add(target,i,[fu[i*2],fu[i*2+1]],i);}
 }
 all.dispose();
 const meshes={faces:out(body.p,body.u,body.i,body.n)};
 if(wrap.i.length)meshes.wrap=out(wrap.p,wrap.u,wrap.i,wrap.n);if(rear.i.length)meshes.rear=out(rear.p,rear.u,rear.i,rear.n);
 if(edgeSlots.outer.i.length){const e=edgeSlots.outer;meshes.edges=out(e.p,e.u,e.i);}
 if(edgeSlots.inner.i.length){const e=edgeSlots.inner;meshes.apertures=out(e.p,e.u,e.i);}
 return {...meshes,info:{openWindows:spec.holes.length,polygonVertices:rings.flat().length,faceTriangles:fi.length/3,edgeTriangles:(edgeSlots.outer.i.length+edgeSlots.inner.i.length)/3,wrappedTriangles:wrap.i.length/3}};
}
function textures(T,id,onError){
 // Node audits intentionally don't need a DOM or asynchronous PNG decode.
 // In browser the texture object is returned immediately; source is fetched
 // once per prop and cached with the template. No render-time allocation.
 if(typeof document==='undefined')return null;
 const loader=new T.TextureLoader(),map=name=>{
  const t=loader.load(new URL('./arsenal-textures/blades/'+id+'-'+name+'.webp',import.meta.url).href,undefined,undefined,()=>queueMicrotask(()=>onError?.(name)));
  t.name=id+' '+name;t.anisotropy=2;
  if(name==='face'||name==='edge'||name==='emission'||name==='wrap'||name==='rear-finial')t.colorSpace=T.SRGBColorSpace;if(name==='wrap')t.wrapS=T.RepeatWrapping;
  return t;
 };
 return {face:map('face'),edge:map('edge'),normal:map('normal'),orm:map('orm'),emission:map('emission'),wrap:map('wrap'),rear:id==='oathglass-rapier'?map('rear-finial'):null};
}
function template(T,id){
 const spec=ART[id],built=geometry(T,spec,id),root=new T.Group();
 const failed=new Set(),tex=textures(T,id,name=>{
  failed.add(name);
  const m=name==='edge'?edgeMaterial:name==='wrap'?sleeveMaterial:name==='rear-finial'?rearMaterial:faceMaterial;
  if(name==='face'||name==='edge'||name==='wrap'||name==='rear-finial'){m.map=null;m.color.set(name==='wrap'?0x514942:spec.palette);}
  if(name==='normal')m.normalMap=null;
  if(name==='orm'){m.roughnessMap=null;m.metalnessMap=null;m.roughness=.48;m.metalness=.54;}
  if(name==='emission'){m.emissiveMap=null;m.emissiveIntensity=0;}
  m.needsUpdate=true;root.userData.failedArtAtlases=[...failed];
 });
 const faceMaterial=new T.MeshStandardMaterial({color:tex?0xffffff:spec.palette,metalness:tex?1:.55,roughness:tex?1:.4,envMapIntensity:.8});
 faceMaterial.name=id+' weathered printed PBR face';
 if(tex){faceMaterial.map=tex.face;faceMaterial.normalMap=tex.normal;faceMaterial.normalScale.set(.56,.56);faceMaterial.roughnessMap=tex.orm;faceMaterial.metalnessMap=tex.orm;faceMaterial.emissiveMap=tex.emission;faceMaterial.emissive=new T.Color(0xffffff);faceMaterial.emissiveIntensity=.22;}
 const edgeMaterial=new T.MeshStandardMaterial({color:tex?0xffffff:spec.palette,metalness:.67,roughness:.42,envMapIntensity:.92});
 if(tex)edgeMaterial.map=tex.edge;
 edgeMaterial.name=id+' sculpted edge relief';
 const sleeveMaterial=new T.MeshStandardMaterial({color:tex?0xffffff:0x514942,metalness:.24,roughness:.63,envMapIntensity:.62});
 if(tex)sleeveMaterial.map=tex.wrap;
 sleeveMaterial.name=id+' rounded artist-textured grip';
 const rearMaterial=new T.MeshStandardMaterial({color:tex?0xffffff:0xb5ab97,metalness:.15,roughness:.52,envMapIntensity:.6});if(tex?.rear)rearMaterial.map=tex.rear;rearMaterial.name=id+' rear effigy ivory';
 const innerColor=id==='sunken-crown'?0x79634a:id==='thornwheel'?0x987144:0xa58a60;
 const apertureMaterial=new T.MeshStandardMaterial({color:innerColor,metalness:.64,roughness:.48,envMapIntensity:.7});
 apertureMaterial.name=id+' exposed aperture inner metal';
 for(const [key,m] of [['faces',faceMaterial],['edges',edgeMaterial],['wrap',sleeveMaterial],['apertures',apertureMaterial],['rear',rearMaterial]]){
  if(!built[key])continue;
  const mesh=new T.Mesh(built[key],m);mesh.name='arsenal-'+id+'-'+key;mesh.castShadow=false;mesh.receiveShadow=true;root.add(mesh);
 }
 // Explicit faceted crystal volume: the artist's duelist cage has genuine
 // openings, not black painted holes. The central jewel emerges on both
 // visible sides and remains joined to the illustrated central structure.
 if(id==='oathglass-rapier'){
  const [cx,cy]=transformedPoint(spec,[91,241]);
  const gx=.030,gy=.047,outline=[[0,gy],[gx*.24,gy*.22],[gx,0],[gx*.24,-gy*.22],[0,-gy],[-gx*.24,-gy*.22],[-gx,0],[-gx*.24,gy*.22]];
  const pos=[cx,cy,.051,cx,cy,-.051],ix=[];
  for(const [x,y] of outline)pos.push(cx+x,cy+y,0);
  for(let i=0;i<8;i++){let a=2+i,b=2+(i+1)%8;ix.push(0,b,a,1,a,b);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  // Faceted faces retain a visible gem-like star at gameplay distance.
  const faceted=g.toNonIndexed();g.dispose();faceted.computeVertexNormals();
  const m=new T.MeshStandardMaterial({color:0x98c9ff,metalness:.15,roughness:.24,emissive:0x223e90,emissiveIntensity:.24});
  const mesh=new T.Mesh(faceted,m);mesh.name='oathglass-faceted-star';mesh.receiveShadow=true;root.add(mesh);
 }
 root.name=id;root.userData.arsenalId=id;root.userData.artProjection='Original artist sheet (front/side), sculpted volume';root.userData.artMetrics=built.info;
 return root;
}
export function createBladeProp(T,requestedId,{mirror=false}={}){
 const id=String(requestedId);
 if(!Object.hasOwn(ART,id))return null;
 let shared=caches.get(T);if(!shared)caches.set(T,shared=new Map());
 if(!shared.has(id))shared.set(id,template(T,id));
 const prop=shared.get(id).clone(true);
 if(mirror)prop.scale.x=-Math.abs(prop.scale.x);
 return prop;
}
