import {makeMarshalArmorSizing} from './marshal-armor-size.js';

export async function setupMarshalFit(element,marshal,source,{remember=()=>{},preferences={}}={}){
 const variant=source.userData.marshalAssetVariant??'original';
 if(variant!=='original'&&variant!=='optimized')throw Error('Unknown Marshal asset variant');
 const path=variant==='optimized'?'./marshal/optimized/armor-controls.json':'./marshal/armor-controls.json';
 const metadata=source.userData.marshalFitMetadata??await fetch(new URL(path,import.meta.url)).then(r=>{if(!r.ok)throw Error('Armor map unavailable');return r.json();});
 if(metadata.packedSha256!==source.userData.marshalAssetSha256||metadata.pieceCount!==175||metadata.groupCount!==25)throw Error('Armor ranges do not match loaded Marshal asset');
 const sizing=makeMarshalArmorSizing(source,metadata);
 let saved={body:1,groups:{},pieces:{}};
 // Restore only known, bounded values. Keep unrelated game preferences.
 try{const old=preferences.marshalFit;if(old&&typeof old==='object'){if(Number.isFinite(old.body))saved.body=marshal.setBodyScale(old.body);for(const id of sizing.groups())if(Number.isFinite(old.groups?.[id]))saved.groups[id]=sizing.setGroup(id,old.groups[id]).value;for(const id of sizing.pieces())if(Number.isFinite(old.pieces?.[id]))saved.pieces[id]=sizing.setPiece(id,old.pieces[id]).value;}}catch{}
 const text=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n;};
 const title=text('h3','Marshal fit lab'),note=text('p','Visual-only fit. Body range protects retained combat reach; armor fit can change clearance. Reset for audited default.');note.className='note';
 const range=(name,min,max,step)=>{const label=text('label',name),input=document.createElement('input'),output=text('output','100%');input.type='range';input.min=min;input.max=max;input.step=step;input.value=1;label.append(input,output);return {label,input,output};};
 const body=range('Body scale',.97,1.03,.01),group=range('Selected armor region size',.85,1.15,.01),piece=range('Selected armor piece size',.85,1.15,.01);
 const select=(name,id)=>{const label=text('label',name),select=document.createElement('select');select.id=id;label.append(select);return {label,select};};
 const groups=select('Armor region','marshalRegion'),pieces=select('Armor piece','marshalPiece');
 function opts(select,values){select.replaceChildren();for(const id of values){const opt=text('option',id.replace(/^Marshal_Regalia_|^Armor_/,'').replaceAll('_',' '));opt.value=id;select.append(opt);}}
 function val(row,n){row.input.value=n;row.output.value=Math.round(100*n)+'%';}
 opts(groups.select,sizing.groups());
 function updatePiece(){val(piece,sizing.pieceValue(pieces.select.value)??1);}
 function updateGroup(){val(group,sizing.groupValue(groups.select.value)??1);opts(pieces.select,sizing.pieces(groups.select.value));updatePiece();}
 updateGroup();val(body,marshal.bodyScale());groups.select.onchange=updateGroup;pieces.select.onchange=updatePiece;
 function store(){remember('marshalFit',saved);}
 body.input.oninput=()=>{saved.body=marshal.setBodyScale(+body.input.value);val(body,saved.body);};body.input.onchange=store;
 group.input.oninput=()=>{const id=groups.select.value;saved.groups[id]=sizing.setGroup(id,+group.input.value).value;val(group,saved.groups[id]);};group.input.onchange=store;
 piece.input.oninput=()=>{const id=pieces.select.value;saved.pieces[id]=sizing.setPiece(id,+piece.input.value).value;val(piece,saved.pieces[id]);};piece.input.onchange=store;
 const reset=text('button','Reset body & armor fit');reset.type='button';reset.onclick=()=>{sizing.reset();marshal.setBodyScale(1);saved={body:1,groups:{},pieces:{}};val(body,1);updateGroup();store();};
 element.append(title,note,body.label,groups.label,group.label,pieces.label,piece.label,reset);element.hidden=false;return sizing;
}
