/* Read-only dashboard helpers. No external scripts or persistent storage. */
export function coverageOf(st, day) {
  const c=st?.coverage?.[day], v=c?.status_counts;
  if(!v || !Number.isFinite(c.required) || c.required<=0) return null;
  const visited=(v.visited_not_audited||0)+(v.human_reviewed||0)+(v.audited||0);
  return visited>=0&&visited<=c.required ? Math.round(1000*visited/c.required)/10 : null;
}
export function localMinutes(value,day){
  if(!value||!Number.isFinite(Date.parse(value)))return null;
  const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Budapest",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(new Date(value)).map(x=>[x.type,x.value]));
  const delta=(Date.parse(p.year+"-"+p.month+"-"+p.day+"T00:00:00Z")-Date.parse(day+"T00:00:00Z"))/86400000;
  return delta*1440+Number(p.hour)*60+Number(p.minute)+Number(p.second)/60;
}
export function deadlineState(first,day){
  const n=localMinutes(first,day);
  return n===null||n<0?null:n<=450?"on_time":"late";
}
export function flowOf(d){
 const st=d.st||{}, cov=st.coverage?.[d.day], v=cov?.status_counts||{}, q=d.latest?.v44;
 const failed=(v.fetch_error||0)+(v.not_attempted||0)+(v.no_record||0);
 const routes=q?.route_actions||{}, routeGaps=(routes.respect_cooldown_find_independent_source||0)+(routes.fetch_route||0);
 const stale=Date.parse(d.latest?.finished||"")>Date.parse(st.checked_at||"");
 const pending=(st.translation_pending||0)+(st.pending_count||0);
 const issues=(st.editorial_quality_issues||[]).length+(st.closure_errors||[]).length;
 const gaps=(st.deferred_headline_count||0)+(st.uncertain_count||0)+(st.self_diagnosis?.empty_priority_sections||[]).length;
 const matched=d.manifest?.edition_complete===true&&(!st.sha256||st.sha256===d.manifest.sha256)&&!d.invalid;
 return [
 {label:"Forrásgyűjtés",tone:d.latest?.fatal_error?"bad":(d.latest||cov)?(failed||routeGaps?"warn":"ok"):"muted",state:d.latest?.fatal_error?"Hibás futás":(d.latest||cov)?(failed||routeGaps?"Részleges lefedettség":"Gyűjtési adat elérhető"):"Nincs adat",detail:d.latest?.finished||""},
 {label:"Szerkesztés",tone:st.checked_at?(pending||stale||gaps?"warn":"ok"):"muted",state:st.checked_at?(stale?"Újabb gyűjtés vár":pending?"Feldolgozásra vár":gaps?"További ellenőrzés szükséges":"Köteg feldolgozva"):"Nincs igazolás",detail:st.checked_at||""},
 {label:"Minőségellenőrzés",tone:issues?"bad":st.edition_complete===true?(st.v44_quality?.quality_targets_met===true?"ok":"warn"):"muted",state:issues?"Blokkoló hiba":st.edition_complete===true?(st.v44_quality?.quality_targets_met===true?"Célértékek teljesültek":"Technikai kapu rendben"):"Nincs lezárási igazolás",detail:st.checked_at||""},
 {label:"PDF",tone:d.invalid?"bad":matched?"ok":d.manifest||d.partial?"warn":"muted",state:d.invalid?"Archívumhiba":matched?"Végleges archívum":d.manifest||d.partial?"Korábbi / munkaváltozat":"Nincs archívum",detail:d.manifest?.generated_at||""},
 {label:"Drive",tone:d.pdf?(matched&&!stale?"ok":"warn"):d.manifest?"warn":"muted",state:d.pdf?(matched&&!stale?"Igazolt átadás":"Korábbi átadás"):d.manifest?"Igazolásra vár":"Nincs átadási adat",detail:d.pdf?.verified||""}
 ];
}
export function failureHistory(rows){
 const errors=new Set(["failure","timed_out","startup_failure","action_required","stale"]);
 return rows.filter(x=>x.status==="completed"&&errors.has(x.conclusion)).map(x=>{
   const newer=rows.filter(y=>y.status==="completed"&&y.conclusion==="success"&&y.workflow_id===x.workflow_id&&!!x.workflow_id&&y.head_branch===x.head_branch&&y.event===x.event&&Date.parse(y.created_at)>Date.parse(x.created_at))
    .sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at))[0];
   const sameWork=!!newer&&(newer.head_sha===x.head_sha||
      (x.event==="pull_request"&&x.pull_requests?.some(p=>newer.pull_requests?.some(q=>q.number===p.number)))||
      (x.event==="pull_request"&&x.head_branch&&x.head_branch!=="main"&&newer.head_branch===x.head_branch));
   return {run:x,newer:newer||null,state:sameWork?"recovered":newer?"later_success":"unconfirmed"};
 });
}
export function historyRow(day,st,original,latest,firstPdf,coverageOverride){
 const m=latest||original, first=firstPdf?.verified||null;
 const count=Number.isFinite(m?.summary_count)?m.summary_count:null;
 const at=original?.edition_complete===true?original.generated_at:null;
 const generated=localMinutes(at,day),delivered=localMinutes(first,day);
 return {day,coverage:coverageOf(st,day)??coverageOverride??null,count,generated:generated!==null&&generated>=0?generated:null,delivered:delivered!==null&&delivered>=0?delivered:null,first,deadline:deadlineState(first,day),combined:(m?.issue_dates||st?.issue_dates||[]).length>1,issueDates:m?.issue_dates||st?.issue_dates||[day],error:null};
}
