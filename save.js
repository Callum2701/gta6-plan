// Auto save: writes the ticks to a folder on this computer after every change. Chrome asks once which folder.
const $=s=>document.querySelector(s),FILE='GTA 6 ticks.json',MARK='gta6save',can='showDirectoryPicker'in self;
let dir=null,state=can?'off':'no',last=0,timer,busy=false,again=false,found=null;
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('gta6save',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const idb=async(m,f)=>{const d=await db();return new Promise((ok,no)=>{const r=f(d.transaction('k',m).objectStore('k'));r.onsuccess=()=>{ok(r.result);d.close()};r.onerror=()=>{no(r.error);d.close()}})};
const day=(d=new Date())=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),time=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const same=(a,b)=>{try{const x=JSON.parse(a),y=JSON.parse(b);return[...new Set([...Object.keys(x),...Object.keys(y)])].every(k=>(x[k]||0)===(y[k]||0))}catch{return false}};
const put=async(n,t)=>{const h=await dir.getFileHandle(n,{create:true}),w=await h.createWritable();await w.write(t);await w.close()};
const read=async n=>{try{const f=await(await dir.getFileHandle(n)).getFile();return{t:await f.text(),at:f.lastModified}}catch(e){if(e.name==='NotFoundError')return null;throw e}};
const mark=t=>{try{localStorage.setItem(MARK,t)}catch{}};
async function write(){
 if(state!=='on'||found)return;if(busy){again=true;return}busy=true;
 try{const t=PLAN.dump();await put(FILE,t);await put(`GTA 6 ticks ${day()}.json`,t);mark(t);last=Date.now()}
 catch(e){console.error(e);state=e.name==='NotAllowedError'?'paused':'broken'}
 busy=false;paint();if(again){again=false;write()}}
export const touch=()=>{clearTimeout(timer);timer=setTimeout(write,700)};
// a save this browser did not write itself is never replaced without asking
async function begin(){state='on';found=null;
 try{const f=await read(FILE);let m=null;try{m=localStorage.getItem(MARK)}catch{}
  if(f&&f.t.trim()&&!same(f.t,PLAN.dump())&&!(m&&same(f.t,m))){found=f;paint();return open()}
  if(f)last=f.at;await write()}
 catch(e){console.error(e);state=e.name==='NotAllowedError'?'paused':'broken'}paint()}
async function pick(){let d;try{d=await showDirectoryPicker({id:'gta6save',mode:'readwrite',startIn:'desktop'})}catch(e){if(e.name!=='AbortError'){console.error(e);state='broken';paint()}return}
 dir=d;await idb('readwrite',s=>s.put(d,'dir'));navigator.storage?.persist?.();await begin()}
async function resume(){try{if(await dir.requestPermission({mode:'readwrite'})==='granted')return begin()}catch(e){console.error(e)}paint()}
export async function start(){if(can)try{dir=await idb('readonly',s=>s.get('dir'))}catch(e){console.error(e)}
 if(dir){if(await dir.queryPermission({mode:'readwrite'})==='granted')await begin();else{state='paused';
  // Chrome only lets a page ask again after a click, so the first click anywhere asks once
  addEventListener('click',e=>{if(state==='paused'&&!e.target.closest('[data-as]'))resume()},{once:true,capture:true})}}
 paint()}
const TXT={off:'Auto save is off. Turn it on',paused:'Auto save is paused. Turn it back on',broken:'Auto save stopped. Fix it',no:'Auto save needs Chrome'};
export function paint(){const b=$('#as');if(b){b.textContent=found?'Auto save found another save':state==='on'?`Auto saved${last?' at '+time(last):''}`:TXT[state];b.className=state==='on'&&!found?'ok':''}if($('#asd')?.open)body()}
function open(){let d=$('#asd');if(!d){d=document.createElement('dialog');d.id='asd';document.body.append(d);d.addEventListener('click',e=>{if(e.target===d)d.close()})}body();if(!d.open)d.showModal()}
function body(){const d=$('#asd'),b=(k,n,c='btn')=>`<button class="${c}" data-as="${k}">${n}</button>`;let h;
 if(found)h=`<h2>Which ticks do you want?</h2><p>There is already a save in this folder from ${day(new Date(found.at))} at ${time(found.at)}. It is different from what is on the screen.</p><div class="row">${b('load',`Use the saved one, ${PLAN.pctOf(found.t)}`,'main')}${b('keep',`Keep what is on screen, ${PLAN.pct()}`)}</div><p class="soft">Whichever you pick, a copy of the other one stays in the folder.</p>`;
 else if(state==='on')h=`<h2>Auto save is on</h2><p>Every time you tick something, it is saved in the folder <b>${dir.name.replace(/</g,'&lt;')}</b>.${last?` Last saved at ${time(last)}.`:''}</p><p class="soft">It also keeps one copy for each day you play, so you can go back.</p><div class="row">${b('file','Load an older day')}${b('pick','Change folder')}</div>`;
 else if(state==='no')h='<h2>Auto save needs Chrome</h2><p>This browser does not let a website save to a folder. Open the site in Chrome on your Mac.</p>';
 else if(state==='paused')h=`<h2>Auto save is paused</h2><p>Chrome wants you to say yes again. Choose <b>Allow on every visit</b> and it will stop asking.</p><div class="row">${b('resume','Turn it back on','main')}${b('pick','Pick a different folder')}</div>`;
 else h=`<h2>${state==='broken'?'Auto save stopped':'Turn on auto save'}</h2><p>${state==='broken'?'The folder may have been moved or renamed. Pick it again to carry on.':'Pick a folder once. After that, every tick is saved there by itself.'}</p><p>Open <b>Desktop</b>, <b>Other Projects</b>, <b>GTA 6 Plan</b>, and choose <b>GTA 6 Auto Saves</b>. Then press <b>Allow</b> or <b>Edit files</b> when Chrome asks.</p><div class="row">${b('pick','Pick the folder','main')}</div>`;
 d.innerHTML=`<button class="x" data-as="x" aria-label="Close">&times;</button>${h}`}
const old=t=>put(`GTA 6 ticks, other copy ${new Date().toISOString().slice(0,19).replace(/[T:]/g,'-')}.json`,t);
document.addEventListener('click',async e=>{const k=e.target.closest('[data-as]')?.dataset.as;if(!k)return;
 if(k==='open')return state==='paused'?(open(),undefined):open();if(k==='x')return $('#asd').close();
 if(k==='pick')return pick();if(k==='resume')return resume();
 try{
  if(k==='load'){const f=found;await old(PLAN.dump());if(!PLAN.restore(f.t))throw Error('not a save');found=null;paint();await write();body()}
  if(k==='keep'){await old(found.t);found=null;paint();await write();body()}
  if(k==='file'){const[h]=await showOpenFilePicker({startIn:dir,types:[{description:'GTA 6 ticks',accept:{'application/json':['.json']}}]}),t=await(await h.getFile()).text();JSON.parse(t);await old(PLAN.dump());if(PLAN.restore(t)){await write();$('#asd').close()}}
 }catch(x){if(x.name!=='AbortError'){console.error(x);alert('That did not work. Nothing was changed.')}}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='on'){clearTimeout(timer);write()}});
