/* PDF — FA modulu (Agent C). Mətn qatı (seçmək/kopyalamaq), linklər, mündəricat, səhifəyə keçid,
   axtarışda vurğulama, şifrəli PDF üçün parol, forma sahələrinin görünüşü, böyük fayllarda yaddaşa qənaət. */
function pdfAsk(title,placeholder,type){return new Promise(res=>{
 const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;background:#000a;z-index:60;display:grid;place-items:center;padding:20px';
 o.innerHTML=`<form style="background:#24162b;color:#fff;border-radius:18px;padding:20px;max-width:380px;width:100%"><p style="margin:0 0 12px;font-size:17px">${esc(title)}</p>
 <input type="${type||'text'}" placeholder="${esc(placeholder||'')}" style="width:100%;height:48px;border-radius:12px;border:0;padding:0 14px;font-size:16px;background:#2f1f38;color:#fff" autocomplete="off">
 <div style="display:flex;gap:8px;margin-top:14px"><button type="button" data-x style="flex:1;min-height:46px;border-radius:12px;color:#fff">Ləğv et</button><button style="flex:1;min-height:46px;border-radius:12px;background:#ff8fa3;color:#2a0d16;font-weight:700">Tamam</button></div></form>`;
 const f=o.querySelector('form'),i=o.querySelector('input');
 f.onsubmit=e=>{e.preventDefault();o.remove();res(i.value)};o.querySelector('[data-x]').onclick=()=>{o.remove();res(null)};
 document.body.appendChild(o);setTimeout(()=>i.focus(),50);
})}
R.pdf=async ab=>{
 await lib('pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
 const task=pdfjsLib.getDocument({data:new Uint8Array(ab),cMapUrl:'lib/cmaps/',cMapPacked:true,standardFontDataUrl:'lib/standard_fonts/',useSystemFonts:true,isEvalSupported:false});
 task.onPassword=async(update,reason)=>{
  busy(false);
  const pw=await pdfAsk(reason===pdfjsLib.PasswordResponses.INCORRECT_PASSWORD?'Parol səhvdir. Yenidən yazın:':'Bu PDF parolla qorunur. Parolu yazın:','Parol','password');
  if(pw==null){task.destroy();return}
  busy(true,'Açılır…');update(pw);
 };
 const doc=await task.promise;
 const n=doc.numPages;$('#finfo').textContent+=' · '+n+' səhifə';
 const first=await doc.getPage(1);const vp=first.getViewport({scale:1});
 pdfState={doc,n,ratio:vp.height/vp.width,ratios:{},text:[],q:''};
 C.innerHTML=Array.from({length:n},(_,i)=>`<div class="pdfp" data-p="${i+1}"><span class="pnum">${i+1} / ${n}</span></div>`).join('');
 layoutPdf();
 // mündəricat və səhifəyə keçid
 let outline=null;try{outline=await doc.getOutline()}catch(e){}
 if(outline&&outline.length)addTool('pdfToc','Mündəricat','<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',()=>pdfToc(outline));
 addTool('pdfGo','Səhifəyə keç','<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M10 13h6M13 10l3 3-3 3"/></svg>',async()=>{
  const v=await pdfAsk(`Səhifə nömrəsi (1–${n})`,'məs. 12','number');const k=parseInt(v);if(k>=1&&k<=n)pdfGoto(k)});
 if(window.FASave)addTool('pdfShare','Paylaş',window.FA_ICON?FA_ICON.share:'⇪',()=>FASave.share(new Blob([ab],{type:'application/pdf'}),cur.name||'sened.pdf'));
};
function pdfGoto(k){const d=C.querySelector(`.pdfp[data-p="${k}"]`);if(d)d.scrollIntoView({block:'start'})}
async function pdfDest(dest){
 const s=pdfState;if(!s)return;
 try{if(typeof dest==='string')dest=await s.doc.getDestination(dest);if(!dest)return;const i=await s.doc.getPageIndex(dest[0]);pdfGoto(i+1)}catch(e){console.warn(e)}
}
function pdfToc(outline){
 const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;background:#000a;z-index:55;display:flex;justify-content:flex-end';
 const p=document.createElement('div');p.style.cssText='background:#24162b;color:#fff;width:min(420px,88vw);height:100%;overflow:auto;padding:12px 6px 30px';
 p.innerHTML='<h3 style="margin:8px 12px 10px;font-size:19px">Mündəricat</h3>';
 const add=(items,lvl)=>{for(const it of items){const b=document.createElement('button');b.textContent=it.title||'—';b.style.cssText=`display:block;width:100%;text-align:left;min-height:44px;padding:8px 12px 8px ${12+lvl*16}px;border-radius:10px;color:#fff;font-size:15px;${it.bold?'font-weight:700;':''}`;
  b.onclick=()=>{o.remove();if(it.dest)pdfDest(it.dest);else if(it.url){const a=document.createElement('a');a.href=it.url;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()}};p.appendChild(b);if(it.items&&it.items.length)add(it.items,lvl+1)}};
 add(outline,0);o.appendChild(p);o.onclick=e=>{if(e.target===o)o.remove()};document.body.appendChild(o);
}
function layoutPdf(){
 const s=pdfState;if(!s)return;
 const w=Math.min(C.clientWidth-20,900)*zoom;s.w=w;
 if(s.io)s.io.disconnect();
 C.querySelectorAll('.pdfp').forEach(d=>{d.style.width=w+'px';d.style.height=w*(s.ratios[d.dataset.p]||s.ratio)+'px';unrender(d)});
 s.io=new IntersectionObserver(es=>es.forEach(e=>{const d=e.target;
  if(e.isIntersecting&&!d.dataset.r){d.dataset.r='1';drawPage(d,w).catch(err=>{d.dataset.r='';console.warn(err)})}
  else if(!e.isIntersecting&&d.dataset.r)unrender(d);
 }),{rootMargin:'1200px 0px'});
 C.querySelectorAll('.pdfp').forEach(d=>s.io.observe(d));
}
function unrender(d){d.querySelectorAll('canvas').forEach(c=>{c.width=c.height=0;c.remove()});d.querySelectorAll('.textLayer,.linkLayer').forEach(x=>x.remove());d.dataset.r=''}
async function drawPage(d,w){
 const s=pdfState;const p=await s.doc.getPage(+d.dataset.p);const v1=p.getViewport({scale:1});
 s.ratios[d.dataset.p]=v1.height/v1.width;
 const cssScale=w/v1.width;let sc=cssScale*Math.min(window.devicePixelRatio||1,2.5);
 const MAXP=1.2e7;if(v1.width*v1.height*sc*sc>MAXP)sc=Math.sqrt(MAXP/(v1.width*v1.height));
 const vp=p.getViewport({scale:sc}),cvp=p.getViewport({scale:cssScale});
 const c=document.createElement('canvas');c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);d.style.height=w*v1.height/v1.width+'px';
 unrender(d);d.dataset.r='1';d.prepend(c);
 const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
 await p.render({canvasContext:ctx,viewport:vp,background:'#fff',annotationMode:pdfjsLib.AnnotationMode.ENABLE}).promise;
 if(!d.dataset.r||!d.contains(c))return;
 // mətn qatı
 try{
  const tl=document.createElement('div');tl.className='textLayer';tl.style.setProperty('--scale-factor',cssScale);d.appendChild(tl);
  const tc=await p.getTextContent();
  await pdfjsLib.renderTextLayer({textContentSource:tc,container:tl,viewport:cvp,textDivs:[]}).promise;
  if(s.q)pdfMark(tl,s.q);
 }catch(e){console.warn('textLayer',e)}
 // linklər
 try{
  const an=await p.getAnnotations({intent:'display'});const ll=document.createElement('div');ll.className='linkLayer';
  for(const a of an){if(a.subtype!=='Link')continue;const r=pdfjsLib.Util.normalizeRect(cvp.convertToViewportRectangle(a.rect));
   const el=document.createElement('a');el.style.cssText=`left:${r[0]}px;top:${r[1]}px;width:${r[2]-r[0]}px;height:${r[3]-r[1]}px`;
   if(a.url){el.href=a.url;el.target='_blank';el.rel='noopener';el.title=a.url}
   else if(a.dest){el.href='#';el.onclick=e=>{e.preventDefault();pdfDest(a.dest)}}
   else continue;
   ll.appendChild(el)}
  if(ll.children.length)d.appendChild(ll);
 }catch(e){console.warn('links',e)}
}
function pdfMark(tl,q){
 for(const sp of tl.querySelectorAll('span')){const t=sp.textContent;if(!t)continue;const l=t.toLocaleLowerCase('az');let i=l.indexOf(q);if(i<0)continue;
  const fr=document.createDocumentFragment();let last=0;
  while(i>=0){fr.append(t.slice(last,i));const m=document.createElement('mark');m.className='pdfm';m.textContent=t.slice(i,i+q.length);fr.append(m);last=i+q.length;i=l.indexOf(q,last)}
  fr.append(t.slice(last));sp.textContent='';sp.appendChild(fr)}
}
function pdfHighlight(q){
 const s=pdfState;if(!s)return;s.q=q||'';
 C.querySelectorAll('.textLayer mark.pdfm').forEach(m=>m.replaceWith(document.createTextNode(m.textContent)));
 if(s.q)C.querySelectorAll('.textLayer').forEach(tl=>pdfMark(tl,s.q));
}
HOOKS.zoom.push(()=>{if(pdfState){layoutPdf();return true}});
HOOKS.resize.push(()=>{if(pdfState)layoutPdf()});
