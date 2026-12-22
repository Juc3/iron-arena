// Perspective inspection-only fit for new original gear. The existing field
// camera and original five inspection paths stay unchanged. All eight true
// world AABB corners are projected analytically into the requested camera
// basis; the result only increases orbit range enough to retain safe margins.
export function fitArsenalRange(box,target,angle,pitch,base,fov,aspect){
 if(!box||box.isEmpty?.()||!Number.isFinite(angle+pitch+base+fov+aspect))return base;
 const sin=Math.sin(angle),cos=Math.cos(angle),tv=Math.tan(fov*Math.PI/360),th=tv*Math.max(.25,aspect);
 let range=base;
 // The existing inspector adds a fixed .28 vertical rise. Iteration
 // converges the exact distance when the viewing slope changes with range.
 for(let iteration=0;iteration<3;iteration++){
  const elev=Math.atan2(.28+pitch*range,range),se=Math.sin(elev),ce=Math.cos(elev);
  let need=range/ce;
  for(let ix=0;ix<2;ix++)for(let iy=0;iy<2;iy++)for(let iz=0;iz<2;iz++){
   const x=(ix?box.max.x:box.min.x)-target.x,y=(iy?box.max.y:box.min.y)-target.y,z=(iz?box.max.z:box.min.z)-target.z;
   const along=x*sin+z*cos,lateral=x*cos-z*sin,vertical=y*ce-along*se,near=along*ce+y*se;
   need=Math.max(need,near+Math.abs(lateral)/(th*.82),near+Math.abs(vertical)/(tv*.73),near+.18);
  }
  const next=Math.max(range,need*ce);
  if(next-range<1e-4)break;
  range=next+.012;
 }
 return range;
}
