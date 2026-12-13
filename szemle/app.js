"use strict";
const REPO="phalasz80/daily-press-review", TZ="Europe/Budapest", DAY=/^\d{4}-\d{2}-\d{2}$/, SHA=/^[a-f0-9]{64}$/, SID=/^[a-z0-9][a-z0-9_-]{7,79}$/, DID=/^[A-Za-z0-9_-]{10,150}$/;
const $=id=>document.getElementById(id);
let token="",generation=0,busy=false,timer=null,controller=null,specialLoaded=false;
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
 let manifest=original,receipt=null,invalid=false;
 if(pointer){if(pointer.issue_date!==day||!SHA.test(pointer.sha256||"")){invalid=true;manifest=null;}else{const b=p+"/publication_revisions/"+pointer.sha256;[manifest,receipt]=await Promise.all([raw(s,b+"/manifest.json"),raw(s,b+"/delivery.json")]);if(manifest?.sha256!==pointer.sha256){invalid=true;manifest=null;}}}
 else if(manifest)receipt=await raw(s,p+"/editorial_delivery.json");
 const pdf=verified(manifest,receipt,{day});
 const prior=pointer&&!pdf&&original?verified(original,await raw(s,p+"/editorial_delivery.json"),{day}):null;
 return {day,st,latest,manifest,pdf,prior,closure,partial,invalid};
}
function stage(d){
 if(d.invalid)return ["bad","A revíziós archívum hiányos vagy ellentmondásos"];
 if(d.latest?.fatal_error&&(!d.st?.checked_at||Date.parse(d.latest.finished||d.latest.started)>Date.parse(d.st.checked_at)))return ["bad","A legutóbbi kutatási futás hibás"];
 if(d.pdf){
  if(Date.parse(d.latest?.finished||"")>Date.parse(d.st?.checked_at||""))return ["warn","PDF átadva; frissebb kutatási csomag vár feldolgozásra"];
  if(d.st?.sha256&&d.st.sha256!==d.pdf.sha)return ["warn","PDF átadva; újabb szerkesztési állapot még nem igazolt"];
  return ["ok","Végleges PDF átadása igazolt"];
 }
 if(d.manifest?.edition_complete===true)return ["warn","Végleges PDF archiválva; Drive-átadás még nem igazolt"];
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
 if(d.pdf)pdfLine(b,d.pdf);if(d.prior)pdfLine(b,d.prior,"Korábbi igazolt változat (elérhetősége a Drive-on ellenőrizendő)");
 if(d.closure)note(b,"Lezárási döntés rögzítve: "+String(d.closure.state||d.closure.decision||"részletek az archívumban"));
 const s=d.st||{},c=s.coverage?.[d.day],v=c?.status_counts||{},q=d.latest?.v44, metrics=el("div",undefined,"metrics");
 if(c&&c.required>0){const visited=(v.visited_not_audited||0)+(v.human_reviewed||0);const pct=Math.round(1000*visited/c.required)/10;metric(metrics,pct,"Gépi lefedettség (%)",pct>=95?"ok":"warn");metric(metrics,visited,"Meglátogatott / "+c.required);metric(metrics,v.fetch_error||0,"Forráshiba","bad");metric(metrics,(v.not_attempted||0)+(v.no_record||0),"Nem dokumentált");}
 else if(q){metric(metrics,q.route_actions?.done_machine_only,"Meglátogatott / "+num(q.source_count));metric(metrics,q.cooldown_sources,"Halasztott forrás","warn");}
 metric(metrics,s.summary_count,"Magyar összefoglaló");metric(metrics,s.deferred_headline_count,"Feldolgozatlan cím","warn");metric(metrics,s.uncertain_count,"Bizonytalan dátum","warn");metric(metrics,s.translation_pending,"Függő fordítás");b.append(metrics);
 if(q){const a=el("div",undefined,"metrics");for(const [name,x] of Object.entries(q.providers||{})){const m=el("div",undefined,"metric");m.append(el("b",num(x.novel)),el("small",name+" · "+num(x.sent)+" keresés · új jelöltek"));if(x.pause_until*1000>Date.now())m.append(el("p","Pihentetés: "+when(new Date(x.pause_until*1000).toISOString()),"warn"));a.append(m);}b.append(el("h2","Legutóbbi gyűjtési futás · V"+q.version),a);}
 const issues=[...(s.editorial_quality_issues||[]),...(s.closure_errors||[])];for(const x of issues)note(b,typeof x==="string"?x:JSON.stringify(x),"bad");
 const empty=s.self_diagnosis?.empty_priority_sections||[];if(empty.length)note(b,"Üres kiemelt rovatok (azonosító): "+empty.join(", "),"warn");
 if(s.context_audit?.full_semantic_review_attested!==true)note(b,"A technikai lezárás nem igazol teljes forrásauditot vagy vizuális ellenőrzést.");
 if(s.execution_origin?.GITHUB_RUN_ID&&/^\d+$/.test(s.execution_origin.GITHUB_RUN_ID))b.append(link("Az utolsó szerkesztési futás naplója","https://github.com/"+REPO+"/actions/runs/"+s.execution_origin.GITHUB_RUN_ID));
}
const stateName=(status,conclusion)=>status==="completed"?({success:["ok","Sikeres"],failure:["bad","Sikertelen"],cancelled:["warn","Megszakítva"],skipped:["","Kihagyva"],timed_out:["bad","Időtúllépés"]}[conclusion]||["warn",conclusion||status]):(["in_progress","queued","pending","waiting","requested"].includes(status)?["warn",({in_progress:"Fut",queued:"Várólistán",pending:"Függőben",waiting:"Várakozik",requested:"Kérve"}[status])]:["warn",status||"Ismeretlen"]);
async function runs(s){
 const r=await s.api("/actions/runs?per_page=20");const rows=r.workflow_runs||[];
 const detail=rows.filter(x=>x.status!=="completed"||x.conclusion==="failure").slice(0,5);
 const jobs=await Promise.all(detail.map(async x=>{try{return [x.id,(await s.api("/actions/runs/"+x.id+"/jobs?per_page=20")).jobs||[]];}catch(e){return [x.id,null];}}));
 if(s.g!==generation)return;const lookup=new Map(jobs),b=$("runs");b.replaceChildren();
 if(!rows.length)b.append(el("p","Nincs futás."));
 for(const x of rows.slice(0,15)){if(!Number.isSafeInteger(x.id))continue;const line=el("div",undefined,"line"),left=el("div"),[tone,label]=stateName(x.status,x.conclusion);
 left.append(el("b",x.name||x.display_title||"Futás"),el("span",when(x.created_at)+" · "+(x.head_sha||"").slice(0,7)+" · "+(x.head_branch||""),"muted"));
 const js=lookup.get(x.id);if(js===null)left.append(el("span","Lépésnapló nem elérhető.","muted"));else for(const j of js||[]){const steps=(j.steps||[]).filter(t=>t.conclusion==="failure"||t.status==="in_progress");for(const t of steps)left.append(el("span",j.name+" / "+t.name,t.conclusion==="failure"?"bad":"warn"));}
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
 for(const x of data){const line=el("div",undefined,"line"),l=el("div");l.append(el("b",x.id),el("span",when(x.m?.window_start||x.q?.start)+" – "+when(x.m?.window_end||x.q?.end),"muted"));const label=x.pdf?"Végleges PDF igazolt":x.m?.edition_complete?"Drive-átadás nem igazolt":x.st?.editorial_quality_issues?.length?"Minőségi akadály":x.m?"Munkakiadás":x.q&&Date.parse(x.q.expires_utc)<Date.now()?"Kérés lejárt; nincs archívum":"Kérés rögzítve; archívum még nincs";l.append(el("p",label,x.pdf?"ok":"warn"));line.append(l);if(x.pdf)line.append(link("PDF",x.pdf.url,"pdf"));b.append(line);}specialLoaded=true;
}
async function archive(s){
 const b=$("archive");b.replaceChildren(el("p","Előzmények lekérése…","muted"));const today=dayOf(),dates=Array.from({length:7},(_,i)=>shift(today,-i-1));
 const all=[];for(const d of dates){all.push(await daily(s,d));}
 if(s.g!==generation)return;b.replaceChildren();for(const d of all){const line=el("div",undefined,"line"),[tone,label]=stage(d);line.append(el("b",d.day),el("span",label,tone));if(d.pdf)line.append(link("PDF",d.pdf.url,"pdf"));b.append(line);}
}
async function refresh(full=false){
 if(!token||busy)return;busy=true;$("refresh").disabled=true;$("specialRefresh").disabled=true;const s=session();error("");
 try{const day=$("day").value;const d=await daily(s,day);if(s.g!==generation)return;renderDaily(d);await runs(s);if(full||!specialLoaded)await specials(s);if(s.g===generation)$("stamp").textContent="Lekérdezve: "+when(new Date().toISOString());}
 catch(e){if(s.g===generation){error("Frissítési hiba: "+e.message+" A megmaradt adatok korábbi lekérdezésből származhatnak.");$("stamp").textContent="Az utolsó frissítés nem teljesült.";}}
 finally{if(s.g===generation){busy=false;$("refresh").disabled=false;$("specialRefresh").disabled=false;}}
}
function logout(){generation++;if(controller)controller.abort();controller=null;token="";busy=false;specialLoaded=false;clearInterval(timer);$("token").value="";$("dashboard").hidden=true;$("login").hidden=false;$("disconnect").hidden=true;for(const k of ["daily","runs","special","archive"])$(k).replaceChildren();$("stamp").textContent="";error("");}
$("auth").addEventListener("submit",async e=>{e.preventDefault();const key=$("token").value.trim();if(!key)return;logout();token=key;controller=new AbortController();const s=session();try{const repo=await s.api("");if(repo.full_name?.toLowerCase()!==REPO||repo.private!==true)throw Error("A privát repository nem igazolható.");await s.api("/contents/reports?ref=research-data");await s.api("/actions/runs?per_page=1");if(s.g!==generation)return;$("login").hidden=true;$("dashboard").hidden=false;$("disconnect").hidden=false;$("day").value=dayOf();await refresh(true);if(s.g===generation)timer=setInterval(()=>{if($("auto").checked&&!document.hidden)refresh(true);},90000);}catch(e){if(s.g===generation){logout();error(e.message);}}});
$("disconnect").onclick=logout;$("refresh").onclick=()=>refresh(true);$("today").onclick=()=>{$("day").value=dayOf();refresh();};$("day").onchange=()=>refresh();$("specialRefresh").onclick=()=>refresh(true);$("archiveRefresh").onclick=async()=>{if(!token||busy)return;const s=session();$("archiveRefresh").disabled=true;try{await archive(s);}catch(e){if(s.g===generation)error(e.message);}finally{$("archiveRefresh").disabled=false;}};
$("theme").onclick=()=>{const r=document.documentElement;const dark=r.dataset.theme==="dark"||(!r.dataset.theme&&matchMedia("(prefers-color-scheme: dark)").matches);r.dataset.theme=dark?"light":"dark";};
window.addEventListener("pagehide",logout);
