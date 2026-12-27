(()=>{const c=document.createElement('canvas');c.id='wx';document.body.append(c);const g=c.getContext('2d');
let mode='snow',P=[],water=0,store=0,mx=-999,my=-999,els=[],ground=[];const piles=new Map(),B=6;
const ui=document.createElement('div');ui.id='wxui';ui.innerHTML=[['snow','❄'],['rain','🌧'],['sakura','🌸'],['leaf','🍂'],['off','✕'],['man','⛄ 0%']].map(([m,t])=>`<button data-m="${m}">${t}</button>`).join('');document.body.append(ui);const man=ui.lastChild;
ui.onclick=(e)=>{const m=e.target.dataset.m;if(!m)return;if(m==='man'){if(store<100)return;store=0;const d=document.createElement('div');d.className='snowman';d.textContent='⛄';d.style.left=Math.random()*85+'%';d.onclick=()=>d.remove();document.body.append(d)}else{mode=m;P=[];water=0;piles.clear();ground=[]}hud()};
const hud=()=>{man.textContent=`⛄ ${Math.min(100,store|0)}%`};
const size=()=>{c.width=innerWidth;c.height=innerHeight;ground=[]};size();addEventListener('resize',size);
const scan=()=>{els=[...document.querySelectorAll('h1,h2,h3,button,.btn,.nav,.shot,[class*=card],[class*=sign]')].filter((e)=>e.offsetParent&&!ui.contains(e))};scan();setInterval(scan,1000);
const col={snow:'#fff',sakura:'#ffb7d0',leaf:'#d8842c'};
/* курсор: снег собирается, листья разлетаются */
addEventListener('pointermove',(e)=>{mx=e.clientX;my=e.clientY;
const sweep=(a,ox,oy)=>{for(let i=0;i<a.length;i++){if(!a[i]||Math.abs(ox+i*B-mx)>24||Math.abs(oy-a[i]-my)>30)continue;if(mode==='snow')store+=a[i]/6;else for(let n=0;n<2;n++)P.push({x:ox+i*B,y:oy-a[i],vx:(Math.random()-.5)*8,vy:-2-Math.random()*4,r:4,a:0,fly:60});a[i]=0}};
sweep(ground,0,c.height);for(const [el,a] of piles){const r=el.getBoundingClientRect();sweep(a,r.left,r.top)}hud()});
function add(a,i){if(i<0)return;a[i]=Math.min((a[i]||0)+(mode==='snow'?1.2:2),mode==='snow'?18:12)}
function loop(){requestAnimationFrame(loop);g.clearRect(0,0,c.width,c.height);if(mode==='off'||document.hidden)return;
if(P.length<(mode==='rain'?260:140))P.push({x:Math.random()*c.width,y:-10,vx:0,vy:mode==='rain'?12:1+Math.random(),r:mode==='snow'?2+Math.random()*2:5,a:Math.random()*6,fly:0});
const R=els.map((e)=>[e,e.getBoundingClientRect()]);g.fillStyle=col[mode]||'#9cf';
P=P.filter((p)=>{const py=p.y;p.a+=.03;if(p.fly){p.fly--;p.vy+=.15;p.vx*=.97}else if(mode!=='rain'){p.vx=Math.sin(p.a)*.8;if(mode!=='snow'&&Math.hypot(p.x-mx,p.y-my)<60){p.vx=(p.x-mx)/6;p.vy=-3;p.fly=40}}
p.x+=p.vx;p.y+=p.vy;
if(mode==='rain'){g.fillRect(p.x,p.y,1.5,12);if(p.y>c.height-water){water=Math.min(c.height*.25,water+.02);return false}return true}
if(!p.fly&&p.vy>0){for(const [e,r] of R)if(p.x>r.left&&p.x<r.right&&py<=r.top&&p.y>r.top){if(Math.random()<.6){if(!piles.has(e))piles.set(e,[]);add(piles.get(e),(p.x-r.left)/B|0);return false}}
if(p.y>c.height){add(ground,p.x/B|0);return false}}
g.beginPath();g.ellipse(p.x,p.y,p.r,mode==='snow'?p.r:p.r/2,mode==='snow'?0:p.a,0,7);g.fill();return p.y<c.height+20});
const heap=(a,ox,oy)=>a.forEach((h,i)=>{if(!h)return;g.beginPath();g.ellipse(ox+i*B+3,oy,B,h/2+1,0,Math.PI,0);g.fill()});
heap(ground,0,c.height);for(const [e,a] of piles)if(e.offsetParent){const r=e.getBoundingClientRect();heap(a,r.left,r.top)}
if(mode==='rain'){const t=performance.now()/400;g.fillStyle='#4aa3ff55';g.beginPath();g.moveTo(0,c.height);for(let i=0;i<=c.width+20;i+=20)g.lineTo(i,c.height-water-Math.sin(i/60+t)*4);g.lineTo(c.width,c.height);g.fill()}}
loop()})();
