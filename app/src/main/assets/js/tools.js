/* Nüvə alətləri: Göndər, Çevir, Son fayllar, Çap/PDF, Səsli oxuma, Gecə rejimi, Android fayl seçici.
   window.FATools = { pickFiles(multi, accept) → File[], openInfo(info), sheet(title, items), convert() } */
(function(){
const A=()=>window.Android&&typeof Android.pickFile==='function';
const T=t=>FASave.toast(t);
const CSS=`
.fsheet{position:fixed;inset:0;z-index:45;background:#0009;display:flex;align-items:flex-end;justify-content:center}
.fsheet .box{background:var(--bg2);width:100%;max-width:640px;max-height:82vh;overflow:auto;border-radius:18px 18px 0 0;padding:8px 0 calc(12px + env(safe-area-inset-bottom))}
.fsheet h3{margin:10px 18px 6px;font-size:18px}
.fsheet p.s{margin:0 18px 8px;color:var(--mute);font-size:13px}
.fsheet .it{display:flex;gap:14px;align-items:center;width:100%;padding:12px 18px;min-height:54px;text-align:left;font-size:16px}
.fsheet .it:active{background:var(--bg3)}
.fsheet .it small{display:block;color:var(--mute);font-size:12px}
.fsheet .it i{font-style:normal;width:26px;text-align:center;font-size:20px;flex:none}
.fsheet .it.on::after{content:'✓';margin-left:auto;color:var(--acc);font-weight:700}
#home .sec{margin-top:26px}
#home .sec h2{font-size:15px;font-weight:600;color:var(--mute);margin:0 0 10px}
.rec{background:var(--bg2);border-radius:14px;overflow:hidden}
.rec .r{display:flex;align-items:center;gap:12px;padding:10px 6px 10px 12px;min-height:60px;border-bottom:1px solid #ffffff0d}
.rec .r:last-child{border:0}
.rec .r .ic{flex:none;width:38px;height:38px;border-radius:9px;display:grid;place-items:center;font-weight:800;font-size:11px;color:#fff}
.rec .r .nm{flex:1;overflow:hidden;text-align:left}
.rec .r .nm b{display:block;font-weight:400;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rec .r .nm span{font-size:12px;color:var(--mute)}
.rec .r button.st{width:40px;height:44px;font-size:20px;color:var(--mute)}
.rec .r button.st.on{color:#ffcc00}
.tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.tgrid button{background:var(--bg2);border-radius:14px;padding:14px;text-align:left;display:flex;gap:12px;align-items:center;min-height:64px}
.tgrid button i{font-style:normal;font-size:22px;flex:none}
.tgrid button b{font-weight:600;font-size:15px;display:block}.tgrid button span{font-size:12px;color:var(--mute)}
#ttsBar{position:fixed;left:8px;right:8px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:30;background:var(--bg3);border-radius:16px;padding:8px;display:flex;gap:6px;align-items:center;box-shadow:0 10px 30px #000a;flex-wrap:wrap}
#ttsBar select{background:var(--bg2);color:var(--ink);border:0;border-radius:10px;height:40px;padding:0 8px;font-size:15px}
#ttsBar .tx{flex:1;min-width:120px;font-size:13px;color:var(--mute);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tts-cur{background:#ffe06655!important;outline:2px solid #ffcc00;border-radius:3px}
body.night .page,body.night .dwrap section.docx,body.night .pdfp canvas,body.night .pslide,body.night .slide,body.night pre.txt,body.night .sheet,body.night iframe.html{filter:invert(1) hue-rotate(180deg) brightness(.92)}
body.night .page img,body.night .dwrap section.docx img,body.night .pslide img,body.night .pslide video,body.night .sheet img{filter:brightness(1.087) hue-rotate(-180deg) invert(1)}
@media print{
 #home,.bar,#sbar,#load,#ttsBar,.fsheet,#fatoast,.snum,.pnum,.tabs{display:none!important}
 body{background:#fff!important;color:#000}#view{display:block!important}#content{padding:0!important;overflow:visible!important}
 .page,.dwrap section.docx,.pdfp,.pslide,.slide{box-shadow:none!important;margin:0 auto!important;break-after:page;page-break-after:always}
 .dwrap{zoom:1!important}body.night *{filter:none!important}
}`;
const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
const ICON=(p)=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I_SEND=ICON('<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>');
const I_MORE=ICON('<circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/>');

/* ---------- ümumi alt pəncərə ---------- */
function sheet(title,items,sub){return new Promise(res=>{
 const d=document.createElement('div');d.className='fsheet';
 d.innerHTML=`<div class="box" role="dialog"><h3>${esc(title)}</h3>${sub?`<p class="s">${esc(sub)}</p>`:''}${items.map((it,i)=>`<button class="it${it.on?' on':''}" data-i="${i}"><i>${it.i||''}</i><span>${esc(it.t)}${it.s?`<small>${esc(it.s)}</small>`:''}</span></button>`).join('')}</div>`;
 const done=v=>{d.remove();const k=HOOKS.back.indexOf(bk);if(k>=0)HOOKS.back.splice(k,1);res(v)};
 const bk=()=>{done(null);return true};HOOKS.back.unshift(bk);
 d.onclick=e=>{const b=e.target.closest('.it');if(b){const it=items[+b.dataset.i];done(it);if(it.fn)it.fn()}else if(e.target===d)done(null)};
 document.body.appendChild(d);
})}

/* ---------- fayl seçmə ---------- */
let pickRes=null;
window.__faPicked=list=>{const r=pickRes;pickRes=null;if(r)r(list||[])};
async function fromInfo(info){
 const r=await fetch('/__file?id='+encodeURIComponent(info.id)+'&t='+Date.now());if(!r.ok)throw new Error('Fayla giriş yoxdur');
 const b=await r.blob();const f=new File([b],info.name||'fayl',{type:info.mime||b.type||''});f._fa=info;return f;
}
async function pickFiles(multi,accept){
 if(A()){
  const list=await new Promise(res=>{pickRes=res;Android.pickFile(!!multi,accept||'')});
  if(!list.length)return[];busy(true,'Oxunur…');
  try{const out=[];for(const i of list){out.push(await fromInfo(i));addRecent(i)}return out}finally{busy(false)}
 }
 return new Promise(res=>{const i=document.createElement('input');i.type='file';i.multiple=!!multi;if(accept)i.accept=accept;
  i.onchange=()=>res([...i.files]);i.addEventListener('cancel',()=>res([]));i.click()});
}
async function openInfo(info){
 busy(true,'Fayl oxunur…');
 try{const f=await fromInfo(info);hist=[];if(Android.setCurrent)Android.setCurrent(info.id);FASave._setOrig(f,info.writable);addRecent(info);openFile(f)}
 catch(e){busy(false);T(e.message||'Açılmadı')}
}
$('#pickBtn').onclick=async()=>{
 if(!A())return $('#fileIn').click();
 const list=await new Promise(res=>{pickRes=res;Android.pickFile(false,'')});if(list[0])openInfo(list[0]);
};
/* "Bununla aç" / "Paylaş → Fayl Açıcı" (bir və ya bir neçə fayl) */
window.onExternal=async function(){
 if(!window.Android)return;let p=null;try{p=JSON.parse(Android.pending()||'null')}catch(e){}
 if(!p)return;
 let list=[];try{list=Android.pendingList?JSON.parse(Android.pendingList()||'[]'):[]}catch(e){}
 if(list.length>1){
  const it=await sheet(list.length+' fayl gəldi',list.map(i=>({i:'📄',t:i.name,s:size(i.size>0?i.size:0),info:i})),'Açmaq istədiyini seç');
  if(it)openInfo(it.info);return;
 }
 if(list[0])return openInfo(list[0]);
 busy(true,'Fayl oxunur…');
 try{const r=await fetch('/__file?t='+Date.now());if(!r.ok)throw new Error('Fayla giriş yoxdur');const b=await r.blob();hist=[];
  const f=new File([b],p.name||'fayl',{type:p.mime||''});if(p.id)f._fa={id:p.id,name:p.name,mime:p.mime,writable:p.writable};FASave._setOrig(f,p.writable);openFile(f)}
 catch(e){busy(false);$('#home').classList.add('hide');$('#view').classList.remove('hide');fail(e)}
};

/* ---------- son fayllar ---------- */
const RK='fa.recent';
const getR=()=>{try{return JSON.parse(localStorage.getItem(RK)||'[]')}catch(e){return[]}};
const setR=l=>{try{localStorage.setItem(RK,JSON.stringify(l.slice(0,40)))}catch(e){}renderHome()};
function addRecent(info){if(!info||!info.uri)return;const l=getR().filter(r=>r.uri!==info.uri);const old=getR().find(r=>r.uri===info.uri);
 l.unshift({uri:info.uri,name:info.name,mime:info.mime,size:info.size,t:Date.now(),fav:old?old.fav:false});setR(l)}
const KC={docx:['W','#2b579a'],doc:['W','#2b579a'],odt:['W','#2b579a'],rtf:['W','#2b579a'],xlsx:['X','#217346'],xls:['X','#217346'],csv:['X','#217346'],ods:['X','#217346'],
 pptx:['P','#c43e1c'],ppt:['P','#c43e1c'],pdf:['PDF','#d93025'],zip:['ZIP','#a06b1f'],txt:['TXT','#555']};
function icOf(n){const e=ext(n);if(KC[e])return KC[e];const k=kindByExt(e);return k==='img'?['IMG','#8f7aa8']:k==='vid'?['▶','#6b4ea0']:k==='aud'?['♪','#6b4ea0']:[(e||'?').slice(0,4).toUpperCase(),'#555']}
function ago(t){const d=(Date.now()-t)/1000;return d<60?'indicə':d<3600?Math.floor(d/60)+' dəq əvvəl':d<86400?Math.floor(d/3600)+' saat əvvəl':new Date(t).toLocaleDateString('az')}
async function openRecent(r,andShare){
 const s=Android.openUri(r.uri);if(!s){T('Bu fayla giriş itib (silinib və ya köçürülüb)');setR(getR().filter(x=>x.uri!==r.uri));return}
 const info=JSON.parse(s);if(andShare)return Android.shareFiles(info.id);openInfo(info);
}
function renderHome(){
 const home=$('#home');let box=$('#homeX');
 if(!box){box=document.createElement('div');box.id='homeX';home.insertBefore(box,$('#fmts'))}
 const l=A()?getR():[];const favs=l.filter(r=>r.fav),rest=l.filter(r=>!r.fav).slice(0,12);
 const row=r=>{const [t,c]=icOf(r.name);return`<div class="r" data-u="${esc(r.uri)}"><span class="ic" style="background:${c}">${esc(t)}</span><button class="nm" data-a="open"><b>${esc(r.name)}</b><span>${r.size>0?size(r.size)+' · ':''}${ago(r.t)}</span></button><button class="st${r.fav?' on':''}" data-a="fav" aria-label="Sevimli">${r.fav?'★':'☆'}</button><button class="st" data-a="more" aria-label="Daha çox">⋯</button></div>`};
 box.innerHTML=`<div class="sec"><h2>Alətlər</h2><div class="tgrid">
  <button data-t="conv"><i>🔄</i><div><b>Çevir</b><span>PDF↔JPG, Word→PDF…</span></div></button>
  <button data-t="merge"><i>📑</i><div><b>PDF birləşdir</b><span>bir neçə PDF → bir</span></div></button>
  <button data-t="img2pdf"><i>🖼️</i><div><b>Şəkillərdən PDF</b><span>JPG, PNG → PDF</span></div></button>
  <button data-t="zip"><i>🗜️</i><div><b>ZIP yarat</b><span>faylları arxivlə</span></div></button>
  <button data-t="send"><i>📤</i><div><b>Fayl göndər</b><span>WhatsApp, Telegram…</span></div></button>
 </div></div>
 ${favs.length?`<div class="sec"><h2>Sevimlilər</h2><div class="rec">${favs.map(row).join('')}</div></div>`:''}
 ${rest.length?`<div class="sec"><h2>Son fayllar</h2><div class="rec">${rest.map(row).join('')}</div></div>`:''}`;
 box.onclick=async e=>{
  const tb=e.target.closest('[data-t]');
  if(tb){const t=tb.dataset.t;
   if(t==='conv'){const f=await pickFiles(false);if(f[0]){hist=[];await openFile(f[0]);convert()}}
   else if(t==='send'){const f=await pickFiles(true);if(!f.length)return;
    if(A()&&f.every(x=>x._fa))Android.shareFiles(f.map(x=>x._fa.id).join(','));else if(f.length===1)FASave.share(f[0],f[0].name);else zipFiles(f,true)}
   else if(t==='zip'){const f=await pickFiles(true);if(f.length)zipFiles(f,false)}
   else if(window.FAPdfTools)FAPdfTools[t==='merge'?'merge':'imagesToPdf']();
   return}
  const b=e.target.closest('[data-a]');if(!b)return;const u=b.closest('.r').dataset.u,r=getR().find(x=>x.uri===u);if(!r)return;
  if(b.dataset.a==='open')openRecent(r);
  else if(b.dataset.a==='fav'){const l=getR();l.find(x=>x.uri===u).fav=!r.fav;setR(l)}
  else{const it=await sheet(r.name,[{i:'📂',t:'Aç',k:'o'},{i:'📤',t:'Göndər',k:'s'},{i:r.fav?'☆':'★',t:r.fav?'Sevimlilərdən çıxar':'Sevimlilərə əlavə et',k:'f'},{i:'🗑',t:'Siyahıdan sil',k:'d'}]);
   if(!it)return;if(it.k==='o')openRecent(r);else if(it.k==='s')openRecent(r,true);
   else if(it.k==='f'){const l=getR();l.find(x=>x.uri===u).fav=!r.fav;setR(l)}
   else{setR(getR().filter(x=>x.uri!==u));if(Android.releaseUri)Android.releaseUri(u)}}
 };
}
async function zipFiles(files,share){
 busy(true,'Arxivlənir…');
 try{await lib('jszip.min.js');const z=new JSZip(),seen={};
  for(const f of files){let n=f.name||'fayl';if(seen[n]){const m=/^(.*?)(\.[^.]*)?$/.exec(n);n=m[1]+' ('+(++seen[n])+')'+(m[2]||'')}else seen[n]=1;z.file(n,f)}
  const blob=await z.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:6}},m=>busy(true,'Arxivlənir… '+Math.round(m.percent)+'%'));
  busy(false);const name='arxiv_'+new Date().toISOString().slice(0,10)+'.zip';
  share?FASave.share(blob,name):FASave.saveAs(blob,name);
 }catch(e){busy(false);T('Xəta: '+e.message)}
}

/* ---------- alət paneli: Göndər + ⋯ ---------- */
let curKind='';
HOOKS.open.push((file,kind)=>{
 curKind=kind;if(kind==='error')return;
 if(A()&&file._fa&&Android.setCurrent)Android.setCurrent(file._fa.id);
 const send=addTool('faSend','Göndər',I_SEND,()=>sendCur());
 const more=addTool('faMore','Daha çox',I_MORE,()=>moreMenu());
 const t=$('#tools');t.prepend(more);t.prepend(send);
});
function sendCur(){if(!cur)return;if(A()&&cur._fa&&Android.shareFiles(cur._fa.id))return;FASave.share(cur,cur.name)}
const night=()=>document.body.classList.contains('night');
try{if(localStorage.getItem('fa.night')==='1')document.body.classList.add('night')}catch(e){}
let keepOn=false;
async function moreMenu(){
 const it=[{i:'🔄',t:'Çevir',s:'başqa formata çevir',fn:convert},{i:'📤',t:'Göndər',fn:sendCur},{i:'🖨',t:'Çap et / PDF kimi saxla',fn:printCur}];
 if(['docx','doc','odf','rtf','txt','pdf','pptx','html','sheet'].includes(curKind))it.push({i:'🔊',t:'Səsli oxu',s:'telefon mətni oxuyur',fn:readAloud});
 if(A()&&cur&&cur._fa&&Android.openWith)it.push({i:'↗',t:'Başqa tətbiqdə aç',fn:()=>Android.openWith(cur._fa.id)});
 it.push({i:'🌙',t:'Gecə rejimi',on:night(),fn:()=>{document.body.classList.toggle('night');try{localStorage.setItem('fa.night',night()?'1':'0')}catch(e){}}});
 if(window.Android&&Android.keepScreenOn)it.push({i:'☀',t:'Ekranı açıq saxla',on:keepOn,fn:()=>{keepOn=!keepOn;Android.keepScreenOn(keepOn)}});
 it.push({i:'ℹ',t:'Fayl haqqında',fn:fileInfo});
 sheet(cur?cur.name:'',it);
}
function fileInfo(){if(!cur)return;sheet('Fayl haqqında',[{i:'📄',t:cur.name},{i:'⚖',t:size(cur.size)},{i:'🏷',t:cur.type||ext(cur.name).toUpperCase()||'?'},{i:'🕒',t:cur.lastModified?new Date(cur.lastModified).toLocaleString('az'):'—'}])}

/* ---------- çap ---------- */
async function printCur(){
 if(!cur)return;
 if(curKind==='pdf'&&window.Android){if(cur._fa&&Android.printFile&&Android.printFile(cur._fa.id))return;if(await FASave.print(cur,cur.name))return}
 if(curKind==="pdf"&&pdfState){busy(true,'Səhifələr hazırlanır…');for(const d of C.querySelectorAll('.pdfp')){d.scrollIntoView();await new Promise(r=>setTimeout(r,120))}busy(false)}
 if(window.Android&&Android.printPage)Android.printPage(cur.name.replace(/\.[^.]+$/,''));else try{window.print()}catch(e){T('Çap bu mühitdə mümkün deyil')}
}

/* ---------- səsli oxuma ---------- */
const TTS={chunks:[],i:0,on:false,lang:'',rate:1,els:[]};
window.__faTts=(ev,id)=>{
 if(ev==='ready')fillLangs();
 else if(ev==='done'&&TTS.on&&id==='c'+TTS.i){TTS.i++;speakNext()}
 else if(ev==='error'&&TTS.on){T('Səsli oxuma xətası');stopTts()}
};
function fillLangs(){const sel=$('#ttsLang');if(!sel)return;let langs=[];
 if(window.Android&&Android.ttsVoices){try{langs=JSON.parse(Android.ttsVoices()).langs}catch(e){}}
 else if(window.speechSynthesis){langs=[...new Set(speechSynthesis.getVoices().map(v=>v.lang.slice(0,2)))]}
 if(!langs.length)langs=['az','tr','ru','en'];
 const N={az:'Azərbaycan',tr:'Türk',ru:'Rus',en:'İngilis',de:'Alman',fr:'Fransız',ar:'Ərəb',fa:'Fars',uk:'Ukrayna',es:'İspan'};
 const pref=TTS.lang||['az','tr','ru','en'].find(l=>langs.includes(l))||langs[0];TTS.lang=pref;
 sel.innerHTML=langs.map(l=>`<option value="${l}" ${l===pref?'selected':''}>${N[l]||l}</option>`).join('');
}
async function collectText(){
 const out=[];
 if(pdfState&&pdfState.doc){busy(true,'Mətn çıxarılır…');for(let i=1;i<=pdfState.n;i++){const p=await pdfState.doc.getPage(i);const t=(await p.getTextContent()).items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('');t.split(/\n\s*\n/).forEach(s=>s.trim()&&out.push({t:s.trim(),el:C.querySelector(`.pdfp[data-p="${i}"]`)}))}busy(false);return out}
 const blocks=C.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,td,pre,.sh');
 if(blocks.length)for(const b of blocks){if(b.closest('td')&&b.tagName!=='TD')continue;if(b.closest('header,footer,.fa-hf'))continue;const t=b.innerText.trim();if(t)out.push({t,el:b})}
 else{const t=C.innerText.trim();t.split(/\n\s*\n/).forEach(s=>s.trim()&&out.push({t:s.trim(),el:null}))}
 return out;
}
function split(list){const r=[];for(const o of list){if(o.t.length<=3000){r.push(o);continue}const parts=o.t.match(/[^.!?\n]+[.!?\n]*/g)||[o.t];let buf='';for(const s of parts){if((buf+s).length>3000){r.push({t:buf,el:o.el});buf=''}buf+=s}if(buf)r.push({t:buf,el:o.el})}return r}
async function readAloud(){
 if(TTS.on)return;
 const list=split(await collectText());if(!list.length){T('Oxunacaq mətn tapılmadı');return}
 TTS.chunks=list;TTS.i=0;
 let bar=$('#ttsBar');if(bar)bar.remove();bar=document.createElement('div');bar.id='ttsBar';
 bar.innerHTML=`<button class="ib" id="ttsPlay" aria-label="Oxu/dayandır">⏸</button><button class="ib" id="ttsStop" aria-label="Bağla">✕</button><button class="ib" id="ttsPrev" aria-label="Əvvəlki">⏮</button><button class="ib" id="ttsNext" aria-label="Növbəti">⏭</button>
 <select id="ttsLang" aria-label="Dil"></select><select id="ttsRate" aria-label="Sürət">${[.75,1,1.25,1.5,2].map(r=>`<option value="${r}" ${r===TTS.rate?'selected':''}>${r}x</option>`).join('')}</select><span class="tx" id="ttsTx"></span>`;
 document.body.appendChild(bar);
 $('#ttsPlay').onclick=()=>{if(TTS.on){pauseTts()}else{TTS.on=true;$('#ttsPlay').textContent='⏸';speakNext()}};
 $('#ttsStop').onclick=stopTts;
 $('#ttsPrev').onclick=()=>{TTS.i=Math.max(0,TTS.i-1);restart()};$('#ttsNext').onclick=()=>{TTS.i=Math.min(TTS.chunks.length-1,TTS.i+1);restart()};
 $('#ttsLang').onchange=e=>{TTS.lang=e.target.value;restart()};$('#ttsRate').onchange=e=>{TTS.rate=+e.target.value;restart()};
 TTS.on=true;
 if(window.Android&&Android.ttsInit){Android.ttsInit();fillLangs();const w=Date.now();const wait=()=>{let ok=false;try{ok=JSON.parse(Android.ttsVoices()).ready}catch(e){}if(ok){fillLangs();speakNext()}else if(Date.now()-w<6000)setTimeout(wait,300);else{T('Telefonda səsli oxuma mühərriki tapılmadı');stopTts()}};wait()}
 else if(window.speechSynthesis){fillLangs();speakNext()}
 else{T('Səsli oxuma dəstəklənmir');stopTts()}
}
function mark(){TTS.els.forEach(e=>e.classList.remove('tts-cur'));TTS.els=[];const c=TTS.chunks[TTS.i];if(c&&c.el){c.el.classList.add('tts-cur');TTS.els.push(c.el);c.el.scrollIntoView({block:'center',behavior:'smooth'})}
 const tx=$('#ttsTx');if(tx)tx.textContent=`${TTS.i+1}/${TTS.chunks.length} · ${c?c.t.slice(0,60):''}`}
function speakNext(){
 if(!TTS.on)return;if(TTS.i>=TTS.chunks.length){stopTts();T('Oxuma bitdi');return}
 mark();const t=TTS.chunks[TTS.i].t;
 if(window.Android&&Android.tts){if(!Android.tts(t,TTS.lang,TTS.rate,'c'+TTS.i,true)){T('Bu dil üçün səs yoxdur — başqa dil seç');pauseTts()}}
 else{const u=new SpeechSynthesisUtterance(t);u.lang=TTS.lang;u.rate=TTS.rate;const v=speechSynthesis.getVoices().find(v=>v.lang.startsWith(TTS.lang));if(v)u.voice=v;
  const my=TTS.i;u.onend=()=>{if(TTS.on&&TTS.i===my){TTS.i++;speakNext()}};speechSynthesis.cancel();speechSynthesis.speak(u)}
}
function haltSpeech(){if(window.Android&&Android.ttsStop)Android.ttsStop();else if(window.speechSynthesis)speechSynthesis.cancel()}
function restart(){haltSpeech();if(TTS.on)speakNext();else mark()}
function pauseTts(){TTS.on=false;haltSpeech();const p=$('#ttsPlay');if(p)p.textContent='▶'}
function stopTts(){TTS.on=false;haltSpeech();TTS.els.forEach(e=>e.classList.remove('tts-cur'));TTS.els=[];const b=$('#ttsBar');if(b)b.remove()}
HOOKS.back.unshift(()=>{if($('#ttsBar')){stopTts();return true}return false});
HOOKS.before.push(()=>stopTts());

/* ---------- ÇEVİRMƏ ---------- */
const base=()=>(cur&&cur.name||'fayl').replace(/\.[^.]+$/,'');
async function deliver(blob,name){
 const it=await sheet(name,[{i:'💾',t:'Saxla',k:'s'},{i:'📤',t:'Göndər',k:'g'},{i:'👁',t:'Aç və bax',k:'o'}],size(blob.size));
 if(!it)return;if(it.k==='s')FASave.saveAs(blob,name);else if(it.k==='g')FASave.share(blob,name);else openFile(new File([blob],name,{type:blob.type}));
}
const toBlob=(c,type,q)=>new Promise(r=>c.toBlob(r,type,q));
async function zipBlobs(items,name){await lib('jszip.min.js');const z=new JSZip();items.forEach(([n,b])=>z.file(n,b));return z.generateAsync({type:'blob'})}
async function imagesToPdfBlob(canvasesOrBlobs,fit){
 await lib('pdf-lib.min.js');const pdf=await PDFLib.PDFDocument.create();
 for(const x of canvasesOrBlobs){let bytes,isPng=false,w,h;
  if(x instanceof HTMLCanvasElement){w=x.width;h=x.height;bytes=new Uint8Array(await (await toBlob(x,'image/jpeg',.9)).arrayBuffer())}
  else{const bm=await createImageBitmap(x);w=bm.width;h=bm.height;const c=document.createElement('canvas');c.width=w;c.height=h;const cx=c.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,w,h);cx.drawImage(bm,0,0);bytes=new Uint8Array(await (await toBlob(c,'image/jpeg',.92)).arrayBuffer())}
  const img=await pdf.embedJpg(bytes);
  if(fit==='a4'){const P=[595.28,841.89],pw=w>h?P[1]:P[0],ph=w>h?P[0]:P[1],m=24,k=Math.min((pw-2*m)/w,(ph-2*m)/h),page=pdf.addPage([pw,ph]);page.drawImage(img,{x:(pw-w*k)/2,y:(ph-h*k)/2,width:w*k,height:h*k})}
  else{const k=fit&&fit.w?fit.w/w:0.75;const page=pdf.addPage([w*k,h*k]);page.drawImage(img,{x:0,y:0,width:w*k,height:h*k})}
 }
 return new Blob([await pdf.save()],{type:'application/pdf'});
}
async function capture(els,label){
 await lib('html2canvas.min.js');const out=[];const dw=$('#dw'),z=dw&&dw.style.zoom;if(dw)dw.style.zoom=1;
 try{for(let i=0;i<els.length;i++){busy(true,`${label} ${i+1}/${els.length}`);out.push(await html2canvas(els[i],{scale:2,backgroundColor:'#ffffff',useCORS:true,logging:false}))}}
 finally{if(dw)dw.style.zoom=z}return out;
}
async function pdfPages(fmt,scale){
 const s=pdfState,out=[];
 for(let i=1;i<=s.n;i++){busy(true,`Səhifə ${i}/${s.n}`);const p=await s.doc.getPage(i),vp=p.getViewport({scale});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await p.render({canvasContext:x,viewport:vp}).promise;
  out.push([`${base()}_${String(i).padStart(3,'0')}.${fmt==='png'?'png':'jpg'}`,await toBlob(c,fmt==='png'?'image/png':'image/jpeg',.92)]);c.width=c.height=0}
 return out;
}
async function convert(){
 if(!cur){T('Əvvəlcə fayl aç');return}
 const k=curKind,e=ext(cur.name),O=[];
 if(k==='pdf')O.push(['jpg','JPG şəkillər','hər səhifə ayrıca'],['png','PNG şəkillər','yüksək keyfiyyət'],['txt','Mətn (TXT)','PDF-dəki mətn'],['docx','Word (DOCX)','mətn abzasları']);
 if(k==='img')O.push(['jpg','JPG'],['png','PNG'],['webp','WEBP','kiçik ölçü'],['pdf','PDF','A4 səhifə']);
 if(k==='docx'||k==='odf'||k==='rtf'||k==='doc')O.push(['pdf','PDF','səhifələr şəkil kimi'],['pdfp','PDF (mətnli)','çap xidməti ilə — "PDF kimi saxla"'],['jpg','JPG şəkillər','hər səhifə'],['txt','Mətn (TXT)'],['html','Veb səhifə (HTML)']);
 if(k==='sheet')O.push(['xlsx','Excel (XLSX)'],['csv','CSV','cari vərəq'],['json','JSON'],['html','HTML cədvəl'],['pdfp','PDF','çap xidməti ilə']);
 if(k==='pptx')O.push(['pdf','PDF','hər slayd bir səhifə'],['jpg','JPG şəkillər','hər slayd'],['png','PNG şəkillər'],['txt','Mətn (TXT)']);
 if(k==='txt'||k==='html'||k==='rtf')O.push(['pdfp','PDF','çap xidməti ilə'],['docx','Word (DOCX)']);
 if(e==='csv'&&!O.find(o=>o[0]==='xlsx'))O.push(['xlsx','Excel (XLSX)']);
 if(k==='vid')O.push(['gif','GIF animasiya'],['m4a','Səs faylı','videodan səsi çıxar'],['jpg','Kadr şəkli','cari kadr']);
 if(k==='aud')O.push(['wav','WAV']);
 if(k==='zip')O.push(['unzip','Faylları tək-tək saxla']);
 if(!O.length){T('Bu fayl üçün çevirmə yoxdur');return}
 const it=await sheet('Çevir: '+cur.name,O.map(o=>({i:'➜',t:o[1],s:o[2],k:o[0]})));if(!it)return;
 try{await doConvert(k,it.k)}catch(err){console.warn(err);T('Çevirmə alınmadı: '+(err.message||err))}finally{busy(false)}
}
async function doConvert(k,to){
 const b=base();
 if(k==='pdf'){
  if(to==='jpg'||to==='png'){const pages=await pdfPages(to,2);busy(false);
   if(pages.length===1)return deliver(pages[0][1],pages[0][0]);busy(true,'ZIP hazırlanır…');return deliver(await zipBlobs(pages),`${b}_${to}.zip`)}
  const paras=[];for(let i=1;i<=pdfState.n;i++){busy(true,`Mətn ${i}/${pdfState.n}`);const p=await pdfState.doc.getPage(i);const t=(await p.getTextContent()).items.map(x=>x.str+(x.hasEOL?'\n':'')).join('');paras.push(...t.split(/\n/));paras.push('\f')}
  if(to==='txt')return deliver(new Blob([paras.join('\n').replace(/\n\f\n?/g,'\n\n')],{type:'text/plain'}),b+'.txt');
  return deliver(await makeDocx(paras),b+'.docx');
 }
 if(k==='img'){
  if(to==='pdf'){busy(true,'PDF yaradılır…');return deliver(await imagesToPdfBlob([cur],'a4'),b+'.pdf')}
  const bm=await createImageBitmap(cur),c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const x=c.getContext('2d');
  if(to==='jpg'){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.drawImage(bm,0,0);
  const mime={jpg:'image/jpeg',png:'image/png',webp:'image/webp'}[to];return deliver(await toBlob(c,mime,.92),b+'.'+to);
 }
 if(k==='docx'||k==='odf'||k==='rtf'||k==='doc'){
  if(to==='pdfp')return printCur();
  if(to==='txt'){if(k==='docx'){await lib('mammoth.browser.min.js');const r=await mammoth.extractRawText({arrayBuffer:await cur.arrayBuffer()});return deliver(new Blob([r.value],{type:'text/plain'}),b+'.txt')}
   return deliver(new Blob([C.innerText],{type:'text/plain'}),b+'.txt')}
  if(to==='html'){let h;if(k==='docx'){await lib('mammoth.browser.min.js');h=(await mammoth.convertToHtml({arrayBuffer:await cur.arrayBuffer()})).value}else h=C.innerHTML;
   return deliver(new Blob([`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(b)}</title><style>body{font:16px/1.5 sans-serif;max-width:820px;margin:24px auto;padding:0 16px}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px 6px}img{max-width:100%}</style></head><body>${h}</body></html>`],{type:'text/html'}),b+'.html')}
  const pages=[...C.querySelectorAll('#dw section.docx')];const els=pages.length?pages:[...C.querySelectorAll('article.page')];if(!els.length)throw new Error('Səhifə tapılmadı');
  const cs=await capture(els,'Səhifə');
  if(to==='pdf'){busy(true,'PDF yaradılır…');return deliver(await imagesToPdfBlob(cs,{w:595.28}),b+'.pdf')}
  const items=[];for(let i=0;i<cs.length;i++)items.push([`${b}_${String(i+1).padStart(3,'0')}.jpg`,await toBlob(cs[i],'image/jpeg',.92)]);
  busy(false);return items.length===1?deliver(items[0][1],items[0][0]):deliver(await zipBlobs(items),b+'_jpg.zip');
 }
 if(k==='sheet'){
  if(to==='pdfp')return printCur();
  await lib('xlsx.full.min.js');const wb=XLSX.read(new Uint8Array(await cur.arrayBuffer()),{type:'array',cellDates:true});
  const tab=C.querySelector('.tabs button.on'),name=(tab&&wb.SheetNames.find(n=>n===tab.textContent.trim()))||wb.SheetNames[0],ws=wb.Sheets[name];
  if(to==='xlsx')return deliver(new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),b+'.xlsx');
  if(to==='csv')return deliver(new Blob(['﻿'+XLSX.utils.sheet_to_csv(ws)],{type:'text/csv'}),`${b}${wb.SheetNames.length>1?'_'+name:''}.csv`);
  if(to==='json'){const o={};wb.SheetNames.forEach(n=>o[n]=XLSX.utils.sheet_to_json(wb.Sheets[n],{defval:''}));return deliver(new Blob([JSON.stringify(wb.SheetNames.length>1?o:o[name],null,2)],{type:'application/json'}),b+'.json')}
  if(to==='html')return deliver(new Blob([XLSX.utils.sheet_to_html(ws)],{type:'text/html'}),b+'.html');
 }
 if(k==='pptx'){
  if(to==='txt'){const t=[...C.querySelectorAll('.pslide,.slide')].map((s,i)=>`--- Slayd ${i+1} ---\n`+s.innerText.trim()).join('\n\n');return deliver(new Blob([t],{type:'text/plain'}),b+'.txt')}
  const els=[...C.querySelectorAll('.pslide')];const use=els.length?els:[...C.querySelectorAll('.slide')];if(!use.length)throw new Error('Slayd tapılmadı');
  const cs=await capture(use,'Slayd');
  if(to==='pdf'){busy(true,'PDF yaradılır…');return deliver(await imagesToPdfBlob(cs,{w:960}),b+'.pdf')}
  const fm=to==='png'?'png':'jpg',items=[];for(let i=0;i<cs.length;i++)items.push([`${b}_slayd${String(i+1).padStart(2,'0')}.${fm}`,await toBlob(cs[i],fm==='png'?'image/png':'image/jpeg',.92)]);
  busy(false);return items.length===1?deliver(items[0][1],items[0][0]):deliver(await zipBlobs(items),`${b}_${fm}.zip`);
 }
 if(k==='txt'||k==='html'){
  if(to==='pdfp')return printCur();
  if(to==='xlsx'){await lib('xlsx.full.min.js');const u8=new Uint8Array(await cur.arrayBuffer()),bom=u8[0]===0xEF&&u8[1]===0xBB;const txt=bom?u8:new Uint8Array([0xEF,0xBB,0xBF,...new TextEncoder().encode(decodeCsv(u8))]);const wb=XLSX.read(txt,{type:'array'});return deliver(new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx'})]),b+'.xlsx')}
  if(to==='docx'){const t=k==='html'?C.innerText:await cur.text();return deliver(await makeDocx(t.split(/\r?\n/)),b+'.docx')}
 }
 if(k==='vid'||k==='aud'){if(!window.FAVidEdit)throw new Error('Video modulu yoxdur');return FAVidEdit.convert(cur,to)}
 if(k==='zip'&&to==='unzip'){await lib('jszip.min.js');const z=await JSZip.loadAsync(await cur.arrayBuffer());const l=Object.values(z.files).filter(x=>!x.dir);
  const it=await sheet('Hansı faylı saxlayım?',l.map(x=>({i:'📄',t:x.name,f:x})));if(it){const bl=await it.f.async('blob');deliver(bl,it.f.name.split('/').pop())}}
}
function decodeCsv(u8){try{return new TextDecoder('utf-8',{fatal:true}).decode(u8)}catch(e){return new TextDecoder('windows-1254').decode(u8)}}
/* sadə DOCX yaradıcı (mətn abzasları) */
async function makeDocx(lines){
 await lib('jszip.min.js');const z=new JSZip();const X=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000b\u000e-\u001f]/g,'');
 const body=lines.map(l=>l==='\f'?'<w:p><w:r><w:br w:type="page"/></w:r></w:p>':`<w:p><w:r><w:t xml:space="preserve">${X(l)}</w:t></w:r></w:p>`).join('');
 z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
 z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
 z.file('word/document.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`);
 return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}

renderHome();
window.FATools={pickFiles,openInfo,sheet,convert,deliver,imagesToPdfBlob,zipFiles,_tts:TTS};
})();
