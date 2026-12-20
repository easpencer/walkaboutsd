// Private read-only import using Instagram Login. No publishing, DMs, or analytics.
const fields='id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';
const numericId=id=>typeof id==='string'&&/^\d+$/.test(id);
const permalinkOK=s=>typeof s==='string'&&/^https:\/\/(www\.)?instagram\.com\/(p|reel|tv)\/[A-Za-z0-9_-]+\/?$/.test(s);
const mediaUrl=s=>typeof s==='string'&&s.startsWith('https://')?s:null;
// Exact caption words or known hashtag aliases are candidate evidence, not coordinates.
export function captionCandidates(caption, vocabulary){
 const text=(typeof caption==='string'?caption:'').normalize('NFKC').toLowerCase();
 const words=text.replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const normalized=' '+words+' ';
 return vocabulary.filter(p=>Array.isArray(p.aliases)&&p.aliases.some(a=>{
  const alias=a.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  return alias&&normalized.includes(' '+alias+' ');
 })).map(p=>({placeId:p.id,label:p.label,kind:'caption-mention',state:'needs-owner-review'}));
}
export async function syncInstagram({token,version,expectedUsername='walkaboutsd',maxPages=100,fetcher=globalThis.fetch,vocabulary=[]}){
 if(typeof token!=='string'||!token.trim()||!/^v\d+\.\d+$/.test(version)||!Number.isInteger(maxPages)||maxPages<1||maxPages>200)throw Error('Configure an authorized Instagram token and supported Graph API version.');
 const host='https://graph.instagram.com';
 async function get(path,params){
  const query=new URLSearchParams(params);
  let response;
  try{response=await fetcher(host+'/'+version+'/'+path+'?'+query.toString(),{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(20000)});}
  catch{throw Error('Instagram request failed. Check connection and authorization.');}
  if(!response.ok)throw Error('Instagram returned HTTP '+response.status+'. Check permissions and API version.');
  const body=await response.json().catch(()=>null);
  if(!body||body.error)throw Error('Instagram returned an invalid response.');
  return body;
 }
 async function pages(path,params){
  const records=[], seen=new Set();let after;
  for(let i=0;i<maxPages;i++){
   const page=await get(path,after?{...params,after}:params);
   if(!Array.isArray(page.data))throw Error('Instagram response has no data array.');
   records.push(...page.data);
   if(!page.paging?.next)return records;
   after=page.paging?.cursors?.after;
   if(typeof after!=='string'||!after||seen.has(after))throw Error('Instagram pagination cannot continue safely.');
   seen.add(after);
  }
  throw Error('Instagram page limit reached; no partial snapshot written.');
 }
 const profile=await get('me',{fields:'user_id,username'});
 if(typeof profile.username!=='string'||profile.username.toLowerCase()!==expectedUsername.toLowerCase()||!numericId(profile.user_id))throw Error('Authorized Instagram account is not the expected owner.');
 const posts=await pages(profile.user_id+'/media',{fields,limit:'50'}), drafts=new Map();
 for(const p of posts){
  if(!numericId(p.id)||!permalinkOK(p.permalink)||!['IMAGE','VIDEO','CAROUSEL_ALBUM'].includes(p.media_type))throw Error('Unrecognized Instagram media record.');
  if(drafts.has(p.id))continue;
  const items=p.media_type==='CAROUSEL_ALBUM'?await pages(p.id+'/children',{fields:'id,media_type,media_url,thumbnail_url',limit:'50'}):[p];
  if(!items.length||items.some(m=>!numericId(m.id)||!['IMAGE','VIDEO'].includes(m.media_type)))throw Error('Invalid Instagram media children.');
  const caption=typeof p.caption==='string'?p.caption:'';
  drafts.set(p.id,{id:'ig-api-'+p.id,state:'draft',source:{kind:'instagram-authorized-api',account:profile.username,postId:p.id,permalink:p.permalink,timestamp:p.timestamp??null,media:items.map(m=>({id:m.id,type:m.media_type,temporaryUrl:mediaUrl(m.media_url),temporaryThumbnail:mediaUrl(m.thumbnail_url)}))},caption,place:null,locationCandidates:captionCandidates(caption,vocabulary),editorialApproval:null,rightsConfirmed:false});
 }
 return {schemaVersion:1,account:profile.username,drafts:[...drafts.values()]};
}
