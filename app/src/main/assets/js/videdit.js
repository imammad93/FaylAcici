/* Video / səs redaktoru — window.FAVidEdit = { open(file), convert(file, to) }
   Video: kəs (trim), ortadan hissə sil, birləşdir, kadr (crop/nisbət), döndər, güzgü, sürət, səs (söndür/səviyyə/musiqi/fade),
          filtrlər, mətn, kadr şəkli, GIF, keyfiyyət/ölçü. İxrac: video oynadılaraq canvas+WebAudio → MediaRecorder (MP4 və ya WebM).
   Səs: dalğa forması, kəs, səviyyə, fade, sürət → WAV (dəqiq, sürətli) və ya M4A/WebM. */
(function(){
const CSS=`
#ve{position:fixed;inset:0;z-index:40;background:#111;color:#fff;display:flex;flex-direction:column;font:15px/1.4 Roboto,system-ui,sans-serif}
#ve button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
#ve .top{display:flex;align-items:center;gap:4px;padding:6px;padding-top:max(6px,env(safe-area-inset-top));background:#1b1b1f}
#ve .top b{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:500}
#ve .ib{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font-size:20px}
#ve .ok{background:#ff8fa3;color:#2a0d16;font-weight:700;border-radius:12px;padding:0 16px;height:40px}
#ve .stage{flex:1;min-height:0;display:grid;place-items:center;background:#000;position:relative}
#ve .stage canvas{max-width:100%;max-height:100%}
#ve .tl{padding:8px 12px 4px;background:#1b1b1f}
#ve .tlbar{position:relative;height:46px;border-radius:8px;background:#2a2a30;overflow:hidden;touch-action:none}
#ve .tlbar canvas.wave,#ve .tlbar .thumbs{position:absolute;inset:0;width:100%;height:100%}
#ve .tlbar .thumbs{display:flex}#ve .tlbar .thumbs img{flex:1;min-width:0;height:100%;object-fit:cover;opacity:.75}
#ve .tlbar .dim{position:absolute;top:0;bottom:0;background:#000b}
#ve .tlbar .cut{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(45deg,#ff3b30aa 0 6px,#0008 6px 12px)}
#ve .tlbar .h{position:absolute;top:0;bottom:0;width:16px;margin-left:-8px;background:#ff8fa3;border-radius:4px;touch-action:none}
#ve .tlbar .ph{position:absolute;top:-2px;bottom:-2px;width:3px;margin-left:-1px;background:#fff;box-shadow:0 0 4px #000}
#ve .tinfo{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#aaa;padding:4px 2px}
#ve .tinfo .pl{width:44px;height:36px;font-size:18px;color:#fff}
#ve .panel{background:#1b1b1f;padding:4px 8px calc(8px + env(safe-area-inset-bottom))}
#ve .row{display:flex;gap:6px;overflow-x:auto;padding:4px 2px;align-items:center;scrollbar-width:none}
#ve .row::-webkit-scrollbar{display:none}
#ve .chip{flex:none;min-height:40px;padding:0 14px;border-radius:999px;background:#2a2a30;font-size:14px;white-space:nowrap}
#ve .chip.on{background:#ff8fa3;color:#2a0d16;font-weight:700}
#ve .tabs .chip{background:none;border-radius:10px;font-size:13px;min-width:58px;padding:6px 8px}
#ve .tabs .chip.on{background:#ffffff14;color:#ff8fa3}
#ve .sl{display:flex;align-items:center;gap:10px;padding:2px 6px}
#ve .sl label{width:96px;font-size:13px;color:#ccc;flex:none}
#ve .sl input[type=range]{flex:1;accent-color:#ff8fa3;height:32px}
#ve .sl output{width:48px;text-align:right;font-size:13px;color:#aaa}
#ve .hint{font-size:13px;color:#aaa;padding:2px 8px;margin:0}
#ve .sw{flex:none;width:32px;height:32px;border-radius:50%;border:2px solid #fff3}#ve .sw.on{border-color:#fff}
#ve .dlg{position:absolute;inset:0;background:#000c;display:grid;place-items:center;z-index:5;padding:16px}
#ve .dlg>div{background:#24242a;border-radius:18px;padding:18px;width:100%;max-width:420px;max-height:90%;overflow:auto}
#ve .dlg h3{margin:0 0 10px;font-size:18px}
#ve .dlg .btns{display:flex;gap:8px;margin-top:14px;justify-content:flex-end;flex-wrap:wrap}
#ve .dlg .btn{min-height:44px;padding:0 16px;border-radius:12px;background:#33333b}
#ve .dlg .btn.p{background:#ff8fa3;color:#2a0d16;font-weight:700}
#ve .dlg textarea{width:100%;background:#111;color:#fff;border:1px solid #444;border-radius:10px;padding:10px;font:16px Roboto,sans-serif}
#ve .prog{height:10px;border-radius:5px;background:#333;overflow:hidden;margin:12px 0 6px}#ve .prog i{display:block;height:100%;background:#ff8fa3;width:0}
#ve .clips{display:flex;gap:6px;overflow-x:auto;padding:4px 2px}
#ve .clips span{flex:none;background:#2a2a30;border-radius:10px;padding:6px 10px;font-size:13px;display:flex;gap:6px;align-items:center}
`;
const COLORS=['#ffffff','#000000','#ff3b30','#ffcc00','#34c759','#007aff','#ff2d92'];
const FILT=[['none','Orijinal',{}],['bw','Ağ-qara',{sat:-100}],['sepia','Sepia',{sepia:80}],['warm','İsti',{sat:15,hue:-8,bright:5}],['cold','Soyuq',{hue:12,sat:-5}],['vivid','Canlı',{sat:50,contrast:15}],['drama','Dramatik',{contrast:40,sat:-20,bright:-5}],['fade','Solğun',{contrast:-25,sat:-30,bright:8}]];
const RATIOS=[['orig','Orijinal',0],['1:1','1:1',1],['9:16','9:16',9/16],['16:9','16:9',16/9],['4:5','4:5',.8]];
const RES=[[0,'Orijinal'],[1080,'1080p'],[720,'720p'],[480,'480p']];
const fmtT=t=>{t=Math.max(0,t||0);const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(1)};
let V=null;

function cssF(a){const f=[];const b=1+(a.bright||0)/100;if(b!==1)f.push(`brightness(${b})`);if(a.contrast)f.push(`contrast(${1+a.contrast/100})`);if(a.sat)f.push(`saturate(${Math.max(0,1+a.sat/100)})`);if(a.sepia)f.push(`sepia(${a.sepia/100})`);if(a.hue)f.push(`hue-rotate(${a.hue}deg)`);return f.join(' ')||'none'}
function effAdj(st){const a=Object.assign({},(FILT.find(f=>f[0]===st.filter)||[,,{}])[2]);for(const k in st.adj)a[k]=(a[k]||0)+st.adj[k];return a}
/* kadr həndəsəsi: mənbə ölçüsü → kəsilmiş sahə və çıxış ölçüsü */
function geom(vw,vh,st,maxH){
 const r=st.rot%2,W0=r?vh:vw,H0=r?vw:vh;let cw=W0,ch=H0;
 if(st.ratio){if(W0/H0>st.ratio)cw=H0*st.ratio;else ch=W0/st.ratio}
 let ow=cw,oh=ch;const lim=maxH||0;if(lim&&Math.min(ow,oh)>lim){const k=lim/Math.min(ow,oh);ow*=k;oh*=k}
 ow=Math.max(2,Math.round(ow/2)*2);oh=Math.max(2,Math.round(oh/2)*2);
 return{W0,H0,cw,ch,ow,oh};
}
function drawFrame(x,src,vw,vh,st,G,t){
 const {ow,oh,cw,ch}=G;x.save();x.fillStyle='#000';x.fillRect(0,0,ow,oh);
 x.filter=cssF(effAdj(st));const k=ow/cw;
 x.translate(ow/2,oh/2);x.scale(k*(st.fh?-1:1),k*(st.fv?-1:1));x.rotate(st.rot*Math.PI/2);
 x.drawImage(src,-vw/2,-vh/2,vw,vh);x.restore();
 for(const L of st.texts){if(L.from!=null&&(t<L.from||t>L.to))continue;
  const fs=L.s*Math.min(ow,oh);x.save();x.font=`700 ${fs}px Roboto,sans-serif`;x.textAlign='center';x.textBaseline='middle';
  const y=L.pos==='top'?fs*1.1:L.pos==='mid'?oh/2:oh-fs*1.1,lines=L.v.split('\n'),lh=fs*1.2,y0=y-(lines.length-1)*lh/2;
  if(L.bg){const w=Math.max(...lines.map(l=>x.measureText(l).width));x.fillStyle='#000a';x.fillRect(ow/2-w/2-fs*.3,y0-lh/2,w+fs*.6,lh*lines.length)}
  lines.forEach((l,i)=>{x.lineWidth=fs*.12;x.strokeStyle='#000';x.lineJoin='round';if(!L.bg)x.strokeText(l,ow/2,y0+i*lh);x.fillStyle=L.c;x.fillText(l,ow/2,y0+i*lh)});x.restore()}
}
function kept(st,dur){ // saxlanan hissələr
 let segs=[[st.a,st.b]];
 for(const [c1,c2] of st.cuts.slice().sort((p,q)=>p[0]-q[0])){const n=[];for(const [a,b] of segs){if(c2<=a||c1>=b){n.push([a,b]);continue}if(c1>a)n.push([a,c1]);if(c2<b)n.push([c2,b])}segs=n}
 return segs.filter(([a,b])=>b-a>0.05);
}
const keptDur=(st)=>kept(st).reduce((s,[a,b])=>s+b-a,0)/st.speed;

/* ---------- açılış ---------- */
async function open(file){
 if(V)close(true);
 if(!document.getElementById('veCss')){const s=document.createElement('style');s.id='veCss';s.textContent=CSS;document.head.appendChild(s)}
 const isAudio=/^audio\//.test(file.type)||kindByExt(ext(file.name))==='aud';
 const root=document.createElement('div');root.id='ve';document.body.appendChild(root);
 const url=URL.createObjectURL(file);
 const el=document.createElement(isAudio?'audio':'video');el.src=url;el.preload='auto';el.playsInline=true;el.crossOrigin='anonymous';
 busy(true,'Yüklənir…');
 try{await new Promise((ok,no)=>{el.onloadedmetadata=ok;el.onerror=()=>no(new Error('Bu fayl oynadıla bilmir'));setTimeout(()=>no(new Error('Fayl açılmadı')),20000)})}
 catch(e){busy(false);root.remove();URL.revokeObjectURL(url);FASave.toast(e.message);return}
 let dur=el.duration;if(!isFinite(dur)){el.currentTime=1e9;await new Promise(r=>el.ondurationchange=r);dur=el.duration;el.currentTime=0}
 busy(false);
 V={file,url,el,isAudio,dur,root,st:{a:0,b:dur,cuts:[],rot:0,fh:false,fv:false,ratio:0,speed:1,vol:1,mute:false,music:null,mvol:.5,fin:0,fout:0,filter:'none',adj:{},texts:[],res:0,q:'mid',fmt:'auto'},
  extra:[],tab:'trim',dirty:false};
 root.innerHTML=`<div class="top"><button class="ib" data-a="close" aria-label="Bağla">✕</button><b>${esc(file.name)}</b><button class="ok" data-a="export">Hazır</button></div>
 <div class="stage">${isAudio?'<canvas id="veWave" style="width:100%;height:100%"></canvas>':'<canvas id="veC"></canvas>'}</div>
 <div class="tl"><div class="tlbar" id="veBar">${isAudio?'':'<div class="thumbs" id="veTh"></div>'}<canvas class="wave" id="veW"></canvas></div>
 <div class="tinfo"><span id="veT0"></span><button class="pl" id="vePlay" aria-label="Oynat">▶</button><span id="veT1"></span></div></div>
 <div class="panel"><div id="veP"></div><div class="row tabs" id="veTabs"></div></div>`;
 const tabs=isAudio?[['trim','Kəs'],['aud','Səs'],['spd','Sürət']]:[['trim','Kəs'],['frame','Kadr'],['flt','Filtr'],['txt','Mətn'],['aud','Səs'],['spd','Sürət'],['more','Əlavə']];
 root.querySelector('#veTabs').innerHTML=tabs.map(t=>`<button class="chip" data-t="${t[0]}">${t[1]}</button>`).join('');
 root.querySelector('#veTabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b)setTab(b.dataset.t)};
 root.querySelector('.top').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;if(b.dataset.a==='close')tryClose();else exportDlg()};
 root.querySelector('#vePlay').onclick=togglePlay;
 el.addEventListener('timeupdate',()=>{if(!V)return;const st=V.st;
  if(!el.paused){for(const [c1,c2] of st.cuts)if(el.currentTime>=c1&&el.currentTime<c2-.05)el.currentTime=c2;if(el.currentTime>=st.b){el.pause();el.currentTime=st.a}}
  drawTl()});
 el.addEventListener('play',()=>{V&&(V.root.querySelector('#vePlay').textContent='⏸');loop()});el.addEventListener('pause',()=>V&&(V.root.querySelector('#vePlay').textContent='▶'));
 el.addEventListener('seeked',()=>preview());
 bindTl();setTab('trim');
 if(isAudio)waveform();else{await seek(Math.min(.1,dur/2));thumbs()}
 new ResizeObserver(()=>{if(V){preview();drawTl();if(V.isAudio)drawWave()}}).observe(root.querySelector('.stage'));
}
function seek(t){const el=V.el;return new Promise(r=>{const done=()=>{el.removeEventListener('seeked',done);r()};el.addEventListener('seeked',done);el.currentTime=Math.max(0,Math.min(V.dur-0.01,t));setTimeout(done,1500)})}
function togglePlay(){const el=V.el;if(el.paused){if(el.currentTime<V.st.a||el.currentTime>=V.st.b-.05)el.currentTime=V.st.a;el.playbackRate=V.st.speed;el.volume=V.st.mute?0:Math.min(1,V.st.vol);el.play().catch(()=>{})}else el.pause()}
function loop(){if(!V||V.el.paused)return;preview();(V.el.requestVideoFrameCallback?V.el.requestVideoFrameCallback(()=>loop()):requestAnimationFrame(loop))}
function preview(){if(!V||V.isAudio)return;const el=V.el,cv=V.root.querySelector('#veC'),stage=V.root.querySelector('.stage');if(!el.videoWidth)return;
 const G=geom(el.videoWidth,el.videoHeight,V.st,0),k=Math.min((stage.clientWidth-8)/G.ow,(stage.clientHeight-8)/G.oh,1)*Math.min(2,devicePixelRatio||1);
 const g2=Object.assign({},G,{ow:Math.round(G.ow*k),oh:Math.round(G.oh*k),cw:G.cw,ch:G.ch});cv.width=g2.ow;cv.height=g2.oh;
 cv.style.width=g2.ow/Math.min(2,devicePixelRatio||1)+'px';cv.style.height=g2.oh/Math.min(2,devicePixelRatio||1)+'px';
 drawFrame(cv.getContext('2d'),el,el.videoWidth,el.videoHeight,V.st,g2,el.currentTime)}

/* ---------- zaman xətti ---------- */
function drawTl(){if(!V)return;const st=V.st,d=V.dur,bar=V.root.querySelector('#veBar');
 bar.querySelectorAll('.dim,.cut,.h,.ph').forEach(e=>e.remove());
 const P=x=>(x/d*100)+'%';
 bar.insertAdjacentHTML('beforeend',`<div class="dim" style="left:0;width:${P(st.a)}"></div><div class="dim" style="left:${P(st.b)};right:0"></div>${st.cuts.map(c=>`<div class="cut" style="left:${P(c[0])};width:${P(c[1]-c[0])}"></div>`).join('')}<div class="h" data-h="a" style="left:${P(st.a)}"></div><div class="h" data-h="b" style="left:${P(st.b)}"></div><div class="ph" style="left:${P(V.el.currentTime)}"></div>`);
 V.root.querySelector('#veT0').textContent=fmtT(V.el.currentTime)+' / '+fmtT(V.dur);
 V.root.querySelector('#veT1').textContent='Nəticə: '+fmtT(keptDur(st)+V.extra.reduce((s,x)=>s+x.dur/st.speed,0));
}
function bindTl(){const bar=V.root.querySelector('#veBar');let drag=null;
 const tAt=e=>{const r=bar.getBoundingClientRect();return Math.max(0,Math.min(V.dur,(e.clientX-r.left)/r.width*V.dur))};
 bar.addEventListener('pointerdown',e=>{bar.setPointerCapture(e.pointerId);const h=e.target.closest('.h');drag=h?h.dataset.h:'ph';if(drag!=='ph')V.dirty=true;move(e)});
 const move=e=>{if(!drag)return;const t=tAt(e),st=V.st;
  if(drag==='a')st.a=Math.min(t,st.b-.2);else if(drag==='b')st.b=Math.max(t,st.a+.2);
  V.el.currentTime=drag==='ph'?t:drag==='a'?st.a:st.b;drawTl()};
 bar.addEventListener('pointermove',move);bar.addEventListener('pointerup',()=>drag=null);bar.addEventListener('pointercancel',()=>drag=null)}
async function thumbs(){const el=document.createElement('video');el.src=V.url;el.muted=true;el.preload='auto';const me=V;
 try{await new Promise((r,j)=>{el.onloadeddata=r;el.onerror=j;setTimeout(j,8000)})}catch(e){return}
 const n=8,box=V.root.querySelector('#veTh'),c=document.createElement('canvas');c.height=60;c.width=Math.round(60*el.videoWidth/el.videoHeight)||80;
 for(let i=0;i<n&&V===me;i++){await new Promise(r=>{el.onseeked=r;el.currentTime=V.dur*(i+.5)/n;setTimeout(r,1500)});c.getContext('2d').drawImage(el,0,0,c.width,c.height);const im=new Image();im.src=c.toDataURL('image/jpeg',.6);box.appendChild(im)}
 el.removeAttribute('src');el.load()}
async function waveform(){
 try{busy(true,'Dalğa forması…');const ctx=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,44100);
  V.buf=await ctx.decodeAudioData(await V.file.arrayBuffer());busy(false);drawWave()}catch(e){busy(false)}}
function drawWave(){if(!V||!V.buf)return;for(const id of ['#veW','#veWave']){const cv=V.root.querySelector(id);if(!cv)continue;const W=cv.clientWidth*2,H=cv.clientHeight*2;cv.width=W;cv.height=H;
 const x=cv.getContext('2d'),d=V.buf.getChannelData(0),step=Math.max(1,Math.floor(d.length/W));x.fillStyle=id==='#veW'?'#ff8fa388':'#ff8fa3';
 for(let i=0;i<W;i++){let mx=0;for(let j=i*step,e=Math.min(d.length,j+step);j<e;j+=4){const v=Math.abs(d[j]);if(v>mx)mx=v}const h=Math.max(1,mx*H*.95);x.fillRect(i,(H-h)/2,1,h)}}}

/* ---------- panellər ---------- */
function setTab(t){V.tab=t;const st=V.st,P=V.root.querySelector('#veP');V.root.querySelectorAll('#veTabs .chip').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
 const sl=(k,l,mn,mx,v,stp=1,f=x=>x)=>`<div class="sl"><label>${l}</label><input type="range" min="${mn}" max="${mx}" step="${stp}" value="${v}" data-k="${k}"><output>${f(v)}</output></div>`;
 let h='';
 if(t==='trim')h=`<p class="hint">Çəhrayı tutacaqları sürüşdürüb başlanğıc və sonu seç.</p><div class="row"><button class="chip" data-g="seta">Başlanğıc = indi</button><button class="chip" data-g="setb">Son = indi</button><button class="chip" data-g="cut">✂ Ortadan sil</button>${st.cuts.length?`<button class="chip" data-g="uncut">Silinənləri qaytar (${st.cuts.length})</button>`:''}<button class="chip" data-g="rst">Sıfırla</button></div>`;
 else if(t==='frame')h=`<div class="row">${RATIOS.map(r=>`<button class="chip ${st.ratio===r[2]?'on':''}" data-r="${r[2]}">${r[1]}</button>`).join('')}</div><div class="row"><button class="chip" data-g="rot">⟳ 90°</button><button class="chip ${st.fh?'on':''}" data-g="fh">⇋ Güzgü</button><button class="chip ${st.fv?'on':''}" data-g="fv">⇅ Şaquli</button></div>`;
 else if(t==='flt')h=`<div class="row">${FILT.map(f=>`<button class="chip ${st.filter===f[0]?'on':''}" data-f="${f[0]}">${f[1]}</button>`).join('')}</div>${sl('bright','Parlaqlıq',-60,60,st.adj.bright||0)}${sl('contrast','Kontrast',-60,60,st.adj.contrast||0)}${sl('sat','Doyma',-100,100,st.adj.sat||0)}`;
 else if(t==='txt')h=`<div class="row"><button class="chip" data-g="addtxt">+ Mətn / başlıq</button>${st.texts.map((L,i)=>`<button class="chip" data-tx="${i}">✎ ${esc(L.v.slice(0,12))}</button>`).join('')}</div><p class="hint">Mətn bütün videoda və ya seçdiyin hissədə görünür.</p>`;
 else if(t==='aud')h=`<div class="row"><button class="chip ${st.mute?'on':''}" data-g="mute">🔇 Səssiz</button>${V.isAudio?'':`<button class="chip" data-g="music">🎵 ${st.music?esc(st.music.name.slice(0,14)):'Musiqi əlavə et'}</button>${st.music?'<button class="chip" data-g="nomusic">Musiqini sil</button>':''}<button class="chip" data-g="xaud">Səsi ayrıca çıxar</button>`}</div>
  ${sl('vol','Səs səviyyəsi',0,200,Math.round(st.vol*100),5,v=>v+'%')}${st.music?sl('mvol','Musiqi səsi',0,100,Math.round(st.mvol*100),5,v=>v+'%'):''}${sl('fin','Fade-in (san)',0,5,st.fin,.5)}${sl('fout','Fade-out (san)',0,5,st.fout,.5)}`;
 else if(t==='spd')h=`<div class="row">${[.25,.5,.75,1,1.25,1.5,2,3,4].map(s=>`<button class="chip ${st.speed===s?'on':''}" data-s="${s}">${s}x</button>`).join('')}</div><p class="hint">${V.isAudio?'':'Sürət dəyişəndə səsin tonu qorunur.'}</p>`;
 else if(t==='more')h=`<div class="row"><button class="chip" data-g="addclip">+ Video birləşdir</button><button class="chip" data-g="shot">📷 Kadr şəkli</button><button class="chip" data-g="gif">GIF yarat</button></div>${V.extra.length?`<div class="clips">${V.extra.map((c,i)=>`<span>${i+2}. ${esc(c.file.name.slice(0,16))} <button data-rmc="${i}">✕</button></span>`).join('')}</div>`:''}`;
 P.innerHTML=h;
 P.onclick=async e=>{const b=e.target.closest('button');if(!b)return;V.dirty=true;const el=V.el;
  if(b.dataset.g){const g=b.dataset.g;
   if(g==='seta')st.a=Math.min(el.currentTime,st.b-.2);else if(g==='setb')st.b=Math.max(el.currentTime,st.a+.2);
   else if(g==='cut')cutDlg();else if(g==='uncut')st.cuts=[];else if(g==='rst'){st.a=0;st.b=V.dur;st.cuts=[]}
   else if(g==='rot'){st.rot=(st.rot+1)%4}else if(g==='fh')st.fh=!st.fh;else if(g==='fv')st.fv=!st.fv;
   else if(g==='addtxt')textDlg();else if(g==='mute')st.mute=!st.mute;
   else if(g==='music'){const f=(await FATools.pickFiles(false,'audio/*'))[0];if(f)st.music=f}else if(g==='nomusic')st.music=null;
   else if(g==='xaud')return extractAudio(V.file);
   else if(g==='addclip'){const fs=await FATools.pickFiles(true,'video/*');for(const f of fs){const d=await probe(f);if(d)V.extra.push({file:f,dur:d});else FASave.toast(f.name+' oynadıla bilmir')}}
   else if(g==='shot')return shot();else if(g==='gif')return gifDlg();
   setTab(t);drawTl();preview();return}
  if(b.dataset.r!=null){st.ratio=+b.dataset.r}else if(b.dataset.f){st.filter=b.dataset.f}else if(b.dataset.s){st.speed=+b.dataset.s;el.playbackRate=st.speed}
  else if(b.dataset.tx!=null)textDlg(+b.dataset.tx);else if(b.dataset.rmc!=null)V.extra.splice(+b.dataset.rmc,1);
  setTab(t);drawTl();preview()};
 P.oninput=e=>{const i=e.target;if(i.type!=='range')return;const k=i.dataset.k,v=+i.value;V.dirty=true;
  i.nextElementSibling.textContent=['vol','mvol'].includes(k)?v+'%':v;
  if(k==='vol'){st.vol=v/100;V.el.volume=Math.min(1,st.vol)}else if(k==='mvol')st.mvol=v/100;else if(k==='fin')st.fin=v;else if(k==='fout')st.fout=v;else st.adj[k]=v;preview()};
 drawTl();
}
function dlg(html){const d=document.createElement('div');d.className='dlg';d.innerHTML=`<div>${html}</div>`;V.root.appendChild(d);return d}
function cutDlg(){const st=V.st,t=V.el.currentTime;let a=Math.max(st.a,t-1),b=Math.min(st.b,t+1);
 const d=dlg(`<h3>Ortadan hissə sil</h3><p class="hint">Silinəcək hissəni seç (saniyə):</p>
 <div class="sl"><label>Başlanğıc</label><input type="range" min="0" max="${V.dur}" step=".1" value="${a}" id="ca"><output>${fmtT(a)}</output></div>
 <div class="sl"><label>Son</label><input type="range" min="0" max="${V.dur}" step=".1" value="${b}" id="cb"><output>${fmtT(b)}</output></div>
 <div class="btns"><button class="btn" data-x>Ləğv et</button><button class="btn p" data-ok>Sil</button></div>`);
 d.oninput=e=>{const i=e.target;i.nextElementSibling.textContent=fmtT(+i.value);if(i.id==='ca')a=+i.value;else b=+i.value;V.el.currentTime=+i.value};
 d.onclick=e=>{const x=e.target.closest('button');if(!x)return;if(x.dataset.ok!=null&&b-a>.1){st.cuts.push([Math.min(a,b),Math.max(a,b)]);V.dirty=true}d.remove();setTab('trim')}}
function textDlg(i){const st=V.st,L=i!=null?st.texts[i]:{v:'',c:'#ffffff',s:.07,pos:'bot',bg:false,from:null,to:null};let c=L.c,pos=L.pos,bg=L.bg,part=L.from!=null;
 const d=dlg(`<h3>Mətn</h3><textarea rows="2" id="vtx">${esc(L.v)}</textarea>
 <div class="row">${COLORS.map(x=>`<button class="sw ${x===c?'on':''}" style="background:${x}" data-c="${x}"></button>`).join('')}</div>
 <div class="row">${[['top','Yuxarı'],['mid','Orta'],['bot','Aşağı']].map(p=>`<button class="chip ${pos===p[0]?'on':''}" data-p="${p[0]}">${p[1]}</button>`).join('')}<button class="chip ${bg?'on':''}" data-bg>Fon</button></div>
 <div class="row"><button class="chip ${part?'':'on'}" data-w="all">Bütün video</button><button class="chip ${part?'on':''}" data-w="part">Yalnız kəsilmiş hissə</button></div>
 <div class="sl"><label>Ölçü</label><input type="range" min="3" max="20" value="${Math.round(L.s*100)}" id="vts"><output></output></div>
 <div class="btns">${i!=null?'<button class="btn" data-del>Sil</button>':''}<button class="btn" data-x>Ləğv et</button><button class="btn p" data-ok>Tətbiq et</button></div>`);
 d.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.c){c=b.dataset.c;d.querySelectorAll('.sw').forEach(s=>s.classList.toggle('on',s===b))}
  else if(b.dataset.p){pos=b.dataset.p;d.querySelectorAll('[data-p]').forEach(s=>s.classList.toggle('on',s===b))}
  else if(b.dataset.bg!=null){bg=!bg;b.classList.toggle('on',bg)}
  else if(b.dataset.w){part=b.dataset.w==='part';d.querySelectorAll('[data-w]').forEach(s=>s.classList.toggle('on',s===b))}
  else if(b.dataset.del!=null){st.texts.splice(i,1);d.remove();setTab('txt');preview()}
  else if(b.dataset.x!=null)d.remove();
  else if(b.dataset.ok!=null){const v=d.querySelector('#vtx').value.trim();d.remove();if(!v)return;
   const n={v,c,s:+d.querySelector('#vts').value/100,pos,bg,from:part?st.a:null,to:part?st.b:null};if(i!=null)st.texts[i]=n;else st.texts.push(n);V.dirty=true;setTab('txt');preview()}};
 setTimeout(()=>d.querySelector('#vtx').focus(),50)}
function probe(f){return new Promise(r=>{const v=document.createElement('video');v.preload='metadata';v.src=URL.createObjectURL(f);v.onloadedmetadata=()=>{const d=v.duration;URL.revokeObjectURL(v.src);r(isFinite(d)?d:0)};v.onerror=()=>r(0);setTimeout(()=>r(0),10000)})}

/* ---------- kadr, GIF, səs ---------- */
async function shot(){const el=V.el,G=geom(el.videoWidth,el.videoHeight,V.st,0),c=document.createElement('canvas');c.width=G.ow;c.height=G.oh;
 drawFrame(c.getContext('2d'),el,el.videoWidth,el.videoHeight,V.st,G,el.currentTime);
 const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.93));FATools.deliver(b,base(V.file)+'_kadr_'+fmtT(el.currentTime).replace(/[:.]/g,'-')+'.jpg')}
const base=f=>(f.name||'video').replace(/\.[^.]+$/,'');
function gifDlg(){const st=V.st;let fps=10,w=360;const len=Math.min(15,st.b-st.a);
 const d=dlg(`<h3>GIF yarat</h3><p class="hint">Seçilmiş hissədən (${fmtT(st.a)} – ${fmtT(st.a+len)}, maks. 15 san).</p>
 <div class="row">${[240,360,480].map(x=>`<button class="chip ${x===w?'on':''}" data-w="${x}">${x}px</button>`).join('')}</div>
 <div class="row">${[6,10,15].map(x=>`<button class="chip ${x===fps?'on':''}" data-f="${x}">${x} kadr/san</button>`).join('')}</div>
 <div class="prog"><i></i></div><div class="btns"><button class="btn" data-x>Ləğv et</button><button class="btn p" data-ok>Yarat</button></div>`);
 let stop=false;
 d.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.w){w=+b.dataset.w;d.querySelectorAll('[data-w]').forEach(s=>s.classList.toggle('on',s===b))}
  else if(b.dataset.f){fps=+b.dataset.f;d.querySelectorAll('[data-f]').forEach(s=>s.classList.toggle('on',s===b))}
  else if(b.dataset.x!=null){stop=true;d.remove()}
  else if(b.dataset.ok!=null){b.disabled=true;try{const blob=await makeGif(V.el,st,st.a,len,fps,w,p=>{d.querySelector('.prog i').style.width=p*100+'%';return stop});if(blob&&!stop){d.remove();FATools.deliver(blob,base(V.file)+'.gif')}}catch(err){FASave.toast('GIF alınmadı: '+err.message);d.remove()}}};
}
async function makeGif(el,st,start,len,fps,w,onp){
 await lib('gifenc.js');const {GIFEncoder,quantize,applyPalette}=gifenc;
 const G0=geom(el.videoWidth,el.videoHeight,st,0),k=w/G0.ow,G=Object.assign({},G0,{ow:Math.round(G0.ow*k/2)*2,oh:Math.round(G0.oh*k/2)*2});
 const c=document.createElement('canvas');c.width=G.ow;c.height=G.oh;const x=c.getContext('2d',{willReadFrequently:true});
 const enc=GIFEncoder(),n=Math.max(1,Math.round(len*fps/st.speed)),was=el.currentTime;el.pause();
 for(let i=0;i<n;i++){const t=start+i/fps*st.speed;await new Promise(r=>{const f=()=>{el.removeEventListener('seeked',f);r()};el.addEventListener('seeked',f);el.currentTime=t;setTimeout(f,1200)});
  drawFrame(x,el,el.videoWidth,el.videoHeight,st,G,t);const d=x.getImageData(0,0,G.ow,G.oh).data;const pal=quantize(d,256);enc.writeFrame(applyPalette(d,pal),G.ow,G.oh,{palette:pal,delay:Math.round(1000/fps)});
  if(onp&&onp((i+1)/n))return null}
 enc.finish();el.currentTime=was;return new Blob([enc.bytes()],{type:'image/gif'});
}
function wav(buf){const ch=buf.numberOfChannels,sr=buf.sampleRate,n=buf.length,o=new DataView(new ArrayBuffer(44+n*ch*2));let p=0;
 const S=s=>{for(const c of s)o.setUint8(p++,c.charCodeAt(0))},U32=v=>{o.setUint32(p,v,true);p+=4},U16=v=>{o.setUint16(p,v,true);p+=2};
 S('RIFF');U32(36+n*ch*2);S('WAVEfmt ');U32(16);U16(1);U16(ch);U32(sr);U32(sr*ch*2);U16(ch*2);U16(16);S('data');U32(n*ch*2);
 const cs=[...Array(ch)].map((_,i)=>buf.getChannelData(i));for(let i=0;i<n;i++)for(let c=0;c<ch;c++){const v=Math.max(-1,Math.min(1,cs[c][i]));o.setInt16(p,v<0?v*0x8000:v*0x7fff,true);p+=2}
 return new Blob([o],{type:'audio/wav'})}
async function renderAudio(buf,st){ // kəs + sil + sürət + səviyyə + fade → AudioBuffer (oflayn, sürətli)
 const segs=kept(st),sr=buf.sampleRate,ch=Math.min(2,buf.numberOfChannels),total=segs.reduce((s,[a,b])=>s+b-a,0)/st.speed;
 const ctx=new OfflineAudioContext(ch,Math.max(1,Math.ceil(total*sr)),sr),g=ctx.createGain();g.connect(ctx.destination);
 const vol=st.mute?0:st.vol;g.gain.setValueAtTime(st.fin?0:vol,0);if(st.fin)g.gain.linearRampToValueAtTime(vol,Math.min(st.fin,total));
 if(st.fout){g.gain.setValueAtTime(vol,Math.max(0,total-st.fout));g.gain.linearRampToValueAtTime(0,total)}
 let at=0;for(const [a,b] of segs){const s=ctx.createBufferSource();s.buffer=buf;s.playbackRate.value=st.speed;s.connect(g);s.start(at,a,b-a);at+=(b-a)/st.speed}
 return ctx.startRendering()}
async function extractAudio(file){
 busy(true,'Səs çıxarılır…');
 try{if(file.size>300*1024*1024)throw new Error('Fayl çox böyükdür');const ctx=new OfflineAudioContext(1,1,44100);const buf=await ctx.decodeAudioData(await file.arrayBuffer());
  const st=V&&V.file===file?V.st:{a:0,b:buf.duration,cuts:[],speed:1,vol:1,mute:false,fin:0,fout:0};const out=await renderAudio(buf,Object.assign({},st,{mute:false}));
  busy(false);FATools.deliver(wav(out),base(file)+'.wav')}
 catch(e){busy(false);FASave.toast('Bu videoda səs tapılmadı və ya oxunmadı')}}

/* ---------- ixrac ---------- */
function pickMime(audioOnly){const L=audioOnly?['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/webm;codecs=opus','audio/webm']:['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4;codecs=avc1,mp4a','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
 return window.MediaRecorder?L.find(m=>MediaRecorder.isTypeSupported(m))||'':''}
function exportDlg(){
 if(V.isAudio)return audioExport();
 const st=V.st,mime=pickMime(false);
 const d=dlg(`<h3>Videonu hazırla</h3><p class="hint">Uzunluq: ${fmtT(keptDur(st)+V.extra.reduce((s,x)=>s+x.dur/st.speed,0))} · Format: ${mime.includes('mp4')?'MP4':'WebM'}</p>
 <p class="hint" style="padding-top:8px">Ölçü</p><div class="row">${RES.map(r=>`<button class="chip ${st.res===r[0]?'on':''}" data-r="${r[0]}">${r[1]}</button>`).join('')}</div>
 <p class="hint">Keyfiyyət</p><div class="row">${[['low','Kiçik fayl'],['mid','Orta'],['high','Yüksək']].map(q=>`<button class="chip ${st.q===q[0]?'on':''}" data-q="${q[0]}">${q[1]}</button>`).join('')}</div>
 <p class="hint">Hazırlama video uzunluğu qədər vaxt aparır (video real vaxtda yenidən yazılır).</p>
 <div class="btns"><button class="btn" data-x>Ləğv et</button><button class="btn" data-share>Göndər</button><button class="btn p" data-save>Saxla</button></div>`);
 d.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.r!=null){st.res=+b.dataset.r;d.querySelectorAll('[data-r]').forEach(s=>s.classList.toggle('on',s===b))}
  else if(b.dataset.q){st.q=b.dataset.q;d.querySelectorAll('[data-q]').forEach(s=>s.classList.toggle('on',s===b))}
  else if(b.dataset.x!=null)d.remove();
  else{const share=b.dataset.share!=null;d.remove();const blob=await renderVideo();if(!blob)return;
   const name=base(V.file)+'_edited.'+(blob.type.includes('mp4')?'mp4':'webm');V.dirty=false;
   share?FASave.share(blob,name):FASave.saveAs(blob,name)}};
}
async function renderVideo(){
 const st=V.st,mime=pickMime(false);if(!mime||!HTMLCanvasElement.prototype.captureStream){FASave.toast('Bu telefonda video yazma dəstəklənmir');return null}
 V.el.pause();
 const clips=[{file:V.file,url:V.url,segs:kept(st)},...V.extra.map(x=>({file:x.file,url:URL.createObjectURL(x.file),segs:[[0,x.dur]],tmp:true}))];
 const total=clips.reduce((s,c)=>s+c.segs.reduce((a,[p,q])=>a+q-p,0),0)/st.speed;
 const G=geom(V.el.videoWidth,V.el.videoHeight,st,st.res);
 const cv=document.createElement('canvas');cv.width=G.ow;cv.height=G.oh;const x=cv.getContext('2d');
 const AC=new AudioContext(),dest=AC.createMediaStreamDestination(),master=AC.createGain();master.connect(dest);
 const vs=cv.captureStream(30),stream=new MediaStream([...vs.getVideoTracks(),...dest.stream.getAudioTracks()]);
 const px=G.ow*G.oh,br={low:.07,mid:.13,high:.22}[st.q]*px*30/8*8;
 const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:Math.max(4e5,Math.min(2e7,br)),audioBitsPerSecond:128000});
 const chunks=[];rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
 let music=null;if(st.music){music=new Audio(URL.createObjectURL(st.music));music.loop=true;const ms=AC.createMediaElementSource(music),mg=AC.createGain();mg.gain.value=st.mvol;ms.connect(mg).connect(master)}
 const vol=st.mute?0:st.vol;
 // fade
 master.gain.value=1;
 const d=dlg(`<h3>Hazırlanır…</h3><div class="prog"><i></i></div><p class="hint" id="vpt">0%</p><div class="btns"><button class="btn" data-x>Ləğv et</button></div>`);
 let cancel=false;d.querySelector('[data-x]').onclick=()=>{cancel=true};
 let done=0,started=false;const t0=AC.currentTime;
 const fadeAt=()=>{const el=done;let g=1;if(st.fin&&el<st.fin)g=el/st.fin;if(st.fout&&total-el<st.fout)g=Math.min(g,Math.max(0,(total-el)/st.fout));return g};
 try{
  for(const c of clips){if(cancel)break;
   const el=document.createElement('video');el.src=c.url;el.playsInline=true;el.preload='auto';
   await new Promise((r,j)=>{el.onloadeddata=r;el.onerror=()=>j(new Error(c.file.name+' oxunmadı'));setTimeout(r,8000)});
   const src=AC.createMediaElementSource(el),g=AC.createGain();g.gain.value=vol;src.connect(g).connect(master);
   for(const [a,b] of c.segs){if(cancel)break;
    await new Promise(r=>{el.onseeked=r;el.currentTime=a;setTimeout(r,2000)});
    el.playbackRate=st.speed;
    const vw=el.videoWidth,vh=el.videoHeight,Gc=geom(vw,vh,st,0),k=G.ow/Gc.ow,Gd=Object.assign({},Gc,{ow:G.ow,oh:G.oh,cw:Gc.cw,ch:Gc.ch});
    drawFrame(x,el,vw,vh,st,Gd,el.currentTime);
    if(!started){rec.start(500);started=true}else rec.resume();
    if(music)music.play().catch(()=>{});
    await el.play();
    await new Promise(res=>{let segStart=done,fin=false;
     const finish=()=>{if(fin)return;fin=true;clearInterval(iv);el.onended=null;el.pause();done=segStart+(Math.min(el.currentTime,b)-a)/st.speed;res()};
     const iv=setInterval(()=>{if(cancel||el.ended||el.currentTime>=b-0.02)finish()},120);el.onended=finish;
     const tick=()=>{if(fin)return;if(cancel||el.currentTime>=b-0.02||el.ended)return finish();
      drawFrame(x,el,vw,vh,st,Gd,el.currentTime);done=segStart+(el.currentTime-a)/st.speed;
      master.gain.value=fadeAt();const p=Math.min(1,done/total);d.querySelector('.prog i').style.width=p*100+'%';d.querySelector('#vpt').textContent=Math.round(p*100)+'%';
      el.requestVideoFrameCallback?el.requestVideoFrameCallback(tick):requestAnimationFrame(tick)};tick()});
    if(music)music.pause();rec.pause();
   }
   src.disconnect();if(c.tmp)URL.revokeObjectURL(c.url);el.removeAttribute('src');el.load();
  }
  if(!started)throw new Error('Video boşdur');
  const blob=await new Promise(r=>{rec.onstop=()=>r(new Blob(chunks,{type:mime.split(';')[0]}));if(rec.state==='paused')rec.resume();rec.stop()});
  d.remove();AC.close();if(music)URL.revokeObjectURL(music.src);
  return cancel?null:blob;
 }catch(e){d.remove();try{rec.state!=='inactive'&&rec.stop()}catch(_){}AC.close();FASave.toast('Xəta: '+e.message);return null}
}
async function audioExport(){
 const st=V.st;const d=dlg(`<h3>Səsi saxla</h3><p class="hint">Uzunluq: ${fmtT(keptDur(st))}</p>
 <div class="row"><button class="chip on" data-f="wav">WAV (keyfiyyətli)</button>${pickMime(true)?`<button class="chip" data-f="cmp">${pickMime(true).includes('mp4')?'M4A':'WebM/Opus'} (kiçik)</button>`:''}</div>
 <div class="btns"><button class="btn" data-x>Ləğv et</button><button class="btn" data-share>Göndər</button><button class="btn p" data-save>Saxla</button></div>`);let fmt='wav';
 d.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.f){fmt=b.dataset.f;d.querySelectorAll('[data-f]').forEach(s=>s.classList.toggle('on',s===b))}
  else if(b.dataset.x!=null)d.remove();
  else{const share=b.dataset.share!=null;d.remove();if(!V.buf){FASave.toast('Səs oxunmadı');return}
   busy(true,'Hazırlanır…');try{const out=await renderAudio(V.buf,st);let blob;
    if(fmt==='wav')blob=wav(out);else blob=await encodeAudio(out);busy(false);
    const name=base(V.file)+'_edited.'+(fmt==='wav'?'wav':blob.type.includes('mp4')?'m4a':'webm');V.dirty=false;
    share?FASave.share(blob,name):FASave.saveAs(blob,name)}catch(err){busy(false);FASave.toast('Xəta: '+err.message)}}};
}
async function encodeAudio(buf){ // AudioBuffer → sıxılmış (real vaxt)
 const mime=pickMime(true),AC=new AudioContext(),dest=AC.createMediaStreamDestination(),s=AC.createBufferSource();s.buffer=buf;s.connect(dest);
 const rec=new MediaRecorder(dest.stream,{mimeType:mime,audioBitsPerSecond:128000}),ch=[];rec.ondataavailable=e=>e.data.size&&ch.push(e.data);
 rec.start(500);s.start();busy(true,'Sıxılır… (real vaxt)');
 await new Promise(r=>s.onended=r);const b=await new Promise(r=>{rec.onstop=()=>r(new Blob(ch,{type:mime.split(';')[0]}));rec.stop()});AC.close();return b}

/* ---------- bağlama ---------- */
function tryClose(){if(!V.dirty)return close();const d=dlg(`<h3>Dəyişikliklər saxlanılmayıb</h3><div class="btns"><button class="btn" data-x>Qal</button><button class="btn" data-q>Saxlamadan çıx</button><button class="btn p" data-s>Saxla</button></div>`);
 d.onclick=e=>{const b=e.target.closest('button');if(!b)return;d.remove();if(b.dataset.q!=null)close();else if(b.dataset.s!=null)exportDlg()}}
function close(){if(!V)return;V.el.pause();V.el.removeAttribute('src');V.el.load();URL.revokeObjectURL(V.url);V.root.remove();V=null}
HOOKS.back.unshift(()=>{if(!V)return false;const d=V.root.querySelector('.dlg');if(d){d.remove();return true}tryClose();return true});
HOOKS.before.push(()=>{const m=C.querySelector('.media video,.media audio');if(m)m.pause()});
HOOKS.open.push((file,kind)=>{if(kind==='vid'||kind==='aud'){addTool('vidEdit','Düzəliş et','<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/></svg>',()=>{const m=C.querySelector('.media video,.media audio');if(m)m.pause();open(cur)});
 const t=$('#tools'),s=$('#faSend'),m=$('#faMore');if(s)t.appendChild(s);if(m)t.appendChild(m)}});

/* ---------- çevirmə (tools.js-dən) ---------- */
async function convert(file,to){
 if(to==='m4a'||to==='wav')return extractAudio(file);
 const vid=C.querySelector('.media video');
 if(to==='jpg'){if(!vid||!vid.videoWidth)throw new Error('Video hazır deyil');const c=document.createElement('canvas');c.width=vid.videoWidth;c.height=vid.videoHeight;c.getContext('2d').drawImage(vid,0,0);
  return FATools.deliver(await new Promise(r=>c.toBlob(r,'image/jpeg',.93)),base(file)+'_kadr.jpg')}
 if(to==='gif'){await open(file);if(V){V.st.b=Math.min(V.dur,15);setTab('more');gifDlg()}}
}
window.FAVidEdit={open,convert,_v:()=>V};
})();
