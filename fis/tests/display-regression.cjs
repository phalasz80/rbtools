const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const a=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
const parts=[a.slice(0,a.indexOf('const params=')),a.slice(a.indexOf('function listFor('),a.indexOf('let audioCtx;')),a.slice(a.indexOf('const operatorNames='),a.indexOf('function syncAppearance()')),a.slice(a.indexOf('function flapModule('),a.indexOf('function rollFlaps(')),a.slice(a.indexOf('const displayProfiles='),a.indexOf('function renderEditor()')),a.slice(a.indexOf('function modeFor('),a.indexOf('function isoTime('))];
const ctx={fillRect(){},beginPath(){},arc(){},moveTo(){},fill(){},save(){},restore(){},clip(){},rect(){},fillText(){},translate(){},scale(){},measureText(t){return {width:String(t).length*6}},getImageData(){return {data:new Uint8Array(256*80*4)}}};
const canvas={getContext(){return ctx}},board={dataset:{},style:{setProperty(){}},querySelector(){return null},querySelectorAll(){return []}},summary={};
let c={console,crypto:require('node:crypto').webcrypto,Math,Date,Path2D:class{},requestAnimationFrame:f=>f(),document:{createElement(){return canvas},getElementById(id){return id==='board'?board:id==='matrix-canvas'?canvas:summary}}};vm.createContext(c);
vm.runInContext(parts[0]+';let state=defaultState(),popConfig={},lastSignature="",previousCells=[]; function currentTime(){return 720} function rollFlaps(){};'+parts.slice(1).join('\n')+';globalThis.test={state,themes,modes,render,listFor,gtmode,modeFor,symbolFor,modeIcon,matrixSpec,flapSteps,flapNumbers,flapTrain,demoFor,demoChange,stockDemo}',c);
const {state,themes,modes,render,listFor,gtmode,modeFor,symbolFor,modeIcon,matrixSpec,flapSteps,flapNumbers,flapTrain,demoFor,demoChange,stockDemo}=c.test;
for(const [m,dest] of [['bus','Bus Test'],['tram','Tram Test'],['metro','Metro Test'],['trolley','Trolley Test'],['funicular','Funicular Test'],['monorail','Monorail Test']])state.trips.push({type:'99',number:'',origin:'Test origin',destination:dest,arrival:'12:02',departure:'12:05',platform:'4',delay:0,via:'Test via',status:'normal',id:m,mode:m});
for(const k of Object.keys(themes))for(const v of ['departures','arrivals','platform']){state.theme=k;state.view=v;render(true);assert.equal(board.dataset.theme,k);assert(board.innerHTML.includes(['pragotron','solari'].includes(k)?'fis-analog-clock':'board-clock'));if(['lumino','daisy-i','bvg','bkk'].includes(k)){assert(board.innerHTML.includes('matrix-canvas'));}else if(k==='networkrail'&&v==='platform'){assert(board.innerHTML.includes('nti-panel'));assert.equal((board.innerHTML.match(/class="nti-row/g)||[]).length,3);assert(!board.innerHTML.includes('fis-head'));assert(!board.innerHTML.includes('fis-british-hero'));assert(board.innerHTML.includes('nti-clock'));}else if(['tfl','tube'].includes(k)||(k==='sbb'&&v==='platform')){assert(board.innerHTML.includes('physical-accessory'));assert(!board.innerHTML.includes('fis-head'));}else assert(board.innerHTML.includes('Fiktív menetrend'));}
for(const [mode] of modes){const html=modeIcon(mode);assert(html.includes('viewBox="0 0 24 24"'));assert(html.includes('aria-label='));assert(symbolFor(mode).d);}
assert.equal(symbolFor('metro','bvg','U2').mark,'U');assert.equal(symbolFor('metro','bkk-lcd','M2').mark,'M');assert.equal(symbolFor('sbahn','bkk','H5').mark,'H');assert.equal(symbolFor('sbahn','bkk','S7').mark,'S');assert.equal(symbolFor('ferry','bkk').mark,'D');assert.equal(symbolFor('bus','bkk-lcd','956').color,'#111827');
for(const [code,name,m] of [[109,'','sbahn'],[2,'H5','sbahn'],[2,'S7','sbahn'],[2,'IC','rail'],[3,'80','bus'],[11,'80','trolley'],[800,'80','trolley'],[900,'4','tram'],[1,'M2','metro'],[0,'1','tram'],[5,'','tram'],[6,'','cable'],[7,'','funicular'],[1400,'','funicular'],[12,'','monorail'],[405,'','monorail'],[1200,'','ferry'],[1100,'','other']])assert.equal(gtmode(code,name),m);
assert.equal(modeFor('funicular'),'funicular');
state.theme='networkrail';state.view='platform';state.lang='en';state.modeFilter=['rail'];state.trips=[{type:'IC',number:'1',origin:'A',destination:'B',departure:'12:05',platform:'4',delay:0,via:'SOURCE STOP',status:'normal',mode:'rail'},{type:'IC',number:'2',origin:'A',destination:'C',departure:'12:15',platform:'4',delay:3,status:'normal',mode:'rail'}];state.kind='live';render(true);assert(!board.innerHTML.includes('SOURCE STOP'));assert(board.innerHTML.includes('2nd'));assert(board.innerHTML.includes('12:18'));assert(board.innerHTML.includes('On time'));state.trips[0].callingPoints='Oxford · Reading';render(true);assert(board.innerHTML.includes('Calling at: Oxford · Reading'));state.announcement='Disruption message';render(true);assert(board.innerHTML.includes('Disruption message'));assert(!board.innerHTML.includes('2nd'));
state.trips=[];render(true);assert.equal((board.innerHTML.match(/class="nti-row/g)||[]).length,3);assert(board.innerHTML.includes('No further services'));
console.log('PASS: '+Object.keys(themes).length+' profiles × 3 views; shared symbol semantics; GTFS classification; NTI layout, timing, calling-points and message fallback.');

assert.equal((flapNumbers('12:08').match(/data-flap-bank="digit"/g)||[]).length,4);
assert.equal((flapNumbers('12:08').match(/flap-separator/g)||[]).length,1);
assert.deepEqual(Array.from(flapSteps('8','1','digit')),['9','0','1']);
assert.deepEqual(Array.from(flapSteps('1','1','digit')),[]);
state.theme='pragotron';state.view='departures';state.modeFilter=null;state.trips=[{type:'IC',number:'123',destination:'Wien',departure:'12:05',platform:'4',delay:0,mode:'rail',status:'normal'}];render(true);
assert.match(board.innerHTML,/class="flap-time"[^]*?data-flap-value="1"[^]*?data-flap-value="2"[^]*?flap-separator[^]*?data-flap-value="0"[^]*?data-flap-value="5"/);
console.log('PASS: independent decimal drums, numeric wraparound, separate destination leaves, TfL and SBB physical layouts.');

// The physical width is fixed regardless of category or train number length.
for(const [type,number] of [['ICE','709'],['RE','1'],['IC','2175'],['RB','23']]){
 const m=flapTrain({type,number});
 assert(m.includes('--train-slots:5'));
 assert.equal((m.match(/flap-digit/g)||[]).length,5);
 assert.equal((m.match(/flap-type/g)||[]).length,1);
}
assert(flapTrain({type:'IC',number:'123456'}).includes('flap-number-long'));
assert.match(board.innerHTML,/class="flap-track"><span class="flap-module flap-platform-leaf" data-flap-bank="label" data-flap-value="4"/);
assert.equal(symbolFor('sbahn','db','S7').color,'#008d4f');
assert.equal(symbolFor('sbahn','db','S7').native500,true);
assert(modeIcon('sbahn','db','S7').includes('scale(.048)'));
assert(modeIcon('sbahn','db','S7').includes('M414.1 316.5'));
for(const [theme,m,name] of [['tfl','bus','Oxford Circus'],['tube','metro','Oxford Circus'],['daisy-i','metro','U Senefelderplatz']]){
 const d=demoFor(theme);assert.equal(d.station,name);assert(d.trips.every(t=>t.mode===m));
 Object.assign(state,d,{theme,kind:'fiction',source:'Fiktív menetrend',modeFilter:null,view:'platform',platformMode:'departures',announcement:''});render(true);
 assert(!board.innerHTML.includes('No further services'));
 assert(!board.innerHTML.includes('Keine weiteren Verbindungen'));
 assert(listFor('platform',d.platform,'departures',null,theme==='daisy-i'?'departure':'arrival').length>=3);
}
const live={kind:'live',source:'Valós adat',trips:[{mode:'rail'}]};
assert.equal(Object.keys(demoChange(live,'tube')).length,0);
Object.assign(state,{kind:'live',source:'TfL · előrejelzett érkezések',theme:'tube',view:'departures',platform:'',trips:[{type:'Central',number:'',destination:'Epping',origin:'',arrival:'12:03',departure:'',platform:'',mode:'metro',status:'normal',delay:null}]});
render(true);assert(board.innerHTML.includes('Epping'));assert(!board.innerHTML.includes('No further services'));
state.view='platform';render(true);assert(board.innerHTML.includes('Epping'));
state.view='arrivals';render(true);assert(board.innerHTML.includes('Epping'));
state.modeFilter=['bus'];render(true);assert(!board.innerHTML.includes('Epping'));assert(board.innerHTML.includes('No further services'));
console.log('PASS: fixed train-class and number drum geometry, single track leaf, original S-Bahn sign, populated stock city demos, arrival-only TfL data and explicit live filter.');
