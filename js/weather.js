/* Погода в духе Snowhush: оседает на элементах, сметается курсором, осыпается при прокрутке */
(()=>{const c=document.createElement('canvas');c.id='wx';document.body.append(c);const g=c.getContext('2d');
const B=4,rnd=(a,b)=>a+Math.random()*(b-a),COL={sakura:['#ffc1d6','#ff9fc0','#ffe0ea'],leaf:['#d8842c','#b9481f','#e0b23a','#8a5a2b']};
let mode='snow',P=[],S=new Map(),els=[],water=0,wind=0,mx=-999,my=-999,mvx=0,mvy=0,men=[],ball=null,roll=false,eat=false;
const ui=document.createElement('div');ui.id='wxui';ui.innerHTML=[['snow','❄'],['rain','🌧'],['sakura','🌸'],['leaf','🍂'],['off','✕']].map(([m,t])=>`<button data-m="${m}">${t}</button>`).join('');document.body.append(ui);
ui.onclick=(e)=>{const m=e.target.dataset.m;if(m){mode=m;P=[];S.clear();water=0;men=[];ball=null}};
const size=()=>{const d=devicePixelRatio||1;c.width=innerWidth*d;c.height=innerHeight*d;c.style.width=innerWidth+'px';c.style.height=innerHeight+'px';g.setTransform(d,0,0,d,0,0);S.clear()};size();addEventListener('resize',size);
let cache=new WeakMap();
function scan(){cache=new WeakMap();els=[...document.querySelectorAll('h1,h2,h3,.btn,.nav,header,.shot,[class*=card],[class*=sign]')].filter((e)=>e.offsetParent&&!ui.contains(e))}
scan();setInterval(scan,1000);
/* поверхность по CSS: рамка со скруглением или строка букв */
function box(e){let k=cache.get(e);if(!k){const s=getComputedStyle(e);k={boxed:s.backgroundColor!=='rgba(0, 0, 0, 0)'||s.backgroundImage!=='none'||parseFloat(s.borderTopWidth)>0,rad:s.borderTopLeftRadius,size:parseFloat(s.fontSize),hide:s.visibility==='hidden'||+s.opacity<.1};cache.set(e,k)}
let r=e.getBoundingClientRect(),lead=0,rad=0;
if(k.boxed){rad=parseFloat(k.rad)||0;if(k.rad.endsWith('%'))rad*=r.width/100;rad=Math.min(rad,r.width/2,r.height/2)}else{const t=document.createRange();t.selectNodeContents(e);const l=t.getClientRects()[0];if(l){r=l;lead=k.size*.18}}
const top=r.top+lead,hide=k.hide;return{left:r.left,right:hide?r.left-1:r.right,top,y:(x)=>{const d=Math.min(x-r.left,r.right-x);return d<rad?top+rad-Math.sqrt(Math.max(0,rad*rad-(rad-d)**2)):top}}}
const ground=()=>({left:0,right:innerWidth,top:innerHeight,y:()=>innerHeight});
function store(key,r){let s=S.get(key);const n=Math.ceil((r.right-r.left)/B)+1;if(!s||s.h.length!==n){s={h:new Float32Array(n),bits:[],top:r.top};S.set(key,s)}return s}
function spawn(x,y,o={}){const z=rnd(.35,1);P.push({x,y,z,vx:0,vy:mode==='rain'?9+z*8:.4+z*1.4,a:rnd(0,7),s:mode==='snow'?1+z*z*3.6:mode==='rain'?1:3+z*4,c:(COL[mode]||[])[rnd(0,(COL[mode]||[0]).length)|0],fly:0,...o})}
function shape(x,y,s,a,col){g.fillStyle=col;g.beginPath();if(mode==='leaf'){g.save();g.translate(x,y);g.rotate(a);g.moveTo(-s,0);g.quadraticCurveTo(0,-s*.9,s,0);g.quadraticCurveTo(0,s*.9,-s,0);g.fill();g.restore()}else{g.ellipse(x,y,s,s*.6,a,0,7);g.fill()}}
/* курсор */
addEventListener('pointermove',(e)=>{mvx=e.clientX-mx;mvy=e.clientY-my;mx=e.clientX;my=e.clientY;if(ball){if(roll){const n=men.filter((m)=>m.balls.length<3).at(-1);ball.r=Math.min([34,25,17][n?n.balls.length:0],ball.r+Math.min(40,Math.hypot(mvx,mvy))/14)}return}
const sp=Math.min(30,Math.hypot(mvx,mvy));if(sp<2||mode==='rain'||mode==='off')return;
for(const [key,s] of S){const r=key?box(key):ground();if(mx<r.left-20||mx>r.right+20||Math.abs(my-r.top)>50)continue;
for(let i=0;i<s.h.length;i++){const x=r.left+i*B;if(s.h[i]>.5&&Math.abs(x-mx)<18&&Math.abs(r.y(x)-s.h[i]/2-my)<22){if(Math.random()<.7)spawn(x,r.y(x)-s.h[i],{vx:mvx*.2+rnd(-1,1),vy:-rnd(1,3),fly:35});s.h[i]*=.25}}
s.bits=s.bits.filter((b)=>{if(Math.hypot(r.left+b.dx-mx,r.y(r.left+b.dx)-b.dy-my)>40)return true;spawn(r.left+b.dx,r.y(r.left+b.dx)-b.dy,{vx:mvx*.25+rnd(-2,2),vy:-rnd(2,5),fly:60,c:b.c,s:b.s});return false})}});
/* снеговик: тянем по снегу, клик ставит шар */
const pos=(m)=>{if(!m.el)return{x:m.dx,y:innerHeight};const r=box(m.el);return{x:r.left+m.dx,y:r.y(r.left+m.dx)}};
function near(x,y){for(const [key,s] of S){const r=key?box(key):ground(),h=s.h[(x-r.left)/B|0];if(h>1&&y<=r.y(x)+8&&y>=r.y(x)-h-16)return true}}
function place(x,y){const m=men.find((m)=>m.balls.length<3&&Math.abs(pos(m).x-x)<m.balls[0]&&y<pos(m).y);if(m)m.balls.push(Math.min(ball.r,m.balls.at(-1)*.8));else{const t=els.map((e)=>[e,box(e)]).filter(([,r])=>x>r.left&&x<r.right&&r.top>=y-10).sort((a,b)=>a[1].top-b[1].top)[0]||[null,ground()];men.push({el:t[0],dx:x-t[1].left,balls:[ball.r]})}ball=null}
addEventListener('pointerdown',(e)=>{if(mode!=='snow'||e.button||ui.contains(e.target))return;mx=e.clientX;my=e.clientY;if(ball){place(mx,my);eat=true;e.preventDefault()}else if(near(mx,my)){roll=eat=true;ball={r:7};document.body.classList.add('rolling');e.preventDefault()}},true);
addEventListener('pointerup',()=>{roll=false;document.body.classList.remove('rolling')});
addEventListener('click',(e)=>{if(eat){eat=false;e.preventDefault();e.stopPropagation()}},true);
addEventListener('dblclick',(e)=>{men=men.filter((m)=>Math.abs(pos(m).x-e.clientX)>m.balls[0]||Math.abs(pos(m).y-60-e.clientY)>70)});
const dot=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill()},line=(a,b,x,y)=>{g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke()};
function snowmen(){for(const m of men){if(m.el&&!m.el.offsetParent)continue;const p=pos(m);let y=p.y;for(const r of m.balls){dot(p.x,y-r,r,'#eef4fb');y-=r*1.7}if(m.balls.length<3)continue;const [a,b,h]=m.balls,by=p.y-a*1.7-b,hy=p.y-a*1.7-b*1.7-h;g.strokeStyle='#7a5230';g.lineWidth=3;for(const s of[-1,1]){line(p.x+s*b*.8,by,p.x+s*(b+24),by-16);line(p.x+s*(b+14),by-9,p.x+s*(b+16),by-22)}
for(const s of[-1,1]){const ex=p.x+s*h*.38,ey=hy-h*.2,an=Math.atan2(my-ey,mx-ex);dot(ex,ey,h*.24,'#fff');dot(ex+Math.cos(an)*h*.1,ey+Math.sin(an)*h*.1,h*.13,'#111')}g.fillStyle='#f08a24';g.beginPath();g.moveTo(p.x,hy);g.lineTo(p.x+h*.9,hy+h*.18);g.lineTo(p.x,hy+h*.32);g.fill()}if(ball)dot(mx,my,ball.r,'#eef4fb')}
function loop(t){requestAnimationFrame(loop);g.clearRect(0,0,innerWidth,innerHeight);if(mode==='off'||document.body.dataset.page==='map')return;
wind=Math.sin(t/5200)*.7+Math.sin(t/1700)*.35;const max=mode==='rain'?320:mode==='snow'?260:70;
if(P.length<max)for(let i=0;i<(mode==='rain'?6:1);i++)spawn(rnd(-80,innerWidth+80),-10);
const R=els.map((e)=>[e,box(e)]);R.push([null,ground()]);
for(const [key,r] of R){const s=key&&S.get(key);if(!s)continue;if(Math.abs(r.top-s.top)>40){s.h.forEach((h,i)=>{if(h>2&&Math.random()<.25)spawn(r.left+i*B,r.top,{fly:20,vy:0})});s.h.fill(0);s.bits=[]}s.top=r.top}
P=P.filter((p)=>{const py=p.y;p.a+=.02+p.z*.02;
if(p.fly){p.fly--;p.vy+=.16;p.vx*=.98}else if(mode!=='rain'){p.vx+=(wind*p.z*1.3+Math.sin(p.a)*(mode==='snow'?.4:1.2)-p.vx)*.05;if(Math.hypot(p.x-mx,p.y-my)<50){p.vx+=mvx*.03;p.vy+=mvy*.01}p.vy+=(.4+p.z*1.4-p.vy)*.04}else p.vx=wind*2;
p.x+=p.vx;p.y+=p.vy;
if(p.vy>0&&!p.drop)for(const [key,r] of R){if(p.x<r.left||p.x>r.right)continue;const y=r.y(p.x),lv=key?0:water;const s=store(key,r),i=(p.x-r.left)/B|0,h=mode==='rain'?lv:s.h[i];
if(py<=y-h+1&&p.y>=y-h){if(key&&p.z<.55&&!p.fly)continue;
if(mode==='rain'){for(let k=0;k<2;k++)P.push({x:p.x,y:y-h-1,vx:rnd(-2,2),vy:-rnd(1,3),drop:1,fly:14,z:1,s:1});if(!key)water=Math.min(innerHeight*.18,water+.015)}
else if(mode==='snow'){const lim=key?16:42;for(let d=-2;d<=2;d++){const j=i+d;if(j>=0&&j<s.h.length)s.h[j]=Math.min(lim,s.h[j]+p.s*.22*(3-Math.abs(d))/3)}}
else{s.bits.push({dx:p.x-r.left,dy:rnd(0,Math.min(10,s.bits.length/25)),a:rnd(0,7),s:p.s,c:p.c});if(s.bits.length>(key?60:400))s.bits.shift()}
return false}}
if(p.drop&&!p.fly)return false;
if(mode==='rain'){g.strokeStyle=`rgba(170,205,255,${.25+p.z*.5})`;g.lineWidth=p.z*1.5;line(p.x,p.y,p.x-p.vx*1.4,p.y-(p.drop?3:p.vy*1.4))}
else if(mode==='snow'){g.globalAlpha=.4+p.z*.6;dot(p.x,p.y,p.s,'#fff');g.globalAlpha=1}
else shape(p.x,p.y,p.s,p.a,p.c);
return p.y<innerHeight+20&&p.x>-120&&p.x<innerWidth+120});
for(const [key,r] of R){const s=S.get(key);if(!s)continue;
if(mode==='snow'){const h=s.h;for(let i=1;i<h.length;i++){const d=h[i]-h[i-1];if(Math.abs(d)>2.2){const f=(d-Math.sign(d)*2.2)*.3;h[i]-=f;h[i-1]+=f}}
g.fillStyle='#f4f8ff';g.beginPath();g.moveTo(r.left,r.y(r.left)+1);h.forEach((v,i)=>{const x=Math.min(r.right,r.left+i*B);g.lineTo(x,r.y(x)-v)});for(let i=h.length-1;i>=0;i--){const x=Math.min(r.right,r.left+i*B);g.lineTo(x,r.y(x)+(h[i]>.3?1:0))}g.fill()}
for(const b of s.bits){const x=r.left+b.dx;shape(x,r.y(x)-b.dy,b.s,b.a,b.c)}}
snowmen();
if(mode==='rain'){g.fillStyle='#4a8fe055';g.beginPath();g.moveTo(0,innerHeight);for(let x=0;x<=innerWidth+16;x+=16){const w=Math.abs(x-mx)<90&&my>innerHeight-water-60?Math.sin((x-mx)/12-t/90)*5:0;g.lineTo(x,innerHeight-water-Math.sin(x/70+t/420)*3-w)}g.lineTo(innerWidth,innerHeight);g.fill()}
mvx*=.8;mvy*=.8}
requestAnimationFrame(loop)})();
