/* Ищет настоящие страницы модов: Modrinth (ссылка и иконка) и CurseForge (с проверкой через cfwidget) */
(()=>{const done=new WeakSet(),norm=(s)=>s.toLowerCase().replace(/\b(1\.21\.1|v\d+ api)\b/g,'').replace(/[^\p{L}\p{N}]/gu,'');
let cache={};try{cache=JSON.parse(localStorage.olMods2||'{}')}catch(e){}
let queue=Promise.resolve();const json=async(u)=>{const r=await fetch(u);return r.status===200?r.json():null};
async function find(name,a){const slug=a&&(a.href.match(/modrinth\.com\/(?:mod|datapack|resourcepack|plugin)\/([^/?#]+)/)||[])[1];let m;
if(slug)m=await json('https://api.modrinth.com/v2/project/'+slug);else{const d=await json('https://api.modrinth.com/v2/search?limit=8&query='+encodeURIComponent(name));m=d&&d.hits.find((h)=>norm(h.title)===norm(name)||norm(h.slug)===norm(name))}
const res={icon:m&&m.icon_url,mr:m&&m.slug};const tries=[m&&m.slug,name.toLowerCase().replace(/'/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')];
for(const s of new Set(tries.filter(Boolean))){const w=await json('https://api.cfwidget.com/minecraft/mc-mods/'+s).catch(()=>null);if(w&&w.title&&norm(w.title).startsWith(norm(name))){res.cf=s;break}}return res}
async function card(el){const name=el.querySelector('h3').textContent.trim(),mr=el.querySelector('a.btn--mr'),cf=el.querySelector('a.btn--cf');
let r=cache[name];if(!r){try{r=await find(name,mr);if(r.mr){cache[name]=r;try{localStorage.olMods2=JSON.stringify(cache)}catch(e){}}}catch(e){return}}
if(r.mr&&mr&&mr.href.includes('?q='))mr.href='https://modrinth.com/mod/'+r.mr;if(r.cf&&cf&&cf.href.includes('search?'))cf.href='https://www.curseforge.com/minecraft/mc-mods/'+r.cf;
if(r.icon){const b=el.querySelector('.mod-card__icon'),i=new Image();i.alt='';i.style.width=i.style.height='100%';i.onload=()=>{b.classList.remove('has-missing-img');b.replaceChildren(i)};i.src=r.icon}}
const see=new IntersectionObserver((list)=>list.forEach((e)=>{if(e.isIntersecting){see.unobserve(e.target);queue=queue.then(()=>card(e.target))}}));
const scan=()=>document.querySelectorAll('.mod-card__icon').forEach((b)=>{const c=b.parentElement.parentElement;if(!done.has(c)){done.add(c);see.observe(c)}});
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});scan()})();
