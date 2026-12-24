// Local only; deterministic neutral fit payload pinned to this exact asset.
export const schema='iron-arena-marshal-fit-v1';
export function makeFit(model,customization){
 return {schema,modelSha256:model.sha256,bodyPercent:customization.body,armor:[...customization.groups.values()].filter(g=>g.value!==100).map(g=>({id:g.id,label:g.label,percent:g.value})).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)};
}
export const formatFit=fit=>JSON.stringify(fit,null,2);
export const storageKey=model=>'iron-arena.fit.v1:'+model.sha256;
const validPct=v=>Number.isInteger(v)&&v>=85&&v<=115;
export function validateFit(raw,model,groups){
 if(!raw||raw.schema!==schema||raw.modelSha256!==model.sha256||!validPct(raw.bodyPercent)||!Array.isArray(raw.armor))throw Error('Fit does not match this model');
 const seen=new Set(),armor=[];
 for(const g of raw.armor){if(!g||!groups.has(g.id)||seen.has(g.id)||!validPct(g.percent))throw Error('Invalid armor fit');seen.add(g.id);if(g.percent!==100)armor.push({id:g.id,label:groups.get(g.id).label,percent:g.percent})}
 return {schema,modelSha256:model.sha256,bodyPercent:raw.bodyPercent,armor:armor.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)};
}
export function restoreFit(raw,model,customization){
 const f=validateFit(raw,model,customization.groups);
 customization.reset();customization.applyBody(f.bodyPercent);
 for(const g of f.armor)customization.applyGroup(g.id,g.percent);
 return f;
}
