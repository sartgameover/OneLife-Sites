(()=>{
'use strict';
const REPO='sartgameover/OneLife-Sites', BRANCH='main';
const ADMINS=['sartgameover@gmail.com','kadashvilinazar@gmail.com'];
const $=id=>document.getElementById('adm-'+id), say=t=>$('msg').textContent=t;
let token='', all=[], current='';
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));
const utf=s=>new TextEncoder().encode(s), text=u=>new TextDecoder().decode(u);
const url=p=>'contents/'+p.split('/').map(encodeURIComponent).join('/');

async function api(path,method='GET',body){
  const r=await fetch(`https://api.github.com/repos/${REPO}/${path}`,{method,cache:'no-store',
    headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'},body:body&&JSON.stringify(body)});
  if(!r.ok){const e=new Error('GitHub: '+r.status+' '+((await r.json().catch(()=>({}))).message||''));e.status=r.status;throw e}
  return r.json();
}
const get=p=>api(url(p)+'?ref='+BRANCH).catch(e=>{if(e.status===404)return null;throw e});
async function put(p,bytes,sha){
  if(sha===undefined)sha=(await get(p))?.sha;
  return api(url(p),'PUT',{message:'Редактор: '+p,content:b64(bytes),sha,branch:BRANCH});
}
async function key(pass,salt){
  const k=await crypto.subtle.importKey('raw',utf(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
function who(){
  const m=$('email').value.trim().toLowerCase();
  if(!ADMINS.includes(m))throw new Error('У этой почты нет доступа');
  if(!$('pass').value)throw new Error('Введите пароль');
  return m;
}
const root=document.getElementById('adm'), bar=$('bar');
const COLORS={'--c-bg':'Фон','--c-card':'Карточки','--c-surface':'Поверхности','--c-btn':'Кнопки','--c-gold':'Кнопки при наведении','--c-amber':'Заголовки','--c-text':'Текст'};
const preview=document.head.appendChild(document.createElement('style'));
const themeCss=()=>':root{'+[...$('colors').querySelectorAll('input')].map(i=>`${i.name}:${i.value}!important`).join(';')+'}\n'+
 'body{background:var(--c-bg)!important}\n.site-header,.site-header.is-scrolled{background:var(--c-bg)!important}\n';
function colorInputs(){
  const s=getComputedStyle(document.documentElement);
  $('colors').replaceChildren(...Object.entries(COLORS).map(([v,n])=>{
    const l=document.createElement('label'),i=document.createElement('input');
    i.type='color';i.name=v;i.value=s.getPropertyValue(v).trim().slice(0,7);
    i.oninput=()=>preview.textContent=themeCss();
    l.append(n,i);return l;
  }));
}
const PAGES={home:/data\/(news|radmin|rules|socials|vote)\.txt|^index\.html|assets\/(hero|gifs)/,news:/data\/(news|courts)\.txt/,factions:/assets\/factions/,
 rules:/data\/rules\.txt/,contacts:/data\/(contacts|socials)\.txt/,map:/data\/map\.txt|assets\/map/,forum:/data\/forum\.txt/,wiki:/wiki/,gallery:/data\/gallery/,mods:/mods/};
function go(tab){
  root.hidden=false;root.classList.add('is-panel');
  const t=tab==='page'?'files':tab;
  root.querySelectorAll('section[data-tab]').forEach(s=>s.hidden=s.dataset.tab!==t);
  if(tab==='colors')colorInputs();
  if(tab==='page'){
    const view=location.hash.replace(/^#\/?/,'').split('/')[0]||'home';
    $('find').value='';show(PAGES[view]);
  }
  if(tab==='files')show();
}
function close_(){root.hidden=true}
async function open_(){
  sessionStorage.setItem('adm',token);
  $('login').hidden=true;$('panel').hidden=false;$('pass').value=$('token').value='';
  $('nd').value=new Date().toLocaleDateString('ru-RU');
  bar.hidden=false;document.body.classList.add('adm-on');close_();location.hash='';
  await list();
}
async function list(){
  const t=await api(`git/trees/${BRANCH}?recursive=1`);
  all=t.tree.filter(f=>f.type==='blob').map(f=>f.path);show();
}
function show(only){
  const q=$('find').value.toLowerCase();
  $('files').replaceChildren(...all.filter(p=>(only instanceof RegExp?only.test(p):p.toLowerCase().includes(q))).map(p=>new Option(p,p)));
}
function on(id,fn,ev='click'){
  $(id).addEventListener(ev,async()=>{
    const b=$(id);if(b.tagName==='BUTTON')b.disabled=true;say('Подождите…');
    try{say(await fn()||'')}catch(e){say(e.message)}
    b.disabled=false;
  });
}
const DONE='Сохранено. Сайт обновится через 1–3 минуты.';

on('setup',async()=>{
  const m=who();token=$('token').value.trim();
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key($('pass').value,salt),utf(token));
  const old=await get('data/admins.json');
  const db=old?JSON.parse(text(unb64(old.content))):{};
  db[m]={salt:b64(salt),iv:b64(iv),data:b64(new Uint8Array(data))};
  await put('data/admins.json',utf(JSON.stringify(db,null,2)),old?.sha);
  await open_();return 'Доступ сохранён';
});
on('enter',async()=>{
  const m=who();
  const r=await fetch('data/admins.json',{cache:'no-store'});
  const a=r.ok&&(await r.json())[m];
  if(!a)throw new Error('Для этой почты ещё нет настройки (или сайт ещё обновляется)');
  try{token=text(new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(a.iv)},await key($('pass').value,unb64(a.salt)),unb64(a.data))))}
  catch{throw new Error('Неверный пароль')}
  await open_();
});
on('addNews',async()=>{
  const title=$('nt').value.trim(),body=$('nx').value.trim();
  if(!title||!body)throw new Error('Заполните заголовок и текст');
  const f=await get('data/news.txt'),lines=text(unb64(f.content)).split('\n');
  let i=lines.findIndex(l=>l.trim()&&!l.startsWith('#'));if(i<0)i=lines.length;
  lines.splice(i,0,`${$('nd').value} | ${title}`,body.replace(/^---$/gm,'—'),'---');
  await put('data/news.txt',utf(lines.join('\n')),f.sha);
  $('nt').value=$('nx').value='';return DONE;
});
on('upload',async()=>{
  const file=$('photo').files[0],kind=$('kind').value,name=$('name').value.trim();
  if(!file||!name)throw new Error('Выберите фото и напишите название или путь');
  if(kind!=='path'&&/[\\/:*?"<>|#]/.test(name))throw new Error('В названии есть запрещённые символы');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const ext=(file.name.split('.').pop()||'png').toLowerCase();
  if(kind==='path')await put(name,bytes);
  else if(kind==='gallery'){
    const dir=`data/gallery/${name}`;
    if(all.some(p=>p.startsWith(dir+'/')))throw new Error('Такое название уже есть');
    await put(`${dir}/image.${ext}`,bytes);
    await put(`${dir}/title.txt`,utf(name));
    await put(`${dir}/date.txt`,utf(new Date().toLocaleDateString('ru-RU')));
  }else{
    const dir=`assets/factions/${name}`;
    if(kind==='banner'){
      if(!all.includes(dir+'/title.txt'))throw new Error('Нет такой фракции');
      let n=2;while(all.some(p=>p.startsWith(`${dir}/banner${n}.`)))n++;
      await put(`${dir}/banner${n}.${ext}`,bytes);
    }else{
      await put(`${dir}/image.png`,bytes);
      if(!all.includes(dir+'/title.txt'))await put(`${dir}/title.txt`,utf(name));
    }
  }
  $('photo').value='';await list();return DONE;
});
on('files',async()=>{
  current=$('files').value;
  const editable=/\.(txt|md|json|html|css|js|svg|yml)$/i.test(current)&&current!=='data/admins.json';
  $('text').hidden=$('save').hidden=true;
  if(!editable)return 'Выбран: '+current;
  const f=await get(current);
  if(f.encoding!=='base64')return 'Файл слишком большой для редактора';
  $('text').value=text(unb64(f.content));$('text').dataset.sha=f.sha;
  $('text').hidden=$('save').hidden=false;return 'Открыт: '+current;
},'change');
on('save',async()=>{
  const r=await put(current,utf($('text').value),$('text').dataset.sha);
  $('text').dataset.sha=r.content.sha;return DONE;
});
on('del',async()=>{
  const p=$('files').value;if(!p)throw new Error('Сначала выберите файл');
  if($('del').dataset.ask!==p){$('del').dataset.ask=p;return 'Нажмите «Удалить» ещё раз: '+p}
  await api(url(p),'DELETE',{message:'Редактор: удалён '+p,sha:(await get(p)).sha,branch:BRANCH});
  $('text').hidden=$('save').hidden=true;await list();return DONE;
});
$('find').addEventListener('input',show);
on('saveColors',async()=>{await put('css/theme.css',utf(themeCss()));return DONE});
on('resetColors',async()=>{await put('css/theme.css',utf('/* Цвета из редактора */\n'));preview.textContent='';return 'Стандартные цвета вернутся через 1–3 минуты, обновите страницу.'});
$('out').addEventListener('click',()=>{sessionStorage.removeItem('adm');location.hash='';location.reload()});
bar.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{say('');go(b.dataset.go)}));
$('close').addEventListener('click',e=>{e.preventDefault();if(token){close_()}else location.hash=''});
addEventListener('hashchange',()=>{if(!token)root.hidden=location.hash!=='#admin';else if(location.hash==='#admin')go('files')});
const saved=sessionStorage.getItem('adm');
if(saved){token=saved;const h=location.hash;open_().then(()=>location.hash=h).catch(e=>say(e.message))}
else root.hidden=location.hash!=='#admin';
})();
