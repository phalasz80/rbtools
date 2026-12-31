'use strict';
const $=id=>document.getElementById(id), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2), opts=(els)=>els.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('');
const themes={
pragotron:['Pragotron · mechanikus','flip','#181919','#f8eadd','#242624','#181919','#f4bd65','#bcb7aa','#444640'],
solari:['Solari · mechanikus','flip solari','#1b242c','#f5f2e7','#182027','#25303a','#f7c478','#b6c4cf','#495761'],
db:['DB · kék LCD','', '#102f69','#ffffff','#0c234d','#193b75','#ffdd75','#b9d1f6','#5575a8'],
oebb:['ÖBB · kék monitor','', '#164f83','#ffffff','#10395a','#215c91','#f7d55a','#d2e7f2','#527fa1'],
sbb:['SBB · kék-fehér','', '#124788','#fff','#103260','#205491','#ffd075','#d1e4ff','#6585ad'],
mav:['MÁV · világos LCD','white','#e9eef3','#172c48','#f6f7fa','#dce5ed','#a22d1e','#455977','#aab9ca'],
gysev:['GYSEV · zöld monitor','white','#f0f3e8','#123d2b','#dceccf','#e3ebdb','#b65815','#466c46','#b5c8ae'],
cd:['ČD · kék monitor','', '#21477e','#fff','#173052','#2f5689','#fcce59','#c5defb','#6786ad'],
zssk:['ZSSK · sötét monitor','', '#232d3d','#fff','#323b49','#2b3545','#ffbd5c','#bdc8d6','#637084'],
networkrail:['Network Rail · brit LCD','led','#15191a','#ffbb52','#222829','#1b2020','#ffd17a','#e3a65b','#454340'],
infrabel:['Infrabel / SNCB · kék','', '#123a72','#fff','#102c58','#1b447c','#ffdc6b','#c5dafa','#536e93'],
lumino:['LUMINO · semleges pontmátrix','led','#10120f','#ffc84b','#151813','#10120f','#ffdf91','#bda45c','#393a2d'],
'daisy-i':['BVG · DAISY-i metróállomás','led','#10120f','#ffc84b','#151813','#10120f','#ffdf91','#bda45c','#393a2d'],
bvg:['BVG · DAISY felszíni LED','led','#161814','#ffbd32','#20221d','#171a15','#ffe28c','#deb25c','#4b4b35'],
bkk:['BKK · FUTÁR jellegű LED','led','#141615','#ffcf59','#191c19','#141615','#fff0ad','#bda45c','#393a2d'],
'bkk-lcd':['BKK · világos információs monitor','white','#f7f9fa','#183755','#e4ecf1','#ecf2f5','#a52820','#567185','#bacbd5'],
tfl:['TfL · elektronikus','led','#101617','#ffbc4c','#1a2123','#141c1c','#ffcf78','#bfa16c','#3e4543'],
tube:['London Underground · LED','led','#0c0e0e','#ff9d38','#141918','#121615','#ffd17e','#ce9458','#3a423d'],
modern:['Semleges · nagy kontraszt','', '#1d2430','#fff','#121923','#26313e','#ffcc66','#aec0d2','#415069']
};
const labels={de:['Abfahrt','Ankunft','Gleis','Zeit','Zug','Ziel / Herkunft','Über','Gleis','Info','Nächster Zug','Keine weiteren Verbindungen','fällt aus','pünktlich'],hu:['Indulás','Érkezés','Vágány','Idő','Járat','Cél / Honnan','Érintett állomások','Vágány','Info','Következő járat','Nincs további járat','Elmarad','Pontos'],en:['Departures','Arrivals','Platform','Time','Service','Destination / From','Via','Plat.','Info','Next service','No further services','Cancelled','On time'],cs:['Odjezdy','Příjezdy','Nástupiště','Čas','Vlak','Směr / Odkud','Přes','Kolej','Info','Příští spoj','Žádné další spoje','Odřeknut','Včas'],sk:['Odchody','Príchody','Nástupište','Čas','Vlak','Smer / Odkiaľ','Cez','Koľaj','Info','Nasledujúci spoj','Žiadne ďalšie spoje','Zrušený','Včas'],fr:['Départs','Arrivées','Voie','Heure','Train','Destination / Origine','Via','Voie','Info','Prochain train','Aucun autre service','Supprimé','À l’heure'],nl:['Vertrek','Aankomst','Spoor','Tijd','Trein','Bestemming / Van','Via','Spoor','Info','Volgende trein','Geen verdere ritten','Vervallen','Op tijd'],it:['Partenze','Arrivi','Binario','Ora','Treno','Destinazione / Da','Via','Bin.','Info','Prossimo treno','Nessun altro treno','Soppresso','In orario']};
const modes=[['rail','Nagyvasút'],['sbahn','S-Bahn / HÉV'],['metro','Metró'],['tram','Villamos'],['trolley','Trolibusz'],['bus','Autóbusz'],['ferry','Hajó / komp'],['cable','Függőpályás felvonó'],['funicular','Sikló'],['monorail','Egysínű vasút'],['other','Egyéb']];
const minutes=s=>{let m=/^(\d{1,2}):(\d{2})/.exec(s||'');return m&&+m[2]<60?+m[1]*60 + +m[2]:null}, fmt=m=>{m=((Math.floor(m)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}, nowMin=()=>new Date().getHours()*60+new Date().getMinutes(), demoRows=()=>[['ICE','709','Hamburg Hbf','München Hbf','12:03','12:08','4',0,'Leipzig · Nürnberg'],['RE','1','Magdeburg Hbf','Frankfurt (Oder)','12:06','12:12','12',5,'Ostbahnhof · Erkner'],['EC','173','Hamburg Hbf','Praha hl.n.','12:13','12:16','3',0,'Dresden · Děčín'],['S','7','Potsdam Hbf','Ahrensfelde','12:17','12:19','15',0,'Alexanderplatz'],['ICE','609','Berlin Gesundbrunnen','Köln Hbf','12:22','12:25','7',10,'Hannover'],['RB','23','Potsdam Golm','Flughafen BER','12:23','12:28','11',0,'Ostbahnhof'],['IC','2175','Rostock Hbf','Dresden Hbf','12:30','12:33','8',0,'Elsterwerda'],['RE','8','Wismar','Elsterwerda','12:36','12:39','5',0,'BER · Doberlug'],['S','5','Westkreuz','Strausberg Nord','12:42','12:43','15',0,'Ostkreuz'],['ICE','501','Hamburg Hbf','München Hbf','12:52','12:55','4',0,'Halle · Erfurt']].map(([type,number,origin,destination,arrival,departure,platform,delay,via],i)=>({id:'demo-rail-'+i,type,number,origin,destination,arrival,departure,platform,delay,via,status:'normal',mode:type==='S'?'sbahn':'rail'}));
/* Only the built-in fictional timetable changes with device family. Imported,
   edited and live timetables are never replaced when a display is selected. */
function demoFamily(theme){
 return ({tfl:'london-bus',tube:'london-tube','daisy-i':'berlin-metro',bvg:'berlin-surface',bkk:'budapest','bkk-lcd':'budapest'})[theme]||'rail';
}
function stockDemo(s){return s.kind==='fiction'&&s.source==='Fiktív menetrend'}
function demoFor(theme){
 const family=demoFamily(theme);
 if(family==='rail')return {demoFamily:family,station:'Berlin Hauptbahnhof',platform:'4',platforms:'1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 15, 16',trips:demoRows()};
 const definitions={
  'london-bus':['Oxford Circus', 'A',[
   ['139','Golders Green','Waterloo','bus','A',3],['159','Marble Arch','Streatham Station','bus','A',6],['12','Dulwich','Oxford Circus','bus','B',7],['139','Golders Green','Waterloo','bus','A',10],['159','Marble Arch','Streatham Station','bus','A',14],['12','Dulwich','Oxford Circus','bus','B',18]]],
  'london-tube':['Oxford Circus','1',[
   ['Central','White City','Epping','metro','1',2],['Central','White City','Hainault','metro','1',5],['Central','Leytonstone','West Ruislip','metro','2',6],['Central','White City','Loughton','metro','1',9],['Central','Leytonstone','Ealing Broadway','metro','2',10],['Central','White City','Epping','metro','1',13]]],
  'berlin-metro':['U Senefelderplatz','1',[
   ['U2','Ruhleben','Pankow','metro','1',2],['U2','Pankow','Ruhleben','metro','2',3],['U2','Ruhleben','Pankow','metro','1',7],['U2','Pankow','Theodor-Heuss-Platz','metro','2',8],['U2','Ruhleben','Pankow','metro','1',12],['U2','Pankow','Ruhleben','metro','2',13]]],
  'berlin-surface':['S Wannsee','A',[
   ['218','Messedamm','Pfaueninsel','bus','A',3],['114','Wannsee','Heckeshorn','bus','A',5],['118','Rathaus Zehlendorf','Drewitz','bus','B',6],['316','Wannsee','Glienicker Brücke','bus','A',9],['218','Messedamm','Pfaueninsel','bus','A',13],['114','Wannsee','Heckeshorn','bus','A',17]]],
  'budapest':['Örs vezér tere','A',[
   ['M2','Déli pályaudvar','Déli pályaudvar','metro','A',2],['H8','Gödöllő','Gödöllő','sbahn','B',5],['H9','Csömör','Csömör','sbahn','B',7],['3','Mexikói út M','Gubacsi út / Határ út','tram','C',9],['82','Uzsoki utcai kórház','Uzsoki utcai kórház','trolley','D',11],['32','Göncz Árpád városközpont M','Göncz Árpád városközpont M','bus','D',14]]]
 };
 const [station,platform,items]=definitions[family];
 const trips=items.map(([type,origin,destination,mode,platform,offset],i)=>({id:family+'-'+i,type,number:'',origin,destination,mode,platform,arrival:fmt(720+offset),departure:fmt(721+offset),delay:0,via:'',callingPoints:'',status:'normal'}));
 return {demoFamily:family,station,platform,platforms:[...new Set(trips.map(t=>t.platform))].join(', '),trips};
}
function demoChange(s,theme,force=false){
 if(!force&&(!stockDemo(s)||s.demoFamily===demoFamily(theme)))return {};
 return {...demoFor(theme),kind:'fiction',source:'Fiktív menetrend',modeFilter:null,clock:720,real:false,updated:0,stamp:Date.now()};
}
const defaultState=()=>({station:'Berlin Hauptbahnhof',demoFamily:'rail',theme:'pragotron',lang:'de',view:'departures',platform:'4',platforms:'1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 15, 16',platformMode:'departures',modeFilter:null,matrixWidth:192,matrixHeight:40,matrixRows:'auto',matrixMessage:'ticker',matrixColor:'amber',clockType:'digital',showOperator:true,operatorLogos:{},rows:8,animation:true,sound:false,announcement:'',source:'Fiktív menetrend',kind:'fiction',trips:demoRows(),clock:12*60,playing:true,speed:1,real:false,updated:0,stamp:Date.now()});
const params=new URLSearchParams(location.search), pop=params.has('display'), workspace=params.get('workspace')||sessionStorage.getItem('fis-workspace')||uid();
if(!pop)sessionStorage.setItem('fis-workspace',workspace);
const KEY='rb-fis-v1:'+workspace, PRE='rb-fis-presets-v1';let state;try{state={...defaultState(),...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{state=defaultState()}
if(!pop)Object.assign(state,demoChange(state,state.theme));
let popConfig=pop?{view:params.get('display'),platform:params.get('platform'),theme:params.get('theme'),lang:params.get('lang'),platformMode:params.get('mode'),clockType:params.get('clockType'),matrixWidth:Number(params.get('mw'))||null,matrixHeight:Number(params.get('mh'))||null,matrixRows:params.get('mr'),matrixMessage:params.get('mm'),matrixColor:params.get('mc'),...(params.has('modes')?{modeFilter:params.get('modes').split(',').filter(x=>modes.some(m=>m[0]===x))}:{})}:{};
let lastSignature='',previousCells=[],timer=null,connection=null,gtfs=null,context=null,lastTick=Date.now();
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){toast('Nem sikerült a helyi mentés (tárhelykorlát).')}}
function toast(msg){$('toast').textContent=msg;$('toast').style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').style.display='none',4500)}
function setState(patch){
 if(patch.theme&&patch.trips===undefined)patch={...demoChange(state,patch.theme),...patch};
 if(Array.isArray(patch.trips)&&!stockDemo({...state,...patch})&&patch.platforms===undefined){
  const tracks=[...new Set(patch.trips.map(t=>String(t.platform??'')))];
  const desired=patch.platform??state.platform;
  patch={...patch,platforms:tracks.filter(Boolean).join(', '),platform:tracks.includes(desired)?desired:(tracks[0]??'')};
 }
 Object.assign(state,patch);state.stamp=Date.now();save();sync();render()}
function currentTime(){return state.real?((minutes(isoTime(Date.now()/1000,state.zone||'Europe/Budapest'))||0)+new Date().getSeconds()/60):state.clock+(state.playing?(Date.now()-state.stamp)/60000*state.speed:0)}
function changeClock(patch){state.clock=currentTime();setState(patch)}
function trackOptions(){return [...new Set([...state.platforms.split(',').map(s=>s.trim()).filter(Boolean),...state.trips.map(x=>String(x.platform??''))])]}
function sync(){syncModeFilter();syncAppearance();for(const [id,k] of Object.entries({station:'station',theme:'theme',lang:'lang',platforms:'platforms','platform-mode':'platformMode',rows:'rows',speed:'speed',announcement:'announcement'})){if(document.activeElement!==$(id))$(id).value=state[k]}$('platform').innerHTML=opts(trackOptions().map(x=>[x,x||'Nincs megadva']));if(trackOptions().includes(state.platform))$('platform').value=state.platform;else {state.platform=trackOptions()[0]??'';$('platform').value=state.platform};$('animation').checked=state.animation;$('sound').checked=state.sound;$('play').textContent=state.playing?'Ⅱ':'▶';$('clock').value=fmt(currentTime());$('source-badge').textContent='● '+state.source;$('platform-bar').hidden=state.view!=='platform';document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view===state.view));$('update-status').textContent=state.updated?'Utolsó sikeres betöltés: '+new Date(state.updated).toLocaleTimeString('hu-HU'):state.source;renderEditor()}
function syncModeFilter(){
 const active=Array.isArray(state.modeFilter)?state.modeFilter:modes.map(x=>x[0]);
 const box=$('mode-filter-options');if(!box)return;
 box.innerHTML=modes.map(([id,label])=>'<label class="mode-filter-item"><input type="checkbox" value="'+esc(id)+'" '+(active.includes(id)?'checked':'')+'>'+modeIcon(id)+'<span>'+esc(label)+'</span><small>'+state.trips.filter(t=>t.mode===id).length+'</small></label>').join('');
 $('mode-filter-label').textContent=active.length===modes.length?'Összes ágazat':active.length?active.map(id=>modes.find(x=>x[0]===id)?.[1]).filter(Boolean).join(', '):'Nincs ágazat kiválasztva';
}
function setModeFilter(ids){setState({modeFilter:ids.length===modes.length?null:ids})}
$('mode-filter-options').addEventListener('change',()=>setModeFilter([...$('mode-filter-options').querySelectorAll('input:checked')].map(e=>e.value)));
$('mode-filter-all').onclick=()=>setModeFilter(modes.map(x=>x[0]));
$('mode-filter-none').onclick=()=>setModeFilter([]);
const operatorNames={'daisy-i':'BVG',db:'DB',oebb:'ÖBB',sbb:'SBB · CFF · FFS',mav:'MÁV',gysev:'GYSEV',cd:'ČD',zssk:'ZSSK',networkrail:'Network Rail',infrabel:'SNCB · NMBS',bvg:'BVG',bkk:'BKK','bkk-lcd':'BKK',tfl:'TfL',tube:'Underground'};
function syncAppearance(){
 const matrix=['lumino','daisy-i','bvg','bkk'].includes(state.theme);$('matrix-options').hidden=!matrix;
 for(const [id,k] of [['matrix-width','matrixWidth'],['matrix-height','matrixHeight'],['matrix-rows','matrixRows'],['matrix-message','matrixMessage'],['matrix-color','matrixColor']])$(id).value=state[k]??({matrixWidth:192,matrixHeight:40,matrixRows:'auto',matrixMessage:'ticker',matrixColor:'amber'}[k]);
 const mechanical=['pragotron','solari'].includes(state.theme);
 $('clock-type').value=mechanical?'analog':state.clockType||'digital';$('clock-type').disabled=mechanical;
 $('operator-mark').checked=state.showOperator!==false;
 $('operator-remove').disabled=!state.operatorLogos?.[state.theme];
}
for(const [id,k] of [['matrix-width','matrixWidth'],['matrix-height','matrixHeight'],['matrix-rows','matrixRows'],['matrix-message','matrixMessage'],['matrix-color','matrixColor']])$(id).onchange=e=>setState({[k]:id==='matrix-width'||id==='matrix-height'?Number(e.target.value):e.target.value});
$('clock-type').onchange=e=>setState({clockType:e.target.value});
$('operator-mark').onchange=e=>setState({showOperator:e.target.checked});
$('operator-logo').onchange=e=>{const f=e.target.files[0];if(!f)return;if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>250000){toast('PNG, JPEG vagy WebP, legfeljebb 250 kB.');e.target.value='';return}const theme=state.theme,r=new FileReader();r.onload=()=>setState({operatorLogos:{...(state.operatorLogos||{}),[theme]:String(r.result)},showOperator:true});r.readAsDataURL(f);e.target.value=''};
$('operator-remove').onclick=()=>{const logos={...state.operatorLogos};delete logos[state.theme];setState({operatorLogos:logos})};
function normalize(t){const time=v=>minutes(v)!==null?String(v).slice(0,5):'';return {id:String(t.id||uid()),type:String(t.type||''),number:String(t.number||''),origin:String(t.origin||''),destination:String(t.destination||''),arrival:time(t.arrival),departure:time(t.departure),platform:String(t.platform??''),delay:t.delay==null?null:Math.round(Number(t.delay)||0),via:String(t.via||''),callingPoints:Array.isArray(t.callingPoints)?t.callingPoints.map(String).join(' · '):String(t.callingPoints||''),status:['normal','cancelled','changed'].includes(t.status)?t.status:'normal',mode:modes.some(x=>x[0]===t.mode)?t.mode:t.mode?'other':'rail'}}
function listFor(view,platform,mode,filter=state.modeFilter,prediction=null,trips=state.trips){
 let c=currentTime(),rel=m=>{if(m===null)return null;let x=m-c;if(x<-720)x+=1440;if(x>720)x-=1440;return x};let out=[];
 for(const t of trips){
  if(Array.isArray(filter)&&!filter.includes(t.mode))continue;
  if(view==='platform'&&String(t.platform??'')!==String(platform??''))continue;
  const directions=prediction?['prediction']:view==='platform'?(mode==='both'?['arrivals','departures']:[mode]):[view];
  for(const d of directions){
   if(d==='prediction'&&!t.destination)continue;
   const time=d==='prediction'?(prediction==='departure'?(t.departure||t.arrival):(t.arrival||t.departure)):d==='arrivals'?t.arrival:t.departure,m=minutes(time);
   if(m===null)continue;const delta=rel(m+(t.delay||0));if(delta!==null&&delta>=(prediction?0:-2))out.push({...t,d,time,delta});
  }
 }
 return out.sort((a,b)=>a.delta-b.delta)
}
let audioCtx;
function clack(){if(!state.sound)return;try{audioCtx||=new (window.AudioContext||window.webkitAudioContext)();let len=audioCtx.sampleRate*.024,b=audioCtx.createBuffer(1,len,audioCtx.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/300)*.15;let src=audioCtx.createBufferSource(),g=audioCtx.createGain();g.gain.value=.8;src.buffer=b;src.connect(g).connect(audioCtx.destination);src.start()}catch{}}
function flapModule(text,bank='label',extra=''){
 const val=String(text??'');return '<span class="flap-module '+extra+'" data-flap-bank="'+bank+'" data-flap-value="'+esc(val)+'"><span class="flap-face">'+esc(val||' ')+'</span></span>';
}
function flapNumbers(value){
 return [...String(value??'')].map(ch=>/[0-9]/.test(ch)?flapModule(ch,'digit','flap-digit'):ch===':'?'<span class="flap-separator">:</span>':flapModule(ch,'label','flap-digit')).join('');
}
function flapTrain(t,slots=5){
 const text=String(t.number??''),chars=[...text.padStart(slots,' ')];
 const numberLeaves=text.length>slots?flapModule(text,'label','flap-number-long'):chars.map(ch=>flapModule(ch,/^[0-9 ]$/.test(ch)?'digit':'label','flap-digit')).join('');
 return '<span class="flap-train-modules" style="--train-slots:'+slots+'">'+flapModule(t.type||'','label','flap-type')+numberLeaves+'</span>';
}
function flapSteps(old,target,bank,choices=[]){
 if(bank==='digit'){
  if(target===' '||target==='')return old===target?[]:[target];
  const from=/^[0-9]$/.test(old??'')?Number(old):((Number(target)+3)%10),to=Number(target),n=(to-from+10)%10;
  return Array.from({length:n},(_,i)=>String((from+i+1)%10));
 }
 const options=[...new Set(choices.filter(x=>x&&x!==target&&x!==old))];
 return [...options.slice(0,4),target];
}
function rollFlaps(){
 const modules=[...$('board').querySelectorAll('[data-flap-bank]')],targets=modules.map(m=>m.dataset.flapValue);
 const old=previousCells;previousCells=targets;
 if(!state.animation||!$('board').classList.contains('flip')||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 modules.forEach((module,i)=>{
  const target=targets[i];if(old[i]===target)return;
  const bank=module.dataset.flapBank,face=module.querySelector('.flap-face');
  if(!face)return;
  const cell=module.closest('.service>div'),choices=bank==='digit'?[]:[...$('board').querySelectorAll('.'+cell.classList[0]+' [data-flap-bank="label"]')].map(el=>el.dataset.flapValue);
  const steps=flapSteps(old[i],target,bank,choices);
  if(!steps.length)return;
  face.textContent=old[i]??(bank==='digit'&&target.trim()?String((Number(target)+3)%10):' ');
  let step=0;
  const tick=()=>{if(!face.isConnected)return;face.classList.remove('flap-turn');void face.offsetWidth;face.classList.add('flap-turn');
   setTimeout(()=>{if(!face.isConnected)return;face.textContent=steps[step]||' ';if(i%5===0)clack();},140);
   setTimeout(()=>{if(!face.isConnected)return;face.classList.remove('flap-turn');step++;if(step<steps.length)tick();else face.textContent=target||' ';},320);
  };
  setTimeout(tick,(i%7)*42);
 });
}
/* Each family models its own information hierarchy, not just its palette.
   These are original simulated display designs, not operator artwork. */
const displayProfiles={
 pragotron:{layout:'mechanical'},solari:{layout:'mechanical'},
 db:{layout:'rail',order:['time','train','destination','track','status'],platform:'wide'},
 oebb:{layout:'rail',order:['time','expected','train','destination','track'],platform:'wide'},
 sbb:{layout:'rail',order:['time','destination','train','track','status'],platform:'wide'},
 mav:{layout:'rail',order:['time','train','destination','status','track'],platform:'split'},
 gysev:{layout:'rail',order:['train','destination','time','track','status'],platform:'split'},
 cd:{layout:'rail',order:['time','destination','train','track','status'],platform:'compact'},
 zssk:{layout:'rail',order:['time','expected','destination','train','track'],platform:'compact'},
 infrabel:{layout:'rail',order:['time','destination','train','track','status'],platform:'wide'},
 networkrail:{layout:'british'},bvg:{layout:'matrix'},bkk:{layout:'matrix'},lumino:{layout:'matrix'},'daisy-i':{layout:'matrix'},
 'bkk-lcd':{layout:'city'},tfl:{layout:'city'},tube:{layout:'tube'},
 modern:{layout:'rail',order:['time','train','destination','track','status'],platform:'wide'}
};
/* One original, filled, high-contrast symbol family for SVG and LED.
   Semantic references: ISO 7001:2023 PI TF 002/003/004/006/007/011/012;
   not licensed ISO master artwork or a certification of compliance. */
const modeSymbols={
 rail:{ref:'PI TF 002',d:'M5 5Q5 2 12 2T19 5V17H16L21 23H17L14 19H10L7 23H3L8 17H5ZM7.5 6V12H16.5V6ZM8 14A1.5 1.5 0 1 0 8.01 17A1.5 1.5 0 0 0 8 14ZM16 14A1.5 1.5 0 1 0 16.01 17A1.5 1.5 0 0 0 16 14Z'},
 metro:{ref:'PI TF 003',d:'M1 22V12A11 11 0 0 1 23 12V22H20V12A8 8 0 0 0 4 12V22ZM6 10Q6 7 12 7T18 10V20H6ZM8 10V14H16V10ZM8 16V18H10V16ZM14 16V18H16V16Z'},
 tram:{ref:'PI TF 007',d:'M5 2H19V3.5H5ZM11 3L15 6H12L8 3ZM6 6H18Q20 6 20 9V18H17L20 23H17L14 20H10L7 23H4L7 18H4V9Q4 6 6 6ZM7 9V13H17V9ZM7 15V17H9V15ZM15 15V17H17V15Z'},
 bus:{ref:'PI TF 006',d:'M5 3H19Q22 3 22 7V18H20V21H16V18H8V21H4V18H2V7Q2 3 5 3ZM5 6V12H19V6ZM5 14V16H8V14ZM16 14V16H19V14Z'},
 trolley:{ref:'Sector-specific',d:'M1 2H23V3.5H1ZM10 3L8 7H6L8 3ZM17 3L15 7H13L15 3ZM5 7H19Q22 7 22 10V19H20V22H16V19H8V22H4V19H2V10Q2 7 5 7ZM5 10V14H19V10ZM5 16V18H8V16ZM16 16V18H19V16Z'},
 ferry:{ref:'PI TF 004',d:'M8 3H16V7H19V11L23 13L20 19H4L1 13L5 11V7H8ZM8 9V11H11V9ZM13 9V11H16V9ZM1 21Q4 19 7 21Q10 19 13 21Q16 19 19 21L23 20V23H1Z'},
 cable:{ref:'PI TF 011',d:'M1 3L23 1V3L1 5ZM11 4H13V8H11ZM5 8H19Q22 8 22 11V21H2V11Q2 8 5 8ZM5 11V16H11V11ZM13 11V16H19V11Z'},
 funicular:{ref:'PI TF 012',d:'M1 21L23 9V13L1 24ZM5 10L18 3L21 14L8 21ZM9 11L11 15L17 12L15 8Z'},
 monorail:{ref:'Sector-specific',d:'M5 4Q5 2 12 2T19 4V17H5ZM7 6V12H17V6ZM8 14V16H10V14ZM14 14V16H16V14ZM2 19H22V22H2Z'},
 other:{ref:'',d:'M4 10H8V14H4ZM10 10H14V14H10ZM16 10H20V14H16Z'}
};
const letterShapes={
 // Official Germany-wide symbol: https://commons.wikimedia.org/wiki/File:S-Bahn-Logo.svg
 // Jürgen Siebert / LeCornichon et al., public domain; trademark identification only.
 S:'M414.1 316.5c0 60.6-58.8 131.1-157.8 131.1-55.2 0-118.9-24.8-153.7-56v-78.7c33 47.5 93.1 84.1 153.7 84.1 37.1 0 66.9-21.2 66.9-43.9 0-85.4-223.8-32.6-223.8-179.9 0-77.3 75.5-118.9 143.3-118.9 56.5 0 107.1 18.5 147.4 49.7v65.6C355.3 132 302.9 99 241.4 99c-34.8 0-54.7 18.5-54.7 40.2 0 91.4 227.4 27.2 227.4 177.3',
 U:'M5 4H8V15Q8 19 12 19T16 15V4H19V15Q19 22 12 22T5 15Z',
 M:'M4 20V4H7L12 12L17 4H20V20H17V10L12 17L7 10V20Z',
 H:'M5 4H8V10H16V4H19V20H16V13H8V20H5Z',
 D:'M5 3H11Q20 3 20 11Q20 19 11 19H5ZM8 6V16H11Q17 16 17 11Q17 6 11 6ZM3 21Q7 19 11 21Q15 19 21 21V23Q15 21 11 23Q7 21 3 23Z'
};
function symbolFor(mode,theme='',route=''){
 const bkk=theme==='bkk'||theme==='bkk-lcd',berlin=theme==='bvg'||theme==='daisy-i',german=berlin||['db','oebb','sbb','pragotron','solari'].includes(theme);
 const h=/^H\s*\d/i.test(String(route).trim());
 if(mode==='sbahn')return h?{ref:'Local HÉV designation',d:letterShapes.H,badge:'circle',mark:'H',color:'#111827'}:{ref:'S-Bahn-Logo.svg · Wikimedia Commons',d:letterShapes.S,badge:'circle',mark:'S',color:'#008d4f',native500:true};
 if(mode==='metro'&&(bkk||german))return {ref:'Local metro designation',d:letterShapes[bkk?'M':'U'],badge:bkk?'circle':'square',mark:bkk?'M':'U',color:bkk?'#111827':'#124d87'};
 if(bkk&&mode==='ferry')return {ref:'Local water transport designation',d:letterShapes.D,badge:'circle',mark:'D',color:'#111827'};
 const base=modeSymbols[theme==='bkk-lcd'&&mode==='trolley'?'bus':mode]||modeSymbols.other;
 if(bkk&&['bus','tram','trolley'].includes(mode))return {...base,badge:'circle',color:mode==='tram'?'#ffcd00':mode==='trolley'?'#a5272b':/^9[0-9]{2}$/.test(String(route).trim())?'#111827':'#176c9d',dark:mode==='tram'};
 return base;
}
function modeIcon(mode,theme='',route=''){
 const s=symbolFor(mode,theme,route),label=s.mark==='H'?'HÉV':s.mark==='S'?'S-Bahn':s.mark==='U'?'U-Bahn':modes.find(x=>x[0]===mode)?.[1]||mode;
 const bg=s.badge==='circle'?'<circle cx="12" cy="12" r="'+(s.native500?12:11)+'" fill="'+s.color+'"/>':s.badge==='square'?'<rect x="1" y="1" width="22" height="22" rx="1" fill="'+s.color+'"/>':'';
 const foreground=s.badge?(s.dark?'#171717':'#fff'):'currentColor';
 return '<svg class="fis-mode" viewBox="0 0 24 24" role="img" aria-label="'+esc(label)+'" data-symbol-ref="'+esc(s.ref)+'">'+bg+'<path d="'+s.d+'" fill="'+foreground+'" fill-rule="evenodd"'+(s.native500?' transform="scale(.048)"':s.badge?' transform="translate(4 4) scale(.667)"':'')+'/></svg>';
}
function drawLedSymbol(ctx,s,x,y,size){
 ctx.save();ctx.translate(x,y);ctx.scale(size/24,size/24);
 if(s.badge){ctx.fillStyle='#fff';if(s.badge==='circle'){ctx.beginPath();ctx.arc(12,12,s.native500?12:11,0,Math.PI*2);ctx.fill()}else ctx.fillRect(1,1,22,22);ctx.globalCompositeOperation='destination-out';if(s.native500)ctx.scale(.048,.048);else{ctx.translate(4,4);ctx.scale(.667,.667)}}
 ctx.fill(new Path2D(s.d),'evenodd');ctx.restore();
}
const boardWords={
 de:['Erwartet','Min.','sofort','über','Zug fällt aus','Weitere Züge','Gleis','Abfahrt','Ankunft'],
 hu:['Várható','perc','most','érinti','Elmarad','További járatok','Vágány','Indulás','Érkezés'],
 en:['Expected','min','Due','via','Cancelled','Following services','Platform','Departures','Arrivals'],
 cs:['Očekáván','min','nyní','přes','Odřeknut','Další spoje','Kolej','Odjezdy','Příjezdy'],
 sk:['Očakávaný','min','teraz','cez','Zrušený','Ďalšie spoje','Koľaj','Odchody','Príchody'],
 fr:['Prévu','min','imminent','via','Supprimé','Trains suivants','Voie','Départs','Arrivées'],
 nl:['Verwacht','min','nu','via','Vervallen','Volgende treinen','Spoor','Vertrek','Aankomst'],
 it:['Previsto','min','ora','via','Soppresso','Prossimi treni','Binario','Partenze','Arrivi']
};
function clockParts(){
 const m=currentTime();const sec=state.real?new Date().getSeconds()+new Date().getMilliseconds()/1000:((m%1)+1)%1*60;
 return {h:((m/60)%12+12)%12*30, m:((Math.floor(m)%60+60)%60)*6+sec/10,s:sec*6};
}
function analogClock(){
 const hands=clockParts(),ticks=Array.from({length:60},(_,i)=>'<line x1="50" y1="'+(i%5===0?7:10)+'" x2="50" y2="'+(i%5===0?16:13)+'" transform="rotate('+(i*6)+' 50 50)" stroke-width="'+(i%5===0?2.7:1)+'" />').join('');
 return '<svg class="fis-analog-clock" viewBox="0 0 100 100" role="img" aria-label="Analóg óra"><circle cx="50" cy="50" r="48" fill="#faf8ef" stroke="#181a1b" stroke-width="3"/><g stroke="#191d20">'+ticks+'</g><line class="hand-h" x1="50" y1="53" x2="50" y2="26" stroke="#1b1e20" stroke-width="5" transform="rotate('+hands.h+' 50 50)"/><line class="hand-m" x1="50" y1="55" x2="50" y2="14" stroke="#1b1e20" stroke-width="3.5" transform="rotate('+hands.m+' 50 50)"/><g class="hand-s" transform="rotate('+hands.s+' 50 50)" stroke="#d43b34" fill="#d43b34"><line x1="50" y1="60" x2="50" y2="16" stroke-width="1.6"/><circle cx="50" cy="17" r="3.7"/></g><circle cx="50" cy="50" r="3" fill="#1b1e20"/></svg>';
}
function refreshBoardClock(b,time){let c=b.querySelector('.board-clock');if(c)c.textContent=c.classList.contains('nti-clock')?ntiClockTime():time;const a=b.querySelector('.fis-analog-clock');if(a){let h=clockParts();for(const k of ['h','m','s'])a.querySelector('.hand-'+k)?.setAttribute('transform','rotate('+h[k]+' 50 50)');a.setAttribute('aria-label',time+' · '+Math.floor(h.s/6)+' s')}}
function displayOperator(cfg){
 if(cfg.showOperator===false)return '';
 const src=cfg.operatorLogos?.[cfg.theme],name=operatorNames[cfg.theme];
 if(typeof src==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src))return '<img class="fis-operator-logo" src="'+esc(src)+'" alt="'+esc(name||'Üzemeltető')+'">';
 return name?'<span class="fis-operator-name">'+esc(name)+'</span>':'';
}
/* Logical LED pixels are computed on a native-resolution raster, then drawn
   as individual LED emitters. No proprietary bitmap or display artwork. */
let matrixFrame=null;
function matrixSpec(cfg,rows){
 const w=[64,96,128,160,192,224,256].includes(+cfg.matrixWidth)?+cfg.matrixWidth:192;
 const h=[16,24,32,40,48,60,64,80].includes(+cfg.matrixHeight)?+cfg.matrixHeight:40;
 const max=Math.max(1,Math.floor(h/8));let capacity;
 if(cfg.theme==='daisy-i')capacity=h<=16?1:2;
 else if(cfg.theme==='bkk')capacity=h>=60?5:3;
 else if(cfg.theme==='bvg')capacity=rows.some(t=>t.mode==='tram')?(h>=60?6:3):(h>=60?5:2);
 else capacity=h>=64?6:h>=48?4:h>=32?3:2;
 if(cfg.matrixRows!=='auto'&&Number(cfg.matrixRows)>0)capacity=+cfg.matrixRows;
 if(cfg.theme==='daisy-i')capacity=Math.min(2,capacity);
 return {w,h,capacity:Math.max(1,Math.min(max,capacity)),ink:cfg.matrixColor==='white'?'#f4f1db':'#ffc84b'};
}
function paintMatrix(){
 if(!matrixFrame)return;const canvas=$('matrix-canvas');if(!canvas)return;
 const {cfg,spec,rows,L,W}=matrixFrame,{w,h,ink}=spec,capacity=spec.capacity;
 const logical=document.createElement('canvas');logical.width=w;logical.height=h;
 const ctx=logical.getContext('2d',{willReadFrequently:true}),out=canvas.getContext('2d');if(!ctx||!out)return;
 const msg=String(state.announcement||''),full=msg&&cfg.matrixMessage==='full',ticker=msg&&cfg.matrixMessage!=='off'&&!full;
 const visibleRows=ticker?Math.max(1,capacity-1):capacity,show=rows.slice(0,visibleRows),tickerH=ticker?Math.min(11,Math.floor(h/2)):0;
 const rh=Math.floor((h-tickerH)/Math.max(1,visibleRows)),fontSize=Math.max(6,Math.min(15,Math.floor(rh*.84)));
 ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.font=fontSize+'px FISLED, monospace';
 const monoText=(txt,x,y,width,align='left',scroll=false,clipH=rh)=>{txt=String(txt||'');ctx.save();ctx.beginPath();ctx.rect(x,y-clipH/2,width,clipH);ctx.clip();ctx.textAlign=align;const tw=ctx.measureText(txt).width;if(scroll&&tw>width){ctx.textAlign='left';const gap=18,offset=Math.floor(Date.now()/145)%(Math.ceil(tw)+gap);ctx.fillText(txt,x-offset,y);ctx.fillText(txt,x-offset+tw+gap,y)}else ctx.fillText(txt,align==='right'?x+width:x,y);ctx.restore()};
 const lineFont=fontSize;
 if(full){ctx.font=Math.max(8,Math.min(16,h-2))+'px FISLED, monospace';monoText(msg,1,h/2,w-2,'left',true,h)}
 else if(show.length){
  show.forEach((t,i)=>{
   const y=i*rh+rh/2,delta=t.delta,remaining=Math.max(0,Math.ceil(delta)),isDue=delta<=0.75&&t.status!=='cancelled'&&(state.kind==='fiction'||state.kind==='live'),blink=isDue&&Math.floor(Date.now()/600)%2===0;
   const name=[t.type,t.number].filter(Boolean).join(' '),destination=t.d==='arrivals'?t.origin:t.destination;
   const scheduled=state.kind==='scheduled'||state.kind==='snapshot'||state.kind==='stale';
   const eta=t.status==='cancelled'?L[11]:scheduled?t.time:remaining===0?W[2]:cfg.theme==='daisy-i'?remaining+'′':remaining+(cfg.lang==='de'?' min':cfg.lang==='hu'?' p':' min');
   let left=cfg.theme==='daisy-i'?Math.max(18,Math.floor(w*.16)):Math.floor(w*.20);const right=Math.max(Math.floor(w*.21),Math.ceil(ctx.measureText(eta).width)+2);
   const size=Math.min(13,rh-1),icon=cfg.theme!=='daisy-i'&&w>=128&&size>=9&&t.mode!=='other'?symbolFor(t.mode,cfg.theme,name):null;
   const start=icon?size+3:1;left=Math.min(Math.floor(w*.32),Math.max(left,Math.ceil(ctx.measureText(name).width)+start+2));if(icon)drawLedSymbol(ctx,icon,1,Math.floor(y-size/2),size);
   monoText(name,start,y,Math.max(1,left-start-1));
   if(!blink)monoText(destination,left,y,Math.max(1,w-left-right-1),'left',true);
   monoText(eta,w-right,y,right-1,'right');
  });
 }else monoText(L[10],1,Math.min(h/2,rh/2),w-2,'left',true);
 if(ticker){ctx.font=Math.max(6,Math.min(10,tickerH-1))+'px FISLED, monospace';monoText(msg,1,h-tickerH/2,w-2,'left',true,tickerH)}
 const px=ctx.getImageData(0,0,w,h).data;out.fillStyle='#090b08';out.fillRect(0,0,w*4,h*4);
 out.fillStyle='#20251a';for(let y=0;y<h;y++)for(let x=0;x<w;x++)out.fillRect(x*4+1,y*4+1,2,2);
 out.fillStyle=ink;out.beginPath();for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(px[(y*w+x)*4+3]>95){out.moveTo(x*4+3.45,y*4+2);out.arc(x*4+2,y*4+2,1.45,0,Math.PI*2)}out.fill();
}
function ntiClockTime(){const m=currentTime();return fmt(m)+':'+String(Math.floor(((m%1)+1)%1*60+0.001)%60).padStart(2,'0')}
function activateNtiScroll(board){for(const x of board.querySelectorAll('.nti-scroll-text')){const w=x.parentElement.clientWidth,wide=x.scrollWidth;x.classList.remove('nti-scrolling');if(wide>w+1){const distance=wide-w;x.style.setProperty('--nti-travel',distance+'px');const chars=Math.max(1,x.textContent.length),average=wide/chars;x.style.setProperty('--nti-duration',Math.max(14,distance/Math.max(1,average*5)/.65+6)+'s');x.classList.add('nti-scrolling')}}}
function render(force=false){
 const cfg={...state,...Object.fromEntries(Object.entries(popConfig).filter(([k,v])=>k==='modeFilter'||(k==='platform'&&v!==null)||v))};
 if(stockDemo(state)&&demoFamily(cfg.theme)!==state.demoFamily){const d=demoFor(cfg.theme);Object.assign(cfg,d);}
 const prediction=cfg.theme==='tfl'||cfg.theme==='tube'?'arrival':cfg.theme==='daisy-i'?'departure':null;
 const L=labels[cfg.lang]||labels.de,W=boardWords[cfg.lang]||boardWords.de,theme=themes[cfg.theme]||themes.pragotron,P=displayProfiles[cfg.theme]||displayProfiles.pragotron;
 const rows=listFor(cfg.view,cfg.platform,cfg.platformMode,cfg.modeFilter,prediction,cfg.trips).filter(t=>(P.layout!=='matrix'||(t.delta>=0&&(cfg.theme!=='daisy-i'||t.mode==='metro')))&&(cfg.theme!=='tube'||t.mode==='metro')&&(cfg.theme!=='tfl'||t.mode==='bus')),time=fmt(currentTime()),limit=Math.max(1,Math.min(40,+state.rows||8)),shown=rows.slice(0,limit);
 const title=cfg.view==='arrivals'?L[1]:cfg.view==='platform'?W[6]+' '+cfg.platform:L[0],urban=P.layout==='city'||P.layout==='tube'||P.layout==='matrix';
 const signature=JSON.stringify([cfg.theme,cfg.lang,title,cfg.station,shown.map(({delta,...t})=>urban?{...t,delta:Math.max(0,Math.ceil(delta))}:t),state.announcement,state.source,limit,cfg.view,cfg.platformMode,cfg.clockType,cfg.showOperator,cfg.operatorLogos?.[cfg.theme],cfg.matrixWidth,cfg.matrixHeight,cfg.matrixRows,cfg.matrixMessage,cfg.matrixColor]);
 const b=$('board');if(!force&&signature===lastSignature){refreshBoardClock(b,time);if(matrixFrame&&P.layout==='matrix')matrixFrame.rows=shown;return}
 const themeChanged=b.dataset.theme!==cfg.theme;if(themeChanged){previousCells=[]}
 lastSignature=signature;b.dataset.theme=cfg.theme;b.className='board '+theme[1]+' fis-display fis-'+cfg.theme+' layout-'+P.layout+' view-'+esc(cfg.view);
 ['bg','fg','header','stripe','highlight','mut','border'].forEach((v,i)=>b.style.setProperty('--'+v,theme[i+2]));
 const dest=t=>esc((t.d==='arrivals'?t.origin:t.destination)||'—'),name=t=>esc([t.type,t.number].filter(Boolean).join(' ')||'—'),expected=t=>t.delay==null?'—':fmt(minutes(t.time)+t.delay),changed=t=>t.status==='changed',cancel=t=>t.status==='cancelled';
 const status=t=>cancel(t)?L[11]:changed(t)?'!':t.delay>0?'+'+t.delay+'′':t.delay<0?t.delay+'′':'';
 const statusClass=t=>cancel(t)||changed(t)||t.delay>0?' attention':'';
 const train=t=>'<span class="fis-train">'+modeIcon(t.mode,cfg.theme,[t.type,t.number].join(' '))+'<span>'+name(t)+'</span></span>';
 const detail=t=>t.via?'<span class="fis-via">'+esc(t.via)+'</span>':'';
 const mixed=t=>cfg.view==='platform'&&cfg.platformMode==='both'?'<span class="fis-direction">'+esc(t.d==='arrivals'?L[1]:L[0])+'</span>':'';
 const point=t=>t.platform?'<span class="fis-point">'+esc(t.platform)+'</span>':'';
 const timeAt=t=>'<span class="fis-scheduled">'+esc(t.time)+'</span>'+(status(t)?'<span class="fis-status'+statusClass(t)+'">'+esc(status(t))+'</span>':'');
 const clock=(P.layout==='mechanical'||cfg.clockType==='analog')?analogClock():'<span class="board-clock">'+time+'</span>';
 const accessory=(seconds=false)=>'<div class="physical-accessory">'+(cfg.showOperator&&cfg.operatorLogos?.[cfg.theme]?displayOperator(cfg):'')+(cfg.clockType==='analog'?clock:seconds?'<span class="board-clock nti-clock">'+ntiClockTime()+'</span>':clock)+'</div>';
 const head=(label=title)=>'<div class="fis-head"><div class="fis-heading"><strong>'+esc(label)+'</strong><span>'+esc(cfg.station)+'</span></div><div class="fis-head-right">'+displayOperator(cfg)+clock+'</div></div>';
 const foot='<div class="fis-foot"><span>'+esc(state.announcement||'')+'</span><small>'+esc(state.source)+'</small></div>';
 const empty='<div class="empty">'+esc(L[10])+'</div>';
 const countdown=t=>cancel(t)?esc(L[11]):state.kind==='scheduled'||state.kind==='snapshot'||state.kind==='stale'?esc(t.time):Math.ceil(t.delta)<=0?esc(W[2]):Math.ceil(t.delta)+' <small>'+esc(W[1])+'</small>';
 const railFields={time:t=>esc(t.time),expected:t=>'<span class="'+statusClass(t)+'">'+esc(cancel(t)?L[11]:expected(t))+'</span>',train,destination:t=>'<span class="fis-destination">'+dest(t)+'</span>'+detail(t)+mixed(t),track:t=>esc(t.platform||'—'),status:t=>'<span class="'+statusClass(t)+'">'+esc(status(t))+'</span>'};
 const fieldLabels={time:L[3],expected:W[0],train:L[4],destination:L[5],track:L[7],status:L[8]};
 const railList=(items,order)=>'<div class="fis-rail-table" style="--cells:'+order.map(k=>({time:'0.92fr',expected:'1fr',train:'1.35fr',destination:'minmax(0,4fr)',track:'.75fr',status:'1.1fr'}[k])).join(' ')+'"><div class="fis-rail-row fis-labels">'+order.map(k=>'<div class="fis-'+k+'">'+esc(fieldLabels[k])+'</div>').join('')+'</div>'+(items.length?items.map(t=>'<div class="fis-rail-row'+(cancel(t)?' is-cancelled':'')+'">'+order.map(k=>'<div class="fis-'+k+'">'+railFields[k](t)+'</div>').join('')+'</div>').join(''):empty)+'</div>';
 const platformHero=t=>'<div class="fis-platform '+(P.platform||'wide')+(cancel(t)?' is-cancelled':'')+'"><div class="fis-platform-track">'+esc(cfg.platform||'—')+'</div><div class="fis-platform-main"><div class="fis-platform-meta">'+train(t)+mixed(t)+timeAt(t)+'</div><div class="fis-platform-dest">'+dest(t)+'</div>'+detail(t)+'</div></div>';
 let html='';
 if(P.layout==='mechanical'){
   const order=cfg.theme==='solari'?['time','train','destination','via','status','track']:['train','destination','via','time','track','status'];
   const trainSlots=5;
   const data={...railFields,time:t=>flapNumbers(t.time),track:t=>flapModule(t.platform||'—','label','flap-platform-leaf'),status:t=>flapModule(status(t)),via:t=>flapModule(t.via||''),destination:t=>flapModule((t.d==='arrivals'?t.origin:t.destination)||'—')+mixed(t),train:t=>flapTrain(t,trainSlots)};
   const captions={...fieldLabels,via:L[6]};
   const style=' style="--flap-cols:'+order.map(k=>({time:'.9fr',train:'1.15fr',destination:'minmax(0,3fr)',via:'minmax(0,1.8fr)',track:'.65fr',status:'.9fr'}[k])).join(' ')+'"';
   html=head()+'<div class="fis-flap-grid"'+style+'><div class="columns fis-flap-row">'+order.map(k=>'<div>'+esc(captions[k])+'</div>').join('')+'</div>'+(shown.length?shown.map(t=>'<div class="service fis-flap-row">'+order.map(k=>'<div class="flap-'+k+'">'+data[k](t)+'</div>').join('')+'</div>').join(''):empty)+'</div>'+foot;
 }else if(P.layout==='matrix'){
   const spec=matrixSpec(cfg,shown);html='<div class="matrix-hardware"><div class="matrix-panel"><canvas class="matrix-canvas" id="matrix-canvas" width="'+spec.w*4+'" height="'+spec.h*4+'" aria-label="'+esc(shown.map(t=>[t.type,t.number,t.d==='arrivals'?t.origin:t.destination,t.time].join(' ')).join('; ')||L[10])+'"></canvas></div><div class="matrix-accessory">'+displayOperator(cfg)+clock+'</div></div>';
   matrixFrame={cfg,spec,rows:shown,L,W};
 }else if(cfg.theme==='tfl'){
   const buses=shown.slice(0,4);
   html='<div class="countdown-panel">'+(buses.length?buses.map(t=>'<div class="countdown-row"><span>'+name(t)+'</span><span>'+dest(t)+'</span><span>'+countdown(t)+'</span></div>').join(''):empty)+(state.announcement?'<div class="countdown-message">'+esc(state.announcement)+'</div>':'')+'</div>'+accessory();
 }else if(P.layout==='city'){
   html=head(cfg.view==='platform'?title:cfg.theme==='tfl'&&cfg.lang==='en'?'Next departures':cfg.view==='arrivals'?L[1]:L[0])+'<div class="fis-city-list">'+(shown.length?shown.map(t=>'<div class="fis-city-row'+(cancel(t)?' is-cancelled':'')+'"><div class="fis-city-line '+esc(t.mode)+'">'+modeIcon(t.mode,cfg.theme,[t.type,t.number].join(' '))+'<b>'+name(t)+'</b></div><div class="fis-city-dest">'+dest(t)+detail(t)+mixed(t)+'</div><div class="fis-city-when">'+(point(t)&&cfg.view!=='platform'?point(t):'')+'<b>'+countdown(t)+'</b></div></div>').join(''):empty)+'</div>'+foot;
 }else if(P.layout==='tube'){
   const metro=shown.slice(0,3),lines=new Set(metro.map(t=>t.type+' '+t.number));for(const t of shown.slice(3))if(!lines.has(t.type+' '+t.number)){metro.push(t);break}
   html='<div class="veid-panel">'+(metro.length?metro.map((t,i)=>'<div class="veid-row"><span>'+String(i+1)+'</span><span>'+dest(t)+detail(t)+'</span><span>'+countdown(t)+'</span></div>').join(''):empty)+(state.announcement?'<div class="countdown-message">'+esc(state.announcement)+'</div>':'')+'</div>'+accessory(true);
 }else if(P.layout==='british'){
   const britStatus=t=>esc(cancel(t)?L[11]:t.delay===null?'—':t.delay===0?L[12]:expected(t));
   const britRow=t=>'<div class="fis-british-row"><div class="fis-british-time">'+esc(t.time)+'</div><div><div class="fis-british-dest">'+modeIcon(t.mode,cfg.theme,[t.type,t.number].join(' '))+' '+dest(t)+'</div>'+detail(t)+mixed(t)+'</div><div class="fis-british-platform">'+point(t)+'</div><div class="fis-british-status">'+britStatus(t)+'</div></div>';
   const britLabels='<div class="fis-british-row fis-british-labels"><div>'+esc(L[3])+'</div><div>'+esc(cfg.view==='arrivals'?L[5]:cfg.lang==='en'?'Destination':L[5])+'</div><div>'+esc(L[7])+'</div><div>'+esc(W[0])+'</div></div>';
   if(cfg.view==='platform'){
     const t=shown[0],n=shown[1];
     const call=t&&t.d==='departures'&&(t.callingPoints||(state.kind==='fiction'?t.via:''));
     const claim=cfg.lang==='en'?'Calling at:':W[3]+':';
     const nextLabel=cfg.lang==='en'?'2nd':'2.';
     const one=(v,ordinal)=>'<div class="nti-row nti-service"><span class="nti-rank">'+esc(ordinal)+'</span><span class="nti-time">'+esc(v.time)+'</span><span class="nti-dest">'+dest(v)+'</span><span class="nti-status">'+britStatus(v)+'</span></div>';
     html='<div class="nti-housing"><div class="nti-panel">'+(t?one(t,cfg.lang==='en'?'1st':'1.')+'<div class="nti-row nti-calling"><span class="nti-scroll-window"><span class="nti-scroll-text">'+esc(call?claim+' '+call:'')+'</span></span></div>'+(state.announcement?'<div class="nti-row nti-notice"><span class="nti-scroll-window"><span class="nti-scroll-text">'+esc(state.announcement)+'</span></span></div>':n?one(n,nextLabel):'<div class="nti-row nti-notice"></div>'): '<div class="nti-row">'+esc(L[10])+'</div><div class="nti-row"></div><div class="nti-row"></div>')+'</div><div class="nti-accessory"><span class="nti-platform">'+esc(W[6])+' '+esc(cfg.platform||'—')+'</span>'+(cfg.clockType==='analog'?clock:'<span class="board-clock nti-clock">'+ntiClockTime()+'</span>')+'</div></div>';

   }else html=head()+britLabels+'<div class="fis-british-list">'+(shown.length?shown.map(britRow).join(''):empty)+'</div>'+foot;

 }else if(cfg.theme==='sbb'&&cfg.view==='platform'){
   const t=shown[0];
   html='<div class="sbb-perron">'+(t?'<div class="sbb-perron-top"><span class="sbb-perron-service">'+name(t)+'</span><span class="sbb-perron-time">'+esc(t.time.replace(':','.'))+'</span><span class="sbb-perron-track">'+esc(cfg.platform)+'</span></div><div class="sbb-perron-dest">'+dest(t)+'</div><div class="sbb-perron-via">'+esc(t.callingPoints||t.via||'')+'</div>'+(status(t)?'<div class="sbb-perron-status">'+esc(status(t))+'</div>':''):empty)+(state.announcement?'<div class="sbb-perron-status">'+esc(state.announcement)+'</div>':'')+'</div>'+accessory();
 }else{
   html=head()+((cfg.view==='platform'&&shown.length)?platformHero(shown[0])+(shown.length>1?'<div class="fis-following">'+esc(W[5])+'</div>'+railList(shown.slice(1),P.order):''):railList(shown,P.order))+foot;
 }
 b.innerHTML=html;if(cfg.theme==='networkrail'&&cfg.view==='platform')requestAnimationFrame(()=>{activateNtiScroll(b);document.fonts?.ready.then(()=>activateNtiScroll(b))});if(P.layout==='matrix')paintMatrix();else matrixFrame=null;if(P.layout==='mechanical')rollFlaps();else previousCells=[];
 $('board-summary').textContent=rows.length+' járat · '+theme[0]+(P.layout==='matrix'?' · '+matrixFrame.spec.w+' × '+matrixFrame.spec.h+' logikai pixel · '+matrixFrame.spec.capacity+' sor':'')+(!rows.length&&prediction?' · Ellenőrizd a kiválasztott ágazatot, megállóhelyet és az adatforrás előrejelzéseit.':'');
}
function renderEditor(){$('edit-rows').innerHTML=state.trips.map((t,i)=>'<tr><td><span class="line-box '+esc(t.mode)+'">'+esc(t.type)+'</span> '+esc(t.number)+'</td><td>'+esc(t.origin)+' → '+esc(t.destination)+'<small>'+esc(t.via)+'</small></td><td>'+esc(t.arrival||'—')+'</td><td>'+esc(t.departure||'—')+'</td><td>'+esc(t.platform||'—')+'</td><td>'+esc(t.delay??'—')+'</td><td>'+esc(t.status==='cancelled'?'Elmarad':t.status==='changed'?'Változás':'Normál')+'</td><td><button data-edit="'+i+'">Szerkesztés</button><button data-delete="'+i+'">×</button></td></tr>').join('')}
function page(tab){document.querySelectorAll('.page').forEach(el=>el.hidden=el.id!==tab);document.querySelectorAll('[data-tab]').forEach(el=>el.classList.toggle('active',el.dataset.tab===tab));$('page-title').textContent={display:'Kijelzőstúdió',editor:'Menetrendszerkesztő',sources:'Adatforrások',guide:'Súgó'}[tab]}
let editing=-1;const fields=[['type','Vonatnem / járatjel'],['number','Járatszám'],['origin','Kiindulás'],['destination','Célállomás'],['arrival','Érkezési idő','time'],['departure','Indulási idő','time'],['platform','Vágány / megállóhely'],['delay','Késés (perc)','number'],['via','Köztes állomások / forráspont'],['callingPoints','Megállási sorrend (NTI)'],['mode','Közlekedési ágazat',modes],['status','Állapot',[['normal','Normál'],['cancelled','Elmarad'],['changed','Változás']]]];
function edit(i){editing=i;let t=i<0?normalize({type:'IC',departure:fmt(currentTime()+5),delay:0,platform:state.platform}):state.trips[i];$('modal-title').textContent=i<0?'Járat felvétele':'Járat szerkesztése';$('trip-fields').innerHTML=fields.map(([k,label,ty])=>'<label>'+label+(Array.isArray(ty)?'<select name="'+k+'">'+opts(ty)+'</select>':'<input name="'+k+'" type="'+(ty||'text')+'" value="'+esc(t[k]??'')+'">')+'</label>').join('');for(let [k,,ty] of fields)if(Array.isArray(ty))$('trip-form').elements[k].value=t[k];$('trip-dialog').showModal()}
function fiction(trips){disconnect();setState({trips:trips.map(normalize),kind:'fiction',source:'Saját menetrend',updated:0,real:false})}
$('trip-form').onsubmit=e=>{e.preventDefault();let t=normalize(Object.fromEntries(new FormData(e.target)));if(!t.arrival&&!t.departure){toast('Adj meg érkezési vagy indulási időt.');return}let a=[...state.trips];if(editing<0)a.push(t);else a[editing]=t;fiction(a);$('trip-dialog').close()};
$('edit-rows').onclick=e=>{let el=e.target;if(el.dataset.edit!==undefined)edit(+el.dataset.edit);if(el.dataset.delete!==undefined){let a=[...state.trips];a.splice(+el.dataset.delete,1);fiction(a)}};
$('add').onclick=()=>edit(-1);$('close-dialog').onclick=$('cancel').onclick=()=>$('trip-dialog').close();
$('demo').onclick=()=>{disconnect();setState(demoChange(state,state.theme,true))};$('clear').onclick=()=>{if(confirm('Minden járat törlése?'))fiction([])};
function download(name,data){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$('export').onclick=()=>download('fis-menetrend.json',JSON.stringify({station:state.station,trips:state.trips},null,2));
function csv(s){let rows=[],r=[],f='',q=false;for(let i=0;i<s.length;i++){let c=s[i];if(c==='"'){if(q&&s[i+1]==='"'){f+='"';i++}else q=!q}else if(!q&&c===','){r.push(f);f=''}else if(!q&&c==='\n'){r.push(f.replace(/\r$/,''));rows.push(r);r=[];f=''}else f+=c}if(r.length||f){r.push(f.replace(/\r$/,''));rows.push(r)}let h=(rows.shift()||[]).map(x=>x.replace(/^\ufeff/,''));return rows.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]??''])))}
$('import').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;let s=await f.text(),v=f.name.endsWith('.csv')?csv(s):JSON.parse(s);let a=Array.isArray(v)?v:v.trips;if(!Array.isArray(a))throw Error('Hiányzó trips lista');fiction(a);if(v.station)setState({station:String(v.station)});toast(a.length+' járat importálva.')}catch(err){toast(err.message)}e.target.value=''};
function presets(){try{return JSON.parse(localStorage.getItem(PRE)||'{}')}catch{return {}}}function presetList(){let p=presets();$('preset').innerHTML='<option value="">Egyéni beállítás</option>'+opts(Object.keys(p).map(x=>[x,x]))}$('save-preset').onclick=()=>{let name=prompt('Preset neve:',state.station+' – '+themes[state.theme][0]);if(!name?.trim())return;let p=presets();p[name.trim()]={...state,clock:currentTime(),stamp:Date.now(),playing:state.playing};try{localStorage.setItem(PRE,JSON.stringify(p));presetList();$('preset').value=name.trim();toast('Preset mentve.')}catch{toast('Nincs elegendő hely a presethez.')}};$('preset').onchange=e=>{let p=presets()[e.target.value];if(p)restorePreset(p)};$('delete-preset').onclick=()=>{let name=$('preset').value;if(!name)return;let p=presets();delete p[name];localStorage.setItem(PRE,JSON.stringify(p));presetList()};
$('theme').innerHTML=opts(Object.entries(themes).map(([k,v])=>[k,v[0]]));for(const [id,k] of Object.entries({station:'station',theme:'theme',lang:'lang',platform:'platform',platforms:'platforms','platform-mode':'platformMode',rows:'rows',announcement:'announcement'}))$(id).onchange=e=>setState({[k]:id==='rows'?Math.max(1,Math.min(40,+e.target.value||8)):e.target.value});
$('animation').onchange=e=>setState({animation:e.target.checked});$('sound').onchange=e=>{setState({sound:e.target.checked});if(e.target.checked)clack()};$('speed').onchange=e=>changeClock({speed:+e.target.value,real:false});$('play').onclick=()=>changeClock({playing:!state.playing,real:false});$('clock').onchange=e=>setState({clock:minutes(e.target.value)||0,real:false});$('now').onclick=()=>setState({real:true,playing:true,speed:1,clock:nowMin()});
$('views').onclick=e=>{if(e.target.dataset.view)setState({view:e.target.dataset.view})};document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>page(b.dataset.tab));$('fullscreen').onclick=async()=>{try{if($('stage').classList.contains('kiosk')){$('stage').classList.remove('kiosk');fitBoard()}else if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen()}catch{$('stage').classList.add('kiosk');fitBoard()}};$('newwindow').onclick=()=>{let url=new URL(location.href);url.search=new URLSearchParams({workspace,display:state.view,platform:state.platform,theme:state.theme,lang:state.lang,mode:state.platformMode,clockType:state.clockType||'digital',mw:state.matrixWidth||192,mh:state.matrixHeight||40,mr:state.matrixRows||'auto',mm:state.matrixMessage||'ticker',mc:state.matrixColor||'amber',modes:(state.modeFilter??modes.map(m=>m[0])).join(',')});window.open(url,'_blank')};$('separate').onclick=()=>{let url=new URL(location.href);url.search=new URLSearchParams({workspace:uid()});window.open(url,'_blank')};$('reset').onclick=()=>{if(confirm('Alapbeállítások visszaállítása?')){disconnect();state=defaultState();save();sync();render(true)}};
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{state=JSON.parse(e.newValue);sync();render()}catch{}}if(e.key===PRE)presetList()});if(pop){document.body.classList.add('popout');page('display');$('stage').ondblclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $('stage').requestFullscreen?.()}}
const providers={db:{label:'Németország · DB',sub:'transport.rest · országos',base:'https://v6.db.transport.rest',kind:'hafas'},vbb:{label:'Berlin / Brandenburg',sub:'VBB · több ágazat',base:'https://v6.vbb.transport.rest',kind:'hafas'},bvg:{label:'Berlin · BVG',sub:'transport.rest · városi',base:'https://v6.bvg.transport.rest',kind:'hafas'},ch:{label:'Svájc',sub:'transport.opendata.ch',base:'https://transport.opendata.ch/v1',kind:'ch'},be:{label:'Belgium · vasút',sub:'iRail · SNCB',base:'https://api.irail.be',kind:'be'},tfl:{label:'London · TfL',sub:'Érkezési előrejelzés',base:'https://api.tfl.gov.uk',kind:'tfl'},bkk:{label:'Budapest · BKK',sub:'FUTÁR · kulcs szükséges',kind:'bkk',base:'https://go.bkk.hu/api/query/v1/ws/otp/api/where'},mav:{label:'Magyarország · vasút',sub:'GTFS vagy saját élő átjáró',kind:'gateway'}};
const countries=[['DE','Németország','DB / VBB / BVG; GTFS','https://transport.rest/'],['CZ','Csehország','GTFS / PID; nemzeti forrás','https://pid.cz/o-systemu/opendata/'],['SK','Szlovákia','GTFS / saját adatátjáró','https://www.idsbk.sk/'],['AT','Ausztria','GTFS; ÖBB és közlekedési szövetségek','https://www.mobilitaetsdaten.gv.at/en/daten/gtfs-fahrplan'],['CH','Svájc','Élő API / GTFS','https://transport.opendata.ch/docs.html'],['LI','Liechtenstein','GTFS / LIEmobil adatforrás','https://www.liemobil.li/'],['BE','Belgium','iRail / városi GTFS','https://docs.irail.be/'],['LU','Luxemburg','GTFS / adatátjáró','https://data.public.lu/'],['UK','Egyesült Királyság','TfL / Darwin (regisztráció) / GTFS','https://www.nationalrail.co.uk/developers/darwin-data-feeds/'],['HU','Magyarország','MÁV GTFS igénylés / BKK OpenData','https://www.mavcsoport.hu/gtfs-igenybejelento']];
$('country-list').innerHTML=countries.map(([code,name,note,url])=>'<div><b>'+code+' · '+name+'</b><p>'+note+'</p><a target="_blank" rel="noopener" href="'+url+'">Forrás / szolgáltató</a></div>').join('');
$('provider').innerHTML=opts(Object.entries(providers).map(([k,p])=>[k,p.label]));$('provider-cards').innerHTML=Object.entries(providers).map(([k,p])=>'<button class="source-card" data-provider="'+k+'"><b>'+p.label+'</b><small>'+p.sub+'</small></button>').join('');
function setProvider(k){$('provider').value=k;document.querySelectorAll('[data-provider]').forEach(x=>x.classList.toggle('active',x.dataset.provider===k));$('key-field').hidden=k!=='bkk';$('provider-note').textContent=k==='mav'?'A MÁV valós idejű adataihoz hiteles, engedélyezett átjáró szükséges. A GTFS import önmagában menetrendi adatot ad.':k==='tfl'?'A TfL az ide érkező járművek előrejelzéseit adja, nem teljes érkező-induló vasúti listát.':k==='bkk'?'Megállókód: BKK_F03525 vagy F03525. Kérj saját kulcsot az opendata.bkk.hu oldalon.': 'A szolgáltató elérhetősége, CORS és a szolgáltatott mezők változhatnak. Több találat választható Ctrl vagy Shift billentyűvel.'}
$('provider').onchange=e=>setProvider(e.target.value);$('provider-cards').onclick=e=>{let b=e.target.closest('[data-provider]');if(b)setProvider(b.dataset.provider)};setProvider('db');
async function request(url,format='json'){let u=new URL(url,location.href);if(u.protocol!=='https:'&&u.origin!==location.origin)throw Error('HTTPS szükséges.');let r=await fetch(u,{signal:AbortSignal.timeout(20000),cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);return format==='arrayBuffer'?r.arrayBuffer():r.json()}
function modeFor(product){const p=String(product||'').toLowerCase();return /monorail/.test(p)?'monorail':/funicular/.test(p)?'funicular':/subway|metro|tube|underground/.test(p)?'metro':/tram|light.?rail/.test(p)?'tram':/trolley/.test(p)?'trolley':/bus|coach/.test(p)?'bus':/suburban|s-bahn|overground|hév/.test(p)?'sbahn':/ferry|ship|boat/.test(p)?'ferry':/cable|aerial.?lift/.test(p)?'cable':'rail'}
function gtmode(t,shortName=''){const n=Number(t);if(t===null||t===undefined||t==='')return 'other';if(n===11||n>=800&&n<900)return 'trolley';if(n===0||n===5||n>=900&&n<1000)return 'tram';if(n===12||n===405)return 'monorail';if(n===1||n>=400&&n<500)return 'metro';if(n===109||((n===2||n>=100&&n<200)&&/^(S|H)\s*\d/i.test(shortName)))return 'sbahn';if(n===3||n>=700&&n<800||n>=200&&n<300)return 'bus';if(n===4||n>=1000&&n<1100||n>=1200&&n<1300)return 'ferry';if(n===6||n>=1300&&n<1400)return 'cable';if(n===7||n>=1400&&n<1500)return 'funicular';return n===2||n>=100&&n<200?'rail':'other'}
function isoTime(v,zone='Europe/Budapest'){if(!v)return '';let d=new Date(typeof v==='number'?v*1000:v);if(isNaN(d))return '';return new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hour12:false}).format(d)}
async function findStops(k,q){let p=providers[k],base=p.base;if(p.kind==='hafas'){let a=await request(base+'/locations?query='+encodeURIComponent(q)+'&results=20&poi=false&addresses=false');return a.filter(x=>x.type==='station'||x.type==='stop').map(x=>[x.id,x.name])}if(k==='ch'){let a=await request(base+'/locations?query='+encodeURIComponent(q)+'&type=station');return (a.stations||[]).filter(x=>x.id).map(x=>[x.id,x.name])}if(k==='be'){let a=await request(base+'/stations/?format=json&lang=en');return (a.station||[]).filter(s=>s.name.toLowerCase().includes(q.toLowerCase())).map(x=>[x.id,x.name]).slice(0,40)}if(k==='tfl'){let a=await request(base+'/StopPoint/Search/'+encodeURIComponent(q));return (a.matches||[]).map(x=>[x.id,x.name])}if(k==='bkk'){return q.split(',').map(s=>s.trim()).filter(Boolean).map(s=>[s.startsWith('BKK_')?s:'BKK_'+s,s])}throw Error('Ehhez a szolgáltatóhoz GTFS vagy egyedi átjáró szükséges.')}
$('search').onclick=async()=>{let q=$('query').value.trim(),k=$('provider').value;if(!q)return;let status=$('connection-status');status.textContent='Állomások keresése…';try{let a=await findStops(k,q);$('stop').innerHTML=opts(a);status.textContent=a.length+' találat. Válassz egy vagy több pontot.';if(a.length===1)$('stop').options[0].selected=true}catch(e){status.textContent='Keresési hiba: '+e.message+' (hálózat / CORS / szolgáltató)'}};
async function boardFor(k,id,name,key){let p=providers[k],b=p.base;let out=[];if(p.kind==='hafas'){let rr=await Promise.allSettled(['departures','arrivals'].map(d=>request(b+'/stops/'+encodeURIComponent(id)+'/'+d+'?duration=120&results=60')));if(rr.every(x=>x.status==='rejected'))throw rr[0].reason;rr.forEach((v,i)=>{if(v.status!=='fulfilled')return;let a=Array.isArray(v.value)?v.value:v.value[i?'arrivals':'departures']||[];for(let t of a){let type=t.line?.productName||t.line?.name||'',number=t.line?.fahrtNr||t.line?.name||'';out.push({type,number:number===type?'':number,origin:i?t.origin?.name||t.provenance||'':'',destination:i?'':t.direction||t.destination?.name||'',arrival:i?isoTime(t.plannedWhen||t.when):'',departure:i?'':isoTime(t.plannedWhen||t.when),platform:t.platform||t.plannedPlatform||'',delay:t.delay==null?null:Math.round(t.delay/60),status:t.cancelled?'cancelled':t.platform&&t.plannedPlatform&&t.platform!==t.plannedPlatform?'changed':'normal',mode:modeFor(t.line?.product),via:name})}});return {out,partial:rr.some(x=>x.status==='rejected')}}if(k==='ch'){let rr=await Promise.allSettled(['departure','arrival'].map(type=>request(b+'/stationboard?id='+encodeURIComponent(id)+'&limit=50&type='+type)));if(rr.every(x=>x.status==='rejected'))throw rr[0].reason;rr.forEach((v,i)=>{if(v.status!=='fulfilled')return;for(let t of v.value.stationboard||[]){let s=t.stop||{};out.push({type:t.category,number:t.number,origin:i?t.passList?.[0]?.station?.name||'':'',destination:i?'':t.to,arrival:i?isoTime(s.arrival):'',departure:i?'':isoTime(s.departure),delay:s.delay,platform:s.platform,mode:modeFor(t.category==='S'?'suburban':t.category==='B'?'bus':t.category==='T'?'tram':'rail'),via:name})}});return {out,partial:rr.some(x=>x.status==='rejected')}}if(k==='be'){let rr=await Promise.allSettled(['departure','arrival'].map(type=>request(b+'/liveboard/?id='+encodeURIComponent(id)+'&format=json&lang=en&arrdep='+type)));if(rr.every(x=>x.status==='rejected'))throw rr[0].reason;rr.forEach((v,i)=>{if(v.status!=='fulfilled')return;for(let t of v.value[i?'arrivals':'departures']?.[i?'arrival':'departure']||[]){let parts=String(t.vehicle||'').split('.');out.push({type:parts.at(-1)?.replace(/\d/g,'')||'IC',number:parts.at(-1)?.replace(/\D/g,'')||'',origin:i?t.station:'',destination:i?'':t.station,arrival:i?isoTime(+t.time):'',departure:i?'':isoTime(+t.time),delay:t.delay==null?null:Math.round(t.delay/60),platform:t.platform,status:t.canceled==='1'||t.canceled===1?'cancelled':'normal',via:name,mode:'rail'})}});return {out,partial:rr.some(x=>x.status==='rejected')}}if(k==='tfl'){let a=await request(b+'/StopPoint/'+encodeURIComponent(id)+'/Arrivals');return {out:a.map(t=>({type:t.lineName,number:'',destination:t.destinationName||t.towards,arrival:isoTime(t.expectedArrival,'Europe/London'),departure:'',platform:t.platformName||'',delay:null,mode:modeFor(t.modeName),via:name})),partial:false}}if(k==='bkk'){if(!key)throw Error('BKK API-kulcs szükséges.');let sid=id.startsWith('BKK_')?id:'BKK_'+id,a=await request(b+'/arrivals-and-departures-for-stop.json?'+new URLSearchParams({stopId:sid,onlyDepartures:'false',minutesBefore:'0',minutesAfter:'120',limit:'100',key}));let data=a.data,st=data?.entry?.stopTimes||[],ref=data?.references||{};if(!Array.isArray(st)||!data?.entry)throw Error('Ismeretlen BKK válaszformátum.');return {out:st.map(t=>{let trip=ref.trips?.[t.tripId]||{},route=ref.routes?.[trip.routeId]||{},delay=t.predictedDepartureTime&&t.departureTime?Math.round((t.predictedDepartureTime-t.departureTime)/60):null;return {type:route.shortName||trip.routeId||'',number:'',destination:t.stopHeadsign||trip.tripHeadsign||'',arrival:isoTime(t.arrivalTime||t.predictedArrivalTime),departure:isoTime(t.departureTime||t.predictedDepartureTime),delay,platform:ref.stops?.[t.stopId]?.platformCode||'',mode:gtmode(route.type,route.shortName),via:ref.stops?.[sid]?.name||name}}),partial:false}}throw Error('Nincs közvetlen élő API.')}
function disconnect(){clearInterval(timer);timer=null;connection=null;state.connectionConfig=null}
async function refresh(){let con=connection;if(!con||con.busy)return;con.busy=true;let status=$('connection-status');status.textContent='Adatok lekérése…';try{let trips=[],partial=false;if(con.custom){let v=await request(con.custom);if(!Array.isArray(v.trips))throw Error('Hiányzó trips lista.');trips=v.trips;con.name=v.station||con.name}else{let results=await Promise.allSettled(con.stops.map(([id,n])=>boardFor(con.provider,id,n,con.key)));if(results.every(r=>r.status==='rejected'))throw results[0].reason;results.forEach(r=>{if(r.status==='fulfilled'){trips.push(...r.value.out);partial||=r.value.partial}else partial=true})}if(connection!==con)return;setState({station:con.name,trips:trips.map(normalize),kind:'live',source:partial?'Valós adat · részleges':con.provider==='tfl'?'TfL · előrejelzett érkezések':'Valós adat · '+(providers[con.provider]?.label||'JSON'),updated:Date.now(),real:true,playing:true,zone:con.provider==='tfl'?'Europe/London':'Europe/Budapest',connectionConfig:{provider:con.provider,stops:con.stops,name:con.name,seconds:con.seconds,custom:con.custom}});status.textContent=trips.length+' rekord · '+(partial?'részleges válasz · ':'')+'következő frissítés '+con.seconds+' mp múlva.'}catch(e){if(connection!==con)return;status.textContent='Lekérési hiba: '+e.message+'; nincs igazolt friss adat. Újrapróbálkozás '+con.seconds+' mp múlva.';if(state.kind==='live'||state.kind==='stale')setState({source:'Elavult pillanatkép · kapcsolat hibás',kind:'stale'})}finally{con.busy=false}}
function startConnection(con){disconnect();connection=con;refresh();timer=setInterval(refresh,con.seconds*1000)}
$('connect').onclick=()=>{let k=$('provider').value;if(k==='bkk'&&$('api-key').value)sessionStorage.setItem('fis-bkk-key',$('api-key').value);let stops=[...$('stop').selectedOptions].filter(o=>o.value).map(o=>[o.value,o.textContent]);let ids=$('stop-ids').value.split(',').map(s=>s.trim()).filter(Boolean);if(ids.length)stops=ids.map(s=>[s,s]);if(!stops.length){toast('Válassz megállót vagy adj meg azonosítókat.');return}if(k==='mav'){toast('MÁV: GTFS vagy egyedi JSON átjáró szükséges.');return}startConnection({provider:k,stops,name:stops.map(x=>x[1]).join(' · '),key:$('api-key').value,seconds:Math.max(30,Math.min(900,+$('interval').value||60))});if(k==='tfl')setState({view:'arrivals',lang:'en',theme:'tube'})};
$('disconnect').onclick=()=>{disconnect();$('connection-status').textContent='Automatikus frissítés leállítva.';if(state.kind==='live')setState({kind:'snapshot',source:'Mentett pillanatkép · leállítva'})};
$('custom-load').onclick=()=>{let url=$('custom-url').value.trim();if(!url)return;startConnection({custom:url,name:state.station,seconds:Math.max(30,+$('interval').value||60)})};
async function unzip(buffer){let v=new DataView(buffer),u=new Uint8Array(buffer),end=-1;for(let i=buffer.byteLength-22;i>=Math.max(0,buffer.byteLength-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break}if(end<0)throw Error('Érvénytelen ZIP');let count=v.getUint16(end+10,true),pos=v.getUint32(end+16,true),result={},total=0;let wanted=new Set(['stops.txt','routes.txt','trips.txt','stop_times.txt','calendar.txt','calendar_dates.txt','agency.txt','frequencies.txt']);for(let i=0;i<count;i++){if(v.getUint32(pos,true)!==0x02014b50)throw Error('ZIP könyvtárhiba');let method=v.getUint16(pos+10,true),size=v.getUint32(pos+20,true),uncompressed=v.getUint32(pos+24,true),nl=v.getUint16(pos+28,true),extra=v.getUint16(pos+30,true),comment=v.getUint16(pos+32,true),offset=v.getUint32(pos+42,true),name=new TextDecoder().decode(u.subarray(pos+46,pos+46+nl)).split('/').pop();pos+=46+nl+extra+comment;if(!wanted.has(name))continue;total+=uncompressed;if(total>450000000)throw Error('Túl nagy GTFS. Használj térségi csomagot.');let start=offset+30+v.getUint16(offset+26,true)+v.getUint16(offset+28,true),bytes=u.slice(start,start+size);if(method===8){let stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));result[name]=await new Response(stream).text()}else if(method===0)result[name]=new TextDecoder().decode(bytes);else throw Error('Nem támogatott ZIP tömörítés')}return result}
function localDate(){let d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
$('gtfs-date').value=localDate();
async function loadGTFS(buffer){$('gtfs-status').textContent='GTFS feldolgozása…';let raw=await unzip(buffer);if(!raw['stops.txt']||!raw['trips.txt']||!raw['stop_times.txt']||!raw['routes.txt'])throw Error('Hiányos GTFS ZIP.');gtfs={stops:csv(raw['stops.txt']),routes:csv(raw['routes.txt']),trips:csv(raw['trips.txt']),times:raw['stop_times.txt'],cal:csv(raw['calendar.txt']||''),dates:csv(raw['calendar_dates.txt']||''),agency:csv(raw['agency.txt']||''),frequency:!!raw['frequencies.txt']};$('gtfs-status').textContent=gtfs.stops.length+' megálló · '+gtfs.trips.length+' járat. Válassz megállót és napot.'+(gtfs.frequency?' Megjegyzés: frequencies.txt alapú sűrítések nem kerülnek kibontásra.':'');filterGTFS()}
function filterGTFS(){if(!gtfs)return;let q=$('gtfs-query').value.toLowerCase(),a=gtfs.stops.filter(s=>s.stop_name?.toLowerCase().includes(q)||s.stop_id.includes(q)).slice(0,500);$('gtfs-stop').innerHTML=opts(a.map(s=>[s.stop_id,s.stop_name+' ('+s.stop_id+')']));if(a.length===1)$('gtfs-stop').options[0].selected=true}
$('gtfs-query').oninput=filterGTFS;$('gtfs-file').onchange=async e=>{try{let f=e.target.files[0];if(f)await loadGTFS(await f.arrayBuffer())}catch(err){$('gtfs-status').textContent='GTFS hiba: '+err.message}};$('gtfs-fetch').onclick=async()=>{try{await loadGTFS(await request($('gtfs-url').value,'arrayBuffer'))}catch(err){$('gtfs-status').textContent='GTFS letöltési hiba: '+err.message}};
$('gtfs-load').onclick=()=>{try{if(!gtfs)throw Error('Előbb tölts be GTFS csomagot.');let selected=[...$('gtfs-stop').selectedOptions].map(o=>o.value);if(!selected.length)throw Error('Válassz megállókat.');let date=$('gtfs-date').value,day=date.replace(/-/g,''),week=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'][new Date(date+'T12:00:00').getDay()],active=new Set(gtfs.cal.filter(x=>x.start_date<=day&&x.end_date>=day&&x[week]==='1').map(x=>x.service_id));for(let d of gtfs.dates)if(d.date===day){if(d.exception_type==='1')active.add(d.service_id);else if(d.exception_type==='2')active.delete(d.service_id)}if(!gtfs.cal.length&&!gtfs.dates.length)throw Error('Hiányzik a szolgáltatási naptár.');let stopMap=new Map(gtfs.stops.map(x=>[x.stop_id,x])),selectedSet=new Set([...selected,...gtfs.stops.filter(x=>selected.includes(x.parent_station)).map(x=>x.stop_id)]),tripMap=new Map(gtfs.trips.filter(t=>active.has(t.service_id)).map(x=>[x.trip_id,x])),routeMap=new Map(gtfs.routes.map(x=>[x.route_id,x])),all=csv(gtfs.times),hits=all.filter(x=>selectedSet.has(x.stop_id)&&tripMap.has(x.trip_id)),hitIDs=new Set(hits.map(x=>x.trip_id)),ends=new Map(),callsByTrip=new Map();for(let x of all)if(hitIDs.has(x.trip_id)){let calls=callsByTrip.get(x.trip_id)||[];calls.push(x);callsByTrip.set(x.trip_id,calls);let n=+x.stop_sequence,e=ends.get(x.trip_id)||[x,x];if(n<+e[0].stop_sequence)e[0]=x;if(n>+e[1].stop_sequence)e[1]=x;ends.set(x.trip_id,e)}for(const calls of callsByTrip.values())calls.sort((a,b)=>+a.stop_sequence-+b.stop_sequence);let out=hits.map(x=>{let t=tripMap.get(x.trip_id),r=routeMap.get(t.route_id)||{},s=stopMap.get(x.stop_id)||{},end=ends.get(x.trip_id)||[x,x],origin=stopMap.get(end[0].stop_id)?.stop_name,destination=x.stop_headsign||t.trip_headsign||stopMap.get(end[1].stop_id)?.stop_name;return normalize({id:t.trip_id+'-'+x.stop_sequence,type:r.route_short_name||r.route_long_name||'',number:'',origin,destination,arrival:+x.stop_sequence===+end[0].stop_sequence?'':x.arrival_time,departure:+x.stop_sequence===+end[1].stop_sequence?'':x.departure_time,platform:s.platform_code||'',delay:null,mode:gtmode(r.route_type,r.route_short_name),via:selected.length>1?s.stop_name:'',callingPoints:(callsByTrip.get(x.trip_id)||[]).filter(y=>+y.stop_sequence>+x.stop_sequence&&String(y.drop_off_type)!=='1').map(y=>stopMap.get(y.stop_id)?.stop_name).filter(Boolean).join(' · ')})});disconnect();let station=selected.map(id=>stopMap.get(id)?.stop_name||id).join(' · ');setState({station,trips:out,kind:'scheduled',source:'GTFS · menetrend · '+date,updated:Date.now(),clock:nowMin(),real:date===localDate(),playing:true});$('gtfs-status').textContent=out.length+' rekord betöltve · '+date+' · valós idejű késés nélkül.';page('display')}catch(err){$('gtfs-status').textContent='GTFS hiba: '+err.message}};
function restorePreset(p){disconnect();p={...p,...demoChange(p,p.theme)};setState({modeFilter:null,matrixWidth:192,matrixHeight:40,matrixRows:'auto',matrixMessage:'ticker',matrixColor:'amber',clockType:'digital',showOperator:true,operatorLogos:{},...p,trips:(p.trips||[]).map(normalize),kind:p.kind==='live'?'snapshot':p.kind,source:p.kind==='live'?'Mentett pillanatkép · újracsatlakozás':p.source});let c=p.connectionConfig;if(c){let key=sessionStorage.getItem('fis-bkk-key')||'';if(c.provider==='bkk'&&!key){setProvider('bkk');$('stop-ids').value=(c.stops||[]).map(s=>s[0]).join(',');page('sources');$('connection-status').textContent='Add meg a BKK OpenData API-kulcsot.'}else startConnection({...c,key})}}
function quickPreset(code){let p=presets()[code];if(location.hash.startsWith('#preset=')){try{let packed=JSON.parse(decodeURIComponent(location.hash.slice(8)));if(packed&&themes[packed.theme]&&Array.isArray(packed.trips)){p={...defaultState(),...packed};let all=presets();all[code]=p;localStorage.setItem(PRE,JSON.stringify(all));presetList()}}catch{toast('A megosztott preset nem olvasható.')}}if(p){restorePreset(p);return}if(/^HU-BKK-F\d+$/i.test(code)){let id=code.split('-').at(-1).toUpperCase();setState({station:'BKK '+id,theme:'bkk',lang:'hu',modeFilter:null,trips:[],kind:'unconnected',source:'Kapcsolódás szükséges · BKK',real:true});setProvider('bkk');$('stop-ids').value=id;let key=sessionStorage.getItem('fis-bkk-key');if(key){$('api-key').value=key;$('connect').click()}else{page('sources');$('connection-status').textContent='A '+id+' megállóhoz add meg az OpenData API-kulcsot.'}return}if(/^HU-Rail-/i.test(code)){let name=code.slice(8).replace(/Rakoshegy/i,'Rákoshegy').replace(/^Rakos$/i,'Rákos').replace(/-/g,' ');setState({station:name,theme:'mav',lang:'hu',modeFilter:['rail','sbahn'],trips:[],kind:'unconnected',source:'Kapcsolódás szükséges · MÁV',real:true});setProvider('mav');$('query').value=name;page('sources');$('connection-status').textContent='MÁV élő átjáró vagy GTFS menetrend szükséges: '+name;return}toast('Ez a preset ezen a böngészőn nem található.')}
$('api-key').onchange=e=>{if($('provider').value==='bkk')sessionStorage.setItem('fis-bkk-key',e.target.value)};
$('share-preset').onclick=async()=>{let name=$('preset').value||prompt('Gyorslink azonosító (pl. HU-Rail-Rakoshegy):', 'Sajat-kijelzo');if(!name)return;name=name.replace(/[^\w-]/g,'-');let p=presets();p[name]={...state,clock:currentTime()};try{localStorage.setItem(PRE,JSON.stringify(p));presetList()}catch{}let url=new URL(location.href);url.search=new URLSearchParams({preset:name});url.hash='';let packed={...p[name]};if(packed.connectionConfig?.custom)packed.connectionConfig=null;delete packed.key;delete packed.operatorLogos;let fragment=encodeURIComponent(JSON.stringify(packed));if(fragment.length<15000&&confirm('A konfiguráció és a menetrend kerüljön a linkbe másik eszközön való megnyitáshoz is? A link birtokosa láthatja ezeket. API-kulcs nem kerül bele.'))url.hash='preset='+fragment;if(location.pathname.startsWith('/fis')){url.pathname='/fis/'+encodeURIComponent(name);url.search='';}try{await navigator.clipboard.writeText(url.href);toast(url.hash?'Hordozható gyorslink a vágólapon.':'Helyi gyorslink a vágólapon.')}catch{prompt('Gyorslink:',url.href)}};
function fitBoard(){let active=document.fullscreenElement||pop||$('stage').classList.contains('kiosk'),b=$('board'),s=$('stage');if(!active){b.style.zoom='';b.style.width='';b.style.maxHeight='';b.style.flexShrink='';return}b.style.zoom='1';b.style.width=(b.classList.contains('layout-city')||b.classList.contains('layout-tube')?'960':'1080')+'px';b.style.maxHeight='none';b.style.flexShrink='0';let w=s.clientWidth*.96,h=s.clientHeight*.94,z=Math.min(w/b.offsetWidth,h/b.scrollHeight);b.style.zoom=String(z);b.style.width='1080px'}
function exitKiosk(){if($('stage').classList.contains('kiosk')){$('stage').classList.remove('kiosk');fitBoard()}else if(document.fullscreenElement)document.exitFullscreen?.()}$('stage').addEventListener('click',e=>{if(e.target===$('stage')&&!pop)exitKiosk()});document.addEventListener('keydown',e=>{if(e.key==='Escape')exitKiosk()});document.addEventListener('fullscreenchange',fitBoard);window.addEventListener('resize',fitBoard);
const oldRender=render;render=function(force=false){oldRender(force);fitBoard()};
const oldSet=setState;setState=function(patch){if(patch.theme&&patch.trips===undefined)patch={...demoChange(state,patch.theme),...patch};if(!Object.hasOwn(patch,'clock'))patch={clock:currentTime(),...patch};oldSet(patch)};
const initialPreset=params.get('preset');if(!pop&&state.kind==='live'){state.kind='snapshot';state.source='Mentett pillanatkép · újracsatlakozás kell'}presetList();save();sync();render(true);if(initialPreset)quickPreset(initialPreset);else if(!pop&&state.connectionConfig){let conf=state.connectionConfig,key=sessionStorage.getItem('fis-bkk-key')||'';if(conf.provider!=='bkk'||key)startConnection({...conf,key});}setInterval(()=>{if(matrixFrame)paintMatrix()},145);setInterval(()=>{$('clock').value=document.activeElement===$('clock')?$('clock').value:fmt(currentTime());render()},1000);


