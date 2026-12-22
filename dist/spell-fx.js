// Projected Foundry glyphs: hard facets, dark backing, restrained accent colors.
// All geometry and materials are built once; a cast only changes transforms.
const PALETTE={arc:0x71e9ff,flux:0xc298ff,shell:0xffcb79};
export function spellVisuals(T,world){
 const root=new T.Group(); root.name='Foundry protocol effects'; world.add(root);
 const group=(name)=>{const g=new T.Group();g.name=name;root.add(g);return g;};
 const mat=(color,opacity=1,side=T.FrontSide)=>new T.MeshBasicMaterial({color,opacity,transparent:opacity<1,depthWrite:false,side});
 const mesh=(parent,geo,material)=>{const node=new T.Mesh(geo,material);parent.add(node);return node;};
 const ring=(r,w,s=6)=>new T.RingGeometry(r-w,r,s);
 const bolt=group('Arc Lance'),mark=group('Flux Pin'),shell=group('Temper Shell'),cue=group('Cast windup');
 const dark=mat(0x11273d,.8,T.DoubleSide), ice=mat(PALETTE.arc,.92,T.DoubleSide);
 const shard=new T.ConeGeometry(.18,.8,5);shard.rotateX(Math.PI/2);
 const tip=mesh(bolt,shard,ice);tip.position.z=.2;
 const tail=new T.ConeGeometry(.12,.85,5);tail.rotateX(-Math.PI/2);
 mesh(bolt,tail,dark).position.z=-.39;
 const arcMat=mat(PALETTE.arc,.43,T.DoubleSide);
 const a=mesh(bolt,new T.TorusGeometry(.23,.024,4,6),arcMat);
 const b=mesh(bolt,new T.TorusGeometry(.15,.017,4,6),arcMat);
 b.position.z=-.38;
 const violet=mat(PALETTE.flux,.84,T.DoubleSide);
 const glyph=mesh(mark,ring(.36,.044,4),violet);
 const glyphBacking=mesh(mark,ring(.395,.10,4),dark);
 glyphBacking.position.z=-.014;
 const prongGeo=new T.ConeGeometry(.065,.22,3);prongGeo.rotateZ(Math.PI);
 for(const x of [-.35,.35]) mesh(mark,prongGeo,violet).position.set(x,.22,0);
 const seal=mat(PALETTE.shell,.65,T.DoubleSide), shield=mat(PALETTE.shell,.17,T.DoubleSide);
 const field=mesh(shell,new T.IcosahedronGeometry(.80,0),shield);field.scale.set(1,1.37,1);
 const belt=mesh(shell,ring(.82,.059,6),seal);belt.rotation.x=-Math.PI/2;belt.position.y=-.48;
 const crown=mesh(shell,ring(.62,.043,6),seal);crown.rotation.x=-Math.PI/2;crown.position.y=.47;
 const cueInk=mat(PALETTE.arc,.82,T.DoubleSide);
 const rim=mesh(cue,ring(.53,.06,6),cueInk);rim.rotation.x=-Math.PI/2;
 const under=mesh(cue,ring(.59,.17,6),dark);under.rotation.x=-Math.PI/2;under.position.y=-.008;
 const ticks=mesh(cue,ring(.33,.031,3),cueInk);ticks.rotation.x=-Math.PI/2;
 return (s,p,active,reduced=false,time=0)=>{
  bolt.visible=!!(active&&s.bolt);mark.visible=!!(active&&s.mark);
  shell.visible=!!(active&&s.shell>0);cue.visible=!!(active&&s.pending);
  root.visible=bolt.visible||mark.visible||shell.visible||cue.visible;
  if(bolt.visible){const v=s.bolt;bolt.position.set(v.x,1,v.z);bolt.rotation.y=Math.atan2(v.dx,v.dz);a.rotation.z=reduced?0:time*3;b.rotation.z=-a.rotation.z;}
  if(mark.visible){
   const t=s.mark.target.target;mark.position.set(t.x,Math.max(.95,t.height+.22),t.z);
   mark.rotation.set(-.57,Number.isFinite(t.yaw)?t.yaw:0,reduced?0:Math.sin(time*2)*.14);
   glyph.scale.setScalar(reduced?1:1.0+.07*Math.sin(time*3));
  }
  if(shell.visible){
   shell.position.set(p.x,1.02,p.z);shell.rotation.y=reduced?0:time*1.15;
   crown.rotation.z=reduced?0:-time*.53;field.visible=!reduced;
  }
  if(cue.visible){
   cue.position.set(p.x,.078,p.z);cueInk.color.setHex(PALETTE[s.pending.id]??PALETTE.arc);
   const q=reduced?0:1-Math.min(1,Math.max(0,s.pending.left/.4));
   rim.scale.setScalar(1-.26*q);ticks.rotation.z=q*Math.PI/2;ticks.visible=!reduced;
  }
 };
}
