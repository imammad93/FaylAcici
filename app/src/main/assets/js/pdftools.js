/* PDF alətləri (pdf-lib): birləşdir, şəkillərdən PDF, səhifələri idarə et (döndər/sil/sıra/çıxar), imza və mətn möhürü.
   window.FAPdfTools = { merge(), imagesToPdf(), pages(), sign() } */
(function(){
const CSS=`
.pt{position:fixed;inset:0;z-index:42;background:var(--bg);display:flex;flex-direction:column}
.pt .hd{display:flex;align-items:center;gap:6px;padding:6px;padding-top:max(6px,env(safe-area-inset-top));background:var(--bg2)}
.pt .hd b{flex:1;font-size:17px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.pt .bd{flex:1;overflow:auto;padding:12px}
.pt .ft{display:flex;gap:8px;padding:10px;padding-bottom:calc(10px + env(safe-area-inset-bottom));background:var(--bg2);flex-wrap:wrap}
.pt .btn{min-height:46px;padding:0 16px;border-radius:12px;background:var(--bg3);font-size:15px;flex:1;white-space:nowrap}
.pt .btn.p{background:var(--acc);color:#2a0d16;font-weight:700}
.pt .btn:disabled{opacity:.4}
.pt .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:12px}
.pt .pg{position:relative;background:var(--bg2);border-radius:10px;padding:6px;text-align:center;font-size:12px;color:var(--mute);border:2px solid transparent}
.pt .pg.sel{border-color:var(--acc)}
.pt .pg canvas{width:100%;height:auto;background:#fff;border-radius:4px;display:block;transition:transform .2s}
.pt .pg .ck{position:absolute;top:10px;left:10px;width:26px;height:26px;border-radius:50%;background:#0008;border:2px solid #fff;display:grid;place-items:center;color:#fff;font-weight:700}
.pt .pg.sel .ck{background:var(--acc);color:#2a0d16}
.pt .li{display:flex;align-items:center;gap:10px;background:var(--bg2);border-radius:12px;padding:8px 8px 8px 14px;margin-bottom:8px}
.pt .li span{flex:1;overflow-wrap:anywhere;font-size:15px}
.pt .li small{color:var(--mute)}
.pt .li img{width:52px;height:52px;object-fit:cover;border-radius:8px;flex:none}
.pt .pad{background:#fff;border-radius:12px;touch-action:none;width:100%;height:220px;display:block}
.pt .stage{position:relative;margin:0 auto;touch-action:none}
.pt .stage canvas.pgc{width:100%;display:block;background:#fff;box-shadow:0 6px 20px #0008}
.pt .stage .stamp{position:absolute;border:2px dashed var(--acc);touch-action:none}
.pt .stage .stamp img{width:100%;height:100%;display:block;pointer-events:none}
.pt .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}
.pt .sw{width:34px;height:34px;border-radius:50%;border:2px solid #fff4}.pt .sw.on{border-color:#fff}
.pt input[type=range]{flex:1;accent-color:var(--acc)}
.pt input[type=text]{width:100%;min-height:46px;border-radius:12px;border:0;background:var(--bg3);color:var(--ink);padding:0 12px;font-size:16px}
`;
const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
const T=t=>FASave.toast(t);
const ICX='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>';
let open=null;
function panel(title){
 if(open)open.close();
 const d=document.createElement('div');d.className='pt';d.innerHTML=`<div class="hd"><button class="ib" data-x aria-label="Geri">${ICX}</button><b>${esc(title)}</b></div><div class="bd"></div><div class="ft"></div>`;
 document.body.appendChild(d);
 const o={el:d,bd:d.querySelector('.bd'),ft:d.querySelector('.ft'),close(){d.remove();if(open===o)open=null}};
 d.querySelector('[data-x]').onclick=()=>o.close();open=o;return o;
}
HOOKS.back.unshift(()=>{if(open){open.close();return true}return false});
async function PL(){await lib('pdf-lib.min.js');return PDFLib}
async function loadPdf(bytes){const {PDFDocument}=await PL();try{return await PDFDocument.load(bytes)}catch(e){if(/encrypt/i.test(e.message))throw new Error('PDF şifrəlidir — bu əməliyyat parollu PDF-də işləmir');throw e}}
const outName=(n,suf)=>(n||'sened').replace(/\.[^.]+$/,'')+suf+'.pdf';
const pdfBlob=b=>new Blob([b],{type:'application/pdf'});

/* ---------- birləşdir ---------- */
async function merge(){
 const files=(await FATools.pickFiles(true,'application/pdf')).filter(f=>/pdf$/i.test(f.name)||f.type==='application/pdf');
 if(!files.length)return;
 const P=panel('PDF birləşdir');let list=files.slice();
 const draw=()=>{P.bd.innerHTML=`<p style="color:var(--mute);margin:0 0 10px">Sıranı oxlarla dəyiş. Yuxarıdakı birinci gələcək.</p>`+list.map((f,i)=>`<div class="li"><span>${i+1}. ${esc(f.name)} <small>${size(f.size)}</small></span><button class="ib" data-u="${i}" ${i?'':'disabled'}>↑</button><button class="ib" data-d="${i}" ${i<list.length-1?'':'disabled'}>↓</button><button class="ib" data-r="${i}">✕</button></div>`).join('');
  P.ft.innerHTML=`<button class="btn" data-add>+ PDF əlavə et</button><button class="btn p" data-go ${list.length<2?'disabled':''}>Birləşdir (${list.length})</button>`};
 draw();
 P.el.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.u){const i=+b.dataset.u;[list[i-1],list[i]]=[list[i],list[i-1]];draw()}
  else if(b.dataset.d){const i=+b.dataset.d;[list[i+1],list[i]]=[list[i],list[i+1]];draw()}
  else if(b.dataset.r){list.splice(+b.dataset.r,1);draw()}
  else if(b.dataset.add!=null){list.push(...(await FATools.pickFiles(true,'application/pdf')));draw()}
  else if(b.dataset.go!=null){busy(true,'Birləşdirilir…');
   try{const {PDFDocument}=await PL();const out=await PDFDocument.create();
    for(let i=0;i<list.length;i++){busy(true,`Birləşdirilir ${i+1}/${list.length}`);const src=await loadPdf(await list[i].arrayBuffer());(await out.copyPages(src,src.getPageIndices())).forEach(p=>out.addPage(p))}
    const blob=pdfBlob(await out.save());busy(false);P.close();FATools.deliver(blob,'birlesdirilmis.pdf')}
   catch(err){busy(false);T(err.message)}}
 };
}

/* ---------- şəkillərdən PDF ---------- */
async function imagesToPdf(){
 const files=(await FATools.pickFiles(true,'image/*')).filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|gif|bmp)$/i.test(f.name));
 if(!files.length)return;
 const P=panel('Şəkillərdən PDF');let list=files.slice(),fit='a4';const urls=[];
 const draw=()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls.length=0;
  P.bd.innerHTML=`<div class="row"><button class="btn ${fit==='a4'?'p':''}" data-f="a4">A4 səhifə</button><button class="btn ${fit==='orig'?'p':''}" data-f="orig">Şəkil ölçüsündə</button></div>`+list.map((f,i)=>{const u=URL.createObjectURL(f);urls.push(u);return`<div class="li"><img src="${u}" alt=""><span>${i+1}. ${esc(f.name)}</span><button class="ib" data-u="${i}" ${i?'':'disabled'}>↑</button><button class="ib" data-d="${i}" ${i<list.length-1?'':'disabled'}>↓</button><button class="ib" data-r="${i}">✕</button></div>`}).join('');
  P.ft.innerHTML=`<button class="btn" data-add>+ Şəkil</button><button class="btn p" data-go ${list.length?'':'disabled'}>PDF yarat (${list.length})</button>`};
 draw();
 P.el.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.f){fit=b.dataset.f;draw()}
  else if(b.dataset.u){const i=+b.dataset.u;[list[i-1],list[i]]=[list[i],list[i-1]];draw()}
  else if(b.dataset.d){const i=+b.dataset.d;[list[i+1],list[i]]=[list[i],list[i+1]];draw()}
  else if(b.dataset.r){list.splice(+b.dataset.r,1);draw()}
  else if(b.dataset.add!=null){list.push(...(await FATools.pickFiles(true,'image/*')));draw()}
  else if(b.dataset.go!=null){busy(true,'PDF yaradılır…');try{const blob=await FATools.imagesToPdfBlob(list,fit==='a4'?'a4':{w:0});busy(false);P.close();FATools.deliver(blob,'sekiller.pdf')}catch(err){busy(false);T(err.message)}}
 };
}

/* ---------- səhifələri idarə et ---------- */
async function pages(){
 if(!cur||!pdfState){T('Əvvəlcə PDF aç');return}
 const bytes=await cur.arrayBuffer();let src;try{src=await loadPdf(bytes)}catch(e){T(e.message);return}
 const n=src.getPageCount(),P=panel('Səhifələr: '+cur.name);
 let order=[...Array(n).keys()].map(i=>({i,rot:0,sel:false}));
 P.bd.innerHTML='<div class="grid"></div>';const G=P.bd.firstChild;
 const thumbs={};
 const draw=()=>{G.innerHTML=order.map((o,k)=>`<div class="pg ${o.sel?'sel':''}" data-k="${k}"><span class="ck">${o.sel?'✓':''}</span><canvas data-i="${o.i}" style="transform:rotate(${o.rot}deg)"></canvas>${k+1} <small>(orij. ${o.i+1})</small></div>`).join('');
  G.querySelectorAll('canvas').forEach(c=>{const t=thumbs[c.dataset.i];if(t){c.width=t.width;c.height=t.height;c.getContext('2d').drawImage(t,0,0)}});
  const s=order.filter(o=>o.sel).length;
  P.ft.innerHTML=`<button class="btn" data-a="all">${s===order.length?'Heç biri':'Hamısı'}</button><button class="btn" data-a="rot" ${s?'':'disabled'}>⟳ Döndər</button><button class="btn" data-a="up" ${s?'':'disabled'}>← Əvvələ</button><button class="btn" data-a="down" ${s?'':'disabled'}>Sona →</button><button class="btn" data-a="del" ${s&&s<order.length?'':'disabled'}>🗑 Sil</button><button class="btn" data-a="ext" ${s?'':'disabled'}>Seçilənləri çıxar</button><button class="btn p" data-a="save">Saxla</button>`};
 draw();
 (async()=>{for(let i=0;i<n&&open===P;i++){const p=await pdfState.doc.getPage(i+1),v1=p.getViewport({scale:1}),vp=p.getViewport({scale:200/v1.width});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
  await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;thumbs[i]=c;const el=G.querySelector(`canvas[data-i="${i}"]`);if(el){el.width=c.width;el.height=c.height;el.getContext('2d').drawImage(c,0,0)}}})();
 const build=async(list)=>{const {PDFDocument,degrees}=await PL();const out=await PDFDocument.create();const cp=await out.copyPages(src,list.map(o=>o.i));
  cp.forEach((p,k)=>{if(list[k].rot)p.setRotation(degrees(((p.getRotation().angle||0)+list[k].rot)%360));out.addPage(p)});return pdfBlob(await out.save())};
 P.el.onclick=async e=>{const pg=e.target.closest('.pg');if(pg){const o=order[+pg.dataset.k];o.sel=!o.sel;draw();return}
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,sel=order.filter(o=>o.sel);
  if(a==='all'){const v=sel.length!==order.length;order.forEach(o=>o.sel=v)}
  else if(a==='rot')sel.forEach(o=>o.rot=(o.rot+90)%360);
  else if(a==='up')order=[...sel,...order.filter(o=>!o.sel)];
  else if(a==='down')order=[...order.filter(o=>!o.sel),...sel];
  else if(a==='del')order=order.filter(o=>!o.sel);
  else if(a==='ext'||a==='save'){busy(true,'Hazırlanır…');try{const blob=await build(a==='ext'?sel:order);busy(false);P.close();FATools.deliver(blob,outName(cur.name,a==='ext'?'_secilmis':'_duzelis'))}catch(err){busy(false);T(err.message)}return}
  draw()};
}

/* ---------- imza / mətn möhürü ---------- */
async function sign(){
 if(!cur||!pdfState){T('Əvvəlcə PDF aç');return}
 const bytes=await cur.arrayBuffer();let src;try{src=await loadPdf(bytes)}catch(e){T(e.message);return}
 const P=panel('İmza / mətn əlavə et');let pageNo=1,stamps=[],sel=null;
 const pickStamp=async()=>{const it=await FATools.sheet('Nə əlavə edək?',[{i:'✍',t:'İmza çək',k:'sig'},{i:'T',t:'Mətn',k:'txt'},{i:'📅',t:'Bugünkü tarix',k:'date'},{i:'✓',t:'İşarə ✓',k:'chk'},{i:'🖼',t:'Şəkil (möhür, loqo)',k:'img'}]);
  if(!it)return;let c;
  if(it.k==='sig')c=await sigPad();else if(it.k==='txt'){const t=await askText();if(t)c=textCanvas(t,'#000')}else if(it.k==='date')c=textCanvas(new Date().toLocaleDateString('az'),'#000');else if(it.k==='chk')c=textCanvas('✓','#0a7a2f');
  else if(it.k==='img'){const f=(await FATools.pickFiles(false,'image/*'))[0];if(f){const bm=await createImageBitmap(f);c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;c.getContext('2d').drawImage(bm,0,0)}}
  if(!c)return;const s={c,page:pageNo,x:.3,y:.4,w:.35};s.h=s.w*c.height/c.width;stamps.push(s);sel=s;render()};
 const askText=()=>new Promise(res=>{const d=document.createElement('div');d.className='fsheet';d.innerHTML=`<div class="box" style="padding:16px"><h3 style="margin:0 0 10px">Mətn</h3><input type="text" id="ptT" style="width:100%;min-height:46px;border-radius:12px;border:0;background:var(--bg3);color:var(--ink);padding:0 12px;font-size:16px"><div style="display:flex;gap:8px;margin-top:12px"><button class="it" data-x style="justify-content:center;background:var(--bg3);border-radius:12px">Ləğv et</button><button class="it" data-ok style="justify-content:center;background:var(--acc);color:#2a0d16;border-radius:12px;font-weight:700">Əlavə et</button></div></div>`;
  document.body.appendChild(d);const i=d.querySelector('#ptT');i.focus();d.onclick=e=>{const b=e.target.closest('button');if(b||e.target===d){const v=b&&b.dataset.ok!=null?i.value.trim():'';d.remove();res(v)}}});
 const render=async()=>{
  const p=await pdfState.doc.getPage(pageNo),v1=p.getViewport({scale:1}),W=Math.min(P.bd.clientWidth-24,800),vp=p.getViewport({scale:W/v1.width*Math.min(2,devicePixelRatio||1)});
  P.bd.innerHTML=`<div class="row"><button class="btn" data-pp ${pageNo>1?'':'disabled'}>‹</button><span style="flex:1;text-align:center">Səhifə ${pageNo} / ${pdfState.n}</span><button class="btn" data-np ${pageNo<pdfState.n?'':'disabled'}>›</button></div>
  <div class="stage" style="width:${W}px"><canvas class="pgc" width="${vp.width}" height="${vp.height}"></canvas></div>
  ${sel?`<div class="row"><span>Ölçü</span><input type="range" min="5" max="90" value="${Math.round(sel.w*100)}" id="ptS"><button class="btn" data-del style="flex:none">🗑</button></div>`:'<p style="color:var(--mute)">Əlavə et düyməsini bas, sonra elementi barmaqla yerinə sürüşdür.</p>'}`;
  const cv=P.bd.querySelector('.pgc');await p.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
  const stg=P.bd.querySelector('.stage'),H=W*v1.height/v1.width;
  for(const s of stamps.filter(s=>s.page===pageNo)){const d=document.createElement('div');d.className='stamp';d.style.cssText=`left:${s.x*W}px;top:${s.y*H}px;width:${s.w*W}px;height:${s.h*W}px;${s===sel?'':'border-color:transparent'}`;
   const im=new Image();im.src=s.c.toDataURL();d.appendChild(im);stg.appendChild(d);
   d.onpointerdown=e=>{e.preventDefault();sel=s;d.setPointerCapture(e.pointerId);const sx=e.clientX,sy=e.clientY,x0=s.x,y0=s.y;stg.querySelectorAll('.stamp').forEach(z=>z.style.borderColor='transparent');d.style.borderColor='';
    d.onpointermove=m=>{s.x=Math.max(0,Math.min(1-s.w,x0+(m.clientX-sx)/W));s.y=Math.max(0,Math.min(1-s.h*W/H,y0+(m.clientY-sy)/H));d.style.left=s.x*W+'px';d.style.top=s.y*H+'px'};
    d.onpointerup=()=>{d.onpointermove=null;render()}}}
  const r=P.bd.querySelector('#ptS');if(r)r.oninput=()=>{const ratio=sel.h/sel.w;sel.w=+r.value/100;sel.h=sel.w*ratio;const el=[...stg.querySelectorAll('.stamp')][stamps.filter(s=>s.page===pageNo).indexOf(sel)];if(el){el.style.width=sel.w*W+'px';el.style.height=sel.h*W+'px'}};
  P.ft.innerHTML=`<button class="btn" data-add>+ Əlavə et</button><button class="btn p" data-save ${stamps.length?'':'disabled'}>Saxla</button>`;
 };
 P.el.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.pp!=null){pageNo--;sel=null;render()}else if(b.dataset.np!=null){pageNo++;sel=null;render()}
  else if(b.dataset.add!=null)pickStamp();
  else if(b.dataset.del!=null){stamps=stamps.filter(s=>s!==sel);sel=null;render()}
  else if(b.dataset.save!=null){busy(true,'Saxlanılır…');
   try{for(const s of stamps){const pg=src.getPage(s.page-1),{width:pw,height:ph}=pg.getSize(),rot=(pg.getRotation().angle||0)%360;
     const png=await src.embedPng(await (await new Promise(r=>s.c.toBlob(r,'image/png'))).arrayBuffer());
     // görünən ölçülər (döndərilmiş səhifə)
     const vw=rot%180?ph:pw,vh=rot%180?pw:ph,w=s.w*vw,h=s.h*vw,vx=s.x*vw,vy=s.y*vh;
     const {degrees}=PDFLib;
     if(!rot)pg.drawImage(png,{x:vx,y:ph-vy-h,width:w,height:h});
     else if(rot===90)pg.drawImage(png,{x:vy+h,y:vx,width:w,height:h,rotate:degrees(90)});
     else if(rot===180)pg.drawImage(png,{x:pw-vx,y:vy+h,width:w,height:h,rotate:degrees(180)});
     else pg.drawImage(png,{x:pw-vy-h,y:ph-vx,width:w,height:h,rotate:degrees(270)});}
    const blob=pdfBlob(await src.save());busy(false);P.close();FATools.deliver(blob,outName(cur.name,'_imzali'))}
   catch(err){busy(false);T(err.message)}}
 };
 render();
}
function textCanvas(t,color){const c=document.createElement('canvas'),x=c.getContext('2d'),fs=96;x.font=`600 ${fs}px Roboto,sans-serif`;const w=Math.ceil(x.measureText(t).width)+20;c.width=w;c.height=fs*1.3;
 x.font=`600 ${fs}px Roboto,sans-serif`;x.fillStyle=color;x.textBaseline='middle';x.fillText(t,10,c.height/2);return c}
function sigPad(){return new Promise(res=>{
 const d=document.createElement('div');d.className='fsheet';
 d.innerHTML=`<div class="box" style="padding:14px"><h3 style="margin:0 0 8px">İmzanı çək</h3><canvas class="pad" style="background:#fff;border-radius:12px;touch-action:none;width:100%;height:220px;display:block"></canvas>
 <div style="display:flex;gap:8px;margin-top:10px;align-items:center">${['#000000','#1a3fb5','#c00000'].map((c,i)=>`<button data-c="${c}" style="width:34px;height:34px;border-radius:50%;background:${c};border:3px solid ${i?'transparent':'#ff8fa3'}"></button>`).join('')}<span style="flex:1"></span><button data-clr class="it" style="width:auto;min-height:44px">Təmizlə</button></div>
 <div style="display:flex;gap:8px;margin-top:10px"><button class="it" data-x style="justify-content:center;background:var(--bg3);border-radius:12px">Ləğv et</button><button class="it" data-ok style="justify-content:center;background:var(--acc);color:#2a0d16;border-radius:12px;font-weight:700">Hazır</button></div></div>`;
 document.body.appendChild(d);const cv=d.querySelector('canvas'),r=cv.getBoundingClientRect(),k=2;cv.width=r.width*k;cv.height=r.height*k;const x=cv.getContext('2d');
 x.lineCap=x.lineJoin='round';x.lineWidth=3.2*k;x.strokeStyle='#000';let drawing=false,any=false,last=null,minX=1e9,minY=1e9,maxX=0,maxY=0;
 const pt=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)*k,(e.clientY-b.top)*k]};
 cv.onpointerdown=e=>{drawing=true;cv.setPointerCapture(e.pointerId);last=pt(e)};
 cv.onpointermove=e=>{if(!drawing)return;const p=pt(e);x.beginPath();x.moveTo(...last);x.lineTo(...p);x.stroke();last=p;any=true;minX=Math.min(minX,p[0]);minY=Math.min(minY,p[1]);maxX=Math.max(maxX,p[0]);maxY=Math.max(maxY,p[1])};
 cv.onpointerup=()=>drawing=false;
 d.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.c){x.strokeStyle=b.dataset.c;d.querySelectorAll('[data-c]').forEach(z=>z.style.borderColor=z===b?'#ff8fa3':'transparent')}
  else if(b.dataset.clr!=null){x.clearRect(0,0,cv.width,cv.height);any=false;minX=minY=1e9;maxX=maxY=0}
  else if(b.dataset.x!=null){d.remove();res(null)}
  else if(b.dataset.ok!=null){d.remove();if(!any)return res(null);const p=12,w=maxX-minX+p*2,h=maxY-minY+p*2,o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(cv,minX-p,minY-p,w,h,0,0,w,h);res(o)}};
})}

HOOKS.open.push((file,kind)=>{if(kind!=='pdf')return;
 addTool('ptPages','Səhifələr',`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="9" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,pages);
 addTool('ptSign','İmza / mətn',`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 17c3-1 4-8 6-8s0 8 2 8 3-4 4-4 1 3 3 3h3"/><path d="M3 21h18"/></svg>`,sign);
 
});
window.FAPdfTools={merge,imagesToPdf,pages,sign};
})();
