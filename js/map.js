(()=>{const $=(s)=>document.querySelector(s),c=$('#mc'),g=c.getContext('2d'),info=$('#info');
let x=0,z=0,s=1,night=false,mode='',ruler=[],layers=[],base=null,W,H,init=false;
let D={},dim='overworld';
let marks=[];try{marks=JSON.parse(localStorage.olMarks||'[]')}catch(e){}
const load=(src)=>new Promise((r)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
/* world = пиксель_карты*scale + origin */
let cfg={file:'map.png',originX:0,originZ:0,blocksPerPixel:1,layers:[]};
async function start(){try{cfg={...cfg,...await (await fetch('assets/map/map.json',{cache:'no-cache'})).json()}}catch(e){}
D=await window.OLDraw;
base=await load('assets/map/'+cfg.file);
for(const l of cfg.layers){const img=await load('assets/map/layers/'+l.file);if(img)layers.push({...l,img,on:l.on!==false})}
$('#layers').innerHTML='';layers.forEach((l)=>{const b=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=l.on;i.onchange=()=>{l.on=i.checked;draw()};b.append(i,' '+l.name);$('#layers').append(b,document.createElement('br'))});list();places();$('#find').oninput=places;reset()}
const k=()=>cfg.blocksPerPixel,sx=(wx)=>(wx-x)*s+W/2,sz=(wz)=>(wz-z)*s+H/2,wx=(px)=>(px-W/2)/s+x,wz=(py)=>(py-H/2)/s+z;
function reset(){size();if(base){x=cfg.originX+base.width*k()/2;z=cfg.originZ+base.height*k()/2;s=Math.min(W/base.width,H/base.height)/k()||1}else{const d=D[dim]||{},pts=[...(d.lines||[]).flatMap((l)=>[[l[0],l[1]],[l[2],l[3]]]),...(d.texts||[]).map((t)=>[t[1],t[2]])];if(pts.length){const X=pts.map((p)=>p[0]),Z=pts.map((p)=>p[1]),q=(v,k)=>[...v].sort((m,n)=>m-n)[Math.floor((v.length-1)*k)],a=q(X,.02),b=q(X,.98),e=q(Z,.02),f=q(Z,.98);x=(a+b)/2;z=(e+f)/2;s=Math.min(W/(b-a+200),H/(f-e+200))}}draw()}
function size(){W=c.clientWidth;H=c.clientHeight;c.width=W;c.height=H}
function pic(img,px,pz,w,h){g.drawImage(img,sx(px),sz(pz),w*s,h*s)}
function draw(){if(!W)return;g.clearRect(0,0,W,H);g.imageSmoothingEnabled=false;g.fillStyle='#1b2233';g.fillRect(0,0,W,H);if(!base){let st=512;g.strokeStyle='#ffffff10';g.beginPath();for(let i=Math.floor(wx(0)/st)*st;i<wx(W);i+=st){g.moveTo(sx(i),0);g.lineTo(sx(i),H)}for(let i=Math.floor(wz(0)/st)*st;i<wz(H);i+=st){g.moveTo(0,sz(i));g.lineTo(W,sz(i))}g.stroke()}
if(base&&dim==='overworld')pic(base,cfg.originX,cfg.originZ,base.width*k(),base.height*k());else if(!D[dim]?.lines.length&&!D[dim]?.texts.length){g.fillStyle='#fff';g.fillText('Положите карту в assets/map/map.png',W/2-100,H/2)}
layers.filter((l)=>l.on&&dim==='overworld').forEach((l)=>pic(l.img,l.x,l.z,l.width||l.img.width,l.height||l.img.height));
if(night){g.fillStyle='#00103088';g.fillRect(0,0,W,H)}
if($('#grid').checked){let st=16;while(st*s<40)st*=2;g.strokeStyle='#fff3';g.beginPath();for(let i=Math.floor(wx(0)/st)*st;i<wx(W);i+=st){g.moveTo(sx(i),0);g.lineTo(sx(i),H)}for(let i=Math.floor(wz(0)/st)*st;i<wz(H);i+=st){g.moveTo(0,sz(i));g.lineTo(W,sz(i))}g.stroke()}
drawings();
marks.filter((m)=>!m.off).forEach((m)=>{g.fillStyle=m.color;g.beginPath();g.arc(sx(m.x),sz(m.z),7,0,7);g.fill();g.fillStyle='#fff';g.fillText(m.name,sx(m.x)+10,sz(m.z)+4)});
if(ruler.length){g.strokeStyle='#fd4';g.beginPath();ruler.forEach((p,i)=>g[i?'lineTo':'moveTo'](sx(p[0]),sz(p[1])));g.stroke()}
status()}
const argb=(c)=>{c>>>=0;return`rgba(${c>>>16&255},${c>>>8&255},${c&255},${Math.max(.35,(c>>>24)/255)})`};
function drawings(){const d=D[dim];if(!d)return;
if($('#dl').checked){for(const [a,b,c2] of d.marks){g.fillStyle=argb(c2);g.fillRect(sx(a*16),sz(b*16),16*s,16*s)}g.lineWidth=Math.max(1.5,Math.min(6,s*2));g.lineCap='round';for(const [a,b,c2,e,col] of d.lines){g.strokeStyle=argb(col);g.beginPath();g.moveTo(sx(a),sz(b));g.lineTo(sx(c2),sz(e));g.stroke()}g.lineWidth=1}
if($('#dt').checked){g.textAlign='center';g.shadowColor='#000';g.shadowBlur=4;const used=[];for(const [v,a,b,col,k] of d.texts){const px=sx(a),py=sz(b);if(used.some((u)=>Math.abs(u[0]-px)<70&&Math.abs(u[1]-py)<14))continue;used.push([px,py]);g.fillStyle='#fff';g.fillRect(px-2,py+4,4,4);g.font=`${Math.round(13*(k||1))}px SiteBody,sans-serif`;g.fillStyle=argb(col);g.fillText(v,sx(a),sz(b))}g.textAlign='start';g.shadowBlur=0;g.font='13px SiteBody,sans-serif'}}
function status(e){let t=`X: ${Math.round(e?wx(e.offsetX):x)}  Z: ${Math.round(e?wz(e.offsetY):z)} · ×${s.toFixed(2)}`;if(ruler.length===2)t+=` · ${Math.round(Math.hypot(ruler[1][0]-ruler[0][0],ruler[1][1]-ruler[0][1]))} бл.`;info.textContent=t}
function places(){const box=$('#places'),q=$('#find').value.toLowerCase();box.innerHTML='';for(const [v,a,b] of (D[dim]?.texts||[])){if(!v.toLowerCase().includes(q))continue;const n=document.createElement('button');n.textContent=v;n.onclick=()=>{x=a;z=b;s=Math.max(s,1.5);draw()};box.append(n)}}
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
$('#map').addEventListener('click',(e)=>{const a=e.target.dataset.a;if(a){A[a]();draw()}});$('#grid').onchange=$('#dl').onchange=$('#dt').onchange=draw;$('#dim').onchange=(e)=>{dim=e.target.value;ruler=[];places();reset()};
new ResizeObserver(async()=>{if(!c.clientWidth)return;if(!init){init=true;size();await start();const m=location.hash.match(/^#map\/(-?\d+)\/(-?\d+)/);if(m){x=+m[1];z=+m[2];s=2;draw()}}else{size();draw()}}).observe(c)})();
