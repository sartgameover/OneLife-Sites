/* Иконки модов берутся с Modrinth: по ссылке или по названию */
(()=>{const done=new WeakSet(),norm=(s)=>s.toLowerCase().replace(/[^a-zа-я0-9]/g,'');
async function icon(card){const name=card.querySelector('h3').textContent,a=card.querySelector('a[href*="modrinth.com/"]'),slug=a&&(a.href.match(/\/(?:mod|datapack|resourcepack|plugin)\/([^/?#]+)/)||[])[1];
try{let url;if(slug)url=(await (await fetch('https://api.modrinth.com/v2/project/'+slug)).json()).icon_url;
else{const d=await (await fetch('https://api.modrinth.com/v2/search?limit=5&query='+encodeURIComponent(name))).json();url=(d.hits.find((h)=>norm(h.title)===norm(name)||norm(h.slug)===norm(name))||{}).icon_url}
if(!url)return;const box=card.querySelector('.mod-card__icon'),img=new Image();img.src=url;img.alt='';img.onload=()=>{box.classList.remove('has-missing-img');box.replaceChildren(img);img.style.width=img.style.height='100%'}}catch(e){}}
const scan=()=>document.querySelectorAll('.mod-card__icon').forEach((b)=>{const c=b.parentElement.parentElement;if(!done.has(c)){done.add(c);icon(c)}});
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});scan()})();
