(()=>{const c=document.createElement('canvas');c.id='wx';document.body.append(c);const g=c.getContext('2d');
let mode='snow',P=[],water=0,mx=-999,my=-999,els=[],ground=[];const piles=new Map(),B=6;
const ui=document.createElement('div');ui.id='wxui';ui.innerHTML=[['snow','❄'],['rain','🌧'],['sakura','🌸'],['leaf','🍂'],['off','✕']].map(([m,t])=>`<button data-m="${m}">${t}</button>`).join('');document.body.append(ui);
ui.onclick=(e)=>{const m=e.target.dataset.m;if(!m)return;mode=m;P=[];water=0;piles.clear();ground=[];men=[];ball=null;};
const size=()=>{c.width=innerWidth;c.height=innerHeight;ground=[]};size();addEventListener('resize',size);
const scan=()=>{els=[...document.querySelectorAll('h1,h2,h3,button,.btn,.nav,.shot,[class*=card],[class*=sign]')].filter((e)=>e.offsetParent&&!ui.contains(e))};scan();setInterval(scan,1000);
const col={snow:'#fff',sakura:'#ffb7d0',leaf:'#d8842c'};
/* курсор: снег собирается, листья разлетаются */
addEventListener('pointermove',(e)=>{mx=e.clientX;my=e.clientY;
const sweep=(a,ox,oy)=>{for(let i=0;i<a.length;i++){if(!a[i]||Math.abs(ox+i*B-mx)>24||Math.abs(oy-a[i]-my)>30)continue;if(mode==='snow')continue;for(let n=0;n<2;n++)P.push({x:ox+i*B,y:oy-a[i],vx:(Math.random()-.5)*8,vy:-2-Math.random()*4,r:4,a:0,fly:60});a[i]=0}};
sweep(ground,0,c.height);for(const [el,a] of piles){const r=box(el);sweep(a,r.left,r.top)}});
/* лепка снеговика: тянем по снегу -> шар, клик -> поставить */
let men=[],ball=null,roll=false,eat=false;
const MAX=[34,25,17],surf=()=>[[null,{left:0,right:c.width,top:c.height}],...els.map((e)=>[e,box(e)])];
const pos=(m)=>{if(!m.el)return{x:m.dx,y:c.height};const r=box(m.el);return{x:r.left+m.dx,y:r.y(r.left+m.dx)}};
const top=(m)=>pos(m).y-m.balls.reduce((s,r)=>s+r*1.7,0);
const near=(x,y)=>surf().some(([e,r])=>{const a=e?piles.get(e):ground;if(!a)return false;const h=a[(x-r.left)/B|0];return h&&y<=r.y(x)+6&&y>=r.y(x)-h-14});
function place(x,y){const m=men.find((m)=>m.balls.length<3&&Math.abs(pos(m).x-x)<m.balls[0]&&y<pos(m).y);
if(m){m.balls.push(Math.min(ball.r,m.balls.at(-1)*.8))}else{const s=surf().filter(([e,r])=>x>r.left&&x<r.right&&r.top>=y-10).sort((a,b)=>a[1].top-b[1].top)[0]||surf()[0];men.push({el:s[0],dx:x-s[1].left,balls:[ball.r]})}ball=null}
addEventListener('pointerdown',(e)=>{if(mode!=='snow'||e.button||ui.contains(e.target))return;
if(ball){place(e.clientX,e.clientY);eat=true;e.preventDefault()}else if(near(e.clientX,e.clientY)){roll=true;eat=true;ball={r:7,x:e.clientX,y:e.clientY};document.body.classList.add('rolling');e.preventDefault()}},true);
addEventListener('pointermove',(e)=>{if(!ball)return;if(roll){const next=men.filter((m)=>m.balls.length<3).at(-1),max=MAX[next?next.balls.length:0];ball.r=Math.min(max,ball.r+Math.hypot(e.clientX-ball.x,e.clientY-ball.y)/14)}ball.x=e.clientX;ball.y=e.clientY});
addEventListener('pointerup',()=>{roll=false;document.body.classList.remove('rolling')});
addEventListener('click',(e)=>{if(eat){eat=false;e.preventDefault();e.stopPropagation()}},true);
addEventListener('dblclick',(e)=>{men=men.filter((m)=>!(Math.abs(pos(m).x-e.clientX)<m.balls[0]&&e.clientY<pos(m).y&&e.clientY>top(m)))});
const circle=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
const line=(a,b,x,y)=>{g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke()};
function extras(){for(const m of men){if(m.el&&!m.el.offsetParent)continue;const p=pos(m);let y=p.y;m.balls.forEach((r)=>{circle(p.x,y-r,r,'#eef4fb');g.strokeStyle='#b8c8dc';g.stroke();y-=r*1.7});
if(m.balls.length<3)continue;const [a,b,h]=m.balls,my2=p.y-a*1.7-b,hy=p.y-a*1.7-b*1.7-h;g.strokeStyle='#7a5230';g.lineWidth=3;
for(const s of[-1,1]){line(p.x+s*b*.8,my2,p.x+s*(b+24),my2-16);line(p.x+s*(b+14),my2-9,p.x+s*(b+16),my2-22)}g.lineWidth=1;
for(const s of[-1,1]){const ex=p.x+s*h*.38,ey=hy-h*.2,an=Math.atan2(my-ey,mx-ex);circle(ex,ey,h*.24,'#fff');g.strokeStyle='#445';g.stroke();circle(ex+Math.cos(an)*h*.1,ey+Math.sin(an)*h*.1,h*.12,'#111')}
g.fillStyle='#f08a24';g.beginPath();g.moveTo(p.x,hy);g.lineTo(p.x+h*.9,hy+h*.18);g.lineTo(p.x,hy+h*.32);g.fill()}
if(ball){circle(ball.x,ball.y,ball.r,'#eef4fb')}
if(mode!=='snow')return;
}
/* поверхность элемента по его CSS: рамка и скругление или сами буквы */
let cache=new WeakMap();setInterval(()=>{cache=new WeakMap()},1000);
function box(e){let k=cache.get(e);if(!k){const s=getComputedStyle(e);k={boxed:s.backgroundColor!=='rgba(0, 0, 0, 0)'||s.backgroundImage!=='none'||parseFloat(s.borderTopWidth)>0,rad:s.borderTopLeftRadius,size:parseFloat(s.fontSize),hide:s.visibility==='hidden'||+s.opacity<.1};cache.set(e,k)}
let r=e.getBoundingClientRect(),lead=0,rad=0;
if(k.hide)return{left:0,right:-1,top:-99,y:()=>-99};
if(k.boxed){rad=parseFloat(k.rad)||0;if(k.rad.endsWith('%'))rad*=r.width/100;rad=Math.min(rad,r.width/2,r.height/2)}
else{const t=document.createRange();t.selectNodeContents(e);const l=t.getClientRects()[0];if(l){r=l;lead=k.size*.18}}
const top=r.top+lead;return{left:r.left,right:r.right,top,y:(x)=>{const d=Math.min(x-r.left,r.right-x);return d<rad?top+rad-Math.sqrt(Math.max(0,rad*rad-(rad-d)**2)):top}}}
function add(a,i,r){if(i<0)return;a[i]=Math.min((a[i]||0)+(mode==='snow'?r/2:2),mode==='snow'?18:12)}
function loop(){requestAnimationFrame(loop);g.clearRect(0,0,c.width,c.height);if(mode==='off'||document.hidden)return;
if(P.length<(mode==='rain'?260:140))P.push({x:Math.random()*c.width,y:-10,vx:0,vy:mode==='rain'?12:1+Math.random(),r:mode==='snow'?1.2+Math.random()**2*5:5,a:Math.random()*6,fly:0});
const R=els.map((e)=>[e,box(e)]);g.fillStyle=col[mode]||'#9cf';
P=P.filter((p)=>{const py=p.y;p.a+=.03;if(p.fly){p.fly--;p.vy+=.15;p.vx*=.97}else if(mode!=='rain'){p.vx=Math.sin(p.a)*.8;if(mode!=='snow'&&Math.hypot(p.x-mx,p.y-my)<60){p.vx=(p.x-mx)/6;p.vy=-3;p.fly=40}}
p.x+=p.vx;p.y+=p.vy;
if(mode==='rain'){g.fillRect(p.x,p.y,1.5,12);if(p.y>c.height-water){water=Math.min(c.height*.25,water+.02);return false}return true}
if(!p.fly&&p.vy>0){for(const [e,r] of R)if(p.x>r.left&&p.x<r.right&&py<=r.y(p.x)&&p.y>r.y(p.x)){if(Math.random()<.6){if(!piles.has(e))piles.set(e,[]);add(piles.get(e),(p.x-r.left)/B|0,p.r);return false}}
if(p.y>c.height){add(ground,p.x/B|0,p.r);return false}}
g.beginPath();g.ellipse(p.x,p.y,p.r,mode==='snow'?p.r:p.r/2,mode==='snow'?0:p.a,0,7);g.fill();return p.y<c.height+20});
const heap=(a,ox,oy)=>a.forEach((h,i)=>{if(!h)return;g.beginPath();g.ellipse(ox+i*B+3,typeof oy==='function'?oy(ox+i*B+3):oy,B,h/2+1,0,Math.PI,0);g.fill()});
heap(ground,0,c.height);for(const [e,a] of piles)if(e.offsetParent){const r=box(e);heap(a,r.left,r.y)}
extras();
if(mode==='rain'){const t=performance.now()/400;g.fillStyle='#4aa3ff55';g.beginPath();g.moveTo(0,c.height);for(let i=0;i<=c.width+20;i+=20)g.lineTo(i,c.height-water-Math.sin(i/60+t)*4);g.lineTo(c.width,c.height);g.fill()}}
loop()})();
