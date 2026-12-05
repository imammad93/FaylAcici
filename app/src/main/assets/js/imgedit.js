/* Şəkil redaktoru — window.FAImgEdit.open(file)
   Kəsmə/döndərmə/güzgü/düzəltmə, tənzimləmələr, filtrlər, mətn, fırça, fiqur, emoji,
   bulanıqlaşdırma/piksel fırçası, çərçivə, ölçü, export (JPG/PNG/WEBP) → FASave. */
(function(){
const CSS=`
#ie{position:fixed;inset:0;z-index:40;background:#111;color:#fff;display:flex;flex-direction:column;font:15px/1.4 Roboto,system-ui,sans-serif;touch-action:none;user-select:none}
#ie .top{display:flex;align-items:center;gap:2px;padding:6px;padding-top:max(6px,env(safe-area-inset-top));background:#1b1b1f}
#ie .top .sp{flex:1}
#ie button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
#ie .ib{width:44px;height:44px;border-radius:12px;display:grid;place-items:center}
#ie .ib:disabled{opacity:.3}
#ie .ib:active,#ie .chip:active{background:#ffffff1a}
#ie .ok{background:#ff8fa3;color:#2a0d16;font-weight:700;border-radius:12px;padding:0 16px;height:40px}
#ie .stage{flex:1;position:relative;overflow:hidden;display:grid;place-items:center;background:repeating-conic-gradient(#222 0 25%,#1a1a1a 0 50%) 0 0/20px 20px}
#ie .stage canvas{max-width:100%;max-height:100%;display:block;box-shadow:0 6px 30px #000a}
#ie .ov{position:absolute;inset:0;pointer-events:none}
#ie .panel{background:#1b1b1f;padding:8px 8px calc(8px + env(safe-area-inset-bottom))}
#ie .row{display:flex;gap:6px;overflow-x:auto;padding:4px 2px;align-items:center;scrollbar-width:none}
#ie .row::-webkit-scrollbar{display:none}
#ie .chip{flex:none;min-height:40px;padding:0 14px;border-radius:999px;background:#2a2a30;font-size:14px;white-space:nowrap}
#ie .chip.on{background:#ff8fa3;color:#2a0d16;font-weight:700}
#ie .tabs .chip{background:none;border-radius:10px;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:12px;min-width:62px;padding:6px 4px}
#ie .tabs .chip.on{background:#ffffff14;color:#ff8fa3}
#ie .sl{display:flex;align-items:center;gap:10px;padding:4px 6px}
#ie .sl label{width:96px;font-size:13px;color:#ccc;flex:none}
#ie .sl input[type=range]{flex:1;accent-color:#ff8fa3;height:32px}
#ie .sl output{width:40px;text-align:right;font-size:13px;color:#aaa}
#ie .sw{flex:none;width:34px;height:34px;border-radius:50%;border:2px solid #fff3}
#ie .sw.on{border-color:#fff;transform:scale(1.12)}
#ie .flt{flex:none;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;color:#ccc}
#ie .flt canvas{width:64px;height:64px;border-radius:10px;object-fit:cover;border:2px solid transparent}
#ie .flt.on canvas{border-color:#ff8fa3}
#ie .hint{font-size:13px;color:#aaa;padding:2px 8px}
#ie .dlg{position:absolute;inset:0;background:#000b;display:grid;place-items:center;z-index:5;padding:16px}
#ie .dlg>div{background:#24242a;border-radius:18px;padding:18px;width:100%;max-width:420px;max-height:90%;overflow:auto}
#ie .dlg h3{margin:0 0 12px;font-size:18px}
#ie .dlg textarea,#ie .dlg input[type=number]{width:100%;background:#111;color:#fff;border:1px solid #444;border-radius:10px;padding:10px;font:16px Roboto,sans-serif}
#ie .dlg .btns{display:flex;gap:8px;margin-top:14px;justify-content:flex-end;flex-wrap:wrap}
#ie .dlg .btn{min-height:44px;padding:0 16px;border-radius:12px;background:#33333b}
#ie .dlg .btn.p{background:#ff8fa3;color:#2a0d16;font-weight:700}
#ie .emo{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:4px;font-size:28px}
#ie .emo button{height:48px;border-radius:10px}
`;
const I=(p,s=22)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC={
 x:I('<path d="M6 6l12 12M18 6L6 18"/>'),undo:I('<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'),redo:I('<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>'),
 cmp:I('<path d="M12 3v18"/><rect x="3" y="5" width="18" height="14" rx="2"/>'),
 crop:I('<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>'),adj:I('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>'),
 flt:I('<circle cx="9" cy="9" r="6"/><circle cx="15" cy="15" r="6"/>'),txt:I('<path d="M4 7V5h16v2M9 19h6M12 5v14"/>'),
 pen:I('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),shp:I('<rect x="3" y="3" width="8" height="8" rx="1"/><circle cx="17" cy="17" r="4"/><path d="M14 4l7 7"/>'),
 emo:I('<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>'),blur:I('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7" stroke-dasharray="2 3"/>'),
 frm:I('<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="7" y="7" width="10" height="10"/>'),size:I('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>'),
 save:I('<path d="M5 12l5 5L20 7"/>'),rot:I('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'),
 fh:I('<path d="M12 3v18M16 7l4 5-4 5M8 7l-4 5 4 5"/>'),fv:I('<path d="M3 12h18M7 8l5-4 5 4M7 16l5 4 5-4"/>'),del:I('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>')
};
const FILTERS=[['none','Orijinal',{}],['bw','Ağ-qara',{sat:-100,contrast:10}],['sepia','Sepia',{sepia:80}],['vintage','Vintage',{sepia:35,contrast:-10,sat:-20,vignette:40,temp:15}],
 ['cold','Soyuq',{temp:-35,sat:5}],['warm','İsti',{temp:35,sat:10}],['drama','Dramatik',{contrast:40,sat:-15,vignette:50,shadows:-20}],['vivid','Canlı',{sat:45,contrast:15}],
 ['fade','Solğun',{contrast:-25,sat:-25,bright:10}],['noir','Noir',{sat:-100,contrast:55,vignette:45}],['pink','Çəhrayı',{tint:30,sat:10,bright:5}],['lomo','Lomo',{contrast:30,sat:30,vignette:70}],
 ['film','Film',{grain:35,contrast:10,sat:-10,temp:8}],['matte','Mat',{shadows:30,contrast:-15,sat:-10}]];
const ADJ=[['bright','Parlaqlıq'],['contrast','Kontrast'],['sat','Doyma'],['exposure','Ekspozisiya'],['temp','İstilik'],['tint','Çalar'],['highlights','İşıqlar'],['shadows','Kölgələr'],['sharp','Kəskinlik',0,100],['blur','Bulanıqlıq',0,100],['vignette','Vinyet',0,100],['grain','Dən (grain)',0,100]];
const COLORS=['#ffffff','#000000','#ff3b30','#ff9500','#ffcc00','#34c759','#00c7be','#007aff','#5856d6','#ff2d92','#8e8e93','#a2845e'];
const EMOJI='😀😂😍🥰😎🤩😢😡👍👎👏🙏💪❤️🔥⭐✨🎉🎂🎁🌹🌸☀️🌙⚡💯✅❌❓❗👉👈👆👇📍📌🏠🚗✈️⚽🐱🐶🍕☕'.match(/\p{Extended_Pictographic}(️)?/gu);
const RATIOS=[['free','Sərbəst',0],['1:1','1:1',1],['4:3','4:3',4/3],['3:4','3:4',3/4],['16:9','16:9',16/9],['9:16','9:16',9/16]];
const clone=o=>JSON.parse(JSON.stringify(o));
const fresh=()=>({rot:0,fh:false,fv:false,ang:0,crop:{x:0,y:0,w:1,h:1},adj:{},filter:'none',layers:[],frame:{w:0,color:'#ffffff'},out:{scale:1}});
let E=null; // aktiv redaktor vəziyyəti

/* ---------- render boru xətti ---------- */
function oriented(src,st){ // döndərmə/güzgü/düzəltmə tətbiq olunmuş tam kadr
 const r=st.rot%2,W=r?src.height:src.width,H=r?src.width:src.height;
 const c=new OffscreenCanvasOr(W,H),x=c.getContext('2d');
 x.translate(W/2,H/2);x.rotate(st.rot*Math.PI/2);x.scale(st.fh?-1:1,st.fv?-1:1);
 if(st.ang){const a=st.ang*Math.PI/180,k=Math.abs(Math.cos(a))+Math.abs(Math.sin(a))*Math.max(W/H,H/W);x.rotate(a);x.scale(k,k)}
 x.drawImage(src,-src.width/2,-src.height/2);return c;
}
function OffscreenCanvasOr(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function eff(st){const a=Object.assign({},(FILTERS.find(f=>f[0]===st.filter)||[,,{}])[2]);for(const k in st.adj)a[k]=(a[k]||0)+st.adj[k];return a}
function cssFilter(a,scale){
 const f=[];
 const b=1+(a.bright||0)/100*0.6+(a.exposure||0)/100*0.8;if(b!==1)f.push(`brightness(${b.toFixed(3)})`);
 if(a.contrast)f.push(`contrast(${(1+a.contrast/100).toFixed(3)})`);
 if(a.sat)f.push(`saturate(${Math.max(0,1+a.sat/100).toFixed(3)})`);
 if(a.sepia)f.push(`sepia(${(a.sepia/100).toFixed(2)})`);
 if(a.blur)f.push(`blur(${(a.blur/100*12*scale).toFixed(2)}px)`);
 return f.join(' ')||'none';
}
function pixelOps(c,a,lev){ // istilik, çalar, işıq/kölgə, auto-levels, kəskinlik, vinyet, dən
 const need=a.temp||a.tint||a.highlights||a.shadows||a.sharp||a.vignette||a.grain||lev;if(!need)return;
 const x=c.getContext('2d'),W=c.width,H=c.height,id=x.getImageData(0,0,W,H),d=id.data;
 if(a.sharp){const s=a.sharp/100*1.2,src=new Uint8ClampedArray(d);
  for(let y=1;y<H-1;y++)for(let i=(y*W+1)*4,e=(y*W+W-1)*4;i<e;i+=4)for(let k=0;k<3;k++){const v=src[i+k]*(1+4*s)-s*(src[i+k-4]+src[i+k+4]+src[i+k-W*4]+src[i+k+W*4]);d[i+k]=v}}
 const t=(a.temp||0)/100*40,tn=(a.tint||0)/100*35,hl=(a.highlights||0)/100,sh=(a.shadows||0)/100,vg=(a.vignette||0)/100,gr=(a.grain||0)/100*50;
 const cx=W/2,cy=H/2,md=Math.hypot(cx,cy);const lo=lev?lev[0]:0,sc=lev?255/Math.max(1,lev[1]-lev[0]):1;
 for(let i=0,p=0;i<d.length;i+=4,p++){
  let r=d[i],g=d[i+1],b=d[i+2];
  if(lev){r=(r-lo)*sc;g=(g-lo)*sc;b=(b-lo)*sc}
  if(t){r+=t;b-=t}if(tn){g-=tn*0.6;r+=tn*0.3;b+=tn*0.3}
  if(hl||sh){const L=(0.299*r+0.587*g+0.114*b)/255;const k=hl*Math.max(0,L-0.5)*2*60+sh*Math.max(0,0.5-L)*2*60;r+=k;g+=k;b+=k}
  if(vg){const px=p%W,py=(p/W)|0,dd=Math.hypot(px-cx,py-cy)/md,m=1-vg*Math.pow(Math.max(0,dd-0.35)/0.65,1.6);r*=m;g*=m;b*=m}
  if(gr){const n=(Math.random()-0.5)*gr;r+=n;g+=n;b+=n}
  d[i]=r;d[i+1]=g;d[i+2]=b;
 }
 x.putImageData(id,0,0);
}
function strokePath(x,pts,W,H){x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0]*W,p[1]*H):x.moveTo(p[0]*W,p[1]*H));if(pts.length===1)x.lineTo(pts[0][0]*W+0.1,pts[0][1]*H)}
function drawLayers(c,st,base){
 const x=c.getContext('2d'),W=c.width,H=c.height,U=Math.min(W,H);
 // bulanıqlaşdırma/piksel fırçası
 for(const L of st.layers.filter(l=>l.t==='mask')){
  const tmp=OffscreenCanvasOr(W,H),tx=tmp.getContext('2d');
  if(L.mode==='pix'){const n=Math.max(4,Math.round(U/40)),s=OffscreenCanvasOr(Math.ceil(W/n),Math.ceil(H/n));s.getContext('2d').drawImage(c,0,0,s.width,s.height);tx.imageSmoothingEnabled=false;tx.drawImage(s,0,0,W,H)}
  else{tx.filter=`blur(${Math.max(4,U/45)}px)`;tx.drawImage(c,0,0)}
  const m=OffscreenCanvasOr(W,H),mx=m.getContext('2d');mx.lineCap=mx.lineJoin='round';mx.lineWidth=L.w*U;mx.strokeStyle='#000';strokePath(mx,L.pts,W,H);mx.stroke();
  mx.globalCompositeOperation='source-in';mx.drawImage(tmp,0,0);x.drawImage(m,0,0);
 }
 // fırça (silgi yalnız fırça qatına təsir edir)
 const pens=st.layers.filter(l=>l.t==='pen');
 if(pens.length){const p=OffscreenCanvasOr(W,H),px=p.getContext('2d');px.lineCap=px.lineJoin='round';
  for(const L of pens){px.globalCompositeOperation=L.erase?'destination-out':'source-over';px.strokeStyle=L.c;px.globalAlpha=L.a==null?1:L.a;px.lineWidth=L.w*U;strokePath(px,L.pts,W,H);px.stroke()}
  x.drawImage(p,0,0)}
 for(const L of st.layers){
  if(L.t==='shape'){x.save();x.strokeStyle=x.fillStyle=L.c;x.lineWidth=L.w*U;x.lineCap=x.lineJoin='round';
   const [a,b,c2,d]=[L.x1*W,L.y1*H,L.x2*W,L.y2*H];x.beginPath();
   if(L.k==='rect')x.rect(Math.min(a,c2),Math.min(b,d),Math.abs(c2-a),Math.abs(d-b));
   else if(L.k==='circle')x.ellipse((a+c2)/2,(b+d)/2,Math.abs(c2-a)/2,Math.abs(d-b)/2,0,0,7);
   else{x.moveTo(a,b);x.lineTo(c2,d)}
   if(L.fill&&L.k!=='line'&&L.k!=='arrow'){x.globalAlpha=.35;x.fill();x.globalAlpha=1}
   x.stroke();
   if(L.k==='arrow'){const an=Math.atan2(d-b,c2-a),h=Math.max(L.w*U*3.5,12);x.beginPath();x.moveTo(c2,d);x.lineTo(c2-h*Math.cos(an-0.45),d-h*Math.sin(an-0.45));x.lineTo(c2-h*Math.cos(an+0.45),d-h*Math.sin(an+0.45));x.closePath();x.fill()}
   x.restore()}
  else if(L.t==='text'||L.t==='emoji'){x.save();const fs=L.s*U;x.globalAlpha=L.a==null?1:L.a;
   x.font=`${L.b?'700 ':''}${fs}px ${L.t==='emoji'?'"Noto Color Emoji",sans-serif':(L.f||'Roboto, sans-serif')}`;x.textAlign='center';x.textBaseline='middle';
   const lines=String(L.v).split('\n'),lh=fs*1.2,cx=L.x*W,cy=L.y*H-(lines.length-1)*lh/2;
   x.translate(cx,L.y*H);x.rotate((L.r||0)*Math.PI/180);x.translate(-cx,-L.y*H);
   if(L.bg){const wmax=Math.max(...lines.map(l=>x.measureText(l).width));x.fillStyle=L.bg;const pd=fs*0.3;x.beginPath();x.roundRect?x.roundRect(cx-wmax/2-pd,cy-lh/2-pd/2,wmax+pd*2,lh*lines.length+pd,pd):x.rect(cx-wmax/2-pd,cy-lh/2-pd/2,wmax+pd*2,lh*lines.length+pd);x.fill()}
   lines.forEach((l,i)=>{if(L.o){x.lineWidth=fs*0.12;x.strokeStyle=L.o;x.lineJoin='round';x.strokeText(l,cx,cy+i*lh)}x.fillStyle=L.c||'#fff';x.fillText(l,cx,cy+i*lh)});
   x.restore()}
 }
 if(st.frame.w){const fw=st.frame.w/100*U*0.15;x.save();x.strokeStyle=st.frame.color;x.lineWidth=fw*2;x.strokeRect(0,0,W,H);x.restore()}
}
function autoLevels(c){const x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data,h=new Uint32Array(256);let n=0;
 for(let i=0;i<d.length;i+=16){h[(0.299*d[i]+0.587*d[i+1]+0.114*d[i+2])|0]++;n++}
 let a=0,lo=0,hi=255;for(let i=0;i<256;i++){a+=h[i];if(a>n*0.01){lo=i;break}}a=0;for(let i=255;i>=0;i--){a+=h[i];if(a>n*0.01){hi=i;break}}
 return hi-lo<30?null:[lo,hi]}
function render(src,st,scale,opt={}){ // scale: çıxış / mənbə nisbəti
 const o=oriented(src,st),cr=st.crop;
 const sw=o.width*cr.w,sh=o.height*cr.h;let W=Math.round(sw*scale),H=Math.round(sh*scale);
 const c=OffscreenCanvasOr(W,H),x=c.getContext('2d');
 const a=opt.noAdj?{}:eff(st);x.filter=cssFilter(a,scale*(src.width/(E?E.full.width:src.width))||1);
 x.drawImage(o,o.width*cr.x,o.height*cr.y,sw,sh,0,0,W,H);x.filter='none';
 if(!opt.noAdj)pixelOps(c,a,st.adj.auto?st.levels:null);
 if(!opt.noLayers)drawLayers(c,st);
 return c;
}
function fitMax(w,h,maxSide,maxArea){let k=Math.min(1,maxSide/Math.max(w,h));if(w*h*k*k>maxArea)k=Math.sqrt(maxArea/(w*h));return k}

/* ---------- UI ---------- */
async function open(file){
 if(E)close(true);
 if(!document.getElementById('ieCss')){const s=document.createElement('style');s.id='ieCss';s.textContent=CSS;document.head.appendChild(s)}
 busy(true,'Redaktor açılır…');
 let full;
 try{full=await createImageBitmap(file,{imageOrientation:'from-image'})}
 catch(e){try{const im=new Image();im.src=URL.createObjectURL(file);await im.decode();full=im}catch(e2){busy(false);FASave.toast('Bu şəkil formatı redaktə oluna bilmir');return}}
 const k=fitMax(full.width,full.height,1600,2.2e6),prev=OffscreenCanvasOr(full.width*k,full.height*k);prev.getContext('2d').drawImage(full,0,0,prev.width,prev.height);
 const root=document.createElement('div');root.id='ie';
 root.innerHTML=`<div class="top"><button class="ib" data-a="close" title="Bağla">${IC.x}</button><button class="ib" data-a="undo" title="Geri al">${IC.undo}</button><button class="ib" data-a="redo" title="İrəli">${IC.redo}</button><button class="ib" data-a="cmp" title="Orijinal (basıb saxla)">${IC.cmp}</button><span class="sp"></span><button class="chip" data-a="reset">Sıfırla</button><button class="ok" data-a="export">Hazır</button></div>
 <div class="stage"><canvas id="ieC"></canvas><canvas class="ov" id="ieO"></canvas></div>
 <div class="panel"><div id="ieP"></div><div class="row tabs" id="ieT"></div></div>`;
 document.body.appendChild(root);
 E={file,full,prev,st:fresh(),undo:[],redo:[],tab:'crop',root,dirty:false,sel:-1,ratio:0,cropMode:false};
 E.st.levels=null;
 const T=[['crop','Kəs',IC.crop],['adj','Tənzimlə',IC.adj],['flt','Filtr',IC.flt],['txt','Mətn',IC.txt],['pen','Çək',IC.pen],['shp','Fiqur',IC.shp],['emo','Emoji',IC.emo],['blur','Gizlət',IC.blur],['frm','Çərçivə',IC.frm]];
 const tabs=root.querySelector('#ieT');tabs.innerHTML=T.map(t=>`<button class="chip" data-t="${t[0]}">${t[2]}<span>${t[1]}</span></button>`).join('');
 tabs.onclick=e=>{const b=e.target.closest('[data-t]');if(b)setTab(b.dataset.t)};
 root.querySelector('.top').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='close')tryClose();else if(a==='undo')undo();else if(a==='redo')redo();else if(a==='reset'){push();E.st=fresh();E.st.levels=null;draw();setTab(E.tab)}else if(a==='export')exportDlg()};
 const cmp=root.querySelector('[data-a=cmp]');
 const on=()=>{E.cmp=true;draw()},off=()=>{if(E&&E.cmp){E.cmp=false;draw()}};
 cmp.addEventListener('pointerdown',on);cmp.addEventListener('pointerup',off);cmp.addEventListener('pointerleave',off);
 bindPointer();busy(false);setTab('crop');
 new ResizeObserver(()=>E&&draw()).observe(root.querySelector('.stage'));
}
function push(){E.undo.push(clone(E.st));if(E.undo.length>60)E.undo.shift();E.redo=[];E.dirty=true;updBtns()}
function undo(){if(!E.undo.length)return;E.redo.push(clone(E.st));E.st=E.undo.pop();E.sel=-1;draw();setTab(E.tab);updBtns()}
function redo(){if(!E.redo.length)return;E.undo.push(clone(E.st));E.st=E.redo.pop();E.sel=-1;draw();setTab(E.tab);updBtns()}
function updBtns(){E.root.querySelector('[data-a=undo]').disabled=!E.undo.length;E.root.querySelector('[data-a=redo]').disabled=!E.redo.length}

let rq=0;
function draw(){if(!E)return;cancelAnimationFrame(rq);rq=requestAnimationFrame(draw0)}
function draw0(){
 if(!E)return;const st=E.st,stage=E.root.querySelector('.stage'),cv=E.root.querySelector('#ieC'),ov=E.root.querySelector('#ieO');
 let img;
 if(E.cmp)img=E.prev;
 else if(E.tab==='crop'){const s2=clone(st);s2.crop={x:0,y:0,w:1,h:1};img=render(E.prev,s2,1,{noLayers:true})}
 else img=render(E.prev,st,1);
 const sw=stage.clientWidth-16,sh=stage.clientHeight-16,k=Math.min(sw/img.width,sh/img.height);
 const dpr=Math.min(2,devicePixelRatio||1);cv.width=Math.round(img.width*k*dpr);cv.height=Math.round(img.height*k*dpr);
 cv.style.width=img.width*k+'px';cv.style.height=img.height*k+'px';cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
 ov.width=stage.clientWidth*dpr;ov.height=stage.clientHeight*dpr;ov.style.width=stage.clientWidth+'px';ov.style.height=stage.clientHeight+'px';
 const ox=ov.getContext('2d');ox.setTransform(dpr,0,0,dpr,0,0);
 const r=cv.getBoundingClientRect(),sr=stage.getBoundingClientRect();E.box={x:r.left-sr.left,y:r.top-sr.top,w:r.width,h:r.height};
 if(E.tab==='crop'&&!E.cmp){const c=st.crop,b=E.box,X=b.x+c.x*b.w,Y=b.y+c.y*b.h,W=c.w*b.w,H=c.h*b.h;
  ox.fillStyle='#000a';ox.beginPath();ox.rect(b.x,b.y,b.w,b.h);ox.rect(X+W,Y,-W,H);ox.fill('evenodd');
  ox.strokeStyle='#fff';ox.lineWidth=2;ox.strokeRect(X,Y,W,H);ox.lineWidth=.7;ox.strokeStyle='#fff8';
  for(let i=1;i<3;i++){ox.beginPath();ox.moveTo(X+W*i/3,Y);ox.lineTo(X+W*i/3,Y+H);ox.moveTo(X,Y+H*i/3);ox.lineTo(X+W,Y+H*i/3);ox.stroke()}
  ox.fillStyle='#fff';for(const [px,py] of [[X,Y],[X+W,Y],[X,Y+H],[X+W,Y+H]]){ox.beginPath();ox.arc(px,py,9,0,7);ox.fill()}}
 if(E.sel>=0&&st.layers[E.sel]&&!E.cmp){const L=st.layers[E.sel],b=E.box;
  if(L.t==='text'||L.t==='emoji'){const U=Math.min(b.w,b.h),s=L.s*U*(String(L.v).split('\n').length*1.2)/2+8;
   ox.setLineDash([6,4]);ox.strokeStyle='#ff8fa3';ox.lineWidth=2;ox.strokeRect(b.x+L.x*b.w-s*2,b.y+L.y*b.h-s,s*4,s*2);ox.setLineDash([])}}
}
function setTab(t){
 E.tab=t;E.root.querySelectorAll('#ieT .chip').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
 if(t!=='txt'&&t!=='emo')E.sel=-1;
 const P=E.root.querySelector('#ieP'),st=E.st;let h='';
 const slider=(k,l,mn=-100,mx=100,v=st.adj[k]||0)=>`<div class="sl"><label>${l}</label><input type="range" min="${mn}" max="${mx}" value="${v}" data-k="${k}"><output>${v}</output></div>`;
 if(t==='crop'){
  h=`<div class="row">${RATIOS.map(r=>`<button class="chip ${E.ratio===r[2]?'on':''}" data-r="${r[2]}">${r[1]}</button>`).join('')}</div>
  <div class="row"><button class="chip" data-g="rot">${IC.rot} 90°</button><button class="chip" data-g="fh">${IC.fh}</button><button class="chip" data-g="fv">${IC.fv}</button><button class="chip" data-g="size">${IC.size} Ölçü</button></div>
  ${slider('ang','Düzəlt (°)',-45,45,st.ang)}`;
 }else if(t==='adj'){
  h=`<div class="row"><button class="chip ${st.adj.auto?'on':''}" data-g="auto">✨ Avtomatik</button></div><div style="max-height:30vh;overflow:auto">${ADJ.map(a=>slider(a[0],a[1],a[2]==null?-100:a[2],a[3]==null?100:a[3])).join('')}</div>`;
 }else if(t==='flt'){
  h=`<div class="row" id="ieF">${FILTERS.map(f=>`<button class="flt ${st.filter===f[0]?'on':''}" data-f="${f[0]}"><canvas width="96" height="96"></canvas>${f[1]}</button>`).join('')}</div>`;
 }else if(t==='txt'){
  const L=st.layers[E.sel];const isT=L&&L.t==='text';
  h=`<div class="row"><button class="chip" data-g="addtxt">+ Mətn əlavə et</button><button class="chip" data-g="wm">Su nişanı</button>${isT?`<button class="chip" data-g="edtxt">Dəyiş</button><button class="chip" data-g="dellay">${IC.del}</button>`:''}</div>
  ${isT?slider('ls','Ölçü',2,40,Math.round(L.s*100))+slider('lr','Bucaq',-180,180,L.r||0)+slider('la','Şəffaflıq',10,100,Math.round((L.a==null?1:L.a)*100)):'<p class="hint">Mətnə toxunub seç, barmaqla sürüşdür.</p>'}`;
 }else if(t==='pen'){
  E.pen=E.pen||{c:'#ff3b30',w:1.2,erase:false,a:1};
  h=`<div class="row">${COLORS.map(c=>`<button class="sw ${E.pen.c===c&&!E.pen.erase?'on':''}" style="background:${c}" data-c="${c}"></button>`).join('')}<button class="chip ${E.pen.erase?'on':''}" data-g="erase">Silgi</button></div>${slider('pw','Qalınlıq',1,30,Math.round(E.pen.w*4))}${slider('pa','Şəffaflıq',10,100,Math.round(E.pen.a*100))}`;
 }else if(t==='shp'){
  E.shp=E.shp||{k:'arrow',c:'#ff3b30',w:0.8,fill:false};
  h=`<div class="row">${[['arrow','Ox'],['line','Xətt'],['rect','Düzbucaqlı'],['circle','Dairə']].map(s=>`<button class="chip ${E.shp.k===s[0]?'on':''}" data-k2="${s[0]}">${s[1]}</button>`).join('')}<button class="chip ${E.shp.fill?'on':''}" data-g="fill">Doldur</button></div>
  <div class="row">${COLORS.map(c=>`<button class="sw ${E.shp.c===c?'on':''}" style="background:${c}" data-c="${c}"></button>`).join('')}</div>${slider('sw2','Qalınlıq',1,20,Math.round(E.shp.w*4))}<p class="hint">Şəkil üzərində barmaqla çək.</p>`;
 }else if(t==='emo'){
  const L=st.layers[E.sel];const isE=L&&L.t==='emoji';
  h=`<div class="row">${EMOJI.map(e=>`<button class="chip" style="font-size:24px;padding:0 8px" data-e="${e}">${e}</button>`).join('')}</div>${isE?slider('ls','Ölçü',3,60,Math.round(L.s*100))+slider('lr','Bucaq',-180,180,L.r||0)+`<div class="row"><button class="chip" data-g="dellay">${IC.del} Sil</button></div>`:'<p class="hint">Emoji seç, sonra sürüşdürüb yerləşdir.</p>'}`;
 }else if(t==='blur'){
  E.mask=E.mask||{mode:'blur',w:6};
  h=`<div class="row"><button class="chip ${E.mask.mode==='blur'?'on':''}" data-m="blur">Bulanıq</button><button class="chip ${E.mask.mode==='pix'?'on':''}" data-m="pix">Piksel (mozaika)</button></div>${slider('mw','Fırça ölçüsü',2,30,E.mask.w)}<p class="hint">Gizlətmək istədiyin yeri (üz, nömrə) barmaqla boya.</p>`;
 }else if(t==='frm'){
  h=`<div class="row">${COLORS.map(c=>`<button class="sw ${st.frame.color===c?'on':''}" style="background:${c}" data-c="${c}"></button>`).join('')}</div>${slider('fw','Qalınlıq',0,100,st.frame.w)}`;
 }
 P.innerHTML=h;
 P.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.r!=null){E.ratio=+b.dataset.r;if(E.ratio){push();applyRatio()}setTab('crop');draw()}
  else if(b.dataset.g){const g=b.dataset.g;
   if(g==='rot'){push();st.rot=(st.rot+1)%4;st.crop={x:0,y:0,w:1,h:1};draw()}
   else if(g==='fh'){push();st.fh=!st.fh;draw()}else if(g==='fv'){push();st.fv=!st.fv;draw()}
   else if(g==='size')exportDlg(true);
   else if(g==='auto'){push();st.adj.auto=!st.adj.auto;if(st.adj.auto)st.levels=autoLevels(E.prev);if(st.adj.auto&&!st.levels){st.adj.auto=false;FASave.toast('Şəkil artıq balanslıdır')}setTab('adj');draw()}
   else if(g==='addtxt')textDlg();else if(g==='wm')textDlg(null,true);else if(g==='edtxt')textDlg(st.layers[E.sel]);
   else if(g==='dellay'){push();st.layers.splice(E.sel,1);E.sel=-1;setTab(E.tab);draw()}
   else if(g==='erase'){E.pen.erase=!E.pen.erase;setTab('pen')}
   else if(g==='fill'){E.shp.fill=!E.shp.fill;setTab('shp')}}
  else if(b.dataset.f){push();st.filter=b.dataset.f;setTab('flt');draw()}
  else if(b.dataset.c){const c=b.dataset.c;if(t==='pen'){E.pen.c=c;E.pen.erase=false}else if(t==='shp')E.shp.c=c;else if(t==='frm'){push();st.frame.color=c;if(!st.frame.w)st.frame.w=30;draw()}setTab(t)}
  else if(b.dataset.k2){E.shp.k=b.dataset.k2;setTab('shp')}
  else if(b.dataset.m){E.mask.mode=b.dataset.m;setTab('blur')}
  else if(b.dataset.e){push();st.layers.push({t:'emoji',v:b.dataset.e,x:.5,y:.5,s:.15,r:0});E.sel=st.layers.length-1;setTab('emo');draw()}
 };
 let pushed=false;
 P.oninput=e=>{const i=e.target;if(i.type!=='range')return;const k=i.dataset.k,v=+i.value;i.nextElementSibling.textContent=v;
  if(!pushed){push();pushed=true}
  if(k==='ang')st.ang=v;else if(k==='pw')E.pen.w=v/4;else if(k==='pa')E.pen.a=v/100;else if(k==='sw2')E.shp.w=v/4;else if(k==='mw')E.mask.w=v;else if(k==='fw')st.frame.w=v;
  else if(k==='ls'||k==='lr'||k==='la'){const L=st.layers[E.sel];if(L){if(k==='ls')L.s=v/100;else if(k==='lr')L.r=v;else L.a=v/100}}
  else st.adj[k]=v;
  if(['pw','pa','sw2','mw'].includes(k)){E.undo.pop();pushed=false;return}
  draw()};
 P.onchange=()=>{pushed=false};
 if(t==='flt')thumbs();
 draw();
}
function thumbs(){const s=E.prev,k=96/Math.min(s.width,s.height),sm=OffscreenCanvasOr(s.width*k,s.height*k);sm.getContext('2d').drawImage(s,0,0,sm.width,sm.height);
 E.root.querySelectorAll('#ieF .flt').forEach(b=>{const st=fresh();st.filter=b.dataset.f;const r=render(sm,st,1,{noLayers:true}),x=b.querySelector('canvas').getContext('2d');
  x.drawImage(r,(r.width-96)/2,(r.height-96)/2,96,96,0,0,96,96)})}
function applyRatio(){const st=E.st,s2=clone(st);const o=oriented(E.prev,s2),R=E.ratio*o.height/o.width;// normallaşdırılmış en/hündürlük nisbəti
 let w=1,h=1;if(R>=1)h=1/R;else w=R;st.crop={x:(1-w)/2,y:(1-h)/2,w,h}}

/* ---------- toxunma ---------- */
function bindPointer(){
 const ov=E.root.querySelector('.stage');let drag=null;
 const norm=e=>{const r=ov.getBoundingClientRect(),b=E.box;return[(e.clientX-r.left-b.x)/b.w,(e.clientY-r.top-b.y)/b.h]};
 ov.addEventListener('pointerdown',e=>{if(!E||E.cmp)return;ov.setPointerCapture(e.pointerId);const p=norm(e),st=E.st,t=E.tab;
  if(t==='crop'){const c=st.crop,tol=24/E.box.w,tolY=24/E.box.h;const near=(a,b,tl)=>Math.abs(a-b)<tl;
   const hx=near(p[0],c.x,tol)?'l':near(p[0],c.x+c.w,tol)?'r':'',hy=near(p[1],c.y,tolY)?'t':near(p[1],c.y+c.h,tolY)?'b':'';
   const inside=p[0]>c.x&&p[0]<c.x+c.w&&p[1]>c.y&&p[1]<c.y+c.h;
   if(hx||hy||inside){push();drag={k:'crop',h:hx+hy,p0:p,c0:clone(c)}}}
  else if(t==='pen'){push();const L={t:'pen',c:E.pen.c,w:E.pen.w/100,a:E.pen.a,erase:E.pen.erase,pts:[p]};st.layers.push(L);drag={k:'pts',L}}
  else if(t==='blur'){push();const L={t:'mask',mode:E.mask.mode,w:E.mask.w/100,pts:[p]};st.layers.unshift(L);drag={k:'pts',L}}
  else if(t==='shp'){push();const L={t:'shape',k:E.shp.k,c:E.shp.c,w:E.shp.w/100,fill:E.shp.fill,x1:p[0],y1:p[1],x2:p[0],y2:p[1]};st.layers.push(L);drag={k:'shape',L}}
  else if(t==='txt'||t==='emo'){const want=t==='txt'?'text':'emoji';let hit=-1;
   for(let i=st.layers.length-1;i>=0;i--){const L=st.layers[i];if(L.t!==want)continue;const U=Math.min(E.box.w,E.box.h),s=L.s*U*1.2;
    if(Math.abs(p[0]-L.x)*E.box.w<s*2&&Math.abs(p[1]-L.y)*E.box.h<s){hit=i;break}}
   if(hit!==E.sel){E.sel=hit;setTab(t)}
   if(hit>=0){push();drag={k:'move',L:st.layers[hit],p0:p,x0:st.layers[hit].x,y0:st.layers[hit].y,moved:false}}}
 });
 ov.addEventListener('pointermove',e=>{if(!drag)return;const p=norm(e),st=E.st;
  if(drag.k==='pts'){drag.L.pts.push([+p[0].toFixed(4),+p[1].toFixed(4)])}
  else if(drag.k==='shape'){drag.L.x2=p[0];drag.L.y2=p[1]}
  else if(drag.k==='move'){drag.L.x=drag.x0+p[0]-drag.p0[0];drag.L.y=drag.y0+p[1]-drag.p0[1];drag.moved=true}
  else if(drag.k==='crop'){const c=st.crop,c0=drag.c0,dx=p[0]-drag.p0[0],dy=p[1]-drag.p0[1],h=drag.h,mn=0.05;
   if(!h){c.x=Math.min(1-c0.w,Math.max(0,c0.x+dx));c.y=Math.min(1-c0.h,Math.max(0,c0.y+dy))}
   else{let x1=c0.x,y1=c0.y,x2=c0.x+c0.w,y2=c0.y+c0.h;
    if(h.includes('l'))x1=Math.min(x2-mn,Math.max(0,x1+dx));if(h.includes('r'))x2=Math.max(x1+mn,Math.min(1,x2+dx));
    if(h.includes('t'))y1=Math.min(y2-mn,Math.max(0,y1+dy));if(h.includes('b'))y2=Math.max(y1+mn,Math.min(1,y2+dy));
    if(E.ratio){const o=E.box,R=E.ratio*o.h/o.w;let w=x2-x1,hh=y2-y1;if(w/hh>R)w=hh*R;else hh=w/R;
     if(h.includes('l'))x1=x2-w;else x2=x1+w;if(h.includes('t'))y1=y2-hh;else y2=y1+hh;
     if(x1<0||y1<0||x2>1||y2>1)return}
    c.x=x1;c.y=y1;c.w=x2-x1;c.h=y2-y1}}
  draw()});
 const end=()=>{if(drag&&drag.k==='move'&&!drag.moved)E.undo.pop();if(drag&&drag.k==='shape'&&Math.hypot(drag.L.x2-drag.L.x1,drag.L.y2-drag.L.y1)<0.01){E.st.layers.pop();E.undo.pop()}drag=null;updBtns();draw()};
 ov.addEventListener('pointerup',end);ov.addEventListener('pointercancel',end);
}

/* ---------- dialoqlar ---------- */
function dlg(html){const d=document.createElement('div');d.className='dlg';d.innerHTML=`<div>${html}</div>`;E.root.appendChild(d);d.addEventListener('click',e=>{if(e.target===d)d.remove()});return d}
function textDlg(L,wm){
 const v=L?L.v:(wm?'© '+new Date().getFullYear():'');let col=L?L.c:'#ffffff',bg=L?L.bg||'':'',ol=L?L.o||'':'#000000',bold=L?!!L.b:true;
 const d=dlg(`<h3>${wm?'Su nişanı':'Mətn'}</h3><textarea rows="3" id="ieTx" placeholder="Mətni yaz…">${esc(v)}</textarea>
 <p class="hint" style="padding:8px 0 4px">Rəng</p><div class="row" id="ieTc">${COLORS.map(c=>`<button class="sw ${c===col?'on':''}" style="background:${c}" data-c="${c}"></button>`).join('')}</div>
 <div class="row"><button class="chip ${bold?'on':''}" data-o="b">Qalın</button><button class="chip ${ol?'on':''}" data-o="o">Kontur</button><button class="chip ${bg?'on':''}" data-o="bg">Fon</button></div>
 <div class="btns"><button class="btn" data-x>Ləğv et</button><button class="btn p" data-ok>Tətbiq et</button></div>`);
 d.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.c){col=b.dataset.c;d.querySelectorAll('#ieTc .sw').forEach(s=>s.classList.toggle('on',s===b))}
  else if(b.dataset.o==='b'){bold=!bold;b.classList.toggle('on',bold)}else if(b.dataset.o==='o'){ol=ol?'':'#000000';b.classList.toggle('on',!!ol)}else if(b.dataset.o==='bg'){bg=bg?'':'#000000aa';b.classList.toggle('on',!!bg)}
  else if(b.dataset.x!=null)d.remove();
  else if(b.dataset.ok!=null){const t=d.querySelector('#ieTx').value.trim();d.remove();if(!t)return;push();
   if(L)Object.assign(L,{v:t,c:col,bg,o:ol,b:bold});
   else{E.st.layers.push(wm?{t:'text',v:t,x:.82,y:.94,s:.05,c:col,o:'',bg:'',b:true,a:.55,r:0}:{t:'text',v:t,x:.5,y:.5,s:.09,c:col,o:ol,bg,b:bold,r:0});E.sel=E.st.layers.length-1}
   setTab('txt');draw()}};
 setTimeout(()=>d.querySelector('#ieTx').focus(),50);
}
function dims(){const st=E.st,r=st.rot%2,W=r?E.full.height:E.full.width,H=r?E.full.width:E.full.height;return[Math.round(W*st.crop.w),Math.round(H*st.crop.h)]}
function exportDlg(sizeOnly){
 const [W,H]=dims();const name=(E.file.name||'sekil').replace(/\.[^.]+$/,'');
 const srcExt=ext(E.file.name);let fmt=srcExt==='png'?'png':srcExt==='webp'?'webp':'jpeg',q=92,sc=E.st.out.scale||1;
 const mx=fitMax(W,H,16000,1.2e8);if(sc>mx)sc=mx;
 const d=dlg(`<h3>${sizeOnly?'Ölçü':'Saxla / Göndər'}</h3>
 <p class="hint">Orijinal: ${W}×${H}</p>
 <div class="row" id="ieSc">${[1,.75,.5,.25].map(s=>`<button class="chip ${Math.abs(s-sc)<.001?'on':''}" data-s="${s}">${Math.round(s*100)}%</button>`).join('')}</div>
 <div class="sl"><label>En (px)</label><input type="number" id="ieW" value="${Math.round(W*sc)}" min="16" max="16000"></div>
 <div class="sl"><label>Hündürlük</label><input type="number" id="ieH" value="${Math.round(H*sc)}" min="16" max="16000"></div>
 ${sizeOnly?'':`<p class="hint" style="padding-top:8px">Format</p><div class="row" id="ieFm">${[['jpeg','JPG'],['png','PNG'],['webp','WEBP']].map(f=>`<button class="chip ${fmt===f[0]?'on':''}" data-fm="${f[0]}">${f[1]}</button>`).join('')}</div>
 <div class="sl"><label>Keyfiyyət</label><input type="range" min="40" max="100" value="${q}" id="ieQ"><output>${q}</output></div>`}
 <div class="btns">${sizeOnly?'<button class="btn" data-x>Bağla</button><button class="btn p" data-apply>Tətbiq et</button>':'<button class="btn" data-x>Ləğv et</button><button class="btn" data-share>Göndər</button><button class="btn p" data-save>Saxla</button>'}</div>`);
 const wI=d.querySelector('#ieW'),hI=d.querySelector('#ieH');
 const setSc=s=>{sc=Math.min(s,mx);wI.value=Math.round(W*sc);hI.value=Math.round(H*sc);d.querySelectorAll('#ieSc .chip').forEach(b=>b.classList.toggle('on',Math.abs(+b.dataset.s-sc)<.001))};
 wI.oninput=()=>{sc=Math.min(mx,Math.max(16/W,+wI.value/W));hI.value=Math.round(H*sc)};hI.oninput=()=>{sc=Math.min(mx,Math.max(16/H,+hI.value/H));wI.value=Math.round(W*sc)};
 const qI=d.querySelector('#ieQ');if(qI)qI.oninput=()=>{q=+qI.value;qI.nextElementSibling.textContent=q};
 d.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.s)setSc(+b.dataset.s);
  else if(b.dataset.fm){fmt=b.dataset.fm;d.querySelectorAll('#ieFm .chip').forEach(x=>x.classList.toggle('on',x===b))}
  else if(b.dataset.x!=null)d.remove();
  else if(b.dataset.apply!=null){push();E.st.out.scale=sc;d.remove();FASave.toast(`Çıxış ölçüsü: ${Math.round(W*sc)}×${Math.round(H*sc)}`)}
  else if(b.dataset.save!=null||b.dataset.share!=null){const share=b.dataset.share!=null;d.remove();
   busy(true,'Hazırlanır…');await new Promise(r=>setTimeout(r,30));
   try{const c=render(E.full,E.st,sc);
    if(fmt==='jpeg'){const x=c.getContext('2d');x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}
    const blob=await new Promise(r=>c.toBlob(r,'image/'+fmt,q/100));if(!blob)throw new Error('Şəkil yaradılmadı');
    const fn=name+'_edited.'+(fmt==='jpeg'?'jpg':fmt);busy(false);
    const ok=share?await FASave.share(blob,fn):await FASave.saveAs(blob,fn);
    if(ok&&!share){E.dirty=false;E.saved=new File([blob],fn,{type:blob.type})}
   }catch(err){busy(false);FASave.toast('Xəta: '+(err.message||err))}}
 };
}
function tryClose(){
 if(!E.dirty)return close();
 const d=dlg(`<h3>Dəyişikliklər saxlanılmayıb</h3><p class="hint">Çıxsan, düzəlişlər itəcək.</p><div class="btns"><button class="btn" data-x>Qal</button><button class="btn" data-q>Saxlamadan çıx</button><button class="btn p" data-s>Saxla</button></div>`);
 d.onclick=e=>{const b=e.target.closest('button');if(!b)return;d.remove();if(b.dataset.q!=null)close();else if(b.dataset.s!=null)exportDlg()};
}
function close(){if(!E)return;const s=E.saved;E.root.remove();E=null;if(s)openFile(s)}
HOOKS.back.unshift(()=>{if(!E)return false;const d=E.root.querySelector('.dlg');if(d){d.remove();return true}tryClose();return true});
HOOKS.open.push((file,kind)=>{if(kind==='img'&&!/\.(svg|ico|tiff?|heic|heif)$/i.test(file.name||''))addTool('imgEdit','Düzəliş et',IC.pen,()=>open(cur))});
window.FAImgEdit={open,_state:()=>E,_render:render};
})();
