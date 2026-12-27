(()=>{const $=(s)=>document.querySelector(s),c=$('#mc'),g=c.getContext('2d'),info=$('#info');
let x=0,z=0,s=1,night=false,mode='',ruler=[],layers=[],base=null,W,H,init=false;
let marks=[];try{marks=JSON.parse(localStorage.olMarks||'[]')}catch(e){}
const load=(src)=>new Promise((r)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
/* world = пиксель_карты*scale + origin */
let cfg={file:'map.png',originX:0,originZ:0,blocksPerPixel:1,layers:[]};
async function start(){try{cfg={...cfg,...await (await fetch('assets/map/map.json',{cache:'no-cache'})).json()}}catch(e){}
base=await load('assets/map/'+cfg.file);
for(const l of cfg.layers){const img=await load('assets/map/layers/'+l.file);if(img)layers.push({...l,img,on:l.on!==false})}
$('#layers').innerHTML='';layers.forEach((l)=>{const b=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=l.on;i.onchange=()=>{l.on=i.checked;draw()};b.append(i,' '+l.name);$('#layers').append(b,document.createElement('br'))});list();reset()}
const k=()=>cfg.blocksPerPixel,sx=(wx)=>(wx-x)*s+W/2,sz=(wz)=>(wz-z)*s+H/2,wx=(px)=>(px-W/2)/s+x,wz=(py)=>(py-H/2)/s+z;
function reset(){size();if(base){x=cfg.originX+base.width*k()/2;z=cfg.originZ+base.height*k()/2;s=Math.min(W/base.width,H/base.height)/k()||1}draw()}
function size(){W=c.clientWidth;H=c.clientHeight;c.width=W;c.height=H}
function pic(img,px,pz,w,h){g.drawImage(img,sx(px),sz(pz),w*s,h*s)}
function draw(){if(!W)return;g.clearRect(0,0,W,H);g.imageSmoothingEnabled=false;
if(base)pic(base,cfg.originX,cfg.originZ,base.width*k(),base.height*k());else{g.fillStyle='#fff';g.fillText('Положите карту в assets/map/map.png',W/2-100,H/2)}
layers.filter((l)=>l.on).forEach((l)=>pic(l.img,l.x,l.z,l.width||l.img.width,l.height||l.img.height));
if(night){g.fillStyle='#00103088';g.fillRect(0,0,W,H)}
if($('#grid').checked){let st=16;while(st*s<40)st*=2;g.strokeStyle='#fff3';g.beginPath();for(let i=Math.floor(wx(0)/st)*st;i<wx(W);i+=st){g.moveTo(sx(i),0);g.lineTo(sx(i),H)}for(let i=Math.floor(wz(0)/st)*st;i<wz(H);i+=st){g.moveTo(0,sz(i));g.lineTo(W,sz(i))}g.stroke()}
marks.filter((m)=>!m.off).forEach((m)=>{g.fillStyle=m.color;g.beginPath();g.arc(sx(m.x),sz(m.z),7,0,7);g.fill();g.fillStyle='#fff';g.fillText(m.name,sx(m.x)+10,sz(m.z)+4)});
if(ruler.length){g.strokeStyle='#fd4';g.beginPath();ruler.forEach((p,i)=>g[i?'lineTo':'moveTo'](sx(p[0]),sz(p[1])));g.stroke()}
status()}
function status(e){let t=`X: ${Math.round(e?wx(e.offsetX):x)}  Z: ${Math.round(e?wz(e.offsetY):z)} · ×${s.toFixed(2)}`;if(ruler.length===2)t+=` · ${Math.round(Math.hypot(ruler[1][0]-ruler[0][0],ruler[1][1]-ruler[0][1]))} бл.`;info.textContent=t}
function list(){const box=$('#marks');box.innerHTML='';marks.forEach((m,i)=>{const d=document.createElement('div');[[m.name,()=>{x=m.x;z=m.z}],[m.off?'🚫':'👁',()=>{m.off=!m.off}],['✎',()=>{m.name=prompt('Название',m.name)||m.name}],['✕',()=>marks.splice(i,1)]].forEach(([t,f])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{f();try{localStorage.olMarks=JSON.stringify(marks)}catch(e){}list();draw()};d.append(b)});box.append(d)})}
function zoom(f,px=W/2,py=H/2){const a=wx(px),b=wz(py);s=Math.min(32,Math.max(.02,s*f));x=a-(px-W/2)/s;z=b-(py-H/2)/s;draw()}
const P=new Map();let moved=0;
c.onpointerdown=(e)=>{c.setPointerCapture(e.pointerId);P.set(e.pointerId,e);moved=0};
c.onpointermove=(e)=>{const o=P.get(e.pointerId);if(!o)return status(e);const dx=e.clientX-o.clientX,dy=e.clientY-o.clientY;moved+=Math.abs(dx)+Math.abs(dy);
if(P.size===2){const q=[...P.values()].find((p)=>p.pointerId!==e.pointerId);zoom(Math.hypot(e.clientX-q.clientX,e.clientY-q.clientY)/Math.hypot(o.clientX-q.clientX,o.clientY-q.clientY)||1)}else{x-=dx/s;z-=dy/s;draw()}P.set(e.pointerId,e)};
c.onpointerup=c.onpointercancel=(e)=>{P.delete(e.pointerId);if(moved>5||!mode)return;const p=[wx(e.offsetX),wz(e.offsetY)];
if(mode==='ruler'){if(ruler.length>1)ruler=[];ruler.push(p)}else{const name=prompt('Название метки (город, дом, ферма…)');if(name)marks.push({name,x:p[0],z:p[1],color:prompt('Цвет','#ff5544')||'#ff5544'});mode='';try{localStorage.olMarks=JSON.stringify(marks)}catch(e){}list()}draw()};
c.onwheel=(e)=>{e.preventDefault();zoom(e.deltaY<0?1.2:1/1.2,e.offsetX,e.offsetY)};
const A={menu:()=>{$('.side').hidden=!$('.side').hidden},full:()=>document.fullscreenElement?document.exitFullscreen():$('#map').requestFullscreen(),reset,night:()=>{night=!night},in:()=>zoom(1.4),out:()=>zoom(1/1.4),
go:()=>{const a=parseFloat($('#sx').value),b=parseFloat($('#sz').value);if(isFinite(a)&&isFinite(b)){x=a;z=b;s=Math.max(s,2)}},clear:()=>{$('#sx').value=$('#sz').value='';ruler=[]},
link:()=>navigator.clipboard.writeText(location.href.split('#')[0]+`#map/${Math.round(x)}/${Math.round(z)}`),ruler:()=>{mode='ruler';ruler=[]},mark:()=>{mode='mark'}};
$('#map').addEventListener('click',(e)=>{const a=e.target.dataset.a;if(a){A[a]();draw()}});$('#grid').onchange=draw;
new ResizeObserver(async()=>{if(!c.clientWidth)return;if(!init){init=true;size();await start();const m=location.hash.match(/^#map\/(-?\d+)\/(-?\d+)/);if(m){x=+m[1];z=+m[2];s=2;draw()}}else{size();draw()}}).observe(c)})();
