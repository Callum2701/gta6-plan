// The map tab. Pins and roads: Open GTA 6 Map (fbritoferreira), CC BY 4.0, redrawn and regrouped.
// Extra pins, hints and codes: GTAVIMap (jeanropke), whose About page allows reuse of its data.
import * as ML from './maplibre-gl.js';
ML.setWorkerUrl(new URL('./maplibre-gl-worker.js',import.meta.url).href);
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),nf=n=>n.toLocaleString('en-GB');
const W=8192,OFF=3072;
const ll=(x,y)=>{const m=(y+OFF)/W;return[(x+OFF)/W*360-180,Math.atan(Math.sinh(Math.PI*(1-2*m)))*180/Math.PI]};
const un=({lng,lat})=>{const s=Math.sin(lat*Math.PI/180);return[(lng+180)/360*W-OFF,(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*W-OFF]};
const PX='https://gta6.fbritoferreira.com/l/';
const GROUPS=['Counts for 100%','More to find','Things to do','Cash, crime and guns','Shops and places'];
const PRE=[['job','This job'],['left','Left for 100%'],['cash','Quick cash'],['shops','Shops and help'],['all','Everything']];
const SETS={cash:['loot','pack','scoop','safe','towatm','fence','pay','bank','smash','stick'],shops:['guns','spray','fence','shop','food','mod','fuel','home','atm','civic']};
const NOTE={mags:'You need 27 different ones. Ticking one ticks every copy of the same title.',model:'You need 200 different ones. The ones in your photos from 29 December are ticked already. Ticking one ticks every spot for it.',animal:'You need 100 different ones, and binoculars are enough. The ones in your photos from 30 December are ticked already. Ticking one ticks every spot for it.',door:'Some doors only open at certain points in the game.',swap:'7 book swaps count towards the 30.',card:'100% needs 15 full sets. Tick cards here to see what is left. When the game says a set is complete, add it on the 100% list.',play:'Scan it with WAiNK. The Vault poster finishes one playlist. The four Sniper posters finish the other.',range:'42 golds across the ranges. Use + each time you win one, and Got it when this range is finished.',bret:'Jason only. The game marks the exact area once Bret has sent you the deck.',race:'30 different races needed.',swagger:'Standout vehicles do not count for the 200 base models.',med:'Finished. The game shows all 18 of 18.',fishes:'Fish count towards your 100 animals. The ones in your photos from 30 December are ticked already.',pool:'Only the seven named opponents count. Other tables are practice.',watch:'If this watch is already in your collection, tap Had it already.'};
// three times of day, all drawn from the same lines
const TH={
 sunset:{sea:'#1a2a7c',mid:'#22409a',shallow:'#2f62b8',land:'#573060',urban:'#663a69',park:'#33404f',sand:'#d98a72',paved:'#664067',rail:'#d9b4e6',rd:['#94618a','#a8708f','#e08a7c','#ffb067'],rc:'#33183f',b:['#9a5c98','#cf76a6','#ff93a0','#ffcf9a'],flat:'#8a5580',txt:'#fff4ea',halo:'#2a1138',hood:'#ffd9b0',place:'#ffe9d6',ph:'#33163f',sky:['#3a1d66','#ff7d5e','#c4487f'],light:'#ffdcc8',li:.36},
 day:{sea:'#1d8fb8',mid:'#349fc4',shallow:'#5cc3d2',land:'#f1e4c9',urban:'#e9dbc3',park:'#b7d59b',sand:'#fdebb8',paved:'#ddd3c4',rail:'#b3a2c8',rd:['#fffdf6','#ffffff','#ffe9a6','#ffb35c'],rc:'#cdbb9b',b:['#f3cdb8','#f7dccb','#fdf2e6','#ffffff'],flat:'#d3b3a4',txt:'#ffffff',halo:'#2a2140',hood:'#ffffff',place:'#3a2246',ph:'#fff6e4',sky:['#3f9fdc','#ffe3c2','#bfe6ee'],light:'#ffffff',li:.32},
 night:{sea:'#0a2150',mid:'#0f3169',shallow:'#174a86',land:'#1b1631',urban:'#221a3c',park:'#15242e',sand:'#3d3148',paved:'#2a2145',rail:'#9a86c4',rd:['#51417c','#5e4b90','#8c4a93','#ff6fa8'],rc:'#100c22',b:['#2f2358','#5a3488','#c94f9d','#5fe0e6'],flat:'#2c2150',txt:'#f4eaff',halo:'#0b0819',hood:'#ff9cc9',place:'#d9cdf2',ph:'#0f0b22',sky:['#070615','#5c2a78','#1d1238'],light:'#b9a4ff',li:.5}};
const look=()=>TH[U.look]?U.look:'sunset';
const KEY='gta6planmap2';
let D,B,C,P,map,PLAN,box,tab='next',cur=null,many=[],mode='',meas=[],q='',lastNow,byId=new Map(),lineCats={},hay,stops=[],routeInfo=null,mk={};
let U={show:null,pre:'job',hide:true,heat:false,look:'sunset',d3:true,me:null,own:[],route:[]},Wd,Ph;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(U))}catch{}};
// p[11]: pins that share one tick, like every copy of a magazine or every spot for one animal
const sk=p=>'m-'+(p[11]||p[0]);
const st=p=>p[8]?PLAN.raw(p[8]):PLAN.v(sk(p))||(p[11]?PLAN.v('m-'+p[0]):0);
const maybe=p=>p[9]&4;
// once 10 No Flusher tags are scanned the game will not let you scan the other 5
const tag=p=>p[0].startsWith('J-waink_no_flusher'),dead=p=>tag(p)&&!st(p)&&P.filter(x=>tag(x)&&st(x)).length>=10;
const JX='https://jeanropke.github.io/GTAVIMap/?marker=';
const X=p=>p[2]/10,Y=p=>p[3]/10;
const line=p=>C[p[1]][5];
const mark=(p,m)=>p[8]?PLAN.mark(p[8],m):PLAN.mk(!m&&p[11]&&!PLAN.v(sk(p))?'m-'+p[0]:sk(p),m,line(p));
// where you are: moves to each spot you tick off, and undo moves it back
const was=[];
function where(id,f=U.me){const l=(D.go[id]||[]).map(i=>P[byId.get(i)]).filter(Boolean),a=l.length?l:P.filter(p=>p[8]===id);if(!a.length)return null;const p=f?a.reduce((x,y)=>dist(x,...f)<=dist(y,...f)?x:y):a[0];return[X(p),Y(p)]}
function away(id){const w=U.me&&where(id);return w?', about '+miles(Math.hypot(w[0]-U.me[0],w[1]-U.me[1]))+' away':''}
function moveMe(w){was.push([PLAN.undos(),U.me]);U.me=w;meMark();save()}
function back(n){while(was.length&&was.at(-1)[0]>=n){U.me=was.pop()[1];meMark();save()}}
function placed(){save();if(U.route.length)drawRoute();PLAN.repaint()}
// after a pin is ticked, open the closest one left of whatever you are doing
function onward(p){if(U.pre==='job'&&tab==='next'&&PLAN.isPlace(PLAN.now()?.id))return;const h=[X(p),Y(p)],l=(U.pre==='job'&&!q?jobPins():visible()).filter(x=>x!==p&&!st(x)&&!maybe(x)&&!dead(x)&&C[x[1]][0]!=='place'&&(U.pre!=='all'||q||C[x[1]][2]===0)&&(tab!=='find'||!openCat||q||openCat!==C[p[1]][0]||x[1]===p[1]));
 if(!l.length)return;const n=l.reduce((a,b)=>dist(a,...h)<=dist(b,...h)?a:b);fly(n);select(n)}
const areaOf=p=>D.areas[p[6]];
const wide=()=>innerWidth>760;
const icon=c=>`<span class="ic" style="background:${c[3]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D.icons[c[4]]}</svg></span>`;
const miles=u=>{const m=u*32/1609.34;return m<.1?Math.round(u*32)+' m':m.toFixed(1)+' miles'};
const dist=(p,x,y)=>Math.hypot(X(p)-x,Y(p)-y);
const here=()=>U.me||un(map.getCenter());

export async function start(el){
 box=el;PLAN=self.PLAN;
 const get=n=>fetch(n,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(n);return r.json()});
 [D,B,Wd,Ph]=await Promise.all([get('map-data.json'),get('map-base.json'),get('world.json'),get('photos.json')]);
 try{await Promise.all([document.fonts.load('16px MapSans'),document.fonts.load('800 16px Vice')])}catch{}
 try{const o=JSON.parse(localStorage.getItem('gta6planmap'));if(o&&!localStorage.getItem(KEY))for(const k of['me','own','route'])if(o[k])U[k]=o[k];Object.assign(U,JSON.parse(localStorage.getItem(KEY)))}catch{}
 C=D.cats;P=D.pins;P.forEach((p,i)=>byId.set(p[0],i));
 C.forEach((c,i)=>{c.i=i;c.n=0;if(c[5])(lineCats[c[5]]||=[]).push(i)});{const u=new Set();P.forEach(p=>{const k=sk(p);if(!u.has(k)&&!maybe(p)){u.add(k);C[p[1]].n++}})}
 hay=P.map(p=>(p[4]+' '+C[p[1]][1]+' '+D.types[p[7]]+' '+areaOf(p)+' '+p[5]+(p[13]>=0&&D.codes[p[13]].k==='fixed'?(D.codes[p[13]].d?' door code':' safe code'):'')).toLowerCase());
 U.route=U.route.filter(i=>byId.has(i));
 if(!Array.isArray(U.show)||U.pre)preset(U.pre||'job',true);
 el.innerHTML=`<div id="mv"></div><div id="mp"><div id="mh"><h1><span>GTA 6</span>100% plan</h1><a id="mpct" href="#list" aria-label="Open the 100% list"></a><button id="as" data-as="open">Auto save</button></div>
 <div id="sf"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><input type="search" id="mf" placeholder="Find any place, shop, car or animal" aria-label="Search the map" autocomplete="off"><button data-m="qx" id="qx" aria-label="Clear the search" hidden>&times;</button></div>
 <div id="pn"><div id="mt" role="tablist">${[['next','Next step'],['find','Show'],['here','Near me'],['route','Route']].map(([k,n])=>`<button role="tab" data-tab="${k}" aria-selected="false">${n}</button>`).join('')}</div><div id="mb"></div></div></div>`;
 const b=ML.LngLatBounds.convert([ll(255,752),ll(600,235)]);
 map=new ML.Map({container:'mv',style:style(),bounds:b,fitBoundsOptions:{padding:40},minZoom:3.9,maxZoom:14,maxPitch:78,maxBounds:[ll(-260,1100),ll(1200,-120)],attributionControl:false,renderWorldCopies:false,dragRotate:true,pixelRatio:Math.min(devicePixelRatio,1.5),canvasContextAttributes:{antialias:devicePixelRatio<2}});
 map.setPadding(pad());
 map.addControl(new ML.AttributionControl({compact:false,customAttribution:'<a href="https://github.com/fbritoferreira/gta6" target="_blank" rel="noopener">Open GTA 6 Map</a> and <a href="https://map.gtadb.org" target="_blank" rel="noopener">GTADB.ORG</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, changed. <a href="https://jeanropke.github.io/GTAVIMap/" target="_blank" rel="noopener">GTAVIMap</a>'}),'bottom-right');
 $('#mv').insertAdjacentHTML('afterend',`<div id="mq">${PRE.map(([k,n])=>`<button data-pre="${k}">${n}</button>`).join('')}</div>
 <div id="mr2"><div class="seg" id="d3" role="group" aria-label="Map view"><button data-d3="0">2D</button><button data-d3="1">3D</button></div><div class="seg" id="lk" role="group" aria-label="Time of day">${[['day','Day'],['sunset','Sunset'],['night','Night']].map(([k,n])=>`<button data-lk="${k}">${n}</button>`).join('')}</div>
 <div class="vb"><button data-m="in" aria-label="Zoom in">+</button><button data-m="out" aria-label="Zoom out">&minus;</button><button data-m="north" aria-label="Point north"><svg id="cmp" viewBox="0 0 24 24"><path d="M12 2l5 10H7z" fill="#ff5f8f"/><path d="M12 22 7 12h10z" fill="#d9bfe0"/></svg></button></div>
 <details id="tl"><summary>Tools</summary><div><button data-mode="me">I am here</button><button data-mode="own">Add a pin</button><button data-mode="meas">Measure</button><button data-m="heat">Heat map</button></div></details></div>
 <div id="ms" role="status" hidden></div><div id="mc" hidden></div>`);
 await new Promise((ok,no)=>{map.once('style.load',ok);map.once('error',e=>{if(!map.isStyleLoaded())no(e.error)})});
 await images();layers();events();
 self.GMAP={open,go,paint,me:()=>U.me,where,away,at:id=>{const w=where(id);if(w)moveMe(w)},back,_:{now:nowPins,map,P,C,D,U,st,path,byId}};
 if(U.me)meMark();U.own.forEach(ownMark);if(U.route.length)drawRoute();
 lastNow=PLAN.now()?.id;PLAN.repaint();
}
// ---- drawing ----
const dec=(a,q=20)=>{const o=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];o.push(ll(x/q,y/q))}return o};
const feat=(type,coordinates,properties={})=>({type:'Feature',properties,geometry:{type,coordinates}});
const fc=f=>({type:'FeatureCollection',features:f});
const dq=a=>{const o=[],q=Wd.q;let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];o.push(ll(x/q,y/q))}return o},ring=a=>{const o=dq(a);o.push(o[0]);return o};
// the map is a small square of a real globe, so real metres have to be scaled up to look right
const upm=lat=>2*Math.PI*6371008.8/262144*Math.cos(lat*Math.PI/180);
let world;
function build(){if(world)return world;const poly=l=>fc(l.map(p=>feat('Polygon',p.map(ring))));
 const ho={};for(const[i,h]of Wd.bh)(ho[i]||=[]).push(ring(h));const bl=Wd.b.map((a,i)=>{const r=ring(a.slice(3)),m=upm(r[0][1]);return feat('Polygon',[r,...(ho[i]||[])],{b:a[1]/2*m,h:a[2]/2*m,m:a[2]/2,t:a[0]})});
 return world={rp:fc(Wd.rp.flatMap((g,k)=>g.map(p=>feat('Polygon',p.map(ring),{k})))),land:poly(Wd.land),surf:fc(Object.entries(Wd.surf).flatMap(([k,l])=>l.map(p=>feat('Polygon',p.map(ring),{k})))),road:fc(Wd.roads.flatMap((g,k)=>g.map(r=>feat('LineString',dq(r),{k})))),ol:fc(Wd.ol.flatMap((g,k)=>g.map(r=>feat('LineString',ring(r),{k:k+1})))),bld:fc(bl)}}
const COL={};
function style(){
 const S=(d,o={})=>({type:'geojson',data:d,...o}),F=['MapSans'],c=TH[look()],pts=l=>S(fc(l.map(t=>feat('Point',ll(t[1]/10,t[2]/10),{n:t[0],r:t[3]})))),g=build();
 const halo={'text-color':c.txt,'text-halo-color':c.halo,'text-halo-width':1.8},ex=(m,min)=>['interpolate',['exponential',2],['zoom'],4,min,7.5,Math.max(min*1.6,m*.354),14,m*32];
 const names=(id,k,z,s)=>({id,type:'symbol',source:'places',minzoom:z,filter:['==',['get','r'],k],layout:{'text-field':['get','n'],'text-font':F,'text-size':['interpolate',['linear'],['zoom'],z,s,12,s+4],'text-max-width':8,'text-padding':6},paint:{'text-color':c.place,'text-halo-color':c.ph,'text-halo-width':1.8}});
 const sf=(id,k)=>({id,type:'fill',source:'surf',filter:['==',['get','k'],k],paint:{'fill-color':c[k]}}),rd=(k,w,min,z)=>({id:'r'+k,type:'line',source:'road',minzoom:z,maxzoom:6,filter:['==',['get','k'],k],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':c.rd[k],'line-width':ex(w,min)}}),cs=(k,w,min,z)=>({...rd(k,w,min,z),id:'c'+k,paint:{'line-color':c.rc,'line-width':ex(w,min)}});
 const pf=(id,k,t,z)=>({id,type:t,source:'rp',minzoom:z,filter:['==',['get','k'],k],paint:{'fill-color':k===3?c.rail:c.rd[[0,1,3][k]],'fill-opacity':['interpolate',['linear'],['zoom'],z,0,z+.5,1]}}),pl=(id,k,z)=>({id,type:'line',source:'ol',minzoom:z,filter:['==',['get','k'],k],layout:{'line-join':'round'},paint:{'line-color':k===3?c.rail:c.rc,'line-width':ex(3.4,.6),'line-opacity':['interpolate',['linear'],['zoom'],z,0,z+.5,1]}});
 // far out the highways are their real shape with a thicker edge, so they stay easy to see
 const fat=(id,col,w)=>({id,type:'line',source:'ol',maxzoom:8.6,filter:['==',['get','k'],2],layout:{'line-join':'round'},paint:{'line-color':col,'line-width':['interpolate',['linear'],['zoom'],2,w*.5,5,w,7,w*.8,8.6,0]}});
 return{version:8,light:{anchor:'map',color:c.light,intensity:c.li,position:[1.4,262,52]},sky:sky(c),sources:{rp:S(g.rp,{tolerance:.25,buffer:64}),land:S(g.land),surf:S(g.surf),road:S(g.road,{tolerance:.2}),ol:S(g.ol,{tolerance:.3}),bld:S(g.bld,{tolerance:.2,buffer:32}),cty:pts(B.cty),towns:pts(D.towns),rt:pts(B.rt),hoods:pts(B.hood),places:pts(B.pl)},
  layers:[{id:'sea',type:'background',paint:{'background-color':c.sea}},sf('mid','mid'),sf('shallow','shallow'),{id:'land',type:'fill',source:'land',paint:{'fill-color':c.land}},sf('urban','urban'),sf('park','park'),sf('sand','sand'),
  // far out the main roads are lines. Closer in every road is its real shape
  cs(2,15,1,5.5),rd(2,11.5,.7,3),
  pf('p0',0,'fill',6.8),pl('pc1',1,7.6),pf('p1',1,'fill',5.4),pl('rail',3,5),pf('p3',3,'fill',5),fat('c3',c.rc,2.6),pl('pc2',2,7.8),pf('p2',2,'fill',2),fat('r3',c.rd[3],1.5),
  {id:'bf',type:'fill',source:'bld',minzoom:5.5,paint:{'fill-color':c.flat}},
  {id:'bx',type:'fill-extrusion',source:'bld',minzoom:5.6,layout:{visibility:U.d3?'visible':'none'},paint:{'fill-extrusion-color':bcol(c),'fill-extrusion-height':['get','h'],'fill-extrusion-base':['get','b'],'fill-extrusion-vertical-gradient':true}},
  names('n2',2,9,13),names('n1',1,8.2,13.5),names('n0',0,6.8,14),
  {id:'shield',type:'symbol',source:'rt',minzoom:4.4,layout:{'icon-image':['match',['get','r'],'interstate','rs1','rs2'],'icon-size':['interpolate',['linear'],['zoom'],4.4,.75,7,1.05],'text-field':['get','n'],'text-font':F,'text-size':['interpolate',['linear'],['zoom'],4.4,9,7,12.5],'text-offset':[0,.12]},paint:{'text-color':['match',['get','r'],'interstate','#ffffff','#2a1138']}},
  {id:'hood',type:'symbol',source:'hoods',minzoom:5.8,maxzoom:9.4,layout:{'text-field':['get','n'],'text-font':F,'text-transform':'uppercase','text-size':['interpolate',['linear'],['zoom'],5.8,13,9,23],'text-letter-spacing':.08,'text-max-width':7},paint:{...halo,'text-color':c.hood}},
  {id:'cty',type:'symbol',source:'cty',maxzoom:4.6,layout:{'text-field':['get','n'],'text-font':F,'text-size':['interpolate',['linear'],['zoom'],3.2,12,4.5,19],'text-letter-spacing':.1,'text-max-width':20,'text-allow-overlap':true},paint:{...halo}}]};
}
const bcol=c=>['interpolate',['linear'],['get','m'],4,c.b[0],22,c.b[1],80,c.b[2],210,c.b[3]];
const sky=c=>({'sky-color':c.sky[0],'horizon-color':c.sky[1],'fog-color':c.sky[2],'sky-horizon-blend':.75,'horizon-fog-blend':.6,'fog-ground-blend':.75,'atmosphere-blend':0});
function recolour(){const c=TH[look()],m=map,p=(l,k,v)=>m.setPaintProperty(l,k,v);p('sea','background-color',c.sea);p('land','fill-color',c.land);for(const k of['mid','shallow','urban','park','sand'])p(k,'fill-color',c[k]);
 for(const k of[2,3]){p('r'+k,'line-color',c.rd[k]);p('c'+k,'line-color',c.rc)}p('p0','fill-color',c.rd[0]);p('p1','fill-color',c.rd[1]);p('p2','fill-color',c.rd[3]);p('pc1','line-color',c.rc);p('pc2','line-color',c.rc);p('rail','line-color',c.rail);p('p3','fill-color',c.rail);p('bf','fill-color',c.flat);p('bx','fill-extrusion-color',bcol(c));m.setLight({anchor:'map',color:c.light,intensity:c.li,position:[1.4,262,52]});m.setSky(sky(c));
 for(const k of['town','hood','cty']){p(k,'text-color',k==='hood'?c.hood:c.txt);p(k,'text-halo-color',c.halo)}
 for(const k of['n0','n1','n2','amb']){p(k,'text-color',c.place);p(k,'text-halo-color',c.ph)}}
async function images(){
 const mkI=(id,svg,s)=>new Promise((ok,no)=>{const i=new Image(s,s);i.onload=()=>{map.addImage(id,i,{pixelRatio:2});ok()};i.onerror=no;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
 const draw=(c,done)=>`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60"><circle cx="30" cy="30" r="27" fill="${done?'#43295a':c[3]}" stroke="${done?c[3]:'#2a0b1f'}" stroke-width="4"/>${done?'<path d="M18 31l8 9 16-19" fill="none" stroke="#ffc56b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>':`<g transform="translate(14.4 14.4) scale(1.3)" fill="none" stroke="#2a0b1f" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${D.icons[c[4]]}</g>`}</svg>`;
 const sign=(a,b)=>`<svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 52 52"><path d="M8 9q9 4 18-3 9 7 18 3 5 22-18 38Q3 31 8 9z" fill="${a}" stroke="${b}" stroke-width="3"/></svg>`;
 await Promise.all([mkI('rs1',sign('#3f5fae','#ffffff'),52),mkI('rs2',sign('#ffffff','#2a1138'),52)]);
 await Promise.all(C.flatMap(c=>[mkI('k'+c.i,draw(c),60),mkI('d'+c.i,draw(c,true),60)]));
}
function layers(){
 const e=fc([]),F=['MapSans'];
 map.addSource('route',{type:'geojson',data:e});map.addSource('meas',{type:'geojson',data:e});map.addSource('zone',{type:'geojson',data:e});
 map.addSource('pins',{type:'geojson',data:e,cluster:true,clusterRadius:62,clusterMaxZoom:7});map.addSource('heat',{type:'geojson',data:e});
 map.addLayer({id:'zone',type:'fill',source:'zone',paint:{'fill-color':'#ffc56b','fill-opacity':.22}});
 map.addLayer({id:'route-c',type:'line',source:'route',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#2a0b1f','line-width':9}});
 map.addLayer({id:'route',type:'line',source:'route',filter:['!',['get','air']],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#ff4f93','line-width':5}});
 map.addLayer({id:'route-a',type:'line',source:'route',filter:['get','air'],paint:{'line-color':'#ff4f93','line-width':5,'line-dasharray':[1.5,1.2]}});
 map.addLayer({id:'heat',type:'heatmap',source:'heat',layout:{visibility:'none'},paint:{'heatmap-radius':['interpolate',['linear'],['zoom'],4,14,8,60],'heatmap-intensity':['interpolate',['linear'],['zoom'],4,.5,8,1.4],'heatmap-opacity':.75,'heatmap-color':['interpolate',['linear'],['heatmap-density'],0,'rgba(5,43,46,0)',.25,'#8a3a9c',.5,'#ff4f93',.8,'#ffc27a',1,'#fff3c4']}});
 map.addLayer({id:'cl',type:'circle',source:'pins',filter:['has','point_count'],paint:{'circle-color':'#241236','circle-radius':['interpolate',['linear'],['get','point_count'],2,13,60,20,400,27],'circle-stroke-width':3,'circle-stroke-color':'#ffc56b'}});
 map.addLayer({id:'cln',type:'symbol',source:'pins',filter:['has','point_count'],layout:{'text-field':['get','point_count_abbreviated'],'text-font':F,'text-size':14,'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':'#ffc56b'}});
 map.addLayer({id:'pin',type:'symbol',source:'pins',filter:['!',['has','point_count']],layout:{'icon-image':['get','i'],'icon-size':['interpolate',['linear'],['zoom'],4,.62,7,.9,10,1.2,14,1.5],'icon-allow-overlap':true,'icon-ignore-placement':true,'symbol-sort-key':['get','s']},paint:{'icon-opacity':['case',['get','u'],.5,1]}});
 map.addSource('amb',{type:'geojson',data:fc(P.filter(p=>AMB.has(C[p[1]][0])).map(p=>feat('Point',ll(X(p),Y(p)),{n:p[4],id:byId.get(p[0]),c:C[p[1]][3]})))});map.addLayer({id:'ambd',type:'circle',source:'amb',minzoom:9.2,paint:{'circle-radius':['interpolate',['linear'],['zoom'],9.2,2.5,13,6],'circle-color':['get','c'],'circle-stroke-color':'#2a0b1f','circle-stroke-width':1.5}});map.addLayer({id:'amb',type:'symbol',source:'amb',minzoom:9.4,layout:{'text-field':['get','n'],'text-font':F,'text-size':['interpolate',['linear'],['zoom'],9.4,12.5,13,17],'text-variable-anchor':['left','right','top'],'text-radial-offset':.7,'text-max-width':9,'text-padding':4},paint:{'text-color':'#fff','text-halo-color':'#000','text-halo-width':1.8}},'cl');
 map.addLayer({id:'pname',type:'symbol',source:'pins',minzoom:8.6,filter:['!',['has','point_count']],layout:{'text-field':['get','n'],'text-font':F,'text-size':13,'text-offset':[0,1.35],'text-anchor':'top','text-max-width':9,'text-optional':true},paint:{'text-color':'#fff4ea','text-halo-color':'#2a0b1f','text-halo-width':2}});
 map.addLayer({id:'town',type:'symbol',source:'towns',minzoom:4.6,maxzoom:7.5,filter:['any',['!',['in',['get','n'],['literal',['Vice City','Vice Beach']]]],['<',['zoom'],6]],layout:{'text-field':['get','n'],'text-font':['Vice'],'text-transform':'uppercase','text-size':['interpolate',['linear'],['zoom'],3.5,13,7,24],'text-offset':[0,-1.5],'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':'#fff4ea','text-halo-color':'#2a0b1f','text-halo-width':3}});
 map.addLayer({id:'meas',type:'line',source:'meas',filter:['==',['geometry-type'],'LineString'],paint:{'line-color':'#ffc56b','line-width':4}});
 map.addLayer({id:'measp',type:'circle',source:'meas',filter:['==',['geometry-type'],'Point'],paint:{'circle-color':'#ffc56b','circle-radius':6,'circle-stroke-color':'#2a0b1f','circle-stroke-width':3}});
 recolour();
}
const AMB=new Set(['guns','spray','home','shop','tech','mod','fuel','food','civic','gym','landmark','trans']);
// ---- what is showing ----
const finished=c=>c[5]&&PLAN.ok(c[5]);
function preset(k,quiet){U.pre=k;extra=[];const by=l=>C.filter(c=>l.includes(c[0])).map(c=>c[0]);
 U.show=k==='left'?C.filter(c=>c[2]===0&&!finished(c)&&c[0]!=='animal').map(c=>c[0]):k==='all'?C.map(c=>c[0]):k==='job'?[]:by(SETS[k]);
 if(!quiet){q='';save();paint();body()}}
function nowPins(){const n=PLAN.now();if(!n)return[];const g=D.go[n.id]||D.go[n.k]&&!PLAN.isPlace(n.id)&&D.go[n.k];
 if(g)return g.map(i=>P[byId.get(i)]);if(n.k&&lineCats[n.k]&&!PLAN.isPlace(n.id))return P.filter(p=>lineCats[n.k].includes(p[1])&&!st(p)&&!maybe(p)&&!dead(p));const H=HELP[n.id]||HELP[n.k];if(H&&!PLAN.isPlace(n.id))return P.filter(p=>H.includes(C[p[1]][0])&&!st(p)&&(!/^s-open/.test(n.id)||p[4].startsWith(/gell/.test(n.id)?'Gellhorn':'Ambrosia')));return[]}
// every spot left for the job you are on
function jobPins(){const n=PLAN.now(),l=nowPins();if(n?.k&&lineCats[n.k]&&l.length<5){const s=new Set(l);return l.concat(P.filter(p=>lineCats[n.k].includes(p[1])&&!st(p)&&!maybe(p)&&!dead(p)&&!s.has(p)))}return l}
// jobs with no single spot: which kinds of pin help
const HELP=Object.fromEntries(Object.entries({water:'c-underwater-discoveries',"water treasure doub wreck":'c-underwater-treasures c-black-hole-wrecks',waink:'c-waink-locations t-you-wainker',sky:'c-skyscrapers',heli:'c-helipad-flyovers',animal:'c-zoologist',civic:'c-cop-car-theft c-cop-weapon-theft c-cop-tow',mod:'c-serious-modder',stick:'c-grocery-shopper t-retail-therapy',shop:'c-well-groomed',gym:'s-go-to-the-gym-with-jason-and-lucia-each-game-day c-balanced-workout c-strength-regime c-cardio-regime',range:'c-marksman c-pro-marksman t-the-shootist',"bret hunt":'c-legendary-hunter t-don-t-touch-my-deck',hunt:'c-hunting-spree',hoops:'c-basketball-rookie c-basketball-streak c-basketball-tour c-basketball-pro',golf:'c-golf-rookie c-golf-pro',pool:'c-pool-streak c-triple-bank',"spray mod":'c-carjacking c-carjacking-spree c-carjacking-pro t-on-the-spot',guns:'c-stylishly-armed c-heavily-armed',"fishes fish":'c-big-fish',drone:'t-top-fun',"stunt bridge knife":'t-cunning-stunts',gang:'t-pest-control t-gunslinger',bank:'t-maximum-withdrawal',race:'c-winning-streak c-rally-winner s-open-gellhorn-international-raceway s-open-ambrosia-raceway',card:'c-collectible-cards cards'}).flatMap(([k,v])=>v.split(' ').map(x=>[x,k.split(' ')])));
let vis=[],extra=[];
function visible(){
 if(q){const w=q.toLowerCase().split(/\s+/).filter(Boolean);return P.filter((p,i)=>w.every(x=>hay[i].includes(x)))}
 if(U.pre==='job')return[...new Set([...jobPins(),...extra])];
 const s=new Set(U.show),a=C.map(c=>s.has(c[0])),keep=new Set([...U.route,...extra.map(p=>p[0])]);
 return P.filter(p=>keep.has(p[0])||a[p[1]]&&!(U.hide&&st(p)))}
function paint(){
 if(!map)return;vis=visible();if(!q)vis=vis.filter(p=>!dead(p)||extra.includes(p));
 const np=nowPins(),top=new Set(np.length<5?np:[]);
 const f=vis.map(p=>{const d=st(p)>0;return feat('Point',ll(X(p),Y(p)),{u:!!maybe(p),id:byId.get(p[0]),i:(d?'d':'k')+p[1],n:p[4],s:top.has(p)?3:d?0:C[p[1]][2]===0?2:1})});
 map.getSource('pins').setData(fc(f));map.getSource('heat').setData(fc(U.heat?f:[]));
 map.setLayoutProperty('heat','visibility',U.heat?'visible':'none');for(const l of['cl','cln'])map.setLayoutProperty(l,'visibility',U.heat?'none':'visible');map.setLayoutProperty('pin','visibility',U.heat?'none':'visible');
 for(const b of box.querySelectorAll('[data-pre]'))b.classList.toggle('on',!q&&b.dataset.pre===U.pre);
 box.querySelector('[data-m=heat]').classList.toggle('on',U.heat);for(const b of box.querySelectorAll('[data-lk]')){const o=b.dataset.lk===look();b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)}for(const b of box.querySelectorAll('[data-d3]')){const o=!!+b.dataset.d3===U.d3;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)}
 for(const b of box.querySelectorAll('#tl [data-mode]'))b.classList.toggle('on',b.dataset.mode===mode);
 $('#mpct').textContent=PLAN.pct();
 const n=PLAN.now()?.id;nowMark();if(n!==lastNow){lastNow=n;if(!box.hidden&&tab==='next')showNow()}
 if(tab!=='next'||q)body(true);else if(U.pre==='job'&&!$('#next').isConnected)body();if(cur)card();
}
function pinAt(key,cls,p,html=''){mk[key]?.remove();mk[key]=null;if(!p)return;const e=document.createElement('div');e.innerHTML=`<div class="${cls}">${html}</div>`;e.style.pointerEvents=cls==='own'?'':'none';mk[key]=new ML.Marker({element:e}).setLngLat(ll(p[0],p[1])).addTo(map);return e}
const nowMark=()=>{const l=nowPins();pinAt('nx','nx',l.length&&l.length<5?[X(l[0]),Y(l[0])]:null)};
const meMark=()=>pinAt('me','mk',U.me);
function ownMark(o){const e=pinAt('o'+o.t,'own',[o.x,o.y]);e.title=o.n;e.onclick=v=>{v.stopPropagation();cur={own:o};card()}}
const pad=()=>wide()?{left:innerWidth>1180?400:356,right:60,top:60,bottom:80}:{left:0,right:0,top:200,bottom:120};
const tilt=z=>U.d3?{pitch:z>7?58:z>5.5?45:25}:{pitch:0,bearing:0};
function view3(on){U.d3=on;save();map.setLayoutProperty('bx','visibility',on?'visible':'none');map.easeTo({...tilt(map.getZoom()),...(on&&!map.getBearing()?{bearing:-18}:{}),duration:900})}
function fly(p,z=9.6){z=Math.max(z,Math.min(map.getZoom(),12));map.flyTo({center:ll(X(p),Y(p)),zoom:z,...tilt(z),duration:1400})}
function fit(l){if(!l.length)return;const b=new ML.LngLatBounds();l.forEach(p=>b.extend(ll(X(p),Y(p))));map.fitBounds(b,{padding:50,maxZoom:9,...(U.d3?{pitch:35}:{}),duration:1100})}
function showNow(){const l=nowPins();cur=null;$('#mc').hidden=true;pinAt('sel','sel');const n=PLAN.now();if(!l.length){if(n&&PLAN.isPlace(n.id))noSpot(n.id);return}
 if(l.length<5){fly(l[0]);if(l.length>1)fit(l)}else{const h=here();const c=l.reduce((a,b)=>dist(a,...h)<=dist(b,...h)?a:b);fly(c);select(c)}}
function select(p,g){cur=p;many=g||[p];pinAt('sel','sel',[X(p),Y(p)]);map.getSource('zone').setData(fc((p[10]||[]).map(([x,y,r])=>feat('Polygon',[Array.from({length:49},(_,i)=>ll((x+r*Math.cos(i/24*Math.PI))/10,(y+r*Math.sin(i/24*Math.PI))/10))]))));card()}
// ---- the card for one pin ----
function card(){
 const m=$('#mc');if(!cur){m.hidden=true;return}m.hidden=false;
 if(cur.own){const o=cur.own;m.innerHTML=`<button class="x" data-m="x" aria-label="Close">&times;</button><h3>${esc(o.n)}</h3><p class="soft">Your own pin</p><div class="row"><button class="btn" data-m="unown">Remove pin</button></div>`;return}
 const p=cur,c=C[p[1]],k=c[5],s=st(p),i=many.indexOf(p),L=k&&PLAN.line(k),fin=k&&PLAN.ok(k),der=!L,note=p[8]?PLAN.note(p[8]):'',cnt=p[8]&&/^p-[vbpjwgslou m]/.test(p[8])||!p[8]&&L;
 const inR=U.route.includes(p[0]);
 const place=C[p[1]][0]==='place'||['landmark','bus','trans','civic','fuel','atm','shop','guns','food','tech','spray'].includes(c[0]);
 m.innerHTML=`<button class="x" data-m="x" aria-label="Close">&times;</button>${p[9]&2?`<a class="ph" href="${PX}${p[0]}/" target="_blank" rel="noopener"><img src="https://gta6.fbritoferreira.com/screenshots/${Ph[p[0]]||'gta6-'+p[0]+'.webp'}" alt="What this spot looks like in the game" onerror="this.parentNode.remove()"></a>`:''}<h3>${esc(p[4])}</h3><p class="soft">${esc(c[1])}, ${esc((PLAN.isPlace(p[8])&&PLAN.area(p[8])||areaOf(p)).replace(/^Near/,'near'))}${p[9]&1?'. Ultimate Edition':''}</p>
 ${p[5]?`<p>${p[5].split(/;\s*/).map(esc).join('<br>')}</p>`:''}${note&&note!==p[5]?`<p><b>In your plan:</b> ${esc(note)}</p>`:''}${dead(p)?'<p><b>You can skip this one.</b> You have 10 No Flusher tags, so the game will not let you scan it.</p>':''}${maybe(p)?'<p><b>Not confirmed.</b> Players reported this one, but it is not in the list from the game files. It may be a double, so do the others first.</p>':''}${p[13]>=0?PLAN.code(D.codes[p[13]]):''}${NOTE[c[0]]?`<p class="soft">${esc(NOTE[c[0]])}</p>`:''}
 ${L?`<p><b>${esc(L[1])}: ${PLAN.val(k)} of ${L[2]}</b>${fin?'. Finished for 100%':''}${c[0]==='range'?` <button class="btn" data-m="less" aria-label="One less">&minus;</button> <button class="btn" data-m="more" aria-label="One more">+</button>`:''}</p>`:''}
 <div class="row">${(place&&!s)||dead(p)?'':s?`<button class="btn" data-m="un">${s===2?'Had it already':'Got it'}. Undo this</button>`:c[0]==='range'?`<button class="main" data-m="had">Got it</button>`:`<button class="main" data-m="got">Got it${cnt&&!fin?', add 1':''}</button>${cnt?'<button class="btn" data-m="had">Had it already</button>':''}`}<button class="btn" data-m="r">${inR?'Remove from route':'Add to route'}</button></div>
 <p>${p[12]?`<a href="${JX}${p[12]}" target="_blank" rel="noopener">See it on GTAVIMap</a>`:''}</p>
 ${many.length>1?`<div class="many"><button data-m="prev" aria-label="Previous">&larr;</button>${i+1} of ${many.length} on this spot<button data-m="nxt" aria-label="Next">&rarr;</button></div>`:''}`;
}
// ---- side panel ----
function catCount(c){const k=c[5];if(k&&!['stunt','mags','style'].includes(k)&&PLAN.line(k)){const l=PLAN.line(k),v=PLAN.val(k);return`<span class="ct${v>=l[2]?' ok':''}">${v} of ${l[2]}</span>`}
 return`<span class="ct">${done[c.i]?done[c.i]+' of ':''}${nf(c.n)}</span>`}
let done=[],openCat='',more=0;
// everything of one type, to pick from. Pins that share a tick are one line, at the nearest spot
function catList(c){const h=here(),b=new Map();for(const p of P)if(p[1]===c.i){const k=sk(p),d=dist(p,...h),o=b.get(k);if(!o||d<o[0])b.set(k,[d,p])}
 const az=U.sort==='az',l=[...b.values()].sort((x,y)=>(st(x[1])>0||dead(x[1]))-(st(y[1])>0||dead(y[1]))||(maybe(x[1])?1:0)-(maybe(y[1])?1:0)||(az?x[1][4].localeCompare(y[1][4],'en',{numeric:true}):0)||x[0]-y[0]),n=50+more,gone=l.filter(a=>dead(a[1])).length,left=l.filter(a=>!st(a[1])).length-gone;
 return`<div class="cl"><div class="row"><button class="btn${az?'':' on'}" data-so="near">Nearest</button><button class="btn${az?' on':''}" data-so="az">A to Z</button><button class="lnk" data-only="${c[0]}">Only these on map</button></div><p class="soft">${nf(left)} left to do${l.length>left+gone?', '+nf(l.length-left-gone)+' done':''}${gone?', '+gone+' you can skip':''}. Tap one to go to it.</p>${l.slice(0,n).map(a=>listItem(a[1],h)).join('')}${l.length>n?`<button class="lnk" data-m="more50">Show more (${nf(l.length-n)} not shown)</button>`:''}${c[0]==='model'&&D.nospot.length?`<p class="soft">Also missing, with no known spot yet: ${esc(D.nospot.join(', '))}. You only need 200, so skip these.</p>`:''}</div>`}
const listItem=(p,h)=>`<button class="li" data-p="${byId.get(p[0])}">${icon(C[p[1]])}<span>${esc(p[4])}<small>${st(p)?'Done. ':dead(p)?'Skip, cannot be scanned. ':maybe(p)?'Not confirmed. ':''}${esc(PLAN.isPlace(p[8])&&PLAN.area(p[8])||areaOf(p))}</small></span><small>${h?miles(dist(p,...h)):''}</small></button>`;
function body(keep){
 const b=$('#mb'),y=b.scrollTop,foc=document.activeElement?.id;
 for(const t of box.querySelectorAll('[data-tab]'))t.setAttribute('aria-selected',!q&&t.dataset.tab===tab);$('#qx').hidden=!q;
 const nx=$('#next'),wt=$('#wait');if(!q&&tab==='next'){if(nx.parentNode!==b){b.innerHTML='';b.dataset.on='next';b.append(nx,wt);b.insertAdjacentHTML('beforeend','<div class="row" style="margin-top:12px"><button class="main" data-m="now">Take me there</button><button class="btn" data-m="nowroute">Route from me</button><button class="btn" data-mode="me">I am here</button></div><p class="soft" style="margin-top:14px">Tap Done and your blue dot moves to that spot, then the closest one left comes up. If you have travelled somewhere else, tap I am here and then the map.</p>');b.scrollTop=0}return}
 if(nx.parentNode===b)$('#home').append(nx,wt);if(q){b.innerHTML='<div id="mr"></div>';res();b.dataset.on='q';if(keep)b.scrollTop=y;return}
 done=C.map(()=>0);{const u=new Set();for(const p of P)if(st(p)&&!u.has(sk(p))){u.add(sk(p));done[p[1]]++}}
 if(tab==='find'){
  b.innerHTML=`<div id="ml"><p class="soft">Tap an icon to show or hide that kind of pin. Tap a name to pick from the list.</p><select id="mgo" aria-label="Go to a town"><option value="">Go to a town</option>${D.towns.map((t,i)=>`<option value="${i}">${esc(t[0])}</option>`).join('')}</select><label class="chk"><input type="checkbox" id="mhide"${U.hide?' checked':''}>Hide what is done</label>${GROUPS.map((g,i)=>`<div class="gh"><h3>${g}</h3><button data-ga="${i}">All</button><button data-gn="${i}">None</button></div>${C.filter(c=>c[2]===i).map(c=>`<div class="cat"><button class="sw" data-c="${c[0]}" aria-pressed="${U.show.includes(c[0])}" aria-label="Show ${esc(c[1])} on the map">${icon(c)}</button><button class="ex" data-ex="${c[0]}" aria-expanded="${openCat===c[0]}"><span>${esc(c[1])}</span>${catCount(c)}<i aria-hidden="true"></i></button></div>${openCat===c[0]?catList(c):''}`).join('')}`).join('')}</div>`}
 if(tab==='here'){const h=here(),bn=map.getBounds(),inV=P.filter(p=>!st(p)&&bn.contains(ll(X(p),Y(p)))),n={};inV.forEach(p=>n[p[1]]=(n[p[1]]||0)+1);
  const near=vis.filter(p=>!st(p)&&!maybe(p)).map(p=>[dist(p,...h),p]).sort((a,b)=>a[0]-b[0]).slice(0,25).map(a=>a[1]);
  const row=c=>`<div class="cat"><button class="tg" data-only="${c[0]}" aria-pressed="true">${icon(c)}<span>${esc(c[1])}</span><span class="ct">${nf(n[c.i])}</span></button></div>`,cs=C.filter(c=>n[c.i]);
  b.innerHTML=`<p class="soft">${U.me?'Distances are from your blue dot.':'Distances are from the middle of the map. Tap I am here on the map to set where you are.'}</p><h3 style="margin-top:0">Closest that is showing</h3>${near.map(p=>listItem(p,h)).join('')||'<p>Nothing left to do is showing. Turn something on in Find.</p>'}<h3>Left in this part of the map, for 100%</h3>${cs.filter(c=>c[2]===0&&!finished(c)).map(row).join('')||'<p>Nothing left here.</p>'}<h3>Everything else here</h3>${cs.filter(c=>c[2]>0&&c[0]!=='place').map(row).join('')}`}
 if(tab==='route'){
  b.innerHTML=`<p class="soft">I put the nearest places in a sensible order and draw the drive. It starts from ${U.me?'your blue dot':'the middle of the map. Tap I am here to start from where you are'}.</p><label>Stops <select id="mn" style="width:90px">${[5,10,15,25].map(n=>`<option${n===(U.n||10)?' selected':''}>${n}</option>`).join('')}</select></label>
  <div class="row" style="margin-top:10px"><button class="main" data-m="auto">Plan the nearest stops</button>${U.route.length?'<button class="btn" data-m="sort">Best order</button><button class="btn" data-m="clear">Clear</button>':''}</div><p class="soft" style="margin-top:10px">Uses what is showing on the map now: ${q?'your search':(PRE.find(x=>x[0]===U.pre)||[0,'your own choice'])[1]}.</p>
  ${U.route.length?`<h3>${U.route.length} ${U.route.length===1?'stop':'stops'}${routeInfo?', about '+routeInfo:''}</h3>`:''}${U.route.map((id,i)=>{const p=P[byId.get(id)];return`<div class="st"><b class="n">${i+1}</b><button data-p="${byId.get(id)}">${esc(p[4])}<small>${esc(C[p[1]][1])}</small></button><button class="btn" data-rd="${id}">Done</button><button class="lnk" data-rx="${id}" aria-label="Remove ${esc(p[4])}">&times;</button></div>`}).join('')}`}
 b.dataset.on=tab;if(keep)b.scrollTop=y;else b.scrollTop=0;
}
const nice=(p,w)=>{const n=p[4].toLowerCase();return n===w?0:n.startsWith(w)?1:n.includes(w)?2:C[p[1]][1].toLowerCase().includes(w)?3:4};
function res(){const r=$('#mr');if(!r)return;if(!q){r.innerHTML='';return}const h=here(),w=q.toLowerCase(),sc=new Map(vis.map(p=>[p,nice(p,w)+(st(p)?.5:0)+(C[p[1]][0]==='place'?.4:0)])),tw=D.towns.map((t,i)=>[t,i]).filter(a=>a[0][0].toLowerCase().includes(w)),u=new Set(),l=vis.slice().sort((a,b)=>sc.get(a)-sc.get(b)||dist(a,...h)-dist(b,...h)).filter(p=>!u.has(sk(p))&&u.add(sk(p)));r.innerHTML=`${tw.map(([t,i])=>`<button class="li" data-tw="${i}"><span></span><span>${esc(t[0])}<small>Go to this town</small></span><small></small></button>`).join('')}<div class="row"><b>${nf(l.length)} found</b>${l.length?'<button class="lnk" data-m="fitq">Show them all</button>':''}</div>${l.slice(0,60).map(p=>listItem(p,h)).join('')}${l.length>60?'<p class="soft">Showing the best 60. All of them are on the map.</p>':''}`}
// ---- roads and routes ----
let G=null;
function graph(){if(G)return G;const id=new Map(),x=[],y=[],a=[];const nd=(u,v)=>{const k=u*100000+v;let i=id.get(k);if(i===undefined){i=x.length;id.set(k,i);x.push(u/20);y.push(v/20);a.push([])}return i};
 B.roads.forEach((g,t)=>{const c=[1.35,1.2,1,.72][t];for(const r of g){let u=0,v=0,l=-1;for(let i=0;i<r.length;i+=2){u+=r[i];v+=r[i+1];const n=nd(u,v);if(l>=0&&l!==n){const d=Math.hypot(x[n]-x[l],y[n]-y[l]);a[n].push(l,d*c);a[l].push(n,d*c)}l=n}}});
 // keep to the main connected road network
 const comp=new Int32Array(x.length).fill(-1);let best=0,bs=0,c=0;for(let s=0;s<x.length;s++)if(comp[s]<0){const q=[s];comp[s]=c;let n=0;while(q.length){const z=q.pop();n++;for(let i=0;i<a[z].length;i+=2)if(comp[a[z][i]]<0){comp[a[z][i]]=c;q.push(a[z][i])}}if(n>bs){bs=n;best=c}c++}
 return G={x,y,a,ok:i=>comp[i]===best}}
function near(px,py){const g=graph();let b=-1,d=1e9;for(let i=0;i<g.x.length;i++){const e=(g.x[i]-px)**2+(g.y[i]-py)**2;if(e<d&&g.ok(i)){d=e;b=i}}return[b,Math.sqrt(d)]}
function path(ax,ay,bx,by){const g=graph(),[s,ds]=near(ax,ay),[t,dt]=near(bx,by),straight={pts:[[ax,ay],[bx,by]],len:Math.hypot(ax-bx,ay-by),air:true};
 if(s===t)return{...straight,air:ds>4||dt>4};if(ds>8||dt>8)return straight;
 const D0=new Float64Array(g.x.length).fill(1e9),pr=new Int32Array(g.x.length).fill(-1),h=i=>Math.hypot(g.x[i]-g.x[t],g.y[i]-g.y[t])*.72,H=[[h(s),s]];D0[s]=0;
 const push=e=>{let i=H.length;H.push(e);while(i){const p=i-1>>1;if(H[p][0]<=e[0])break;H[i]=H[p];i=p}H[i]=e},pop=()=>{const r=H[0],e=H.pop();if(H.length){let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=e[0])break;H[i]=H[c];i=c}H[i]=e}return r};
 while(H.length){const[f,u]=pop();if(u===t)break;if(f>D0[u]+h(u)+1e-9)continue;const a=g.a[u];for(let i=0;i<a.length;i+=2){const n=D0[u]+a[i+1];if(n<D0[a[i]]-1e-12){D0[a[i]]=n;pr[a[i]]=u;push([n+h(a[i]),a[i]])}}}
 if(pr[t]<0)return straight;const pts=[[bx,by]];for(let u=t;u>=0;u=pr[u])pts.push([g.x[u],g.y[u]]);pts.push([ax,ay]);pts.reverse();let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return{pts,len}}
function order(l,from){const o=[];let[x,y]=from;l=l.slice();while(l.length){let b=0;l.forEach((p,i)=>{if(dist(p,x,y)<dist(l[b],x,y))b=i});const p=l.splice(b,1)[0];o.push(p);x=X(p);y=Y(p)}
 const at=i=>i<0?from:[X(o[i]),Y(o[i])],d=(i,j)=>j>=o.length?0:Math.hypot(at(i)[0]-at(j)[0],at(i)[1]-at(j)[1]);let go=true,n=0;
 while(go&&n++<40){go=false;for(let i=0;i<o.length-1;i++)for(let j=i+1;j<o.length;j++)if(d(i-1,j)+d(i,j+1)<d(i-1,i)+d(j,j+1)-1e-6){o.splice(i,j-i+1,...o.slice(i,j+1).reverse());go=true}}return o}
function drawRoute(){stops.forEach(m=>m.remove());stops=[];const l=U.route.map(i=>P[byId.get(i)]);let len=0,air=0;const f=[];let[x,y]=here();if(!U.me&&l.length){x=X(l[0]);y=Y(l[0])}
 l.forEach((p,i)=>{const r=path(x,y,X(p),Y(p));if(i||U.me){len+=r.len;if(r.air)air++;f.push(feat('LineString',r.pts.map(a=>ll(...a)),{air:!!r.air}))}x=X(p);y=Y(p);const e=document.createElement('div');e.innerHTML=`<div class="sn">${i+1}</div>`;stops.push(new ML.Marker({element:e}).setLngLat(ll(x,y)).addTo(map))});
 routeInfo=l.length?miles(len)+(air?`, with ${air} ${air===1?'leg':'legs'} off the road (dashed)`:''):null;map.getSource('route').setData(fc(f));save()}
function setRoute(l){U.route=l;drawRoute();paint()}
// ---- buttons ----
let sheet=0;
function sheetTo(n){sheet=n}
function setMode(m){mode=mode===m?'':m;meas=[];map.getSource('meas').setData(fc([]));say(mode==='me'?'Tap where you are in the game':mode==='own'?'Tap where the pin should go':mode==='meas'?'Tap points to measure between them':'');map.getCanvas().style.cursor=mode?'crosshair':'';paint()}
function say(t){const s=$('#ms');s.hidden=!t;s.innerHTML=t?`<span>${esc(t)}</span><button data-m="mx">Close</button>`:''}
function events(){
 box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.tab){tab=d.tab;if(q){q='';$('#mf').value='';paint()}body();return}
  if(d.d3)return view3(!!+d.d3),paint();
  if(d.lk){U.look=d.lk;save();recolour();return paint()}
  if(d.tw){const n=D.towns[d.tw];map.flyTo({center:ll(n[1]/10,n[2]/10),zoom:7.6,...tilt(7.6)});return}
  if(d.m==='in')return void map.zoomIn();if(d.m==='out')return void map.zoomOut();if(d.m==='north')return void map.easeTo({bearing:0});
  if(d.m==='qx'){q='';$('#mf').value='';paint();return body()}
  if(d.pre){preset(d.pre);if(d.pre==='job')showNow();return}
  if(d.mode){$('#tl').open=false;return setMode(d.mode)}
  if(d.c){U.pre='';U.show=U.show.includes(d.c)?U.show.filter(x=>x!==d.c):[...U.show,d.c];save();return paint()}
  if(d.ex){openCat=openCat===d.ex?'':d.ex;more=0;if(openCat&&!U.show.includes(openCat)){U.pre='';U.show=[...U.show,openCat];save()}return paint()}
  if(d.so){U.sort=d.so;save();return body(true)}
  if(d.only){U.pre='';U.show=[d.only];q='';save();return paint()}
  if(d.ga||d.gn){const g=C.filter(c=>c[2]===+(d.ga||d.gn)).map(c=>c[0]);U.pre='';U.show=U.show.filter(x=>!g.includes(x)).concat(d.ga?g:[]);save();return paint()}
  if(d.p){const p=P[+d.p];if(!wide())sheetTo(0),body();fly(p);return select(p)}
  if(d.rd){const p=P[byId.get(d.rd)];moveMe([X(p),Y(p)]);mark(p,1);return setRoute(U.route.filter(i=>i!==d.rd))}
  if(d.rx)return setRoute(U.route.filter(i=>i!==d.rx));
  const m=d.m,p=cur;if(!m)return;
  if(m==='more50'){more+=100;return body(true)}
  if(m==='x'){cur=null;pinAt('sel','sel');map.getSource('zone').setData(fc([]));return card()}
  if(m==='got'){moveMe([X(p),Y(p)]);mark(p,1);if(U.route.includes(p[0]))setRoute(U.route.filter(i=>i!==p[0]));return onward(p)}
  if(m==='had')mark(p,2);if(m==='un')mark(p,0);
  if(m==='more')PLAN.bump(line(p),1);if(m==='less')PLAN.bump(line(p),-1);
  if(m==='r')setRoute(U.route.includes(p[0])?U.route.filter(i=>i!==p[0]):[...U.route,p[0]]);
  if(m==='prev'||m==='nxt'){const n=many.length;select(many[(many.indexOf(p)+(m==='nxt'?1:n-1))%n],many)}
  if(m==='heat'){U.heat=!U.heat;save();paint()}
  if(m==='mx'){mode='';setMode('')}
  if(m==='now'){if(!wide())sheetTo(0),body();showNow()}
  if(m==='nowroute'){const l=nowPins();if(l.length){const h=here();setRoute([l.reduce((a,b)=>dist(a,...h)<dist(b,...h)?a:b)[0]]);if(!U.me)setMode('me');fit(U.route.map(i=>P[byId.get(i)]).concat(U.me?[[0,0,U.me[0]*10,U.me[1]*10]]:[]))}}
  if(m==='fitq')fit(vis);
  if(m==='auto'){const h=here(),sh=new Set(),l=vis.filter(p=>!st(p)&&!maybe(p)&&(q||C[p[1]][0]!=='place')).sort((a,b)=>dist(a,...h)-dist(b,...h)).filter((p,i,a)=>!i||dist(p,X(a[i-1]),Y(a[i-1]))>.05).filter(p=>!sh.has(sk(p))&&sh.add(sk(p))).slice(0,U.n||10);setRoute(order(l,h).map(p=>p[0]));fit(l)}
  if(m==='sort')setRoute(order(U.route.map(i=>P[byId.get(i)]),here()).map(p=>p[0]));if(m==='clear')setRoute([]);
  if(m==='unown'){mk['o'+p.own.t]?.remove();U.own=U.own.filter(o=>o!==p.own);save();cur=null;card()}
 });
 let t;box.addEventListener('input',e=>{if(e.target.id==='mf'){clearTimeout(t);t=setTimeout(()=>{q=e.target.value.trim();paint();if(!q)body()},140)}});
 box.addEventListener('change',e=>{const i=e.target;if(i.id==='mhide'){U.hide=i.checked;save();paint()}if(i.id==='mn'){U.n=+i.value;save()}if(i.id==='mgo'&&i.value){const n=D.towns[i.value];map.flyTo({center:ll(n[1]/10,n[2]/10),zoom:7.6})}});
 map.on('click',e=>{const[x,y]=un(e.lngLat);
  if(mode==='me'){U.me=[x,y];meMark();setMode('');return placed()}
  if(mode==='own'){const n=prompt('Name this pin');setMode('');if(n){const o={x,y,n:n.slice(0,80),t:Date.now()};U.own.push(o);ownMark(o);save()}return}
  if(mode==='meas'){meas.push([x,y]);let l=0;for(let i=1;i<meas.length;i++)l+=Math.hypot(meas[i][0]-meas[i-1][0],meas[i][1]-meas[i-1][1]);const g=meas.map(a=>ll(...a));map.getSource('meas').setData(fc([...(g.length>1?[feat('LineString',g)]:[]),...g.map(a=>feat('Point',a))]));say(meas.length>1?miles(l):'Tap the next point');return}
  const r=wide()?9:16,b=[[e.point.x-r,e.point.y-r],[e.point.x+r,e.point.y+r]],cl=U.heat?[]:map.queryRenderedFeatures(b,{layers:['cl']}),pn=U.heat?[]:map.queryRenderedFeatures(b,{layers:['pin']});
  if(pn.length){const l=[...new Set(pn.map(f=>f.properties.id))].map(i=>P[i]).sort((a,b)=>dist(a,x,y)-dist(b,x,y)),nn=nowPins(),j=nn.length<5&&l.find(p=>nn.includes(p));if(j&&dist(j,X(l[0]),Y(l[0]))<.6){l.splice(l.indexOf(j),1);l.unshift(j)}return select(l[0],l.filter(p=>dist(p,X(l[0]),Y(l[0]))<.6))}
  if(!cl.length){const am=map.queryRenderedFeatures(b,{layers:['amb','ambd']});if(am.length)return select(P[am[0].properties.id])}
  if(cl.length)return map.getSource('pins').getClusterExpansionZoom(cl[0].properties.cluster_id).then(z=>map.easeTo({center:cl[0].geometry.coordinates,zoom:Math.max(z,map.getZoom()+1)}));
  if(cur){cur=null;pinAt('sel','sel');map.getSource('zone').setData(fc([]));card()}});
 for(const l of['cl','pin']){map.on('mouseenter',l,()=>{if(!mode)map.getCanvas().style.cursor='pointer'});map.on('mouseleave',l,()=>{if(!mode)map.getCanvas().style.cursor=''})}
 map.on('contextmenu',e=>{U.me=un(e.lngLat);meMark();placed()});
 map.on('moveend',()=>{if(tab==='here'&&!box.hidden)body(true)});
 addEventListener('resize',()=>map.setPadding(pad()));map.on('rotate',()=>$('#cmp').style.rotate=-map.getBearing()+'deg');
 map.on('pitchend',()=>{if(map.getPitch()>8&&!U.d3){U.d3=true;map.setLayoutProperty('bx','visibility','visible');save();paint()}});
 const tip=new ML.Popup({closeButton:false,closeOnClick:false,offset:18,maxWidth:'280px'});
 for(const l of['pin','amb','ambd']){map.on('mousemove',l,e=>{if(mode)return;map.getCanvas().style.cursor='pointer';const p=P[e.features[0].properties.id],t=p[5].split(/;\s*|\. /)[0];tip.setLngLat(ll(X(p),Y(p))).setHTML(`${esc(p[4])}<small>${esc(t&&t.length<110&&!/\d{4}/.test(t)?t:C[p[1]][1])}</small>`).addTo(map)});map.on('mouseleave',l,()=>{tip.remove();if(!mode)map.getCanvas().style.cursor=''})}
 addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#sheet').hidden&&q&&document.activeElement.id==='mf'){q='';$('#mf').value='';paint();return body()}if(e.key==='Escape'&&$('#sheet').hidden&&(cur||mode)){if(mode)setMode('');cur=null;pinAt('sel','sel');card()}});
}
function open(h){map.resize();tab='next';body();lastNow=PLAN.now()?.id;paint();go(h)}
function go(h){const id=decodeURIComponent(h||''),g=D.go[id];
 if(!id){return showNow()}
 if(!wide())sheetTo(0),body();
 if(g){const l=g.map(i=>P[byId.get(i)]); extra=l;q='';$('#mf').value='';paint();body();fly(l[0]);select(l[0],l)}
 else if(PLAN.isPlace(id))noSpot(id)}
function noSpot(id){const a=PLAN.area(id);say(`${PLAN.name(id)} has no exact spot on the map. ${PLAN.note(id)||a}`);const t=D.towns.find(t=>a.includes(t[0]))||D.towns[0];map.flyTo({center:ll(t[1]/10,t[2]/10),zoom:7.4})}
