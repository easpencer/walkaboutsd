import {distanceM} from "./index.mjs";
// Local-only proximity. No acquisition, storage, transport or automatic route completion.
const safeId = x => typeof x==="string" && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(x);
const isTime = x => Number.isSafeInteger(x) && x>=0;
const point = x => x && Number.isFinite(x.lat) && Number.isFinite(x.lon) && Math.abs(x.lat)<=90 && Math.abs(x.lon)<=180;
const validSample=(s,now)=>point(s)&&Number.isFinite(s.accuracyM)&&s.accuracyM>0&&s.accuracyM<=100&&isTime(s.observedAt)&&s.observedAt<=now&&now-s.observedAt<=30000;
const validTarget=(t,c)=>t&&safeId(t.id)&&safeId(t.revision)&&t.product===c.product&&["story","invitation","waypoint"].includes(t.kind)&&t.approved===true&&t.sensitive===false&&point(t)&&Number.isFinite(t.radiusM)&&t.radiusM>=20&&t.radiusM<=500&&isTime(t.expiresAt)&&c.now<t.expiresAt&&(t.kind!=="waypoint"||(safeId(c.sessionId)&&t.sessionId===c.sessionId&&t.next===true));
const key=t=>t.kind+":"+t.id;
const consent=c=>isTime(c?.now)&&["oasis","walkabout"].includes(c.product)&&c.locationConsent===true;
const eligible=c=>consent(c)&&c.safeToInteract===true&&c.activeWarning===false;
export const idleMotion=()=>({product:null,lastSample:-1,entries:[],lastPrompt:null});
const order=(a,b,s)=>Number(b.kind==="waypoint")-Number(a.kind==="waypoint")||distanceM(s,a)-distanceM(s,b)||key(a).localeCompare(key(b));
function candidates(targets,s,c){
  const valid=targets.filter(t=>validTarget(t,c)),counts=new Map();
  for(const t of valid)counts.set(key(t),(counts.get(key(t))||0)+1);
  return valid.filter(t=>counts.get(key(t))===1).sort((a,b)=>order(a,b,s));
}
// OS region hints: bounded, replace rather than accumulate; require separate background consent.
// Hints never count as a visit or authorize a notification.
export function selectRegions(targets,sample,ctx){
  if(!eligible(ctx)||ctx.backgroundConsent!==true||!validSample(sample,ctx.now)||!Array.isArray(targets)||targets.length>500)return [];
  return candidates(targets,sample,ctx).slice(0,12).map(t=>({id:key(t),revision:t.revision,lat:t.lat,lon:t.lon,radiusM:t.radiusM,expiresAt:t.expiresAt}));
}
// Only IDs and timestamps enter state. At least two distinct samples, 8 s dwell,
// max 20 s gap, 30 m exit hysteresis, one prompt per visit, global 90 s cooldown.
export function stepMotion(previous,targets,sample,ctx){
  if(!consent(ctx))return {state:idleMotion(),prompt:null};
  const state=previous?.product===ctx.product?previous:{...idleMotion(),product:ctx.product};
  if(!eligible(ctx)||!validSample(sample,ctx.now)||ctx.foreground!==true||!Array.isArray(targets)||targets.length>500)return {state:{...state,entries:state.entries.filter(e=>e.shown).map(e=>({...e,firstSeen:null}))},prompt:null};
  if(sample.observedAt<=state.lastSample)return {state,prompt:null};
  const old=new Map(state.entries.map(e=>[e.key,e])),entries=[],ready=[];
  for(const t of candidates(targets,sample,ctx).slice(0,32)){
    const k=key(t),d=distanceM(sample,t),prior=old.get(k);
    const inside=d+sample.accuracyM<=t.radiusM,outside=d-sample.accuracyM>t.radiusM+30;
    if(outside)continue;
    const same=prior?.revision===t.revision&&sample.observedAt-prior.lastSeen<=20000;
    if(!inside){if(prior?.shown&&prior.revision===t.revision)entries.push({...prior,lastSeen:sample.observedAt,firstSeen:null});continue;}
    const e={key:k,revision:t.revision,firstSeen:same&&prior.firstSeen!==null?prior.firstSeen:sample.observedAt,lastSeen:sample.observedAt,shown:prior?.revision===t.revision&&prior.shown===true};
    entries.push(e);
    if(!e.shown&&sample.observedAt-e.firstSeen>=8000)ready.push({t,e});
  }
  let prompt=null,lastPrompt=state.lastPrompt;
  if(ready.length&&(lastPrompt===null||ctx.now-lastPrompt>=90000)){const {t,e}=ready[0];e.shown=true;lastPrompt=ctx.now;prompt={targetId:t.id,revision:t.revision,kind:t.kind};}
  return {state:{product:ctx.product,lastSample:sample.observedAt,entries,lastPrompt},prompt};
}
