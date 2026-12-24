// Engagement Gems v0: pure policy; no IO, storage, credentials or platform SDK.
export const VERSION = 1;
const kinds = new Set(["warning", "advisory", "story", "invitation", "journey", "expedition"]);
const products = new Set(["shield", "oasis", "walkabout"]);
const id = x => typeof x === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(x);
const text = (x, n) => typeof x === "string" && x.trim().length > 0 && x.length <= n && !/[\x00-\x1f\x7f]/.test(x);
const num = x => Number.isFinite(x);
const time = x => Number.isSafeInteger(x) && x >= 0;
const point = x => x && num(x.lat) && num(x.lon) && Math.abs(x.lat)<=90 && Math.abs(x.lon)<=180;
// V1 accepts only literal relative route paths; no query, fragment, percent encoding or dot segments.
const allowedLink = (s, origin) => typeof origin==="string" && /^https:\/\/[A-Za-z0-9.-]+(?::[0-9]{1,5})?$/.test(origin) && typeof s==="string" && s.length<=512 && /^\/[A-Za-z0-9._~/-]*$/.test(s) && !s.includes("//") && !s.split("/").some(x=>x==="."||x==="..");
const reject = reason => ({ok:false,reason});
export function validateEvent(e, origin) {
  if (!e || e.version!==VERSION || !products.has(e.product) || !kinds.has(e.kind) || !id(e.id) || !id(e.issuer) || !id(e.topic) || !Number.isSafeInteger(e.revision) || e.revision<1) return reject("identity");
  if (!["active","cancelled"].includes(e.status) || !time(e.validFrom) || !time(e.expiresAt) || e.expiresAt<=e.validFrom) return reject("lifecycle");
  if (e.status==="cancelled") return {ok:true};
  if (e.visibility!=="public" || !text(e.title,80) || !text(e.body,180) || !["en","es"].includes(e.locale) || !allowedLink(e.path,origin)) return reject("content");
  if (e.kind==="warning" && !["severe","moderate","minor"].includes(e.severity)) return reject("severity");
  if (e.placeId!==undefined && !id(e.placeId)) return reject("place");
  if (e.nearby!==undefined && (!point(e.nearby) || !num(e.nearby.radiusM) || e.nearby.radiusM<=0 || e.nearby.radiusM>5000)) return reject("geometry");
  if (["story","invitation"].includes(e.kind) && !e.nearby && !e.placeId) return reject("geometry");
  if (["journey","expedition"].includes(e.kind)) {
    const p=e.progress;
    if (!id(e.sessionId) || !p || !Number.isSafeInteger(p.total) || p.total<1 || p.total>1000 || !Number.isSafeInteger(p.completed) || p.completed<0 || p.completed>p.total) return reject("progress");
  }
  return {ok:true};
}
// Caller must authenticate issuer and authorize product before writing; this is not an auth boundary.
// Never discard cancellation high-water marks until issuer replay window is known.
export function applyRevision(previous, event, origin) {
  const v=validateEvent(event,origin); if (!v.ok) return v;
  if (previous) {
    if (["product","issuer","id","kind","topic"].some(k=>previous[k]!==event[k])) return reject("identity-conflict");
    if (event.revision<=previous.revision) return reject("old-revision");
    if (previous.status==="cancelled") return reject("terminal-event");
  }
  return {ok:true,event};
}
export function distanceM(a,b) {
  if (!point(a)||!point(b)) return null;
  const r=Math.PI/180, dlat=(b.lat-a.lat)*r, dlon=(b.lon-a.lon)*r;
  const h=Math.sin(dlat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dlon/2)**2;
  return 6371008.8*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
}
// Conservative circle match; callers must not substitute this for authoritative warning polygon matching.
export function proximity(location, target, now) {
  if (!point(location)||!point(target)||!time(now)||!time(location.observedAt)||location.observedAt>now||now-location.observedAt>30000||!num(location.accuracyM)||location.accuracyM<0||!num(target.radiusM)||target.radiusM<=0||target.radiusM>5000) return false;
  return distanceM(location,target)+location.accuracyM<=target.radiusM;
}
export function planEngagement(event, ctx) {
  const v=validateEvent(event,ctx?.origin); if (!v.ok) return v;
  if (!time(ctx?.now) || event.status!=="active" || ctx.now<event.validFrom || ctx.now>=event.expiresAt) return reject("inactive");
  // These are trusted adapter decisions, never flags copied from untrusted event content.
  if (ctx.verifiedIssuer!==event.issuer || ctx.product!==event.product || ctx.locale!==event.locale) return reject("scope");
  if (ctx.sourceCurrent!==true || ctx.routeApproved!==true) return reject("source-or-route");
  if (ctx.enabled!==true || !Array.isArray(ctx.topics) || !ctx.topics.includes(event.topic)) return reject("consent");
  if (ctx.lastRevision!==undefined && (!Number.isSafeInteger(ctx.lastRevision)||ctx.lastRevision>=event.revision)) return reject("duplicate");
  const ongoing=["journey","expedition"].includes(event.kind);
  if (ongoing) {
    if (ctx.activeSessionId!==event.sessionId || ctx.sessionState!=="active") return reject("no-active-session");
    // A completed journey must end; caller sends explicit platform end transition.
    if (event.progress.completed===event.progress.total) return {ok:true,surface:"end-activity"};
    if (ctx.lockScreenApproved!==true || ctx.ongoingConsent!==true) return reject("ongoing-consent");
    return {ok:true,surface:"ongoing",snapshot:{version:VERSION,id:event.id,revision:event.revision,title:event.title,body:event.body,path:event.path,expiresAt:event.expiresAt,progress:{completed:event.progress.completed,total:event.progress.total}}};
  }
  if (ctx.quiet===true || ctx.cooldown===true || (ctx.unsafeToInteract===true && event.kind!=="warning") || (ctx.activeWarning===true && event.kind!=="warning")) return reject("suppressed");
  const followed=event.placeId!==undefined && Array.isArray(ctx.followedPlaces)&&ctx.followedPlaces.includes(event.placeId);
  if (event.kind==="warning") {
    if (!followed || ctx.authoritativeAreaMatch!==true) return reject("warning-area");
  } else if (!followed && !(ctx.foreground===true && ctx.locationConsent===true && proximity(ctx.location,event.nearby,ctx.now))) return reject("not-nearby");
  const surface=ctx.foreground===true?"card":"push";
  if (surface==="push" && (!followed || ctx.pushConsent!==true || ctx.lockScreenApproved!==true)) return reject("push-consent");
  // Whitelist fields. No coordinates, user identifiers, source secrets or free-form actions.
  return {ok:true,surface,payload:{version:VERSION,id:event.id,revision:event.revision,title:event.title,body:event.body,path:event.path,expiresAt:event.expiresAt,kind:event.kind}};
}

// Reconcile an already-displayed session even when no new active event arrives.
export function reconcileActivity(active, ctx) {
  if (!active || !products.has(active.product) || !id(active.issuer) || !id(active.topic) || !id(active.sessionId) || !id(active.id) || !time(active.expiresAt) || !time(ctx?.now)) return reject("invalid-active");
  if (ctx.product!==active.product || ctx.verifiedIssuer!==active.issuer || !Array.isArray(ctx.topics) || !ctx.topics.includes(active.topic) || ctx.routeApproved!==true || ctx.activeSessionId!==active.sessionId || ctx.sessionState!=="active" || ctx.enabled!==true || ctx.ongoingConsent!==true || ctx.lockScreenApproved!==true || ctx.sourceCurrent!==true || ctx.now>=active.expiresAt || ctx.cancelled===true) return {ok:true,surface:"end-activity",id:active.id};
  return {ok:true,surface:"retain"};
}
