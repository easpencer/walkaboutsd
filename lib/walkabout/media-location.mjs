import { assessLocation } from './geo.mjs';
const finite=n=>typeof n==='number'&&Number.isFinite(n);
function point(lat,lon,kind,sourceId){
 if(!finite(lat)||!finite(lon)||Math.abs(lat)>90||Math.abs(lon)>180||(lat===0&&lon===0))return null;
 return {latitude:lat,longitude:lon,kind,sourceId};
}
// ExifTool -n yields numeric GPS tags. QuickTime ISO 6709 is a fallback,
// not a second independent source. All output is private review evidence.
export function metadataPoints(record,sourceId){
 const p=point(record.GPSLatitude,record.GPSLongitude,'media-gps',sourceId+':exif');
 const iso=typeof record.GPSCoordinates==='string'?record.GPSCoordinates.match(/^([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)(?:[+-]\d+(?:\.\d+)?)?\/?$/):null;
 const q=iso?point(Number(iso[1]),Number(iso[2]),'media-gps',sourceId+':quicktime'):null;
 return [p,q].filter(Boolean);
}
// Match only exact canonical relative paths. No filename-only fuzzy matches.
export function buildMediaReview(drafts,metadata){
 if(!Array.isArray(drafts)||!Array.isArray(metadata))throw Error('Expected draft and metadata arrays');
 const byPath=new Map();
 for(const m of metadata){
  if(typeof m?.SourceFile!=='string')continue;
  const key=m.SourceFile.replace(/^\.\//,'');
  if(!key||key.startsWith('/')||key.split('/').includes('..')||key.includes('\\'))throw Error('Metadata must use safe relative paths from media root');
  if(byPath.has(key))throw Error('Duplicate metadata path: '+key);
  byPath.set(key,m);
 }
 return drafts.map(d=>{
  const media=(d.source?.media??[]).map((m,i)=>{
   const record=byPath.get(m.path), evidence=record?metadataPoints(record,d.id+':'+i):[];
   return {path:m.path,timestamp:m.timestamp,location:assessLocation(evidence),metadataMatched:!!record};
  });
  return {id:d.id,caption:d.caption,state:'draft',media,rightsConfirmed:false,ownerApproved:false,walkMembership:null};
 });
}
