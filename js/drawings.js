/* Рисунки XaeroPlus: читаются прямо из assets/map/XaeroPlusDrawing.db */
window.OLDraw=(async()=>{const out={};try{
const cdn='https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/';
await new Promise((ok,no)=>{const s=document.createElement('script');s.src=cdn+'sql-wasm.js';s.onload=ok;s.onerror=no;document.head.append(s)});
const SQL=await initSqlJs({locateFile:(f)=>cdn+f});
const r=await fetch('assets/map/XaeroPlusDrawing.db',{cache:'no-cache'});if(!r.ok)return out;
const bytes=new Uint8Array(await r.arrayBuffer());bytes[18]=bytes[19]=1;const db=new SQL.Database(bytes);
const q=(sql)=>{try{return db.exec(sql)[0]?.values||[]}catch(e){return[]}};
for(const d of ['overworld','the_nether','the_end']){const t=(k)=>`"minecraft:${d}-${k}"`;
out[d]={lines:q('select x1,z1,x2,z2,color from '+t('lines')),texts:q('select value,x,z,color,scale from '+t('texts')),marks:q('select x,z,color from '+t('highlights'))}}
db.close()}catch(e){console.warn('Рисунки не загрузились',e)}return out})();
