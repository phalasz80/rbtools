"use strict";
import {coverageOf,localMinutes,deadlineState,flowOf,failureHistory,historyRow} from "./dashboard-extra.js?v=1.2";
import {VAULT_KEY,sealToken,openToken} from "./vault.js?v=1.3";
const REPO="phalasz80/daily-press-review", TZ="Europe/Budapest", DAY=/^\d{4}-\d{2}-\d{2}$/, SHA=/^[a-f0-9]{64}$/, SID=/^[a-z0-9][a-z0-9_-]{7,79}$/, DID=/^[A-Za-z0-9_-]{10,150}$/;
const $=id=>document.getElementById(id);
let token="",generation=0,busy=false,timer=null,controller=null,specialLoaded=false,historyBusy=false,historyRows=null,specialAt=0;
let authBusy=false;
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;}
function link(text,url,cls){const n=el("a",text,cls);n.href=url;n.target="_blank";n.rel="noopener noreferrer";return n;}
function dayOf(date=new Date()){const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date).map(x=>[x.type,x.value]));return p.year+"-"+p.month+"-"+p.day;}
function shift(day,n){const d=new Date(day+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function when(s){return s&&Number.isFinite(Date.parse(s))?new Intl.DateTimeFormat("hu-HU",{timeZone:TZ,dateStyle:"short",timeStyle:"medium"}).format(new Date(s)):"–";}
function num(n){return Number.isFinite(n)?new Intl.NumberFormat("hu-HU").format(n):"–";}
function error(s){$("error").textContent=s;$("error").hidden=!s;}
function session(){const g=generation,key=token,signal=controller.signal;return {g,async api(path,missing=false){
 if(!key||g!==generation)throw Error("A kapcsolat megszűnt.");
 const r=await fetch("https://api.github.com/repos/"+REPO+path,{headers:{Authorization:"Bearer "+key,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},signal,cache:"no-store",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"});
 if(g!==generation)throw Error("A kapcsolat megszűnt.");
 if(r.status===404&&missing)return null;
 if(r.status===401)throw Error("A GitHub-kulcs érvénytelen vagy lejárt (HTTP 401).");
 if(r.status===429||(r.status===403&&r.headers.get("x-ratelimit-remaining")==="0"))throw Error("A GitHub lekérdezési korlátja elfogyott.");
 if(r.status===403||r.status===404){
   const code=" (HTTP "+r.status+").";
   if(path==="")throw Error("A privát daily-press-review tár nem érhető el"+code+" A token Resource owner mezője phalasz80 legyen, és a Repository access alatt külön jelöld ki a daily-press-review tárat. A GitHub privát tárnál a hiányzó hozzáférést 404-gyel is jelzi.");
   if(path.startsWith("/actions/"))throw Error("A futási naplóhoz nincs hozzáférés"+code+" A token Repository permissions részében az Actions legyen Read-only.");
   if(path.startsWith("/contents/"))throw Error("A kutatási archívum nem olvasható"+code+" A token Repository permissions részében a Contents legyen Read-only. Az archívum elérhetőségét is ellenőrizni kell.");
   throw Error("A GitHub megtagadta a hozzáférést"+code);
 }
 if(!r.ok)throw Error("GitHub API hiba: HTTP "+r.status);
 return r.json();
 }};}
function pathURL(p){return p.split("/").map(encodeURIComponent).join("/");}
async function raw(s,path,ref="research-data"){
 const x=await s.api("/contents/"+pathURL(path)+"?ref="+encodeURIComponent(ref),true);if(!x)return null;
 if(x.encoding!=="base64"||typeof x.content!=="string")throw Error("Az archív állomány nem olvasható: "+path);
 return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(x.content.replace(/\s+/g,"")),c=>c.charCodeAt(0))));
}
async function list(s,path,ref="research-data"){const x=await s.api("/contents/"+pathURL(path)+"?ref="+encodeURIComponent(ref),true);return Array.isArray(x)?x:[];}
function verified(m,r,{day,id}){
 if(!m||!r||m.edition_complete!==true||r.editorial_complete!==true||r.content_verified!==true||!SHA.test(m.sha256||"")||m.sha256!==r.sha256||!Number.isInteger(m.bytes)||m.bytes<=0||!Number.isInteger(m.pages)||m.pages<=0||m.bytes!==r.bytes||m.pages!==r.pages||!DID.test(r.drive_file_id||"")||!Number.isFinite(Date.parse(r.drive_verified_at||"")))return null;
 if(id){if(m.schema!=="press-review-special-v42"||m.edition_id!==id||r.edition_id!==id||m.daily_publication_allowed!==false||r.daily_publication_allowed!==false||m.state!=="final_special_ready"||m.window_start!==r.window_start||m.window_end!==r.window_end||m.issue_date!==r.issue_date)return null;}
 else if(m.publication_allowed!==true||m.issue_date!==day||r.issue_date!==day||JSON.stringify(m.issue_dates||[day])!==JSON.stringify(r.issue_dates||[day]))return null;
 return {url:"https://drive.google.com/file/d/"+r.drive_file_id+"/view",pages:r.pages,bytes:r.bytes,verified:r.drive_verified_at,sha:m.sha256};
}
async function daily(s,day){
 if(!DAY.test(day))throw Error("Érvénytelen dátum.");
 const p="reports/"+day;
 const [st,latest,original,pointer,closure,partial]=await Promise.all(["digest_v43/status.json","latest-run.json","publication/manifest.json","publication_revisions/latest.json","closure_decision.json","partial_publication/latest.json"].map(f=>raw(s,p+"/"+f)));
 let manifest=original,receipt=null,post=null,invalid=false;
 if(pointer){if(pointer.issue_date!==day||!SHA.test(pointer.sha256||"")){invalid=true;manifest=null;}else{const b=p+"/publication_revisions/"+pointer.sha256;[manifest,receipt,post]=await Promise.all([raw(s,b+"/manifest.json"),raw(s,b+"/delivery.json"),raw(s,b+"/delivery_postflight.json")]);if(manifest?.sha256!==pointer.sha256){invalid=true;manifest=null;}}}
 else if(manifest)[receipt,post]=await Promise.all([raw(s,p+"/editorial_delivery.json"),raw(s,p+"/editorial_delivery_postflight.json")]);
 const journal=await raw(s,"delivery/"+day+"/status.json","delivery-data").catch(()=>null);
 const delivery=deliveryState(day,manifest,receipt,post,journal);
 const pdf=delivery.pdf;
 let prior=null;
 if(pointer&&!pdf){
   const old=original?verified(original,await raw(s,p+"/editorial_delivery.json"),{day}):null;
   const dirs=await list(s,p+"/publication_revisions");
   const hashes=dirs.filter(x=>x.type==="dir"&&SHA.test(x.name)&&x.name!==pointer.sha256).map(x=>x.name);
   const known=old?[old]:[];
   // Keep old receipts private; a receipt is evidence of prior delivery, not proof the old file still exists.
   for(let i=0;i<Math.min(hashes.length,24);i+=4){
     const results=await Promise.all(hashes.slice(i,i+4).map(async hash=>{
       const base=p+"/publication_revisions/"+hash;
       const rr=await raw(s,base+"/delivery.json");if(!rr)return null;
       const mm=await raw(s,base+"/manifest.json");return mm?.sha256===hash?verified(mm,rr,{day}):null;
     }));
     known.push(...results.filter(Boolean));
   }
   prior=known.sort((a,b)=>Date.parse(b.verified)-Date.parse(a.verified))[0]||null;
 }
 return {day,st,latest,manifest,pdf,prior,closure,partial,invalid,delivery};
}
function deliveryState(day,m,receipt,post,journal){
 const candidate=verified(m,receipt,{day});
 const confirmed=!!(candidate&&post?.schema==="press-review-drive-postflight-v1"&&post.issue_date===day&&post.sha256===m.sha256&&post.drive_file_id===receipt.drive_file_id&&post.bytes===m.bytes&&post.pages===m.pages&&post.content_verified===true&&post.unique_filename_verified===true&&Number.isFinite(Date.parse(post.verified_at||"")));
 const log=journal?.schema==="press-review-delivery-v446"&&journal.issue_date===day&&journal.sha256===m?.sha256?journal:null;
 const laterProblem=log&&log.state==="retry"&&Date.parse(log.updated_at)>Date.parse(post?.verified_at||"");
 // Historic pre-V43 receipts are valid without a postflight; recent ones
 // require both exact bytes and uniqueness of the canonical filename.
 const historic=!!(candidate&&day<"2026-12-08");
 const pdf=(!laterProblem&&(confirmed||historic))?candidate:null;
 return {pdf,log,confirmed,historic,candidate,post:confirmed?post:null};
}
function stage(d){
 if(d.invalid)return ["bad","A revíziós archívum hiányos vagy ellentmondásos"];
 if(d.latest?.fatal_error&&(!d.st?.checked_at||Date.parse(d.latest.finished||d.latest.started)>Date.parse(d.st.checked_at)))return ["bad","A legutóbbi kutatási futás hibás"];
 if(d.pdf){
  if(Date.parse(d.latest?.finished||"")>Date.parse(d.st?.checked_at||""))return ["warn","PDF átadva; frissebb kutatási csomag vár feldolgozásra"];
  if(d.st?.sha256&&d.st.sha256!==d.pdf.sha)return ["warn","PDF átadva; újabb szerkesztési állapot még nem igazolt"];
  return ["ok","Végleges PDF átadása igazolt"];
 }
 if(d.manifest?.edition_complete===true)return ["warn",d.delivery?.log?.state==="retry"?"Végleges PDF archiválva; Drive-újrapróbálkozás ütemezve":"Végleges PDF archiválva; Drive-átadás még nem igazolt"];
 if(d.st?.editorial_quality_issues?.length||d.st?.closure_errors?.length)return ["bad","Minőségkapu / lezárási akadály"];
 if(d.st||d.partial)return ["warn","Szerkesztés vagy munkakiadás"];
 if(d.latest)return ["warn","Forrásgyűjtési csomag rendelkezésre áll"];
 return ["warn","Nincs archivált napi állapot"];
}
function metric(box,v,label,tone){const m=el("div",undefined,"metric");m.append(el("b",num(v),tone),el("small",label));box.append(m);}
function note(box,text,tone){box.append(el("p",text,"note "+(tone||"")));}
function pdfLine(box,p,label="PDF megnyitása"){const a=el("div",undefined,"line");a.append(link(label,p.url,"pdf"),el("span",num(p.pages)+" oldal · "+num(p.bytes)+" bájt · igazolt: "+when(p.verified),"muted"));box.append(a);}
function renderDaily(d){
 const b=$("daily");b.replaceChildren(el("h2",d.day+" · napi kiadás"));const [tone,label]=stage(d);b.append(el("p",label,"state "+tone));
 b.append(el("p","Kutatási állapot: "+when(d.latest?.finished)+" · Szerkesztési állapot: "+when(d.st?.checked_at),"muted"));
 if(d.pdf)pdfLine(b,d.pdf);if(d.prior)pdfLine(b,d.prior,"Legutóbbi ismert korábbi átadás (Drive-elérhetősége ellenőrizendő)");
 renderFlow(b,d);
 const dl=d.delivery,log=dl?.log;
 const db=el("div",undefined,"note");db.append(el("h3","Drive-átadás · V44.6"));
 const states={uploading:"Tartalomfrissítés folyamatban",bytes_verified:"Bájtpontos visszaolvasás sikeres; lezárási igazolásra vár",retry:"Újrapróbálkozás ütemezve",verified:"Átadás ellenőrizve",superseded_before_switch:"Újabb revízió érkezett",superseded_after_upload:"Újabb revízió érkezett"};
 db.append(el("p",dl?.pdf?"Igazolt átadás és egyedi fájlnév":log?(states[log.state]||log.state):d.manifest?"Archivált PDF; átadási napló még nincs":"Nincs átadható PDF",dl?.pdf?"ok":"warn"));
 if(log){db.append(el("p","Utolsó átadási állapot: "+when(log.updated_at)+" · SHA "+String(log.sha256).slice(0,12),"muted"));
 if(log.reason)db.append(el("p",log.reason,"warn"));
 if(log.next_retry_at)db.append(el("p","Következő próbálkozás: "+when(log.next_retry_at)+" · "+num(log.attempt)+". kísérlet","muted"));}
 if(dl?.post)db.append(el("p","Fájlnév: "+dl.post.filename+" · végső visszaellenőrzés: "+when(dl.post.verified_at),"muted"));
 if(dl?.candidate&&!dl.pdf)pdfLine(db,dl.candidate,"Feltöltött fájl (végső ellenőrzés függőben)");
 b.append(db);
 if(d.closure)note(b,"Lezárási döntés rögzítve: "+String(d.closure.state||d.closure.decision||"részletek az archívumban"));
 const s=d.st||{},c=s.coverage?.[d.day],v=c?.status_counts||{},q=d.latest?.v44, metrics=el("div",undefined,"metrics");
 if(c&&c.required>0){const visited=(v.visited_not_audited||0)+(v.human_reviewed||0)+(v.audited||0);const pct=coverageOf(s,d.day);metric(metrics,pct,"Gépi lefedettség (%)",pct>=95?"ok":"warn");metric(metrics,visited,"Meglátogatott / "+c.required);metric(metrics,v.fetch_error||0,"Forráshiba","bad");metric(metrics,(v.not_attempted||0)+(v.no_record||0),"Nem dokumentált");}
 else if(q){metric(metrics,q.route_actions?.done_machine_only,"Meglátogatott / "+num(q.source_count));metric(metrics,q.cooldown_sources,"Halasztott forrás","warn");}
 metric(metrics,s.summary_count,"Magyar összefoglaló");metric(metrics,s.deferred_headline_count,"Feldolgozatlan cím","warn");metric(metrics,s.uncertain_count,"Bizonytalan dátum","warn");metric(metrics,s.translation_pending,"Függő fordítás");b.append(metrics);
 if(q){const a=el("div",undefined,"metrics");for(const [name,x] of Object.entries(q.providers||{})){const m=el("div",undefined,"metric");m.append(el("b",num(x.novel)),el("small",name+" · "+num(x.sent)+" keresés · új jelöltek"));if(x.pause_until*1000>Date.now())m.append(el("p","Pihentetés: "+when(new Date(x.pause_until*1000).toISOString()),"warn"));a.append(m);}b.append(el("h2","Legutóbbi gyűjtési futás · V"+q.version),a);}
 const issues=[...(s.editorial_quality_issues||[]),...(s.closure_errors||[])];for(const x of issues)note(b,typeof x==="string"?x:JSON.stringify(x),"bad");
 const empty=s.self_diagnosis?.empty_priority_sections||[];if(empty.length)note(b,"Üres kiemelt rovatok (azonosító): "+empty.join(", "),"warn");
 if(s.context_audit?.full_semantic_review_attested!==true)note(b,"A technikai lezárás nem igazol teljes forrásauditot vagy vizuális ellenőrzést.");
 if(s.execution_origin?.GITHUB_RUN_ID&&/^\d+$/.test(s.execution_origin.GITHUB_RUN_ID))b.append(link("Az utolsó szerkesztési futás naplója","https://github.com/"+REPO+"/actions/runs/"+s.execution_origin.GITHUB_RUN_ID));
}
const stateName=(status,conclusion)=>status==="completed"?({success:["ok","Sikeres"],failure:["bad","Sikertelen"],cancelled:["warn","Megszakítva"],skipped:["","Kihagyva"],timed_out:["bad","Időtúllépés"]}[conclusion]||["warn",conclusion||status]):(["in_progress","queued","pending","waiting","requested"].includes(status)?["warn",({in_progress:"Fut",queued:"Várólistán",pending:"Függőben",waiting:"Várakozik",requested:"Kérve"}[status])]:["warn",status||"Ismeretlen"]);
function duration(ms){if(!Number.isFinite(ms)||ms<0)return "–";const sec=Math.floor(ms/1000);return Math.floor(sec/3600)?Math.floor(sec/3600)+" ó "+Math.floor(sec%3600/60)+" p":Math.floor(sec/60)+" p "+sec%60+" mp";}
function runTiming(run,jobs,now){
 const created=Date.parse(run.created_at),starts=(jobs||[]).filter(j=>j.conclusion!=="skipped").map(j=>Date.parse(j.started_at)).filter(Number.isFinite);
 const start=starts.length?Math.min(...starts):NaN;
 const queued=["pending","queued","waiting","requested"].includes(run.status);
 const queue=Number.isFinite(start)?start-created:queued?now-created:NaN;
 const ends=(jobs||[]).filter(j=>j.conclusion!=="skipped").map(j=>Date.parse(j.completed_at)).filter(Number.isFinite);
 const stop=run.status==="completed"&&ends.length?Math.max(...ends):run.status!=="completed"?now:NaN;
 const elapsed=Number.isFinite(start)?stop-start:NaN;
 const oldCollector=run.path?.split("@")[0]===".github/workflows/sajtoszemle.yml";
 const stale=run.status!=="completed"&&((queued&&queue>30*60000)||(Number.isFinite(elapsed)&&elapsed>(oldCollector?14:30)*60000));
 return {queue,elapsed,stale};
}
async function runs(s){
 const statuses=["pending","queued","waiting","requested","in_progress"];
 const [r,...activeLists]=await Promise.all([s.api("/actions/runs?per_page=50"),...statuses.map(status=>s.api("/actions/runs?status="+status+"&per_page=100").catch(()=>null))]);
 const rows=r.workflow_runs||[],activeMap=new Map();
 for(const x of [...rows,...activeLists.flatMap(d=>d?.workflow_runs||[])])if(x.status!=="completed")activeMap.set(x.id,x);
 const active=[...activeMap.values()].sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at));
 const detail=[...new Map([...active,...rows.filter(x=>["failure","timed_out","startup_failure","action_required","stale"].includes(x.conclusion)).slice(0,8)].map(x=>[x.id,x])).values()].slice(0,20);
 const jobs=await Promise.all(detail.map(async x=>{try{return [x.id,(await s.api("/actions/runs/"+x.id+"/jobs?per_page=20")).jobs||[]];}catch(e){return [x.id,null];}}));
 if(s.g!==generation)return;const lookup=new Map(jobs),b=$("runs");b.replaceChildren();renderFailures(rows,lookup);
 const waiting=active.filter(x=>statuses.slice(0,4).includes(x.status)).length,running=active.filter(x=>x.status==="in_progress").length,now=Date.now();
 b.append(el("p","Várakozó: "+waiting+" · Folyamatban: "+running+" · Elakadásgyanús: "+active.filter(x=>runTiming(x,lookup.get(x.id),now).stale).length,"muted"));
 if(activeLists.some(x=>x===null))b.append(el("p","A teljes végrehajtási sor nem igazolt; egy vagy több státuszlekérés sikertelen.","warn"));
 if(!rows.length&&!active.length)b.append(el("p","Nincs futás."));
 const display=[...new Map([...active,...rows.slice(0,15)].map(x=>[x.id,x])).values()];
 for(const x of display){if(!Number.isSafeInteger(x.id))continue;const line=el("div",undefined,"line"),left=el("div"),[tone,label]=stateName(x.status,x.conclusion);
 left.append(el("b",(x.run_number?"#"+x.run_number+" · ":"")+(x.name||x.display_title||"Futás")),el("span",when(x.created_at)+" · "+(x.head_sha||"").slice(0,7)+" · "+(x.head_branch||""),"muted"));
 const js=lookup.get(x.id),timing=runTiming(x,js,now);
 left.append(el("span","Sorban: "+duration(timing.queue)+" · Futás faliórája: "+duration(timing.elapsed),"muted"));
 if(timing.stale)left.append(el("span","Elakadásgyanús: ellenőrizd a tényleges jobot; nem automatikus megszakítás.","warn"));
 if(js===null)left.append(el("span","Lépésnapló nem elérhető.","muted"));else for(const j of js||[]){const steps=(j.steps||[]).filter(t=>t.conclusion==="failure"||t.status==="in_progress");for(const t of steps)left.append(el("span",j.name+" / "+t.name,t.conclusion==="failure"?"bad":"warn"));}
 const right=el("div");right.append(el("b",label,tone),document.createTextNode(" · "),link("Napló","https://github.com/"+REPO+"/actions/runs/"+x.id));line.append(left,right);b.append(line);}
}
async function specials(s){
 const b=$("special");b.replaceChildren(el("p","Rendkívüli kiadások lekérése…","muted"));
 const [dirs,a,c]=await Promise.all([list(s,"reports/special"),list(s,"control/v42","main"),list(s,"control/v43","main")]);
 const recent=[...a,...c].filter(x=>x.type==="file"&&/\.json$/.test(x.name)&&(/special/i.test(x.name)||/^v42-\d/.test(x.name))).sort((x,y)=>y.name.localeCompare(x.name)).slice(0,16);
 const reqs=await Promise.all(recent.map(x=>raw(s,x.path,"main")));
 const reqMap=new Map();for(const x of reqs){const q=x?.request||x;if(q?.kind==="special"&&SID.test(q.edition_id||""))reqMap.set(q.edition_id,q);}
 const ids=[...new Set([...reqMap.keys(),...dirs.filter(x=>x.type==="dir"&&SID.test(x.name)).map(x=>x.name).sort().reverse()])].slice(0,12);
 const data=await Promise.all(ids.map(async id=>{const p="reports/special/"+id;const [st,final,latest]=await Promise.all([raw(s,p+"/digest_v43/status.json"),raw(s,p+"/final.json"),raw(s,p+"/status.json")]);const m=final||latest,q=reqMap.get(id);let pdf=null;
 if(SHA.test(m?.sha256||"")){const base=p+"/versions/"+m.sha256;const [manifest,r]=await Promise.all([raw(s,base+"/special_manifest.json"),raw(s,base+"/delivery.json")]);if(manifest?.sha256===m.sha256)pdf=verified(manifest,r,{id});}
 return {id,st,m,q,pdf};}));
 if(s.g!==generation)return;b.replaceChildren();if(!data.length)b.append(el("p","A lekért archívumban és a legutóbbi kérések között nincs rendkívüli kiadás.","muted"));
 for(const x of data){const line=el("div",undefined,"line"),l=el("div");l.append(el("b",x.id),el("span",when(x.m?.window_start||x.q?.start)+" – "+when(x.m?.window_end||x.q?.end),"muted"));const label=x.pdf?"Végleges PDF igazolt":x.m?.edition_complete?"Drive-átadás nem igazolt":x.st?.editorial_quality_issues?.length?"Minőségi akadály":x.m?"Munkakiadás":x.q&&Date.parse(x.q.expires_utc)<Date.now()?"Kérés lejárt; nincs archívum":"Kérés rögzítve; archívum még nincs";l.append(el("p",label,x.pdf?"ok":"warn"));line.append(l);if(x.pdf)line.append(link("PDF",x.pdf.url,"pdf"));b.append(line);}specialLoaded=true;specialAt=Date.now();
}
async function archive(s){
 const b=$("archive");b.replaceChildren(el("p","Előzmények lekérése…","muted"));const today=dayOf(),dates=Array.from({length:7},(_,i)=>shift(today,-i-1));
 const all=[];for(const d of dates){all.push(await daily(s,d));}
 if(s.g!==generation)return;b.replaceChildren();for(const d of all){const line=el("div",undefined,"line"),[tone,label]=stage(d);line.append(el("b",d.day),el("span",label,tone));if(d.pdf)line.append(link("PDF",d.pdf.url,"pdf"));b.append(line);}
}
async function refresh(full=false){
 if(!token||busy)return;busy=true;$("refresh").disabled=true;$("specialRefresh").disabled=true;const s=session();error("");
 try{const day=$("day").value;const d=await daily(s,day);if(s.g!==generation)return;renderDaily(d);await runs(s);if(full||!specialLoaded||Date.now()-specialAt>300000)await specials(s);if(s.g===generation)$("stamp").textContent="Lekérdezve: "+when(new Date().toISOString());}
 catch(e){if(s.g===generation){error("Frissítési hiba: "+e.message+" A megmaradt adatok korábbi lekérdezésből származhatnak.");$("stamp").textContent="Az utolsó frissítés nem teljesült.";}}
 finally{if(s.g===generation){busy=false;$("refresh").disabled=false;$("specialRefresh").disabled=false;}}
}
function logout(){generation++;if(controller)controller.abort();controller=null;token="";busy=false;specialLoaded=false;clearInterval(timer);$("token").value="";$("unlockPassword").value="";$("vaultPassword").value="";$("vaultConfirm").value="";$("dashboard").hidden=true;$("login").hidden=false;$("disconnect").hidden=true;historyBusy=false;historyRows=null;specialAt=0;for(const k of ["daily","runs","special","archive","failures","history"])$(k).replaceChildren();$("historyRefresh").disabled=false;$("stamp").textContent="";error("");showVaultMode();}

function renderFlow(b,d){
 const grid=el("ol",undefined,"pipeline");for(const x of flowOf(d)){const item=el("li",undefined,"step "+x.tone);item.append(el("strong",x.label),el("span",x.state),el("small",when(x.detail),"muted"));grid.append(item);}
 b.append(el("h2","Kiadási folyamat"),grid,el("p","A lépések archivált bizonyítékokon alapulnak; a folyamatban lévő programlépések a GitHub-listában látszanak. A sárga minőségjelzés nem egyenlő blokkoló hibával.","muted"));
}
function renderFailures(rows,lookup){
 const b=$("failures");b.replaceChildren();
 const data=failureHistory(rows),states=[["unconfirmed","Megoldás nem igazolt","bad"],["later_success","Későbbi siker, azonos hiba javítása nem igazolt","warn"],["recovered","Azonos fejlesztés vagy commit későbbi sikeres futása","ok"]];
 for(const [state,title,tone] of states){const list=data.filter(x=>x.state===state),wrap=el("div",undefined,"failuregroup");wrap.append(el("h3",title+" ("+list.length+")",tone));for(const f of list){const x=f.run,line=el("div",undefined,"line"),left=el("div");left.append(el("b",x.name||"GitHub-futás"),el("span",when(x.created_at)+" · "+(x.head_branch||"")+" · "+(x.head_sha||"").slice(0,7),"muted"));
 for(const j of lookup.get(x.id)||[])for(const st of j.steps||[])if(st.conclusion==="failure")left.append(el("span",j.name+" / "+st.name,"bad"));
 const links=el("div");links.append(link("Hibás futás","https://github.com/"+REPO+"/actions/runs/"+x.id));if(f.newer)links.append(document.createTextNode(" · "),link("Későbbi siker","https://github.com/"+REPO+"/actions/runs/"+f.newer.id));line.append(left,links);wrap.append(line);}
 if(!list.length)wrap.append(el("p","Nincs ilyen tétel a lekért futások között.","muted"));b.append(wrap);}
}
const NS="http://www.w3.org/2000/svg";
function sv(tag,attrs={},txt){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(txt!==undefined)n.textContent=txt;return n;}
function clockMin(n){if(!Number.isFinite(n))return "–";const m=Math.floor(n),days=Math.floor(m/1440);return (days?("+"+days+" nap "):"")+String(Math.floor(m%1440/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");}
function chart(rows,title,series,{max=null,tick=null,goal=null}={}){
 const outer=el("figure",undefined,"chartbox");outer.append(el("figcaption",title));
 const w=760,h=210,l=55,r=20,t=18,bt=38,ww=w-l-r,hh=h-t-bt;
 const values=rows.flatMap(row=>series.map(x=>row[x.key])).filter(Number.isFinite);
 const top=max??Math.max(1,...values,...(goal===null?[]:[goal]));const ceiling=top>1&&max===null?Math.ceil(top/5)*5:top;
 const y=v=>t+hh-(v/ceiling)*hh,x=i=>l+ww*i/Math.max(1,rows.length-1);
 const svg=sv("svg",{viewBox:"0 0 "+w+" "+h,role:"img","aria-label":title});
 for(let j=0;j<=4;j++){const v=ceiling*j/4,yy=y(v);svg.append(sv("line",{x1:l,y1:yy,x2:w-r,y2:yy,class:"chartgrid"}),sv("text",{x:l-7,y:yy+4,"text-anchor":"end",class:"axis"},tick?tick(v):num(Math.round(v*10)/10)));}
 if(goal!==null&&goal<=ceiling)svg.append(sv("line",{x1:l,y1:y(goal),x2:w-r,y2:y(goal),class:"chartgoal"}));
 rows.forEach((row,i)=>{if(i%5===0||i===rows.length-1)svg.append(sv("text",{x:x(i),y:h-12,"text-anchor":"middle",class:"axis"},row.day.slice(5).replace("-",".")));});
 for(const sr of series){let prev=null;rows.forEach((row,i)=>{const v=row[sr.key];if(!Number.isFinite(v)){prev=null;return;}const px=x(i),py=y(v);if(prev)svg.append(sv("line",{x1:prev[0],y1:prev[1],x2:px,y2:py,class:"chartline "+sr.cls}));const c=sv("circle",{cx:px,cy:py,r:4,class:"chartpoint "+sr.cls});c.append(sv("title",{},row.day+" · "+sr.label+": "+(tick?tick(v):num(v))+(row.combined?" · összevont kiadás":"")));svg.append(c);prev=[px,py];});}
 outer.append(svg);const legend=el("div",undefined,"legend");for(const sr of series)legend.append(el("span",sr.label,"legenditem "+sr.cls));if(goal!==null)legend.append(el("span","Cél: "+(tick?tick(goal):goal),"goaltext"));outer.append(legend);if(!values.length)outer.append(el("p","Nincs igazolt adat ebben az időszakban.","muted"));return outer;
}
function renderHistory(rows){
 const b=$("history");b.replaceChildren();const yes=rows.filter(x=>x.deadline==="on_time").length,no=rows.filter(x=>x.deadline==="late").length,missing=rows.length-yes-no;
 const metrics=el("div",undefined,"metrics");metric(metrics,yes,"07:30-ig igazolt","ok");metric(metrics,no,"07:30 után igazolt","warn");metric(metrics,missing,"Nincs igazolt első átadás");if(yes+no)metric(metrics,Math.round(1000*yes/(yes+no))/10,"Határidőtartás (% igazoltakból)");b.append(metrics);
 const charts=el("div",undefined,"chartgridwrap");
 charts.append(chart(rows,"Gépi forráslefedettség (%)",[{key:"coverage",label:"Lefedettség",cls:"series1"}],{max:100,goal:95}),chart(rows,"Legutóbbi archivált végleges összefoglalók",[{key:"count",label:"Összefoglalók",cls:"series1"}]),chart(rows,"Első végleges PDF és első igazolt Drive-átadás",[{key:"generated",label:"PDF",cls:"series1"},{key:"delivered",label:"Drive",cls:"series2"}],{tick:clockMin,goal:450}));
 const deadlines=el("figure",undefined,"chartbox");deadlines.append(el("figcaption","Határidőtartás · naponként"));const strip=el("div",undefined,"deadline-strip");for(const row of rows){const t=row.deadline==="on_time"?"ok":row.deadline==="late"?"warn":"unknown";const cell=el("span",row.day.slice(8),t);cell.title=row.day+": "+(t==="ok"?"07:30-ig igazolt":t==="warn"?"07:30 után igazolt":"nincs igazolt első átadás");strip.append(cell);}deadlines.append(strip,el("p","Zöld: határidőn belül · sárga: késés · szürke: nincs igazolt adat","muted"));charts.append(deadlines);b.append(charts);
 const details=el("details");details.append(el("summary","Napi adatok és összevont kiadások"));const wrap=el("div",undefined,"history-table"),table=el("table"),head=el("thead"),tr=el("tr");for(const x of ["Dátum","Lefedettség","Összefoglalók","Első PDF","Első Drive","Határidő","Megjegyzés"])tr.append(el("th",x));head.append(tr);table.append(head);const tbody=el("tbody");
 for(const row of rows.slice().reverse()){const tr=el("tr");for(const x of [row.day,row.coverage===null?"–":num(row.coverage)+"%",num(row.count),clockMin(row.generated),clockMin(row.delivered),row.deadline==="on_time"?"Időben":row.deadline==="late"?"Késve":"Nem igazolt",row.error|| (row.combined?"Összevont: "+row.issueDates.join(" – "):"")])tr.append(el("td",x));tbody.append(tr);}table.append(tbody);wrap.append(table);details.append(wrap);b.append(details);
 b.append(el("p","Az első átadás időpontja az eredeti végleges archívum igazolt visszaigazolásából származik. A későbbi javítások nem írják át ezt a mutatót. Az összevont kiadások összefoglalói a záró dátumnál szerepelnek. A hiányzó adat nem nulla, és nem igazolt késés.","muted"));
}
async function loadHistory(){
 if(!token||historyBusy)return;historyBusy=true;const s=session(),b=$("history");$("historyRefresh").disabled=true;
 b.replaceChildren(el("p","30 nap történeti adatainak lekérése…","muted"));
 try{
  const dates=Array.from({length:30},(_,i)=>shift(dayOf(),i-29)),dirs=await list(s,"reports"),known=new Set(dirs.filter(x=>x.type==="dir").map(x=>x.name)),all=[];
  for(let i=0;i<dates.length;i+=3){
   const batch=await Promise.all(dates.slice(i,i+3).map(async day=>{
    if(!known.has(day))return historyRow(day,null,null,null,null);
    try{
     const p="reports/"+day,[st,original,pointer]=await Promise.all([raw(s,p+"/digest_v43/status.json"),raw(s,p+"/publication/manifest.json"),raw(s,p+"/publication_revisions/latest.json")]);
     let latest=null,first=null;
     if(pointer?.issue_date===day&&SHA.test(pointer.sha256||"")){const m=await raw(s,p+"/publication_revisions/"+pointer.sha256+"/manifest.json");if(m?.sha256===pointer.sha256&&m.issue_date===day&&m.edition_complete===true&&m.publication_allowed===true)latest=m;}
     if(original)first=verified(original,await raw(s,p+"/editorial_delivery.json"),{day});
     const validOriginal=original?.issue_date===day&&original?.edition_complete===true&&original?.publication_allowed===true?original:null;
     return {...historyRow(day,st,validOriginal,latest,first),coverageDays:st?.coverage||{}};
    }catch(e){return {...historyRow(day,null,null,null,null),error:"Lekérdezési hiba: "+e.message};}
   }));if(s.g!==generation)return;all.push(...batch);
   b.firstChild.textContent="Feldolgozva: "+all.length+" / 30 nap";
  }
  // An aggregated issue may contain a constituent day's coverage, but its news total is not a standalone daily count.
  const cross=new Map();for(const row of all)for(const [day,c] of Object.entries(row.coverageDays||{})){const x=coverageOf({coverage:{[day]:c}},day);if(x!==null)cross.set(day,x);}
  historyRows=all.map(row=>({...row,coverage:row.coverage??cross.get(row.day)??null}));renderHistory(historyRows);
 }catch(e){if(s.g===generation)b.replaceChildren(el("p","Történeti adatok lekérése sikertelen: "+e.message,"bad"));}
 finally{if(s.g===generation){historyBusy=false;$("historyRefresh").disabled=false;}}
}


function readVault(){try{return {value:localStorage.getItem(VAULT_KEY),unavailable:false};}catch(e){return {value:null,unavailable:true};}}
function showVaultMode(other=false){
 const v=readVault(),has=v.value!==null;
 $("unlock").hidden=!has||other;$("auth").hidden=has&&!other;
 $("switchAuth").hidden=!has;$("switchAuth").textContent=other?"Mentett kulcs feloldása":"Másik token használata";
 $("forgetVault").hidden=!has;
 const msg=v.unavailable?"A böngésző helyi tárolása nem elérhető. A token csak erre a munkamenetre használható.":has?"Mentett, titkosított kulcs található ezen a böngészőn. A GitHub-token lejárata ettől nem változik.":"";
 $("vaultNotice").textContent=msg;$("vaultNotice").hidden=!msg;
 if(v.unavailable)$("remember").checked=false;
 $("remember").disabled=v.unavailable;syncRemember();
}
function syncRemember(){
 const on=$("remember").checked&&!$("remember").disabled;
 $("vaultFields").hidden=!on;
 for(const id of ["vaultPassword","vaultConfirm"]){$(id).required=on;$(id).disabled=!on;if(!on)$(id).value="";}
}
function setAuthBusy(on){
 authBusy=on;for(const id of ["authSubmit","unlockSubmit","switchAuth","forgetVault"])$(id).disabled=on;
}
async function connect(key,password=null){
 logout();token=key;controller=new AbortController();const s=session();let saveWarning="";
 try{
   const repo=await s.api("");if(repo.full_name?.toLowerCase()!==REPO||repo.private!==true)throw Error("A privát repository nem igazolható.");
   await s.api("/contents/reports?ref=research-data");await s.api("/actions/runs?per_page=1");
   if(s.g!==generation)return;
   if(password!==null){
     try{
       const sealed=await sealToken(key,password);
       if(s.g!==generation)return;
       localStorage.setItem(VAULT_KEY,sealed);
       if(localStorage.getItem(VAULT_KEY)!==sealed)throw Error("A mentés visszaolvasása sikertelen.");
     }catch(e){saveWarning="A kapcsolat sikerült, de a tartós mentés nem: "+e.message;}
     finally{password=null;}
   }
   if(s.g!==generation)return;
   $("login").hidden=true;$("dashboard").hidden=false;$("disconnect").hidden=false;$("day").value=dayOf();
   await refresh(true);if(s.g===generation)loadHistory();
   if(s.g===generation){
     if(saveWarning)error(saveWarning);
     timer=setInterval(()=>{if($("auto").checked&&!document.hidden)refresh();},90000);
   }
 }catch(e){if(s.g===generation){logout();error(e.message+" Ha a mentett GitHub-token lejárt, válaszd a Másik token használata lehetőséget.");}}
}
$("remember").onchange=syncRemember;
$("switchAuth").onclick=()=>{if(!authBusy){$("unlockPassword").value="";$("token").value="";$("vaultPassword").value="";$("vaultConfirm").value="";showVaultMode($("auth").hidden);error("");}};
$("forgetVault").onclick=()=>{
 if(authBusy||!window.confirm("Törlöd az ezen a böngészőn mentett titkosított tokent? A GitHubon létrehozott token ettől nem lesz visszavonva."))return;
 try{localStorage.removeItem(VAULT_KEY);logout();}catch(e){error("A helyi mentést nem sikerült törölni.");}
};
$("auth").addEventListener("submit",async e=>{
 e.preventDefault();if(authBusy)return;
 const key=$("token").value.trim();if(!key)return;
 let password=$("remember").checked&&!$("remember").disabled?$("vaultPassword").value:null;
 if(password!==null&&(password.length<12||password!==$("vaultConfirm").value)){error("A legalább 12 karakteres feloldó jelszónak és megerősítésének egyeznie kell.");return;}
 setAuthBusy(true);try{await connect(key,password);}finally{password=null;setAuthBusy(false);}
});
$("unlock").addEventListener("submit",async e=>{
 e.preventDefault();if(authBusy)return;const saved=readVault().value,g=generation;
 let password=$("unlockPassword").value;$("unlockPassword").value="";if(!saved||!password)return;
 setAuthBusy(true);
 try{const key=await openToken(saved,password);password="";if(g===generation)await connect(key);}
 catch(e){if(g===generation)error(e.message);}
 finally{password="";setAuthBusy(false);}
});
showVaultMode();
$("disconnect").onclick=logout;$("refresh").onclick=()=>refresh(true);$("today").onclick=()=>{$("day").value=dayOf();refresh();};$("day").onchange=()=>refresh();$("specialRefresh").onclick=()=>refresh(true);$("archiveRefresh").onclick=async()=>{if(!token||busy)return;const s=session();$("archiveRefresh").disabled=true;try{await archive(s);}catch(e){if(s.g===generation)error(e.message);}finally{$("archiveRefresh").disabled=false;}};
$("historyRefresh").onclick=()=>loadHistory();
$("theme").onclick=()=>{const r=document.documentElement;const dark=r.dataset.theme==="dark"||(!r.dataset.theme&&matchMedia("(prefers-color-scheme: dark)").matches);r.dataset.theme=dark?"light":"dark";};
window.addEventListener("pagehide",logout);
