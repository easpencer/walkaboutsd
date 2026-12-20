// Dated, manually checked editorial snapshot. No live feed or booking claims.
export function findEvents(events, request) {
  const {date,startMinute,durationMinutes,theme='any',budgetCents,asOf}=request;
  const dateOK=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
  if(!dateOK(date)||!dateOK(asOf)||date<asOf||!Number.isInteger(startMinute)||startMinute<0||!Number.isInteger(durationMinutes)||durationMinutes<1||startMinute+durationMinutes>1440||!Number.isSafeInteger(budgetCents)||budgetCents<0) return [];
  return events.filter(e=>e.state==='published'&&e.date===date&&dateOK(e.checkedOn)&&dateOK(e.validThrough)&&e.checkedOn<=asOf&&e.validThrough>=date&&e.cancelled!==true&&Number.isSafeInteger(e.costCents)&&e.costCents>=0&&e.costCents<=budgetCents&&Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=0&&e.end<=1440&&e.start<e.end&&Number.isInteger(e.visitMinutes)&&e.visitMinutes>0&&typeof e.sourceUrl==='string'&&e.sourceUrl.startsWith('https://')&&(theme==='any'||e.themes.includes(theme))).flatMap(e=>{
    const begin=Math.max(startMinute,e.start);
    const end=begin+e.visitMinutes;
    if((e.fixedStart&&begin!==e.start)||end>e.end||end>startMinute+durationMinutes) return [];
    return [{...e,suggestedStart:begin,suggestedEnd:end}];
  }).sort((a,b)=>a.suggestedStart-b.suggestedStart||a.id.localeCompare(b.id));
}
