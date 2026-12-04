/* Daxili (embedded) fayllar: docx/xlsx/pptx içindəki obyektlər. window.FAEmbed = { list(zip), addTool(zip) } */
(()=>{
const st=document.createElement('style');
st.textContent=`
#embSheet{position:fixed;inset:0;z-index:8;background:#0008;display:flex;align-items:flex-end;justify-content:center}
#embSheet .box{background:var(--bg2);width:100%;max-width:640px;max-height:75vh;overflow:auto;border-radius:18px 18px 0 0;padding:8px 0 calc(12px + env(safe-area-inset-bottom))}
#embSheet h3{margin:8px 18px 6px;font-size:18px}
#embSheet p.s{margin:0 18px 8px;color:var(--mute);font-size:13px}
#embSheet button.it{display:flex;gap:12px;align-items:center;width:100%;padding:12px 18px;min-height:56px;text-align:left;border-top:1px solid #ffffff0f}
#embSheet button.it:active{background:var(--bg3)}
#embSheet .it b{flex:1;font-weight:400;overflow-wrap:anywhere}
#embSheet .it span{font-size:12px;color:var(--mute);white-space:nowrap}
#embSheet .x{display:block;margin:10px auto 0;padding:10px 22px;border-radius:999px;background:var(--bg3);min-height:44px}`;
document.head.appendChild(st);

const MAGIC=u=>{
 const h=(i,a)=>a.every((v,j)=>u[i+j]===v);
 if(h(0,[37,80,68,70]))return'pdf';if(h(0,[80,75,3,4]))return'zip';if(h(0,[0xD0,0xCF,0x11,0xE0]))return'ole';
 if(h(0,[0x89,0x50,0x4E,0x47]))return'png';if(h(0,[0xFF,0xD8,0xFF]))return'jpg';if(h(0,[71,73,70,56]))return'gif';return'';
};
async function zipExt(u){
 try{await lib('jszip.min.js');const z=await JSZip.loadAsync(u);
  if(z.file('word/document.xml'))return'docx';if(z.file('xl/workbook.xml'))return'xlsx';if(z.file('ppt/presentation.xml'))return'pptx';
  const m=z.file('mimetype');if(m){const t=await m.async('string');if(t.includes('spreadsheet'))return'ods';if(t.includes('presentation'))return'odp';if(t.includes('text'))return'odt'}
 }catch(e){}return'zip';
}
const cstr=(u,p)=>{let e=p;while(e<u.length&&u[e])e++;return[new TextDecoder('windows-1252').decode(u.subarray(p,e)),e+1]};
/* Ole10Native: [u32 size][u16][fileName\0][srcPath\0][u32][u32 len][tmpPath\0][u32 dataLen][data] */
function ole10(u){
 const dv=new DataView(u.buffer,u.byteOffset,u.byteLength);let p=4+2;
 let name,src,tmp;[name,p]=cstr(u,p);[src,p]=cstr(u,p);p+=8;[tmp,p]=cstr(u,p);
 const n=dv.getUint32(p,true);p+=4;if(p+n>u.length)throw new Error('Ole10Native');
 const base=s=>(s||'').split(/[\\/]/).pop();
 return{name:base(name)||base(src)||base(tmp)||'obyekt',data:u.subarray(p,p+n)};
}
async function unpackOle(u,fallback){
 await lib('xlsx.full.min.js');
 const cfb=XLSX.CFB.read(u,{type:'array'});
 const get=n=>{const e=XLSX.CFB.find(cfb,n);return e&&e.content?new Uint8Array(e.content):null};
 const nat=get('\u0001Ole10Native');
 if(nat)try{const o=ole10(nat);return{name:o.name,data:o.data}}catch(e){}
 const pk=get('Package');
 if(pk){const m=MAGIC(pk);const e=m==='zip'?await zipExt(pk):m||'bin';return{name:fallback+'.'+e,data:pk}}
 const ct=get('CONTENTS');if(ct){const m=MAGIC(ct);return{name:fallback+'.'+(m==='zip'?await zipExt(ct):m||'bin'),data:ct}}
 if(get('WordDocument'))return{name:fallback+'.doc',data:u};
 if(get('Workbook')||get('Book'))return{name:fallback+'.xls',data:u};
 if(get('PowerPoint Document'))return{name:fallback+'.ppt',data:u};
 if(get('EncryptedPackage'))return{name:fallback+' (şifrəli).bin',data:u};
 return{name:fallback+'.bin',data:u};
}
async function chartData(zip){
 const set=new Set();
 for(const f of Object.values(zip.files)){
  if(f.dir||!/^(word|xl|ppt)\/charts\/_rels\/[^/]+\.rels$/.test(f.name))continue;
  try{const t=await f.async('string');for(const m of t.matchAll(/Target="([^"]+)"/g)){const tg=m[1];if(/embeddings\//.test(tg))set.add(f.name.split('/')[0]+'/embeddings/'+tg.split('embeddings/').pop())}}catch(e){}
 }
 return set;
}
async function list(zip){
 const out=[];const cd=await chartData(zip);let cn=0;
 const files=Object.values(zip.files).filter(f=>!f.dir&&(/^(word|xl|ppt)\/embeddings\//.test(f.name)||/^word\/afchunk/i.test(f.name)));
 for(const f of files){
  const base=f.name.split('/').pop(),stem=base.replace(/\.[^.]+$/,'');
  let item={path:f.name,name:base,size:f._data&&f._data.uncompressedSize||0,_u:null};
  try{
   const u=await f.async('uint8array');
   if(/\.bin$/i.test(base)||MAGIC(u)==='ole'){const r=await unpackOle(u,stem.replace(/^oleObject/,'Obyekt '));item.name=r.name;item._u=r.data}
   else item._u=u;
   item.size=item._u.length;
  }catch(e){console.warn('FAEmbed',f.name,e);continue}
  if(cd.has(f.name)){item.chart=true;item.name='Qrafik məlumatı '+(++cn)+'.'+(item.name.split('.').pop()||'xlsx')}
  item.getBlob=async()=>new Blob([item._u]);
  out.push(item);
 }
 return out.filter(i=>!i.chart).concat(out.filter(i=>i.chart));
}
function sheet(items){
 const d=document.createElement('div');d.id='embSheet';
 d.innerHTML=`<div class="box" role="dialog" aria-label="Daxili fayllar"><h3>Daxili fayllar</h3><p class="s">Sənədin içinə yerləşdirilmiş fayllar. Açmaq üçün toxun — geri düyməsi bu sənədə qaytarır.</p>
 ${items.map((it,i)=>`<button class="it" data-i="${i}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/></svg><b>${esc(it.name)}</b><span>${size(it.size)}</span></button>`).join('')}
 <button class="x">Bağla</button></div>`;
 d.onclick=e=>{if(e.target===d||e.target.classList.contains('x'))d.remove()};
 d.querySelectorAll('.it').forEach(b=>b.onclick=async()=>{const it=items[+b.dataset.i];d.remove();openFile(new File([await it.getBlob()],it.name))});
 document.body.appendChild(d);
}
const ICON='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.5l-8.5 8.5a5 5 0 0 1-7-7L14 5.5a3.3 3.3 0 0 1 4.7 4.7L10.2 18.7a1.7 1.7 0 0 1-2.4-2.4L15.5 8.6"/></svg>';
async function addTool(zip){
 try{
  const owner=cur;const items=await list(zip);if(!items.length||cur!==owner)return 0;
  if(document.getElementById('embBtn'))document.getElementById('embBtn').remove();
  const b=addTool0('embBtn','Daxili fayllar ('+items.length+')',ICON+`<i style="position:absolute;top:3px;right:1px;font:700 10px Roboto,sans-serif;font-style:normal;background:var(--acc);color:#2a0d16;border-radius:8px;padding:0 4px">${items.length}</i>`,()=>sheet(items));
  b.style.position='relative';return items.length;
 }catch(e){console.warn('FAEmbed.addTool',e);return 0}
}
const addTool0=(...a)=>window.addTool(...a);
window.FAEmbed={list,addTool,unpackOle,show:sheet};
HOOKS.back.unshift(()=>{const e=document.getElementById('embSheet');if(e){e.remove();return true}return false});
})();
