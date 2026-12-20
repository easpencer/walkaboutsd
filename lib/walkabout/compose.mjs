// Pure deterministic itinerary composition. Times are local minutes on request.date.
// Source adapters resolve dates, opening hours, routing and prices before calling.
const validMinute = n => Number.isInteger(n) && n >= 0 && n <= 1440;
const validMoney = n => Number.isSafeInteger(n) && n >= 0;
const dateOK = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
const verified = (x, date) => x?.source && typeof x.source.url === 'string' && /^https:\/\//i.test(x.source.url) && dateOK(x.source.checkedOn) && dateOK(x.source.validThrough) && x.source.checkedOn <= date && x.source.validThrough >= date;
export function composeWalkabout(request, discoveries, legs) {
  const {date,startMinute,durationMinutes,budgetCents,startId,themes=[],maxStops=4,returnToStart=false} = request;
  if (!dateOK(date)||!validMinute(startMinute)||!Number.isInteger(durationMinutes)||durationMinutes<1||startMinute+durationMinutes>1440||!validMoney(budgetCents)||typeof startId!=='string'||!startId||!Array.isArray(themes)||!Number.isInteger(maxStops)||maxStops<1||maxStops>6) throw new Error('Invalid planning request');
  if (!Array.isArray(discoveries)||!Array.isArray(legs)) throw new Error('Invalid input catalog');
  const end=startMinute+durationMinutes;
  const eligible=discoveries.filter(d=>d?.state==='published'&&d.rightsConfirmed===true&&verified(d,date)&&typeof d.id==='string'&&d.id!==startId&&typeof d.title==='string'&&Number.isInteger(d.visitMinutes)&&d.visitMinutes>0&&validMoney(d.costCents)&&Array.isArray(d.windows)&&d.windows.some(w=>w.date===date&&validMinute(w.start)&&validMinute(w.end)&&w.end>w.start));
  if (eligible.length>12) throw new Error('Provide at most 12 verified, geographically prefiltered candidates');
  if (new Set(eligible.map(d=>d.id)).size!==eligible.length) throw new Error('Duplicate discovery IDs');
  const graph=new Map();
  for(const l of legs) if(l&&verified(l,date)&&l.mode==='walk'&&typeof l.from==='string'&&typeof l.to==='string'&&Number.isInteger(l.minutes)&&l.minutes>0) {
    const key=JSON.stringify([l.from,l.to]);
    if(graph.has(key)) throw new Error('Duplicate walking leg');
    graph.set(key,l);
  }
  const getLeg=(a,b)=>graph.get(JSON.stringify([a,b]));
  let best=null;
  const better=(a,b)=>!b||a.score>b.score||(a.score===b.score&&(a.finishMinute<b.finishMinute||(a.finishMinute===b.finishMinute&&a.costCents<b.costCents)));
  const sorted=eligible.slice().sort((a,b)=>a.id.localeCompare(b.id));
  function visit(current,time,cost,stops,used,score) {
    if(stops.length) {
      const back=returnToStart?getLeg(current,startId):null;
      const finish=time+(back?.minutes??0);
      if((!returnToStart||back)&&finish<=end) {
        const candidate={date,startMinute,finishMinute:finish,costCents:cost,stops:[...stops],returnLeg:back,score};
        if(better(candidate,best)) best=candidate;
      }
    }
    if(stops.length===maxStops) return;
    for(const d of sorted) {
      if(used.has(d.id)||cost+d.costCents>budgetCents) continue;
      const leg=getLeg(current,d.id);
      if(!leg) continue;
      const arrival=time+leg.minutes;
      const windows=d.windows.filter(w=>w.date===date&&validMinute(w.start)&&validMinute(w.end)&&w.end>w.start).sort((a,b)=>a.start-b.start);
      const w=windows.find(w=>Math.max(arrival,w.start)+d.visitMinutes<=w.end&&Math.max(arrival,w.start)+d.visitMinutes<=end);
      if(!w) continue;
      const begin=Math.max(arrival,w.start),finish=begin+d.visitMinutes;
      const matches=Array.isArray(d.themes)?themes.filter(t=>d.themes.includes(t)).length:0;
      const points=1+matches*2+(d.curatorApproved===true?1:0);
      used.add(d.id);
      visit(d.id,finish,cost+d.costCents,[...stops,{id:d.id,title:d.title,arrivalMinute:arrival,startMinute:begin,endMinute:finish,costCents:d.costCents,source:d.source,curatorApproved:d.curatorApproved===true,leg}],used,score+points);
      used.delete(d.id);
    }
  }
  visit(startId,startMinute,0,[],new Set(),0);
  return best?{status:'ok',...best}:{status:'no-feasible-plan',date,reason:'No verified route fits the selected time, budget and available walking legs.'};
}
