// Shared geo helpers. Coordinates from a source are NOT evidence of a recorded walk.
export function hasPoint(p){return Number.isFinite(p?.latitude)&&Math.abs(p.latitude)<=90&&Number.isFinite(p?.longitude)&&Math.abs(p.longitude)<=180}
export function distanceMeters(a,b){
 if(!hasPoint(a)||!hasPoint(b))return null;
 const rad=Math.PI/180, x=(b.latitude-a.latitude)*rad,y=(b.longitude-a.longitude)*rad;
 const h=Math.sin(x/2)**2+Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin(y/2)**2;
 return 6371000*2*Math.asin(Math.min(1,Math.sqrt(h)));
}
export function assessLocation(evidence){
 // Preserve candidate evidence; no silent selection of conflicting or unapproved positions.
 const points=(Array.isArray(evidence)?evidence:[]).filter(e=>hasPoint(e)&&['media-gps','author-pin','named-place-geocode'].includes(e.kind)&&typeof e.sourceId==='string'&&e.sourceId.length>0);
 if(!points.length)return {state:'unlocated',candidates:[]};
 const conflict=points.some(a=>points.some(b=>distanceMeters(a,b)>100));
 return {state:conflict?'conflict-review':'needs-owner-review',candidates:points};
}
export function walkDraft(walk,places,short=false){
 const ids=short?walk.shortStopIds:walk.stopIds;
 if(!Array.isArray(ids)||ids.length<2||new Set(ids).size!==ids.length)throw Error('Invalid stop sequence');
 const stops=ids.map(id=>places.find(p=>p.id===id));
 if(stops.some(s=>!hasPoint(s)||s.access!=='public-place-confirmed'||!s.placeSource||!s.storySource||!s.locationSource))throw Error('Missing public place evidence');
 const query=new URLSearchParams({api:'1',origin:stops[0].address,destination:stops.at(-1).address,travelmode:'walking'});
 if(stops.length>2)query.set('waypoints',stops.slice(1,-1).map(s=>s.address).join('|'));
 return {stops,directions:'https://www.google.com/maps/dir/?'+query.toString(),routeVerified:walk.routeVerified===true,originalTrackRecovered:walk.originalTrackRecovered===true};
}

export function reviewWalk(walk,places,short=false){
 const ids=short?walk.shortStopIds:walk.stopIds;
 if(!Array.isArray(ids)||ids.length<2||new Set(ids).size!==ids.length)throw Error('Invalid stop sequence');
 const stops=ids.map(id=>places.find(p=>p.id===id));
 if(stops.some(s=>!s||!s.address||!s.storySource||!s.placeSource||!s.locationSource))throw Error('Missing source evidence');
 const mapped=stops.filter(hasPoint);
 const ready=stops.every(s=>hasPoint(s)&&s.access==='public-place-confirmed');
 return {stops,mapped,unresolvedCount:stops.length-mapped.length,directions:ready?walkDraft(walk,places,short).directions:null,routeVerified:ready&&walk.routeVerified===true&&walk.ownerApproved===true,originalTrackRecovered:walk.originalTrackRecovered===true};
}
