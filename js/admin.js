(()=>{
'use strict';
const REPO='sartgameover/OneLife-Sites', BRANCH='main';
const ADMINS=['sartgameover@gmail.com','kadashvilinazar@gmail.com'];
const $=id=>document.getElementById('adm-'+id), say=t=>$('msg').textContent=t;
let token='', all=[], current='', loggedIn=false;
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
async function open_(){
  loggedIn=true; $('login').hidden=true;$('panel').hidden=false;$('pass').value=$('token').value='';
  $('nd').value=new Date().toLocaleDateString('ru-RU');$('photo-date').value=new Date().toLocaleDateString('ru-RU');await list();
  location.hash='#home'; route();
}
async function list(){
  const t=await api(`git/trees/${BRANCH}?recursive=1`);
  all=t.tree.filter(f=>f.type==='blob').map(f=>f.path);show();
}
function show(){
  const q=$('find').value.toLowerCase();
  $('files').replaceChildren(...all.filter(p=>p.toLowerCase().includes(q)).map(p=>new Option(p,p)));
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
    // Если альбом уже существует, заменяем его текущее изображение вместо отказа.
    // Новое расширение не создаёт второй файл-копию.
    const existing=all.find(p=>p.startsWith(dir+'/')&&/^image\.[^.]+$/i.test(p.slice(dir.length+1)));
    const imagePath=existing||`${dir}/image.${ext}`;
    await put(imagePath,bytes);
    await put(`${dir}/title.txt`,utf(name));
    const date=$('photo-date').value.trim()||new Date().toLocaleDateString('ru-RU');
    await put(`${dir}/date.txt`,utf(date));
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
$('out').addEventListener('click',()=>{loggedIn=false;token='';location.hash='#home';route()});
const admin=document.getElementById('adm');
const toolbar=document.getElementById('admin-toolbar');
const route=()=>{admin.hidden=location.hash!=='#admin'; if(toolbar) toolbar.hidden=!loggedIn || location.hash==='#admin';};
if(toolbar) toolbar.querySelector('[data-open-editor]').addEventListener('click',()=>{location.hash='#admin'});
if(toolbar) toolbar.querySelector('[data-admin-exit]').addEventListener('click',()=>{loggedIn=false;token='';toolbar.hidden=true;location.hash='#home'});
addEventListener('hashchange',route);route();
})();
