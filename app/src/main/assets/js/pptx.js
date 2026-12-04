/* PowerPoint (pptx) — FA modulu (Agent C).
   Öz renderi: tema rəngləri/şriftləri, master→layout→slayd irsiyyəti, fonlar (rəng/qradiyent/şəkil),
   hazır fiqurlar + custGeom, qruplar, xətlər/oxlar, cədvəllər (tableStyles + daxili stillər), şəkillər (kəsmə, EMF/WMF),
   qrafiklər (FAChart), SmartArt (diagram drawing), video/səs, qeydlər, keçidlər, animasiya addımları, mətn redaktəsi.
   Slaydlar öz ölçüsündə (EMU/9525 px) çəkilir və CSS transform ilə miqyaslanır.
   window.FAPptx = { state } — slideshow.js istifadə edir. */
(function(){
const EMU=9525, NS_R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const ch=(el,n)=>{if(!el)return null;for(const c of el.children)if(c.tagName===n)return c;return null};
const chs=(el,n)=>el?[...el.children].filter(c=>c.tagName===n):[];
const q=(el,n)=>el?el.getElementsByTagName(n)[0]||null:null;
const qa=(el,n)=>el?[...el.getElementsByTagName(n)]:[];
const at=(el,a,d)=>{if(!el)return d;const v=el.getAttribute(a);return v==null?d:v};
const num=(el,a,d)=>{const v=at(el,a,null);return v==null?d:+v};
const local=t=>t.slice(t.indexOf(':')+1);
const px=v=>(+v||0)/EMU;
const P=new DOMParser();
const xml=s=>P.parseFromString(s,'application/xml');
function dirOf(p){return p.slice(0,p.lastIndexOf('/')+1)}
function resolve(base,t){if(t.startsWith('/'))return t.slice(1);const parts=(dirOf(base)+t).split('/'),o=[];for(const s of parts){if(s==='..')o.pop();else if(s!=='.')o.push(s)}return o.join('/')}

/* ---------- rənglər ---------- */
const PRST={black:'000000',white:'FFFFFF',red:'FF0000',green:'008000',blue:'0000FF',yellow:'FFFF00',gray:'808080',grey:'808080',darkGray:'A9A9A9',lightGray:'D3D3D3',orange:'FFA500',navy:'000080',purple:'800080',silver:'C0C0C0',cyan:'00FFFF',magenta:'FF00FF',darkBlue:'00008B',darkRed:'8B0000',darkGreen:'006400',maroon:'800000',olive:'808000',teal:'008080',lime:'00FF00',pink:'FFC0CB',brown:'A52A2A',gold:'FFD700'};
function rgb2hsl([r,g,b]){r/=255;g/=255;b/=255;const M=Math.max(r,g,b),m=Math.min(r,g,b),l=(M+m)/2;let h=0,s=0;if(M!==m){const d=M-m;s=l>.5?d/(2-M-m):d/(M+m);h=M===r?(g-b)/d+(g<b?6:0):M===g?(b-r)/d+2:(r-g)/d+4;h/=6}return[h,s,l]}
function hsl2rgb([h,s,l]){if(!s){const v=Math.round(l*255);return[v,v,v]}const f=(p,q,t)=>{if(t<0)t++;if(t>1)t--;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p};const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;return[f(p,q,h+1/3),f(p,q,h),f(p,q,h-1/3)].map(v=>Math.round(v*255))}
function colorOf(el,ctx){ // el = a:srgbClr|schemeClr|... → {r,g,b,a} | null
 if(!el)return null;let hex=null;const t=local(el.tagName);
 if(t==='srgbClr')hex=at(el,'val');
 else if(t==='schemeClr'){let v=at(el,'val');if(v==='phClr'){if(ctx.phClr)return applyMods(ctx.phClr,el);v='tx1'}
  const m=ctx.clrMap||{};const k=m[v]||({bg1:'lt1',tx1:'dk1',bg2:'lt2',tx2:'dk2'}[v])||v;hex=ctx.theme.colors[k]||ctx.theme.colors[v]}
 else if(t==='sysClr')hex=at(el,'lastClr')||(at(el,'val')==='window'?'FFFFFF':'000000');
 else if(t==='prstClr')hex=PRST[at(el,'val')]||'000000';
 else if(t==='scrgbClr')hex=[at(el,'r'),at(el,'g'),at(el,'b')].map(v=>Math.round(Math.min(1,+v/100000)**(1/2.2)*255).toString(16).padStart(2,'0')).join('');
 else if(t==='hslClr'){const c=hsl2rgb([num(el,'hue',0)/21600000,num(el,'sat',0)/100000,num(el,'lum',0)/100000]);hex=c.map(v=>v.toString(16).padStart(2,'0')).join('')}
 if(!hex)return null;
 return applyMods({r:parseInt(hex.slice(0,2),16),g:parseInt(hex.slice(2,4),16),b:parseInt(hex.slice(4,6),16),a:1},el);
}
function applyMods(c,el){
 let {r,g,b,a}=c;
 for(const m of el.children){const t=local(m.tagName),v=num(m,'val',0)/100000;
  if(t==='alpha')a=v;else if(t==='alphaMod')a*=v;
  else if(t==='tint'){r=255-(255-r)*v;g=255-(255-g)*v;b=255-(255-b)*v}
  else if(t==='shade'){r*=v;g*=v;b*=v}
  else if(t==='lumMod'||t==='lumOff'||t==='satMod'||t==='hueMod'||t==='hueOff'||t==='satOff'){
   let [h,s,l]=rgb2hsl([r,g,b]);
   if(t==='lumMod')l*=v;else if(t==='lumOff')l+=v;else if(t==='satMod')s*=v;else if(t==='satOff')s+=v;else if(t==='hueMod')h*=v;else h+=num(m,'val',0)/21600000;
   [r,g,b]=hsl2rgb([((h%1)+1)%1,Math.max(0,Math.min(1,s)),Math.max(0,Math.min(1,l))])}
  else if(t==='inv'){r=255-r;g=255-g;b=255-b}
  else if(t==='gray'){const y=.3*r+.59*g+.11*b;r=g=b=y}
 }
 const cl=x=>Math.max(0,Math.min(255,Math.round(x)));
 return{r:cl(r),g:cl(g),b:cl(b),a:Math.max(0,Math.min(1,a))};
}
const css=c=>c?(c.a<1?`rgba(${c.r},${c.g},${c.b},${+c.a.toFixed(3)})`:`rgb(${c.r},${c.g},${c.b})`):'transparent';
const firstColor=(el,ctx)=>{if(!el)return null;for(const c of el.children){const r=colorOf(c,ctx);if(r)return r}return null};

/* ---------- doldurma ---------- */
// qaytarır: {css:'...'} (background dəyəri), {none:true} və ya null(miras)
async function fillOf(spPr,ctx,part){
 if(!spPr)return null;
 for(const f of spPr.children){const t=local(f.tagName);
  if(t==='noFill')return{none:true};
  if(t==='solidFill'){const c=firstColor(f,ctx);return c?{css:css(c),color:c}:null}
  if(t==='gradFill')return{css:grad(f,ctx),color:firstColor(q(f,'a:gs'),ctx)};
  if(t==='blipFill'){const u=await blipUrl(f,part,ctx);return u?{css:`url("${u}") center/100% 100% no-repeat`,img:u}:null}
  if(t==='pattFill'){const c=firstColor(ch(f,'a:fgClr'),ctx),b=firstColor(ch(f,'a:bgClr'),ctx);return{css:`repeating-linear-gradient(45deg,${css(c)} 0 2px,${css(b)} 2px 6px)`,color:c}}
  if(t==='grpFill')return ctx.grpFill||null;
 }
 return null;
}
function grad(f,ctx){
 const stops=qa(f,'a:gs').map(g=>({p:num(g,'pos',0)/1000,c:firstColor(g,ctx)})).sort((a,b)=>a.p-b.p);
 const s=stops.map(x=>`${css(x.c)} ${x.p}%`).join(',');
 const path=ch(f,'a:path');
 if(path)return `radial-gradient(${at(path,'path')==='circle'?'circle':'ellipse'} at center,${s})`;
 const lin=ch(f,'a:lin');const ang=lin?num(lin,'ang',0)/60000:90;
 return `linear-gradient(${(ang+90)%360}deg,${s})`;
}
async function blipUrl(f,part,ctx){
 const b=q(f,'a:blip');if(!b)return null;const id=b.getAttributeNS(NS_R,'embed')||at(b,'r:embed')||b.getAttributeNS(NS_R,'link');
 const tgt=id&&part.rels[id];if(!tgt)return null;
 return mediaUrl(tgt.path,ctx);
}
async function mediaUrl(path,ctx){
 const st=ctx.st;if(st.media[path]!==undefined)return st.media[path];
 const f=st.zip.file(path);if(!f)return st.media[path]=null;
 const e=ext(path);let u=null;
 if(e==='emf'||e==='wmf'){
  try{if(window.FAMeta&&FAMeta.toUrl)u=await FAMeta.toUrl(await f.async('uint8array'),e)}catch(err){console.warn('EMF',err)}
  if(!u)u='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect width="100" height="60" fill="#f2f2f2" stroke="#ccc"/><text x="50" y="34" font-size="10" text-anchor="middle" fill="#999">'+e.toUpperCase()+'</text></svg>');
 }else{
  const mt={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',bmp:'image/bmp',svg:'image/svg+xml',tif:'image/tiff',tiff:'image/tiff',webp:'image/webp',mp4:'video/mp4',m4v:'video/mp4',mov:'video/mp4',webm:'video/webm',mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',wma:'audio/x-ms-wma',wmv:'video/x-ms-wmv'}[e]||'';
  u=objUrl(new Blob([await f.async('arraybuffer')],{type:mt}));
 }
 return st.media[path]=u;
}

/* ---------- xətt ---------- */
function lineOf(spPr,ctx,styleLn,lnEl){
 const ln=lnEl||ch(spPr,'a:ln');let w=null,c=null,none=false,dash=null,head=null,tail=null;
 if(styleLn){w=styleLn.w;c=styleLn.c}
 if(ln){
  if(ln.hasAttribute('w'))w=num(ln,'w',0)/EMU;
  if(ch(ln,'a:noFill'))none=true;
  const sf=ch(ln,'a:solidFill');if(sf){c=firstColor(sf,ctx);none=false}
  const gf=ch(ln,'a:gradFill');if(gf){c=firstColor(q(gf,'a:gs'),ctx);none=false}
  const pd=ch(ln,'a:prstDash');if(pd)dash=at(pd,'val');
  const he=ch(ln,'a:headEnd'),te=ch(ln,'a:tailEnd');
  if(he&&at(he,'type','none')!=='none')head=at(he,'type');if(te&&at(te,'type','none')!=='none')tail=at(te,'type');
 }
 if(none||!c)return null;
 if(w==null)w=.75;if(w<.5)w=.5;
 const da={dash:[4,3],sysDash:[3,1],sysDot:[1,1],dot:[1,2],lgDash:[8,3],dashDot:[4,3,1,3],lgDashDot:[8,3,1,3],sysDashDot:[3,1,1,1]}[dash];
 return{w,c:css(c),dash:da?da.map(x=>x*w).join(' '):'',head,tail};
}

/* ---------- hazır fiqurlar ---------- */
function adjOf(geom){const o={};for(const g of qa(geom,'a:gd')){const m=/val\s+(-?\d+)/.exec(at(g,'fmla',''));if(m)o[at(g,'name')]=+m[1]}return o}
function geomPath(prst,w,h,A){
 const a=(n,d)=>(A[n]!=null?A[n]:d)/100000,ss=Math.min(w,h),R=(x,y,ww,hh)=>`M${x},${y}h${ww}v${hh}h${-ww}Z`;
 const poly=p=>'M'+p.map(v=>v.join(',')).join('L')+'Z';
 const ell=(cx,cy,rx,ry)=>`M${cx-rx},${cy}A${rx},${ry} 0 1,0 ${cx+rx},${cy}A${rx},${ry} 0 1,0 ${cx-rx},${cy}Z`;
 switch(prst){
 case'rect':case'flowChartProcess':case'flowChartPredefinedProcess':return R(0,0,w,h);
 case'roundRect':case'flowChartAlternateProcess':{const r=ss*a('adj',16667);return`M${r},0H${w-r}A${r},${r} 0 0 1 ${w},${r}V${h-r}A${r},${r} 0 0 1 ${w-r},${h}H${r}A${r},${r} 0 0 1 0,${h-r}V${r}A${r},${r} 0 0 1 ${r},0Z`}
 case'snip1Rect':{const r=ss*a('adj',16667);return poly([[0,0],[w-r,0],[w,r],[w,h],[0,h]])}
 case'snip2SameRect':{const r=ss*a('adj1',16667);return poly([[r,0],[w-r,0],[w,r],[w,h],[0,h],[0,r]])}
 case'round1Rect':{const r=ss*a('adj',16667);return`M0,0H${w-r}A${r},${r} 0 0 1 ${w},${r}V${h}H0Z`}
 case'round2SameRect':{const r=ss*a('adj1',16667);return`M${r},0H${w-r}A${r},${r} 0 0 1 ${w},${r}V${h}H0V${r}A${r},${r} 0 0 1 ${r},0Z`}
 case'ellipse':case'flowChartConnector':case'circle':return ell(w/2,h/2,w/2,h/2);
 case'triangle':case'flowChartExtract':{const x=w*a('adj',50000);return poly([[x,0],[w,h],[0,h]])}
 case'flowChartMerge':return poly([[0,0],[w,0],[w/2,h]]);
 case'rtTriangle':return poly([[0,0],[w,h],[0,h]]);
 case'diamond':case'flowChartDecision':return poly([[w/2,0],[w,h/2],[w/2,h],[0,h/2]]);
 case'parallelogram':case'flowChartInputOutput':{const x=prst==='parallelogram'?ss*a('adj',25000):w/5;return poly([[x,0],[w,0],[w-x,h],[0,h]])}
 case'trapezoid':case'flowChartManualOperation':{const x=prst==='trapezoid'?ss*a('adj',25000):w/5;return poly([[x,0],[w-x,0],[w,h],[0,h]])}
 case'pentagon':return poly([[w/2,0],[w,h*.38],[w*.81,h],[w*.19,h],[0,h*.38]]);
 case'hexagon':case'flowChartPreparation':{const x=ss*a('adj',25000);return poly([[x,0],[w-x,0],[w,h/2],[w-x,h],[x,h],[0,h/2]])}
 case'octagon':{const x=ss*a('adj',29289);return poly([[x,0],[w-x,0],[w,x],[w,h-x],[w-x,h],[x,h],[0,h-x],[0,x]])}
 case'homePlate':{const x=ss*a('adj',50000);return poly([[0,0],[w-x,0],[w,h/2],[w-x,h],[0,h]])}
 case'chevron':{const x=ss*a('adj',50000);return poly([[0,0],[w-x,0],[w,h/2],[w-x,h],[0,h],[x,h/2]])}
 case'rightArrow':{const t=h*a('adj1',50000),x=ss*a('adj2',50000),y=(h-t)/2;return poly([[0,y],[w-x,y],[w-x,0],[w,h/2],[w-x,h],[w-x,h-y],[0,h-y]])}
 case'leftArrow':{const t=h*a('adj1',50000),x=ss*a('adj2',50000),y=(h-t)/2;return poly([[w,y],[x,y],[x,0],[0,h/2],[x,h],[x,h-y],[w,h-y]])}
 case'upArrow':{const t=w*a('adj1',50000),y=ss*a('adj2',50000),x=(w-t)/2;return poly([[x,h],[x,y],[0,y],[w/2,0],[w,y],[w-x,y],[w-x,h]])}
 case'downArrow':{const t=w*a('adj1',50000),y=ss*a('adj2',50000),x=(w-t)/2;return poly([[x,0],[w-x,0],[w-x,h-y],[w,h-y],[w/2,h],[0,h-y],[x,h-y]])}
 case'leftRightArrow':{const t=h*a('adj1',50000),x=ss*a('adj2',50000),y=(h-t)/2;return poly([[0,h/2],[x,0],[x,y],[w-x,y],[w-x,0],[w,h/2],[w-x,h],[w-x,h-y],[x,h-y],[x,h]])}
 case'notchedRightArrow':{const t=h*a('adj1',50000),x=ss*a('adj2',50000),y=(h-t)/2;return poly([[0,y],[w-x,y],[w-x,0],[w,h/2],[w-x,h],[w-x,h-y],[0,h-y],[x/2,h/2]])}
 case'plus':case'mathPlus':case'flowChartSummingJunction':{const x=ss*a('adj',25000);return poly([[x,0],[w-x,0],[w-x,x],[w,x],[w,h-x],[w-x,h-x],[w-x,h],[x,h],[x,h-x],[0,h-x],[0,x],[x,x]])}
 case'star5':case'star4':case'star6':case'star8':case'star10':case'star12':case'star16':case'star24':case'star7':{const n=+prst.slice(4)||5,pts=[],ri=prst==='star5'?.38:.5;for(let i=0;i<n*2;i++){const r=i%2?ri:1,ang=-Math.PI/2+i*Math.PI/n;pts.push([w/2+Math.cos(ang)*w/2*r,h/2+Math.sin(ang)*h/2*r])}return poly(pts)}
 case'donut':{const r=ss*a('adj',25000);return ell(w/2,h/2,w/2,h/2)+ell(w/2,h/2,w/2-r,h/2-r)}
 case'can':case'flowChartMagneticDisk':{const r=h*(prst==='can'?a('adj',25000):.15)/2;return`M0,${r}A${w/2},${r} 0 0 1 ${w},${r}V${h-r}A${w/2},${r} 0 0 1 0,${h-r}Z M0,${r}A${w/2},${r} 0 0 0 ${w},${r}`}
 case'cube':{const d=ss*a('adj',25000);return poly([[0,d],[d,0],[w,0],[w,h-d],[w-d,h],[0,h]])+`M0,${d}H${w-d}L${w},0M${w-d},${d}V${h}`}
 case'heart':return`M${w/2},${h/4}C${w/2},0 0,0 0,${h/3}C0,${h*.6} ${w/2},${h*.8} ${w/2},${h}C${w/2},${h*.8} ${w},${h*.6} ${w},${h/3}C${w},0 ${w/2},0 ${w/2},${h/4}Z`;
 case'flowChartDocument':return`M0,0H${w}V${h*.83}C${w*.75},${h*.6} ${w*.5},${h*1.1} 0,${h*.9}Z`;
 case'flowChartTerminator':{const r=Math.min(h/2,w/2);return`M${r},0H${w-r}A${r},${h/2} 0 0 1 ${w-r},${h}H${r}A${r},${h/2} 0 0 1 ${r},0Z`}
 case'flowChartManualInput':return poly([[0,h*.2],[w,0],[w,h],[0,h]]);
 case'flowChartPunchedCard':return poly([[w*.2,0],[w,0],[w,h],[0,h],[0,h*.2]]);
 case'flowChartOffpageConnector':return poly([[0,0],[w,0],[w,h*.8],[w/2,h],[0,h*.8]]);
 case'wedgeRectCallout':case'wedgeRoundRectCallout':case'wedgeEllipseCallout':{const dx=a('adj1',-20833)*w,dy=a('adj2',62500)*h,tx=w/2+dx,ty=h/2+dy;
  if(prst==='wedgeEllipseCallout')return ell(w/2,h/2,w/2,h/2)+`M${w*.4},${h*.9}L${tx},${ty}L${w*.55},${h*.95}Z`;
  return`M0,0H${w}V${h}H${w*.42}L${tx},${ty}L${w*.25},${h}H0Z`}
 case'cloud':case'cloudCallout':return`M${w*.1},${h*.6}C${-w*.05},${h*.5} ${w*.05},${h*.2} ${w*.25},${h*.25}C${w*.3},0 ${w*.55},0 ${w*.6},${h*.15}C${w*.75},0 ${w*.95},${h*.1} ${w*.9},${h*.35}C${w*1.05},${h*.5} ${w},${h*.8} ${w*.8},${h*.8}C${w*.7},${h} ${w*.4},${h} ${w*.35},${h*.85}C${w*.15},${h*.95} 0,${h*.8} ${w*.1},${h*.6}Z`;
 case'frame':{const t=ss*a('adj1',12500);return R(0,0,w,h)+`M${t},${t}V${h-t}H${w-t}V${t}Z`}
 case'bracePair':case'bracketPair':{const r=ss*.1;return`M${r},0Q0,0 0,${r}V${h-r}Q0,${h} ${r},${h}M${w-r},0Q${w},0 ${w},${r}V${h-r}Q${w},${h} ${w-r},${h}`}
 case'leftBracket':return`M${w},0Q0,0 0,${h*.1}V${h*.9}Q0,${h} ${w},${h}`;
 case'rightBracket':return`M0,0Q${w},0 ${w},${h*.1}V${h*.9}Q${w},${h} 0,${h}`;
 case'leftBrace':return`M${w},0Q${w/2},0 ${w/2},${h*.1}V${h*.4}Q${w/2},${h/2} 0,${h/2}Q${w/2},${h/2} ${w/2},${h*.6}V${h*.9}Q${w/2},${h} ${w},${h}`;
 case'rightBrace':return`M0,0Q${w/2},0 ${w/2},${h*.1}V${h*.4}Q${w/2},${h/2} ${w},${h/2}Q${w/2},${h/2} ${w/2},${h*.6}V${h*.9}Q${w/2},${h} 0,${h}`;
 case'line':case'straightConnector1':return`M0,0L${w},${h}`;
 case'bentConnector2':return`M0,0H${w}V${h}`;
 case'bentConnector3':{const x=w*a('adj1',50000);return`M0,0H${x}V${h}H${w}`}
 case'bentConnector4':case'bentConnector5':return`M0,0H${w/2}V${h}H${w}`;
 case'curvedConnector2':case'curvedConnector3':case'curvedConnector4':case'curvedConnector5':return`M0,0C${w/2},0 ${w/2},${h} ${w},${h}`;
 case'arc':return`M${w/2},0A${w/2},${h/2} 0 0 1 ${w},${h/2}`;
 case'blockArc':case'pie':case'chord':return`M${w/2},${h/2}L${w},${h/2}A${w/2},${h/2} 0 1 1 ${w/2},0Z`;
 case'teardrop':return`M${w/2},0H${w}V${h/2}A${w/2},${h/2} 0 1 1 ${w/2},0Z`;
 case'smileyFace':return ell(w/2,h/2,w/2,h/2)+ell(w*.35,h*.38,w*.05,h*.06)+ell(w*.65,h*.38,w*.05,h*.06)+`M${w*.3},${h*.65}Q${w/2},${h*.85} ${w*.7},${h*.65}`;
 case'lightningBolt':return poly([[w*.4,0],[w*.75,h*.35],[w*.6,h*.4],[w,h],[w*.3,h*.5],[w*.45,h*.45],[0,h*.15]]);
 case'moon':return`M${w},0A${w},${h/2} 0 0 0 ${w},${h}A${w*.5},${h/2} 0 0 1 ${w},0Z`;
 case'sun':return ell(w/2,h/2,w*.3,h*.3);
 case'foldedCorner':{const d=ss*a('adj',16667);return poly([[0,0],[w,0],[w,h-d],[w-d,h],[0,h]])+`M${w-d},${h}L${w-d+d*.2},${h-d+d*.2}L${w},${h-d}`}
 case'plaque':case'bevel':return R(0,0,w,h);
 case'noSmoking':return ell(w/2,h/2,w/2,h/2);
 case'ribbon':case'ribbon2':case'ellipseRibbon':case'ellipseRibbon2':return poly([[0,h*.2],[w*.15,h*.2],[w*.15,0],[w*.85,0],[w*.85,h*.2],[w,h*.2],[w*.9,h*.5],[w,h*.8],[w*.85,h*.8],[w*.85,h],[w*.15,h],[w*.15,h*.8],[0,h*.8],[w*.1,h*.5]]);
 case'verticalScroll':case'horizontalScroll':return R(0,0,w,h);
 case'upDownArrow':{const t=w*a('adj1',50000),y=ss*a('adj2',50000),x=(w-t)/2;return poly([[w/2,0],[w,y],[w-x,y],[w-x,h-y],[w,h-y],[w/2,h],[0,h-y],[x,h-y],[x,y],[0,y]])}
 case'quadArrow':{const s=ss*.15;return poly([[w/2,0],[w/2+s,s],[w/2+s/2,s],[w/2+s/2,h/2-s/2],[w-s,h/2-s/2],[w-s,h/2-s],[w,h/2],[w-s,h/2+s],[w-s,h/2+s/2],[w/2+s/2,h/2+s/2],[w/2+s/2,h-s],[w/2+s,h-s],[w/2,h],[w/2-s,h-s],[w/2-s/2,h-s],[w/2-s/2,h/2+s/2],[s,h/2+s/2],[s,h/2+s],[0,h/2],[s,h/2-s],[s,h/2-s/2],[w/2-s/2,h/2-s/2],[w/2-s/2,s],[w/2-s,s]])}
 case'circularArrow':case'curvedRightArrow':case'curvedLeftArrow':case'curvedUpArrow':case'curvedDownArrow':case'uturnArrow':return`M${w*.1},${h}A${w*.4},${h*.8} 0 0 1 ${w*.8},${h*.3}L${w*.7},${h*.3}L${w*.9},0L${w},${h*.35}L${w*.9},${h*.3}A${w*.5},${h} 0 0 0 ${w*.25},${h}Z`;
 case'gear6':case'gear9':return ell(w/2,h/2,w/2,h/2);
 case'mathMinus':return R(0,h*.4,w,h*.2);
 case'mathMultiply':return poly([[w*.2,h*.1],[w/2,h*.4],[w*.8,h*.1],[w*.9,h*.2],[w*.6,h/2],[w*.9,h*.8],[w*.8,h*.9],[w/2,h*.6],[w*.2,h*.9],[w*.1,h*.8],[w*.4,h/2],[w*.1,h*.2]]);
 case'mathEqual':return R(0,h*.25,w,h*.18)+R(0,h*.57,w,h*.18);
 case'halfFrame':case'corner':return poly([[0,0],[w,0],[w*.8,h*.2],[w*.2,h*.2],[w*.2,h*.8],[0,h]]);
 case'diagStripe':return poly([[0,h/2],[w/2,0],[w,0],[0,h]]);
 case'chartPlus':case'chartStar':case'chartX':return R(0,0,w,h);
 case'flowChartDelay':return`M0,0H${w/2}A${w/2},${h/2} 0 0 1 ${w/2},${h}H0Z`;
 case'flowChartOnlineStorage':return`M${w*.15},0H${w}A${w*.15},${h/2} 0 0 0 ${w},${h}H${w*.15}A${w*.15},${h/2} 0 0 1 ${w*.15},0Z`;
 case'flowChartMultidocument':return`M0,${h*.1}H${w*.9}V${h*.85}C${w*.7},${h*.7} ${w*.45},${h*1.05} 0,${h*.9}Z`;
 case'flowChartSort':case'flowChartCollate':return poly([[w/2,0],[w,h/2],[w/2,h],[0,h/2]]);
 case'flowChartOr':return ell(w/2,h/2,w/2,h/2);
 case'flowChartPunchedTape':return`M0,${h*.1}Q${w/4},${h*.25} ${w/2},${h*.1}T${w},${h*.1}V${h*.9}Q${w*.75},${h*.75} ${w/2},${h*.9}T0,${h*.9}Z`;
 case'flowChartMagneticTape':case'flowChartMagneticDrum':case'flowChartDisplay':case'flowChartInternalStorage':case'flowChartOfflineStorage':return R(0,0,w,h);
 default:return null;
 }
}
function custPath(cg,w,h){
 let d='';
 for(const p of qa(cg,'a:path')){
  const pw=num(p,'w',0)||w*EMU,ph=num(p,'h',0)||h*EMU,sx=w/pw,sy=h/ph;let cx=0,cy=0;
  const pt=e=>{const x=num(e,'x',0)*sx,y=num(e,'y',0)*sy;return[x,y]};
  for(const c of p.children){const t=local(c.tagName),pts=chs(c,'a:pt').map(pt);
   if(t==='moveTo'){[cx,cy]=pts[0];d+=`M${cx},${cy}`}
   else if(t==='lnTo'){[cx,cy]=pts[0];d+=`L${cx},${cy}`}
   else if(t==='cubicBezTo'){d+=`C${pts.map(v=>v.join(',')).join(' ')}`;[cx,cy]=pts[2]}
   else if(t==='quadBezTo'){d+=`Q${pts.map(v=>v.join(',')).join(' ')}`;[cx,cy]=pts[1]}
   else if(t==='arcTo'){const wr=num(c,'wR',0)*sx,hr=num(c,'hR',0)*sy,st=num(c,'stAng',0)/60000*Math.PI/180,sw=num(c,'swAng',0)/60000*Math.PI/180;
    const ox=cx-wr*Math.cos(st),oy=cy-hr*Math.sin(st),ex=ox+wr*Math.cos(st+sw),ey=oy+hr*Math.sin(st+sw);
    d+=`A${wr},${hr} 0 ${Math.abs(sw)>Math.PI?1:0},${sw>0?1:0} ${ex},${ey}`;cx=ex;cy=ey}
   else if(t==='close')d+='Z';
  }
 }
 return d||null;
}

/* ---------- mətn ---------- */
const WING={'§':'▪','Ø':'➢','ü':'✓','q':'❑','v':'❖','n':'■','l':'●','o':'○','Ö':'➢','à':'➔','è':'➔','ß':'◆','u':'◆','w':'◆','ª':'●','¡':'○','Ü':'✓'};
function bulletChar(c,font){if(!c)return'•';const f=(font||'').toLowerCase();if(f.includes('wingdings'))return WING[c]||'▪';if(f==='symbol')return c==='·'?'•':c==='-'?'–':c;if(c.charCodeAt(0)>=0xF000)return'•';return c}
function autoNum(type,n){
 const rom=x=>{const v=[[1000,'m'],[900,'cm'],[500,'d'],[400,'cd'],[100,'c'],[90,'xc'],[50,'l'],[40,'xl'],[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']];let s='';for(const[a,b]of v)while(x>=a){s+=b;x-=a}return s};
 const alpha=x=>{let s='';while(x>0){s=String.fromCharCode(97+(x-1)%26)+s;x=Math.floor((x-1)/26)}return s};
 let core=n;if(/^roman/.test(type))core=rom(n);else if(/^alpha/.test(type))core=alpha(n);
 if(/Uc/.test(type))core=String(core).toUpperCase();
 if(/ParenBoth/.test(type))return`(${core})`;if(/ParenR/.test(type))return`${core})`;if(/Period/.test(type))return`${core}.`;if(/Plain/.test(type))return`${core}`;return`${core}.`;
}
function fontFam(name,ctx){
 if(!name)name=ctx.theme.minor;
 if(name==='+mj-lt'||name==='+mj-ea')name=ctx.theme.major;else if(name==='+mn-lt'||name==='+mn-ea')name=ctx.theme.minor;
 const n=(name||'').replace(/["']/g,''),l=n.toLowerCase();
 const serif=/times|georgia|cambria|garamond|book antiqua|palatino|serif|minion|baskerville/.test(l);
 const mono=/courier|consolas|mono/.test(l);
 const alt={calibri:'Carlito','calibri light':'Carlito',cambria:'Caladea',arial:'Arimo','times new roman':'Tinos','courier new':'Cousine'}[l];
 return`'${n}'${alt?`,'${alt}'`:''},${mono?'monospace':serif?'serif':'Roboto,"Segoe UI",Arial,sans-serif'}`;
}
// chain: [{p:pPr-like, src}], each pPr element (may be null)
function pick(chain,fn){for(const e of chain){if(!e)continue;const v=fn(e);if(v!==undefined&&v!==null)return v}return null}
function lvlPPr(lst,lvl){return lst?ch(lst,`a:lvl${lvl+1}pPr`):null}

function textStyleChain(ctx,sh,lvl){
 // sh: {lstStyle, phInfo:{layoutSp,masterSp,kind}, fontRefColor}
 const out=[];
 out.push(lvlPPr(sh.lstStyle,lvl));
 out.push(sh.ph&&sh.ph.layoutSp?lvlPPr(q(sh.ph.layoutSp,'a:lstStyle'),lvl):null);
 out.push(sh.ph&&sh.ph.masterSp?lvlPPr(q(sh.ph.masterSp,'a:lstStyle'),lvl):null);
 const ts=ctx.txStyles;const kind=sh.ph?sh.ph.kind:'other';
 out.push(lvlPPr(kind==='title'?ts.title:kind==='body'?ts.body:ts.other,lvl));
 out.push(lvlPPr(ctx.st.defaultTextStyle,lvl));
 return out;
}
function spc(el,fs){if(!el)return null;const p=ch(el,'a:spcPct'),t=ch(el,'a:spcPts');if(t)return num(t,'val',0)/100*4/3;if(p)return num(p,'val',0)/100000*fs*1.2;return null}

async function renderText(txBody,ctx,sh,box,edit){
 // returns HTML element (div) for text area
 const bodyPr=ch(txBody,'a:bodyPr');
 const bp=[bodyPr,sh.ph&&sh.ph.layoutSp&&q(sh.ph.layoutSp,'a:bodyPr'),sh.ph&&sh.ph.masterSp&&q(sh.ph.masterSp,'a:bodyPr')];
 const ba=(a,d)=>{const v=pick(bp,e=>e.hasAttribute(a)?e.getAttribute(a):null);return v==null?d:v};
 const ins=['lIns','tIns','rIns','bIns'].map((k,i)=>+ba(k,i%2?45720:91440)/EMU);
 const anchor=ba('anchor','t'),wrap=ba('wrap','square'),vert=ba('vert','horz'),anchorCtr=ba('anchorCtr','0')==='1';
 const naf=pick(bp,e=>ch(e,'a:normAutofit')||(ch(e,'a:noAutofit')||ch(e,'a:spAutoFit')?false:null));
 const fontScale=naf?num(naf,'fontScale',100000)/100000:1,lnRed=naf?num(naf,'lnSpcReduction',0)/100000:0;
 const div=document.createElement('div');div.className='ptx';
 div.style.cssText=`position:absolute;left:0;top:0;width:${box.w}px;height:${box.h}px;padding:${ins[1]}px ${ins[2]}px ${ins[3]}px ${ins[0]}px;display:flex;flex-direction:column;justify-content:${anchor==='ctr'?'center':anchor==='b'?'flex-end':'flex-start'};${anchorCtr?'align-items:center;':''}${wrap==='none'?'white-space:pre;':''}`;
 if(vert==='vert'||vert==='eaVert'||vert==='wordArtVert')div.style.writingMode='vertical-rl';
 else if(vert==='vert270'){div.style.writingMode='vertical-rl';div.style.transform='rotate(180deg)'}
 const inner=document.createElement('div');inner.className='ptxi';div.appendChild(inner);
 const counters={};let pi=-1;
 for(const p of chs(txBody,'a:p')){
  pi++;
  const pPr=ch(p,'a:pPr'),lvl=num(pPr,'lvl',0);
  const chain=[pPr,...textStyleChain(ctx,sh,lvl)];
  const pa=(a,d)=>{const v=pick(chain,e=>e.hasAttribute(a)?e.getAttribute(a):null);return v==null?d:v};
  const pc=n=>pick(chain,e=>ch(e,n));
  const rChainBase=chain.map(e=>e&&ch(e,'a:defRPr'));
  const runs=[...p.children].filter(c=>c.tagName==='a:r'||c.tagName==='a:br'||c.tagName==='a:fld');
  // first run size for spacing/bullets
  const firstR=runs.find(r=>r.tagName!=='a:br');
  const rpr0=[firstR&&ch(firstR,'a:rPr'),...rChainBase];
  const sz0=(pick(rpr0,e=>e.hasAttribute('sz')?+e.getAttribute('sz'):null)||1800)/100*4/3*fontScale;
  const pe=document.createElement('p');pe.dataset.pi=pi;
  const algn=pa('algn','l'),marL=+pa('marL',0)/EMU,ind=+pa('indent',0)/EMU;
  const lnPct=(()=>{const l=pc('a:lnSpc');if(!l)return null;const p=ch(l,'a:spcPct'),t=ch(l,'a:spcPts');if(p)return{pct:num(p,'val',100000)/100000};if(t)return{pts:num(t,'val',0)/100*4/3};return null})();
  let lh=lnPct?(lnPct.pct!=null?`${(1.2*lnPct.pct*(1-lnRed)).toFixed(3)}`:`${lnPct.pts}px`):`${(1.2*(1-lnRed)).toFixed(3)}`;
  const sb=spc(pc('a:spcBef'),sz0)||0,sa=spc(pc('a:spcAft'),sz0)||0;
  pe.style.cssText=`margin:0;padding-left:${marL}px;text-indent:${ind}px;text-align:${{ctr:'center',r:'right',just:'justify',dist:'justify'}[algn]||'left'};line-height:${lh};padding-top:${pi?sb:0}px;padding-bottom:${sa}px;font-size:${sz0}px;min-height:${sz0*1.2}px`;
  // bullets
  const bul=pick(chain,e=>ch(e,'a:buNone')?'none':ch(e,'a:buChar')?ch(e,'a:buChar'):ch(e,'a:buAutoNum')?ch(e,'a:buAutoNum'):ch(e,'a:buBlip')?'blip':null);
  const hasText=runs.some(r=>r.tagName!=='a:br'&&(q(r,'a:t')||{}).textContent);
  if(bul&&bul!=='none'&&hasText){
   let txt='•';
   if(bul==='blip')txt='•';
   else if(bul.tagName==='a:buChar')txt=bulletChar(at(bul,'char'),at(pc('a:buFont'),'typeface',''));
   else{const k=lvl+':'+at(bul,'type');counters[k]=(counters[k]||num(bul,'startAt',1)-1)+1;for(const kk in counters)if(+kk.split(':')[0]>lvl)delete counters[kk];txt=autoNum(at(bul,'type','arabicPeriod'),counters[k])}
   const bc=pc('a:buClr'),bsp=pc('a:buSzPct'),bspt=pc('a:buSzPts');
   const rcol=colorOfRun(rpr0,ctx,sh);
   const b=document.createElement('span');b.className='pbul';b.contentEditable='false';
   b.textContent=txt;b.style.cssText=`display:inline-block;min-width:${Math.max(0,-ind)}px;text-indent:0;color:${css(bc?firstColor(bc,ctx):rcol)};font-size:${bspt?num(bspt,'val',0)/100*4/3:bsp?sz0*num(bsp,'val',100000)/100000:sz0}px;font-family:${fontFam(pick(rpr0,e=>at(q(e,'a:latin'),'typeface',null)),ctx)}`;
   pe.appendChild(b);
  }else if(bul===null||bul==='none'){ /* yox */ }
  let ri=-1;
  for(const r of runs){
   if(r.tagName==='a:br'){pe.appendChild(document.createElement('br'));continue}
   ri++;
   const rPr=ch(r,'a:rPr'),tEl=ch(r,'a:t');let t=tEl?tEl.textContent:'';
   if(r.tagName==='a:fld'&&/slidenum/i.test(at(r,'type','')))t=String(ctx.slideNo||t);
   const rc=[rPr,...rChainBase];
   const ra=(a)=>pick(rc,e=>e.hasAttribute(a)?e.getAttribute(a):null);
   const sz=(+ra('sz')||1800)/100*4/3*fontScale;
   const s=document.createElement('span');s.textContent=t;
   if(tEl){s.dataset.ri=ri;ctx.st.textNodes.push(tEl);s.dataset.tn=ctx.st.textNodes.length-1}
   const b=ra('b'),i=ra('i'),u=ra('u'),strike=ra('strike'),cap=ra('cap'),base=+ra('baseline')||0,spcv=ra('spc');
   const col=colorOfRun(rc,ctx,sh);
   const hl=pick(rc,e=>ch(e,'a:highlight'));
   let st=`font-size:${sz}px;color:${css(col)};font-family:${fontFam(pick(rc,e=>{const l=ch(e,'a:latin');return l?at(l,'typeface',null):null}),ctx)};`;
   if(b==='1'||b==='true')st+='font-weight:700;';if(i==='1'||i==='true')st+='font-style:italic;';
   const dec=[(u&&u!=='none')?'underline':'',(strike&&strike!=='noStrike')?'line-through':''].filter(Boolean).join(' ');if(dec)st+=`text-decoration:${dec};`;
   if(cap==='all')st+='text-transform:uppercase;';if(cap==='small')st+='font-variant:small-caps;';
   if(base)st+=`vertical-align:${base>0?'super':'sub'};font-size:${sz*.65}px;`;
   if(spcv)st+=`letter-spacing:${+spcv/100*4/3}px;`;
   if(hl){const hc=firstColor(hl,ctx);if(hc)st+=`background:${css(hc)};`}
   const sh2=pick(rc,e=>{const ef=ch(e,'a:effectLst');return ef&&ch(ef,'a:outerShdw')});if(sh2){const sc=firstColor(sh2,ctx);st+=`text-shadow:2px 2px 3px ${css(sc||{r:0,g:0,b:0,a:.4})};`}
   s.style.cssText=st;
   const hk=rPr&&ch(rPr,'a:hlinkClick');
   if(hk){const id=hk.getAttributeNS(NS_R,'id')||at(hk,'r:id');const rel=id&&ctx.part.rels[id];
    if(rel&&rel.external&&/^(https?:|mailto:)/i.test(rel.target)){const a=document.createElement('a');a.href=rel.target;a.target='_blank';a.rel='noopener';a.style.color='inherit';a.appendChild(s);pe.appendChild(a);continue}}
   pe.appendChild(s);
  }
  if(!runs.length){const e=ch(p,'a:endParaRPr');const sz=(num(e,'sz',0)||num(rChainBase.find(x=>x&&x.hasAttribute('sz')),'sz',1800))/100*4/3*fontScale;pe.style.fontSize=sz+'px';pe.style.minHeight=sz*1.2+'px';pe.appendChild(document.createElement('br'))}
  inner.appendChild(pe);
 }
 if(naf&&!naf.hasAttribute('fontScale'))div.dataset.fit='1';
 return div;
}
// rc: [run rPr, pPr defRPr, fiqur lstStyle, layout ph, master ph, master txStyle, defaultTextStyle]
function colorOfRun(rc,ctx,sh){
 const get=e=>{if(!e)return null;const sf=ch(e,'a:solidFill');if(sf)return firstColor(sf,ctx);const gf=ch(e,'a:gradFill');if(gf)return firstColor(q(gf,'a:gs'),ctx);return null};
 for(let i=0;i<Math.min(5,rc.length);i++){const c=get(rc[i]);if(c)return c}
 if(sh.fontRefColor)return sh.fontRefColor;
 for(let i=5;i<rc.length;i++){const c=get(rc[i]);if(c)return c}
 return TX1(ctx);
}
const TX1=ctx=>colorOf(xml('<a:schemeClr xmlns:a="a" val="tx1"/>').documentElement,ctx)||{r:0,g:0,b:0,a:1};

/* ---------- part yükləmə ---------- */
async function loadPart(st,path){
 if(st.parts[path])return st.parts[path];
 const f=st.zip.file(path);if(!f)return null;
 const doc=xml(await f.async('string'));
 const rp=dirOf(path)+'_rels/'+path.slice(path.lastIndexOf('/')+1)+'.rels';
 const rels={};const rf=st.zip.file(rp);
 if(rf){const rx=xml(await rf.async('string'));for(const r of rx.getElementsByTagName('Relationship')){const ex=at(r,'TargetMode')==='External';rels[at(r,'Id')]={type:at(r,'Type',''),target:at(r,'Target'),external:ex,path:ex?null:resolve(path,at(r,'Target'))}}}
 return st.parts[path]={path,doc,rels};
}
const relOfType=(part,t)=>Object.values(part.rels).find(r=>r.type.endsWith('/'+t));
function parseTheme(doc){
 const th={colors:{},major:'Calibri',minor:'Calibri',fills:[],lines:[],bgFills:[]};
 if(!doc)return th;
 const cs=q(doc,'a:clrScheme');if(cs)for(const c of cs.children){const k=local(c.tagName),v=c.firstElementChild;if(!v)continue;th.colors[k]=local(v.tagName)==='sysClr'?(at(v,'lastClr')||(at(v,'val')==='window'?'FFFFFF':'000000')):at(v,'val')}
 const mj=q(q(doc,'a:majorFont'),'a:latin'),mn=q(q(doc,'a:minorFont'),'a:latin');if(mj)th.major=at(mj,'typeface');if(mn)th.minor=at(mn,'typeface');
 const fs=q(doc,'a:fillStyleLst');if(fs)th.fills=[...fs.children];
 const ls=q(doc,'a:lnStyleLst');if(ls)th.lines=[...ls.children];
 const bs=q(doc,'a:bgFillStyleLst');if(bs)th.bgFills=[...bs.children];
 return th;
}
function clrMapOf(el){const m={};if(el)for(const a of el.attributes)m[a.name]=a.value;return m}

/* ---------- placeholder ---------- */
function phOf(sp){const nv=sp.firstElementChild;const ph=nv&&q(nv,'p:ph');return ph?{type:at(ph,'type','obj'),idx:at(ph,'idx',null),el:ph}:null}
function phKind(t){return t==='title'||t==='ctrTitle'?'title':['body','subTitle','obj','chart','tbl','clipArt','dgm','media','pic'].includes(t)?'body':'other'}
function findPh(tree,ph,isMaster){
 if(!tree)return null;const all=qa(tree,'p:sp').concat(qa(tree,'p:pic'));
 const norm=t=>t==='ctrTitle'?'title':t==='subTitle'||t==='obj'?'body':t;
 if(!isMaster&&ph.idx!=null){const m=all.find(s=>{const p=phOf(s);return p&&p.idx===ph.idx});if(m)return m}
 const want=norm(ph.type);
 const m=all.find(s=>{const p=phOf(s);return p&&norm(p.type)===want});if(m)return m;
 if(isMaster&&want!=='title')return all.find(s=>{const p=phOf(s);return p&&p.type==='body'})||null;
 return null;
}

/* ---------- fiqur render ---------- */
function xfrmOf(sp){const sx=q(sp,'a:xfrm')||q(sp,'p:xfrm');if(!sx)return null;const o=ch(sx,'a:off'),e=ch(sx,'a:ext');if(!o||!e)return null;
 return{x:num(o,'x',0),y:num(o,'y',0),cx:num(e,'cx',0),cy:num(e,'cy',0),rot:num(sx,'rot',0)/60000,fh:at(sx,'flipH')==='1',fv:at(sx,'flipV')==='1',el:sx}}
function ownXfrm(sp){const spPr=ch(sp,'p:spPr')||ch(sp,'p:grpSpPr')||ch(sp,'dsp:spPr');const x=spPr&&ch(spPr,'a:xfrm');if(x)return xfrmOf(spPr);const gx=ch(sp,'p:xfrm');if(gx){const o=ch(gx,'a:off'),e=ch(gx,'a:ext');return{x:num(o,'x',0),y:num(o,'y',0),cx:num(e,'cx',0),cy:num(e,'cy',0),rot:0,fh:false,fv:false}}return null}

async function renderTree(tree,ctx,host,tf){ // tf: koordinat çevirmə (qrup)
 for(const el of tree.children){
  let e=el;
  if(e.tagName==='mc:AlternateContent'){const fb=ch(e,'mc:Fallback'),cc=ch(e,'mc:Choice');
   // p14 kimi tanınmayan Choice-lar üçün Fallback; qrafik/şəkil ehtiyat variantları
   const pickEl=(fb&&fb.firstElementChild)?fb:cc;if(!pickEl)continue;
   for(const k of pickEl.children){await renderOne(k,ctx,host,tf)}continue}
  await renderOne(e,ctx,host,tf);
 }
}
async function renderOne(e,ctx,host,tf){
 const t=local(e.tagName);
 try{
  if(t==='sp'||t==='cxnSp')await renderSp(e,ctx,host,tf);
  else if(t==='pic')await renderPic(e,ctx,host,tf);
  else if(t==='grpSp')await renderGrp(e,ctx,host,tf);
  else if(t==='graphicFrame')await renderFrame(e,ctx,host,tf);
 }catch(err){console.warn('pptx element',t,err)}
}
function place(x,tf){ // EMU → px qrup çevirməsi ilə
 let X=x.x,Y=x.y,W=x.cx,H=x.cy;if(tf){X=tf.ox+(X-tf.cx0)*tf.sx;Y=tf.oy+(Y-tf.cy0)*tf.sy;W*=tf.sx;H*=tf.sy}
 return{x:X/EMU,y:Y/EMU,w:Math.max(W/EMU,0),h:Math.max(H/EMU,0)};
}
function wrapper(b,x,ctx,sp){
 const d=document.createElement('div');d.className='psh';
 const tr=[];if(x&&x.rot)tr.push(`rotate(${x.rot}deg)`);if(x&&x.fh)tr.push('scaleX(-1)');if(x&&x.fv)tr.push('scaleY(-1)');
 d.style.cssText=`position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;${tr.length?`transform:${tr.join(' ')};`:''}`;
 const id=sp&&q(sp.firstElementChild,'p:cNvPr');if(id)d.dataset.spid=at(id,'id');
 if(id&&at(id,'hidden')==='1')d.style.display='none';
 return d;
}
function styleRefs(sp,ctx){
 const s=ch(sp,'p:style')||ch(sp,'dsp:style');if(!s)return{};
 const o={};
 const fr=ch(s,'a:fillRef'),lr=ch(s,'a:lnRef'),fo=ch(s,'a:fontRef');
 if(fr){const idx=num(fr,'idx',0),c=firstColor(fr,ctx);o.fillIdx=idx;o.fillClr=c}
 if(lr){const idx=num(lr,'idx',0),c=firstColor(lr,ctx);if(idx>0){const ln=ctx.theme.lines[idx-1];o.ln={w:ln?num(ln,'w',9525)/EMU:.75,c}}}
 if(fo){const c=firstColor(fo,ctx);if(c)o.font=c}
 return o;
}
async function themeFill(idx,phClr,ctx,part){
 if(!idx)return null;const lst=idx>=1000?ctx.theme.bgFills:ctx.theme.fills,el=lst[(idx>=1000?idx-1000:idx)-1];if(!el)return phClr?{css:css(phClr),color:phClr}:null;
 const fake=document.implementation.createDocument(null,'w',null).documentElement;
 const c2={...ctx,phClr};const holder={children:[el]};
 return fillOf(holder,c2,part);
}
async function renderSp(sp,ctx,host,tf){
 const spPr=ch(sp,'p:spPr')||ch(sp,'dsp:spPr');
 const ph=phOf(sp);let layoutSp=null,masterSp=null;
 if(ph&&ctx.level==='slide'){layoutSp=findPh(ctx.layoutTree,ph,false);masterSp=findPh(ctx.masterTree,ph,true)}
 else if(ph&&ctx.level==='layout'){masterSp=findPh(ctx.masterTree,ph,true)}
 let x=ownXfrm(sp)||(layoutSp&&ownXfrm(layoutSp))||(masterSp&&ownXfrm(masterSp));
 if(!x)return;
 const b=place(x,tf);
 const w=wrapper(b,x,ctx,sp);
 const refs=styleRefs(sp,ctx);
 // doldurma
 let fill=await fillOf(spPr,ctx,ctx.part);
 if(!fill&&layoutSp)fill=await fillOf(ch(layoutSp,'p:spPr'),ctx,ctx.layoutPart);
 if(!fill&&masterSp)fill=await fillOf(ch(masterSp,'p:spPr'),ctx,ctx.masterPart);
 if(!fill&&refs.fillIdx)fill=await themeFill(refs.fillIdx,refs.fillClr,ctx,ctx.part);
 const line=lineOf(spPr||document.createElement('x'),ctx,refs.ln)||(layoutSp?lineOf(ch(layoutSp,'p:spPr'),ctx,null):null);
 const pg=spPr&&ch(spPr,'a:prstGeom'),cg=spPr&&ch(spPr,'a:custGeom');
 const prst=pg?at(pg,'prst','rect'):cg?null:'rect';
 const isLine=/^(line|straightConnector1|bentConnector|curvedConnector)/.test(prst||'')||local(sp.tagName)==='cxnSp';
 const d=cg?custPath(cg,b.w,b.h):geomPath(prst,b.w,b.h,adjOf(pg));
 const hasFill=fill&&!fill.none;
 if(d&&(hasFill||line)){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  const pad=line?line.w*2+8:0;
  svg.setAttribute('width',b.w+pad*2);svg.setAttribute('height',b.h+pad*2);svg.style.cssText=`position:absolute;left:${-pad}px;top:${-pad}px;overflow:visible`;
  const g=document.createElementNS(ns,'g');g.setAttribute('transform',`translate(${pad},${pad})`);svg.appendChild(g);
  const path=document.createElementNS(ns,'path');path.setAttribute('d',d);
  if(hasFill&&!isLine){
   if(fill.img||/gradient/.test(fill.css)){ // şəkil/qradiyent: clipPath + foreignObject əvəzinə pattern
    const id='pf'+(++ctx.st.uid);const defs=document.createElementNS(ns,'defs');
    if(fill.img){const pat=document.createElementNS(ns,'pattern');pat.setAttribute('id',id);pat.setAttribute('patternUnits','userSpaceOnUse');pat.setAttribute('width',b.w);pat.setAttribute('height',b.h);
     const im=document.createElementNS(ns,'image');im.setAttribute('href',fill.img);im.setAttribute('width',b.w);im.setAttribute('height',b.h);im.setAttribute('preserveAspectRatio','none');pat.appendChild(im);defs.appendChild(pat)}
    else defs.appendChild(svgGrad(fill.css,id,ns));
    g.appendChild(defs);path.setAttribute('fill',`url(#${id})`);
   }else path.setAttribute('fill',fill.css);
  }else path.setAttribute('fill','none');
  if(line){path.setAttribute('stroke',line.c);path.setAttribute('stroke-width',line.w);if(line.dash)path.setAttribute('stroke-dasharray',line.dash);path.setAttribute('stroke-linejoin','round');
   if(line.head||line.tail){const id='ar'+(++ctx.st.uid);const defs=document.createElementNS(ns,'defs');
    const mk=(n,rev)=>{const m=document.createElementNS(ns,'marker');m.setAttribute('id',n);m.setAttribute('viewBox','0 0 10 10');m.setAttribute('refX',rev?1:9);m.setAttribute('refY',5);m.setAttribute('markerWidth',4);m.setAttribute('markerHeight',4);m.setAttribute('orient','auto-start-reverse');
     const p=document.createElementNS(ns,'path');p.setAttribute('d','M0,0L10,5L0,10Z');p.setAttribute('fill',line.c);m.appendChild(p);return m};
    if(line.tail){defs.appendChild(mk(id+'t'));path.setAttribute('marker-end',`url(#${id}t)`)}
    if(line.head){defs.appendChild(mk(id+'h',true));path.setAttribute('marker-start',`url(#${id}h)`)}
    g.appendChild(defs)}}
  const ef=spPr&&ch(spPr,'a:effectLst'),sh=ef&&ch(ef,'a:outerShdw');
  if(sh){const sc=firstColor(sh,ctx)||{r:0,g:0,b:0,a:.35},dist=num(sh,'dist',38100)/EMU,dir=num(sh,'dir',2700000)/60000*Math.PI/180,bl=num(sh,'blurRad',38100)/EMU;
   svg.style.filter=`drop-shadow(${(Math.cos(dir)*dist).toFixed(1)}px ${(Math.sin(dir)*dist).toFixed(1)}px ${(bl/2).toFixed(1)}px ${css(sc)})`}
  g.appendChild(path);w.appendChild(svg);
 }
 const tx=ch(sp,'p:txBody')||ch(sp,'dsp:txBody');
 if(tx&&qa(tx,'a:t').some(t=>t.textContent)||tx&&ctx.editing){
  const sh={lstStyle:ch(tx,'a:lstStyle'),ph:ph?{layoutSp,masterSp,kind:phKind(ph.type)}:null,fontRefColor:refs.font};
  let tb={x:0,y:0,w:b.w,h:b.h};const txX=ch(sp,'dsp:txXfrm');
  if(txX){const o=ch(txX,'a:off'),e=ch(txX,'a:ext');if(o&&e){const pb=place({x:num(o,'x',0),y:num(o,'y',0),cx:num(e,'cx',0),cy:num(e,'cy',0)},tf);tb={x:pb.x-b.x,y:pb.y-b.y,w:pb.w,h:pb.h}}}
  const t=await renderText(tx,ctx,sh,{w:tb.w,h:tb.h},false);t.style.left=tb.x+'px';t.style.top=tb.y+'px';
  t.dataset.sp=ctx.st.spCount++;
  // tekst fiqurla birlikdə çevrilir, amma flip mətni tərs etməsin
  if(x.fh||x.fv)t.style.transform=`${x.fh?'scaleX(-1)':''} ${x.fv?'scaleY(-1)':''}`;
  w.appendChild(t);
 }
 host.appendChild(w);
}
function svgGrad(cssv,id,ns){
 const radial=cssv.startsWith('radial');
 const g=document.createElementNS(ns,radial?'radialGradient':'linearGradient');g.setAttribute('id',id);
 if(!radial){const m=/(-?[\d.]+)deg/.exec(cssv);const a=((m?+m[1]:180)-90)*Math.PI/180;g.setAttribute('x1',.5-Math.cos(a)/2);g.setAttribute('y1',.5-Math.sin(a)/2);g.setAttribute('x2',.5+Math.cos(a)/2);g.setAttribute('y2',.5+Math.sin(a)/2)}
 for(const m of cssv.matchAll(/(rgba?\([^)]+\)|transparent) ([\d.]+)%/g)){const s=document.createElementNS(ns,'stop');s.setAttribute('offset',m[2]+'%');s.setAttribute('stop-color',m[1]);g.appendChild(s)}
 return g;
}
async function renderPic(pic,ctx,host,tf){
 const ph=phOf(pic);let x=ownXfrm(pic);
 if(!x&&ph&&ctx.level==='slide'){const l=findPh(ctx.layoutTree,ph,false);x=l&&ownXfrm(l)}
 if(!x)return;const b=place(x,tf),w=wrapper(b,x,ctx,pic);
 const bf=ch(pic,'p:blipFill');const url=await blipUrl(bf,ctx.part,ctx);
 const spPr=ch(pic,'p:spPr'),pg=spPr&&ch(spPr,'a:prstGeom'),prst=pg?at(pg,'prst'):'rect';
 const src=bf&&ch(bf,'a:srcRect');
 const box=document.createElement('div');box.style.cssText=`position:absolute;inset:0;overflow:hidden;${prst==='ellipse'?'border-radius:50%;':prst==='roundRect'?`border-radius:${Math.min(b.w,b.h)*.16667}px;`:''}`;
 if(url){const img=document.createElement('img');img.src=url;img.alt='';img.draggable=false;
  if(src){const l=num(src,'l',0)/1e5,t=num(src,'t',0)/1e5,r=num(src,'r',0)/1e5,bt=num(src,'b',0)/1e5,sw=1-l-r,shh=1-t-bt;
   img.style.cssText=`position:absolute;left:${-l/sw*100}%;top:${-t/shh*100}%;width:${100/sw}%;height:${100/shh}%;max-width:none`}
  else img.style.cssText='position:absolute;inset:0;width:100%;height:100%;max-width:none';
  box.appendChild(img)}
 const line=lineOf(spPr||document.createElement('x'),ctx,styleRefs(pic,ctx).ln);if(line)box.style.outline=`${line.w}px solid ${line.c}`;
 w.appendChild(box);
 // media
 const nvPr=q(pic.firstElementChild,'p:nvPr');
 const vf=nvPr&&(q(nvPr,'a:videoFile')),af=nvPr&&q(nvPr,'a:audioFile'),mm=nvPr&&q(nvPr,'p14:media');
 if(vf||af||mm){
  const id=(mm&&(mm.getAttributeNS(NS_R,'embed')||at(mm,'r:embed')))||(vf||af).getAttributeNS(NS_R,'link')||at(vf||af,'r:link');
  const rel=id&&ctx.part.rels[id];let mu=null;
  if(rel&&!rel.external)mu=await mediaUrl(rel.path,ctx);
  if(mu){const isA=!!af&&!vf||/\.(mp3|m4a|wav|wma|aac|ogg)$/i.test(rel.path);
   const m=document.createElement(isA?'audio':'video');m.src=mu;m.controls=true;m.preload='metadata';if(!isA){m.poster=url||'';m.setAttribute('playsinline','');m.style.cssText='position:absolute;inset:0;width:100%;height:100%;background:#000;object-fit:contain'}else m.style.cssText='position:absolute;left:0;bottom:0;width:max(100%,240px);height:40px';
   m.className='pmedia';w.appendChild(m)}
 }
 host.appendChild(w);
}
async function renderGrp(g,ctx,host,tf){
 const gp=ch(g,'p:grpSpPr')||ch(g,'dsp:grpSpPr');const xf=gp&&ch(gp,'a:xfrm');
 if(!xf){await renderTree(g,ctx,host,tf);return}
 const o=ch(xf,'a:off'),e=ch(xf,'a:ext'),co=ch(xf,'a:chOff'),ce=ch(xf,'a:chExt');
 let ox=num(o,'x',0),oy=num(o,'y',0),cx=num(e,'cx',1),cy=num(e,'cy',1);
 if(tf){ox=tf.ox+(ox-tf.cx0)*tf.sx;oy=tf.oy+(oy-tf.cy0)*tf.sy;cx*=tf.sx;cy*=tf.sy}
 const ntf={ox,oy,cx0:num(co,'x',0),cy0:num(co,'y',0),sx:cx/(num(ce,'cx',0)||cx||1),sy:cy/(num(ce,'cy',0)||cy||1)};
 const rot=num(xf,'rot',0)/60000;
 const grpFill=await fillOf(gp,ctx,ctx.part);
 const c2=Object.assign({},ctx,{grpFill});
 if(rot||at(xf,'flipH')==='1'||at(xf,'flipV')==='1'){
  const d=document.createElement('div');d.className='pgrp';const bx=ox/EMU,by=oy/EMU,bw=cx/EMU,bh=cy/EMU;
  d.style.cssText=`position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:${bx+bw/2}px ${by+bh/2}px;transform:rotate(${rot}deg) ${at(xf,'flipH')==='1'?'scaleX(-1)':''} ${at(xf,'flipV')==='1'?'scaleY(-1)':''}`;
  const id=q(g.firstElementChild,'p:cNvPr');if(id)d.dataset.spid=at(id,'id');
  host.appendChild(d);await renderTree(g,c2,d,ntf);
 }else{
  const id=q(g.firstElementChild,'p:cNvPr');
  if(id){const d=document.createElement('div');d.className='pgrp';d.dataset.spid=at(id,'id');d.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%';host.appendChild(d);await renderTree(g,c2,d,ntf)}
  else await renderTree(g,c2,host,ntf);
 }
}
async function renderFrame(fr,ctx,host,tf){
 let x=ownXfrm(fr);if(!x){const ph=phOf(fr);if(ph&&ctx.level==='slide'){const l=findPh(ctx.layoutTree,ph,false);x=l&&ownXfrm(l)}}
 if(!x)return;const b=place(x,tf),w=wrapper(b,x,ctx,fr);
 const gd=q(fr,'a:graphicData');const uri=at(gd,'uri','');
 if(uri.endsWith('/table')){await renderTable(q(gd,'a:tbl'),ctx,w,b);host.appendChild(w);return}
 if(uri.endsWith('/chart')){
  const c=q(gd,'c:chart');const id=c&&(c.getAttributeNS(NS_R,'id')||at(c,'r:id'));const rel=id&&ctx.part.rels[id];
  if(rel){const f=ctx.st.zip.file(rel.path);
   if(f){const cx=await f.async('string');let el=null;
    if(window.FAChart&&FAChart.render){try{el=await FAChart.render(cx,{zip:ctx.st.zip,path:rel.path,width:b.w,height:b.h})}catch(err){console.warn('FAChart',err)}}
    if(!el){el=document.createElement('div');el.className='pchart-ph';const tt=q(xml(cx),'c:title');el.textContent=(tt?tt.textContent.trim():'')||'Qrafik';}
    if(el.style){el.style.position='absolute';el.style.left='0';el.style.top='0';el.style.width=b.w+'px';el.style.height=b.h+'px'}
    w.appendChild(el)}}
  host.appendChild(w);return}
 if(uri.endsWith('/diagram')){
  // SmartArt: hazır çəkilmiş forma (drawing) varsa onu göstər
  const rid=q(gd,'dgm:relIds');const dmId=rid&&(rid.getAttributeNS(NS_R,'dm')||at(rid,'r:dm'));
  let drawPath=null;
  const dm=dmId&&ctx.part.rels[dmId];
  if(dm){const dmf=ctx.st.zip.file(dm.path);if(dmf){const dx=xml(await dmf.async('string'));const ext=qa(dx,'dsp:dataModelExt')[0];const rid2=ext&&at(ext,'relId');if(rid2&&ctx.part.rels[rid2])drawPath=ctx.part.rels[rid2].path}}
  if(!drawPath){const r=relOfType(ctx.part,'diagramDrawing');if(r){const all=Object.values(ctx.part.rels).filter(r=>r.type.endsWith('/diagramDrawing'));drawPath=all.length===1?all[0].path:null}}
  if(drawPath){const dp=await loadPart(ctx.st,drawPath);if(dp){const tree=q(dp.doc,'dsp:spTree');if(tree){
   const inner=document.createElement('div');inner.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%';w.appendChild(inner);
   const c2=Object.assign({},ctx,{part:dp,level:'dsp'});
   await renderTree(tree,c2,inner,{ox:0,oy:0,cx0:0,cy0:0,sx:1,sy:1});}}}
  else{const t=document.createElement('div');t.className='pchart-ph';t.textContent='SmartArt';w.appendChild(t)}
  host.appendChild(w);return}
 // OLE və digərləri: daxilindəki ehtiyat şəkil
 const pic=q(fr,'p:pic');
 if(pic){const ox=ownXfrm(pic);if(!ox){const pp=pic.cloneNode(true);const spPr=ch(pp,'p:spPr');if(spPr){spPr.innerHTML=''}}
  const b2=b;const box=document.createElement('div');box.style.cssText='position:absolute;inset:0';
  const url=await blipUrl(ch(pic,'p:blipFill'),ctx.part,ctx);
  if(url){const img=document.createElement('img');img.src=url;img.style.cssText='width:100%;height:100%;max-width:none';box.appendChild(img)}
  w.appendChild(box);
  const ole=q(fr,'p:oleObj');if(ole){w.dataset.ole=ole.getAttributeNS(NS_R,'id')||at(ole,'r:id')||'';w.title=at(ole,'progId','')||'Obyekt'}
 }
 host.appendChild(w);
}

/* ---------- cədvəl ---------- */
const MS2={'{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}':'accent1','{21E4AEA4-8DFA-4A89-87EB-49C32662AFE8}':'accent2','{F5AB1C69-6EDB-4FF4-983F-18BD219EF322}':'accent3','{00A15C55-8517-42AA-B614-E9B94910E393}':'accent4','{7DF18680-E054-41AD-8BC1-D1AEF772440D}':'accent5','{93296810-A885-4BE3-A3E7-6D5BEEA58F35}':'accent6','{073A0DAA-6AF3-43AB-8588-CEC1D06C72B9}':'dk1'};
function builtinStyle(id,ctx){
 const hex=k=>ctx.theme.colors[k]||'4472C4';
 const mk=(k,mods)=>{const h=hex(k);const c={r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16),a:1};if(mods)for(const[t,v]of mods){if(t==='tint'){c.r=255-(255-c.r)*v;c.g=255-(255-c.g)*v;c.b=255-(255-c.b)*v}}return css({r:Math.round(c.r),g:Math.round(c.g),b:Math.round(c.b),a:1})};
 if(id==='{2D5ABB26-0587-4C30-8999-92F81FD0307C}')return{whole:{},none:true};
 if(id==='{5940675A-B579-460E-94D1-54222C63F5DA}')return{whole:{bd:'1px solid #000'}};
 const acc=MS2[id]||'accent1';
 const lt=css(colorOf(xml('<a:schemeClr xmlns:a="a" val="lt1"/>').documentElement,ctx)||{r:255,g:255,b:255,a:1});
 return{whole:{fill:mk(acc,[['tint',.2]]),bd:`1px solid ${lt}`,color:css(colorOf(xml('<a:schemeClr xmlns:a="a" val="dk1"/>').documentElement,ctx))},band1H:{fill:mk(acc,[['tint',.4]])},band1V:{fill:mk(acc,[['tint',.4]])},
  firstRow:{fill:mk(acc),color:lt,b:true,bdB:`3px solid ${lt}`},lastRow:{fill:mk(acc),color:lt,b:true,bdT:`3px solid ${lt}`},firstCol:{fill:mk(acc),color:lt,b:true},lastCol:{fill:mk(acc),color:lt,b:true}};
}
async function tableStyle(id,ctx){
 const st=ctx.st;st.tblStyles=st.tblStyles||{};if(st.tblStyles[id])return st.tblStyles[id];
 let res=null;
 if(st.tableStylesDoc){const ts=[...st.tableStylesDoc.getElementsByTagName('a:tblStyle')].find(s=>at(s,'styleId')===id);
  if(ts){res={};for(const part of ts.children){const k=local(part.tagName),o={};
   const tcs=ch(part,'a:tcStyle'),txs=ch(part,'a:tcTxStyle');
   if(tcs){const f=ch(tcs,'a:fill');if(f){const sf=ch(f,'a:solidFill');if(sf){const c=firstColor(sf,ctx);if(c)o.fill=css(c)}}
    const fref=ch(tcs,'a:fillRef');if(fref&&!o.fill){const c=firstColor(fref,ctx);if(c)o.fill=css(c)}
    const bd=ch(tcs,'a:tcBdr');if(bd)for(const s of bd.children){const ln=ch(s,'a:ln');if(!ln)continue;const L=lineOf({children:[ln]},ctx,null);const v=L?`${Math.max(1,L.w)}px solid ${L.c}`:'none';o['bd_'+local(s.tagName)]=v}}
   if(txs){if(at(txs,'b')==='on')o.b=true;const c=firstColor(txs,ctx)||firstColor(ch(txs,'a:fontRef'),ctx);if(c)o.color=css(c)}
   res[k]=o}}}
 if(!res)res=builtinStyle(id,ctx);
 return st.tblStyles[id]=res;
}
async function renderTable(tbl,ctx,host,b){
 if(!tbl)return;
 const tp=ch(tbl,'a:tblPr');const sid=q(tp,'a:tableStyleId');const styleId=sid?sid.textContent.trim():(tp&&tp.children.length?'{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}':null);
 const S=styleId?await tableStyle(styleId,ctx):{};
 const flag=k=>at(tp,k)==='1';
 const cols=chs(ch(tbl,'a:tblGrid'),'a:gridCol').map(c=>num(c,'w',0)/EMU);
 const rows=chs(tbl,'a:tr');const nR=rows.length,nC=cols.length;
 const t=document.createElement('table');t.className='ptbl';t.style.cssText=`position:absolute;left:0;top:0;border-collapse:collapse;table-layout:fixed;width:${cols.reduce((a,b)=>a+b,0)}px`;
 const cg=document.createElement('colgroup');for(const w of cols){const c=document.createElement('col');c.style.width=w+'px';cg.appendChild(c)}t.appendChild(cg);
 for(let r=0;r<nR;r++){
  const tr=document.createElement('tr');tr.style.height=num(rows[r],'h',0)/EMU+'px';
  const cells=chs(rows[r],'a:tc');
  for(let c=0;c<cells.length;c++){
   const tc=cells[c];if(at(tc,'hMerge')==='1'||at(tc,'vMerge')==='1')continue;
   const td=document.createElement('td');const gs=num(tc,'gridSpan',1),rs=num(tc,'rowSpan',1);if(gs>1)td.colSpan=gs;if(rs>1)td.rowSpan=rs;
   // stil hissələri
   const parts=[S.whole||S.wholeTbl];
   const dataR=r-(flag('firstRow')?1:0);
   if(flag('bandRow')&&dataR>=0&&!(flag('lastRow')&&r===nR-1))parts.push(dataR%2===0?S.band1H:S.band2H);
   if(flag('bandCol'))parts.push((c-(flag('firstCol')?1:0))%2===0?S.band1V:S.band2V);
   if(flag('firstCol')&&c===0)parts.push(S.firstCol);if(flag('lastCol')&&c===nC-1)parts.push(S.lastCol);
   if(flag('lastRow')&&r===nR-1)parts.push(S.lastRow);if(flag('firstRow')&&r===0)parts.push(S.firstRow);
   let fill=null,color=null,bold=false;const bd={};
   for(const p of parts){if(!p)continue;if(p.fill)fill=p.fill;if(p.color)color=p.color;if(p.b)bold=true;
    if(p.bd)bd.l=bd.r=bd.t=bd.b=p.bd;
    if(p.bd_left)bd.l=p.bd_left;if(p.bd_right)bd.r=p.bd_right;if(p.bd_top)bd.t=p.bd_top;if(p.bd_bottom)bd.b=p.bd_bottom;
    if(p.bd_insideH){if(r>0)bd.t=bd.t||p.bd_insideH;if(r<nR-1)bd.b=p.bd_insideH}
    if(p.bd_insideV){if(c>0)bd.l=p.bd_insideV;if(c<nC-1)bd.r=p.bd_insideV}
    if(p.bdB)bd.b=p.bdB;if(p.bdT)bd.t=p.bdT}
   const tcPr=ch(tc,'a:tcPr');
   if(tcPr){const f=await fillOf(tcPr,ctx,ctx.part);if(f)fill=f.none?'transparent':f.css;
    for(const[k,n]of[['l','a:lnL'],['r','a:lnR'],['t','a:lnT'],['b','a:lnB']]){const ln=ch(tcPr,n);if(ln){const L=lineOf(null,ctx,null,ln);bd[k]=L?`${Math.max(1,L.w)}px solid ${L.c}`:(ch(ln,'a:noFill')?'none':bd[k])}}}
   const ml=num(tcPr,'marL',91440)/EMU,mr=num(tcPr,'marR',91440)/EMU,mt=num(tcPr,'marT',45720)/EMU,mb=num(tcPr,'marB',45720)/EMU,anc=at(tcPr,'anchor','t');
   td.style.cssText=`padding:${mt}px ${mr}px ${mb}px ${ml}px;vertical-align:${anc==='ctr'?'middle':anc==='b'?'bottom':'top'};${fill?`background:${fill};`:''}border-left:${bd.l||'none'};border-right:${bd.r||'none'};border-top:${bd.t||'none'};border-bottom:${bd.b||'none'};overflow:hidden`;
   const tx=ch(tc,'a:txBody');
   if(tx){const sh={lstStyle:ch(tx,'a:lstStyle'),ph:null,fontRefColor:color?parseCss(color):null};
    const d=await renderText(tx,ctx,sh,{w:0,h:0},false);d.style.cssText='position:relative;display:block';d.dataset.sp=ctx.st.spCount++;if(bold)d.style.fontWeight='700';
    if(bold)d.querySelectorAll('span').forEach(s=>{if(!s.style.fontWeight)s.style.fontWeight='700'});
    td.appendChild(d)}
   tr.appendChild(td);
  }
  t.appendChild(tr);
 }
 host.appendChild(t);
}
function parseCss(s){const m=/rgba?\((\d+),(\d+),(\d+)(?:,([\d.]+))?\)/.exec(s.replace(/\s/g,''));return m?{r:+m[1],g:+m[2],b:+m[3],a:m[4]?+m[4]:1}:null}

/* ---------- fon ---------- */
async function bgOf(doc,ctx,part){
 const bg=q(doc,'p:bg');if(!bg)return null;
 const pr=ch(bg,'p:bgPr');if(pr)return fillOf(pr,ctx,part);
 const ref=ch(bg,'p:bgRef');if(ref)return themeFill(num(ref,'idx',0),firstColor(ref,ctx),ctx,part);
 return null;
}

/* ---------- əsas ---------- */
async function loadDeck(ab){
 await lib('jszip.min.js');
 const zip=await JSZip.loadAsync(ab);
 const st={zip,parts:{},media:{},uid:0,textNodes:[],spCount:0,slides:[]};
 const pres=await loadPart(st,'ppt/presentation.xml');if(!pres)throw new Error('presentation.xml yoxdur');
 const sz=q(pres.doc,'p:sldSz');st.cx=sz?num(sz,'cx',12192000):12192000;st.cy=sz?num(sz,'cy',6858000):6858000;
 st.W=st.cx/EMU;st.H=st.cy/EMU;
 st.defaultTextStyle=q(pres.doc,'p:defaultTextStyle');
 const tsf=zip.file('ppt/tableStyles.xml');if(tsf)st.tableStylesDoc=xml(await tsf.async('string'));
 const ids=qa(pres.doc,'p:sldId');
 for(const s of ids){const rid=s.getAttributeNS(NS_R,'id')||at(s,'r:id');const r=pres.rels[rid];if(r&&r.path)st.slides.push({path:r.path})}
 if(!st.slides.length)st.slides=Object.keys(zip.files).filter(f=>/^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a,b)=>parseInt(a.match(/\d+/))-parseInt(b.match(/\d+/))).map(path=>({path}));
 return st;
}
async function renderSlide(st,i){
 const S=st.slides[i];
 const part=await loadPart(st,S.path);S.part=part;
 const lr=relOfType(part,'slideLayout');const layout=lr&&await loadPart(st,lr.path);
 const mr=layout&&relOfType(layout,'slideMaster');const master=mr&&await loadPart(st,mr.path);
 const tr=master&&relOfType(master,'theme');const theme=tr&&await loadPart(st,tr.path);
 const th=st.themes=st.themes||{};const T=th[tr?tr.path:'']||(th[tr?tr.path:'']=parseTheme(theme&&theme.doc));
 let clrMap=clrMapOf(master&&q(master.doc,'p:clrMap'));
 const ovr=q(part.doc,'p:clrMapOvr');const om=ovr&&q(ovr,'a:overrideClrMapping');if(om)clrMap=clrMapOf(om);
 const lovr=layout&&q(layout.doc,'p:clrMapOvr');const lom=lovr&&q(lovr,'a:overrideClrMapping');if(lom&&!om)clrMap=clrMapOf(lom);
 const txs=master&&q(master.doc,'p:txStyles');
 const ctx={st,theme:T,clrMap,slideNo:i+1,part,layoutPart:layout,masterPart:master,
  layoutTree:layout&&q(layout.doc,'p:spTree'),masterTree:master&&q(master.doc,'p:spTree'),
  txStyles:{title:txs&&ch(txs,'p:titleStyle'),body:txs&&ch(txs,'p:bodyStyle'),other:txs&&ch(txs,'p:otherStyle')}};
 const root=document.createElement('div');root.className='pin';root.style.cssText=`position:relative;width:${st.W}px;height:${st.H}px;overflow:hidden;background:#fff;color:#000`;
 // fon
 let bg=await bgOf(part.doc,ctx,part);if(!bg&&layout)bg=await bgOf(layout.doc,Object.assign({},ctx,{part:layout}),layout);if(!bg&&master)bg=await bgOf(master.doc,Object.assign({},ctx,{part:master}),master);
 if(bg&&!bg.none)root.style.background=bg.css;
 const sld=q(part.doc,'p:sld')||part.doc.documentElement;
 const showM=at(sld,'showMasterSp','1')!=='0'&&(!layout||at(q(layout.doc,'p:sldLayout'),'showMasterSp','1')!=='0');
 // master + layout (placeholder olmayan) fiqurları
 const nonPh=tree=>{const t=tree.cloneNode(true);for(const c of [...t.children]){const tg=local(c.tagName);if((tg==='sp'||tg==='pic')&&phOf(c))c.remove()}return t};
 if(master&&showM&&ctx.masterTree)await renderTree(nonPh(ctx.masterTree),Object.assign({},ctx,{part:master,level:'master'}),root,null);
 if(layout&&ctx.layoutTree&&at(sld,'showMasterSp','1')!=='0')await renderTree(nonPh(ctx.layoutTree),Object.assign({},ctx,{part:layout,level:'layout'}),root,null);
 const tree=q(part.doc,'p:spTree');
 if(tree)await renderTree(tree,Object.assign({},ctx,{level:'slide'}),root,null);
 // qeydlər, keçid, animasiya
 const nr=relOfType(part,'notesSlide');if(nr){const np=await loadPart(st,nr.path);if(np){const body=qa(np.doc,'p:sp').find(s=>{const p=phOf(s);return p&&p.type==='body'});S.notes=body?[...qa(body,'a:p')].map(p=>qa(p,'a:t').map(t=>t.textContent).join('')).join('\n').trim():''}}
 const tn=qa(part.doc,'p:transition');const trn=tn[tn.length-1]||null;
 if(trn){const eff=[...trn.children].find(c=>!/sndAc|extLst/.test(c.tagName));S.transition={type:eff?local(eff.tagName):'none',dir:eff?at(eff,'dir',''):'',spd:at(trn,'spd','med'),dur:num(trn,'p14:dur',0)||num(trn,'dur',0),advTm:trn.hasAttribute('advTm')?num(trn,'advTm',0):null,advClick:at(trn,'advClick','1')!=='0'}}
 S.builds=parseBuilds(part.doc);
 S.hidden=at(sld,'show','1')==='0';
 S.el=root;
 // normAutofit: sığmayan mətni kiçilt
 return root;
}
function parseBuilds(doc){
 const tm=q(doc,'p:timing');if(!tm)return[];
 const steps=[];
 for(const par of qa(tm,'p:par')){const c=ch(par,'p:cTn');if(!c)continue;const nt=at(c,'nodeType','');
  if(nt!=='clickEffect'&&nt!=='withEffect'&&nt!=='afterEffect')continue;
  const cls=at(c,'presetClass','');const ids=[...new Set(qa(par,'p:spTgt').map(s=>at(s,'spid')))];
  if(!ids.length)continue;
  const item={ids,cls,kind:nt,preset:num(c,'presetID',0)};
  if(nt==='clickEffect'||!steps.length)steps.push([item]);else steps[steps.length-1].push(item);
 }
 return steps;
}
function fitTexts(root){
 for(const d of root.querySelectorAll('.ptx[data-fit]')){
  const inner=d.firstElementChild;let s=1;
  for(let k=0;k<8&&inner.scrollHeight>d.clientHeight+1&&s>.4;k++){s*=.9;inner.style.fontSize='';inner.querySelectorAll('span,p').forEach(e=>{const f=parseFloat(e.dataset.fs||(e.dataset.fs=parseFloat(e.style.fontSize)||0));if(f)e.style.fontSize=f*s+'px'})}
 }
}

let PS=null; // cari təqdimat vəziyyəti
async function render(ab,opts){
 const st=await loadDeck(ab);PS={st,ab,editing:false,dirty:false};
 C.innerHTML='<div class="pdeck" id="pdeck"></div>';
 const deck=$('#pdeck');
 const n=st.slides.length;
 for(let i=0;i<n;i++){
  busy(true,`Slayd ${i+1}/${n}…`);
  const wrap=document.createElement('div');wrap.className='pslide';wrap.dataset.i=i;
  let el;try{el=await renderSlide(st,i)}catch(err){console.warn('slayd',i,err);el=document.createElement('div');el.className='pin';el.style.cssText=`width:${st.W}px;height:${st.H}px;background:#fff;display:grid;place-items:center;color:#999`;el.textContent='Slayd göstərilə bilmədi'}
  wrap.appendChild(el);
  const num_=document.createElement('div');num_.className='snum';num_.textContent=`${i+1} / ${n}${st.slides[i].hidden?' · gizli':''}`;
  deck.appendChild(wrap);deck.appendChild(num_);
  if(i%3===2)await new Promise(r=>setTimeout(r,0));
 }
 scaleDeck();
 for(const w of deck.querySelectorAll('.pin'))fitTexts(w);
 $('#finfo').textContent=LABEL.pptx+' · '+size(cur.size)+' · '+n+' slayd';
 tools();
}
function scaleDeck(){
 if(!PS)return;const deck=$('#pdeck');if(!deck)return;
 const avail=Math.min(C.clientWidth-20,1100)*zoom;const s=avail/PS.st.W;
 for(const w of deck.querySelectorAll('.pslide')){w.style.width=PS.st.W*s+'px';w.style.height=PS.st.H*s+'px';const p=w.firstElementChild;p.style.transform=`scale(${s})`;p.style.transformOrigin='0 0'}
}
const ICON={
 play:'<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12-7.5z"/></svg>',
 edit:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>',
 save:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/></svg>',
 share:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>'
};
window.FA_ICON=ICON;
function tools(){
 addTool('pPlay','Təqdimatı oynat',ICON.play,()=>{if(window.FAShow)FAShow.start(0)});
 addTool('pEdit','Mətni redaktə et',ICON.edit,toggleEdit);
 if(window.FAEmbed&&FAEmbed.addTool)try{FAEmbed.addTool(PS.st.zip)}catch(e){console.warn(e)}
}
function toggleEdit(){
 if(!PS)return;PS.editing=!PS.editing;
 const b=$('#pEdit');if(b)b.classList.toggle('on',PS.editing);
 for(const t of C.querySelectorAll('.pdeck .ptx')){t.contentEditable=PS.editing?'true':'false';t.classList.toggle('editing',PS.editing)}
 if(PS.editing){
  if(!$('#pSave'))addTool('pSave','Saxla',ICON.save,saveDeck);
  FASave&&FASave.toast&&FASave.toast('Redaktə rejimi: mətnə toxunub dəyiş');
 }
}
C.addEventListener('keydown',e=>{if(PS&&PS.editing&&e.key==='Enter'&&e.target.closest&&e.target.closest('.ptx')){e.preventDefault();document.execCommand('insertLineBreak')}},true);
C.addEventListener('input',e=>{if(PS&&PS.editing)PS.dirty=true},true);
async function buildPptx(){
 const st=PS.st;
 // redaktə olunmuş run-ları XML-ə yaz
 for(const span of C.querySelectorAll('.pdeck span[data-tn]')){
  const node=st.textNodes[+span.dataset.tn];if(!node)continue;
  // span daxilinə yazılan <br>-ləri boşluq kimi götür
  const t=span.innerText.replace(/\n/g,' ');
  if(node.textContent!==t)node.textContent=t;
 }
 // span-lardan kənara yazılmış mətn: əvvəlki span-a əlavə
 for(const p of C.querySelectorAll('.pdeck .ptx p')){
  let last=null;
  for(const n of [...p.childNodes]){
   if(n.nodeType===1&&n.dataset&&n.dataset.tn!=null)last=n;
   else if(n.nodeType===3&&n.textContent){const tgt=last||p.querySelector('span[data-tn]');if(tgt){const node=st.textNodes[+tgt.dataset.tn];node.textContent=last?node.textContent+n.textContent:n.textContent+node.textContent}}
  }
 }
 const ser=new XMLSerializer();
 for(const path in st.parts){if(!/^ppt\/(slides|slideLayouts|slideMasters|diagrams)\//.test(path)||path.endsWith('.rels'))continue;
  const part=st.parts[path];if(!part.touched&&!st.slides.some(s=>s.path===path))continue;
  st.zip.file(path,ser.serializeToString(part.doc))}
 return st.zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.presentationml.presentation',compression:'DEFLATE'});
}
async function saveDeck(){
 if(!PS)return;busy(true,'Hazırlanır…');let blob;try{blob=await buildPptx()}catch(e){busy(false);FASave.toast('Xəta: '+e.message);return}busy(false);
 const name=(cur&&cur.name||'teqdimat.pptx').replace(/(\.pptx)?$/i,'.pptx');
 const ok=await FASave.save(blob,name);if(ok)PS.dirty=false;
}
window.FAPptx={get state(){return PS},scaleDeck,fitTexts,save:saveDeck};

/* PowerPoint: öz render; ciddi xəta olarsa pptx-preview, sonra sadə görünüş */
R.pptx=async ab=>{
 try{await render(ab)}
 catch(e){console.warn('pptx render:',e);PS=null;
  try{return await R.pptxPreview(ab)}catch(e2){console.warn(e2);return R.pptxBasic(ab)}}
};
R.pptxPreview=async ab=>{
 await lib('pptx-preview.umd.js');
 await lib('jszip.min.js');const z=await JSZip.loadAsync(ab);
 const pf=z.file('ppt/presentation.xml');let cx=12192000,cy=6858000;
 if(pf){const m=/<p:sldSz[^>]*cx="(\d+)"[^>]*cy="(\d+)"/.exec(await pf.async('string'));if(m){cx=+m[1];cy=+m[2]}}
 const W=Math.round(Math.min(C.clientWidth-20,960)*zoom);
 C.innerHTML='<div class="pwrap" id="pw"></div>';
 const pv=pptxPreview.init($('#pw'),{width:W,height:Math.round(W*cy/cx),mode:'list'});
 await pv.preview(ab);
 if(!$('#pw').textContent.trim()&&!$('#pw').querySelector('img,svg,canvas'))throw new Error('boş');
};
/* sadə ehtiyat görünüş (köhnə) */
R.pptxBasic=async ab=>{
 await lib('jszip.min.js');const z=await JSZip.loadAsync(ab);
 const P=new DOMParser(),X=async p=>{const f=z.file(p);return f?P.parseFromString(await f.async('string'),'application/xml'):null};
 const pres=await X('ppt/presentation.xml');const sz=pres&&pres.getElementsByTagName('p:sldSz')[0];
 const cx=sz?+sz.getAttribute('cx'):12192000,cy=sz?+sz.getAttribute('cy'):6858000;
 let order=[];const rels=await X('ppt/_rels/presentation.xml.rels');
 if(pres&&rels){const map={};for(const r of rels.getElementsByTagName('Relationship'))map[r.getAttribute('Id')]=r.getAttribute('Target');
  for(const s of pres.getElementsByTagName('p:sldId')){const t=map[s.getAttribute('r:id')];if(t)order.push('ppt/'+t.replace(/^\/?ppt\//,'').replace(/^\.\.\//,''))}}
 if(!order.length)order=Object.keys(z.files).filter(f=>/^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a,b)=>parseInt(a.match(/\d+/))-parseInt(b.match(/\d+/)));
 const W=Math.min(C.clientWidth-20,960)*zoom,k=W/cx;let html='';
 for(let i=0;i<order.length;i++){
  const path=order[i],x=await X(path);if(!x)continue;
  const rp=path.replace(/slides\/(slide\d+\.xml)$/,'slides/_rels/$1.rels'),rx=await X(rp),rm={};
  if(rx)for(const r of rx.getElementsByTagName('Relationship'))rm[r.getAttribute('Id')]=r.getAttribute('Target');
  let body='';const lay={};
  const lt=Object.values(rm).find(t=>/slideLayout\d+\.xml$/.test(t));
  const lx=lt&&await X('ppt/'+lt.replace(/^\.\.\//,''));
  if(lx)for(const sp of lx.getElementsByTagName('p:sp')){const ph=sp.getElementsByTagName('p:ph')[0],o=sp.getElementsByTagName('a:off')[0],e=sp.getElementsByTagName('a:ext')[0];
   if(ph&&o&&e){const g={o,e};lay['i'+(ph.getAttribute('idx')||'0')]=g;lay['t'+(ph.getAttribute('type')||'body')]=g}}
  for(const el of x.getElementsByTagName('*')){
   const tag=el.tagName;if(tag!=='p:sp'&&tag!=='p:pic')continue;
   let off=el.getElementsByTagName('a:off')[0],ex=el.getElementsByTagName('a:ext')[0];
   const ph=el.getElementsByTagName('p:ph')[0],pt=ph&&(ph.getAttribute('type')||'body');
   if(ph&&!off){const g=lay['i'+(ph.getAttribute('idx')||'0')]||lay['t'+pt]||(pt==='ctrTitle'&&lay.ttitle)||(pt==='subTitle'&&lay.tbody);if(g){off=g.o;ex=g.e}}
   const defSz=pt==='title'||pt==='ctrTitle'?40:ph?24:18;
   const pos=off&&ex?`left:${+off.getAttribute('x')*k}px;top:${+off.getAttribute('y')*k}px;width:${+ex.getAttribute('cx')*k}px;height:${+ex.getAttribute('cy')*k}px`:'position:relative;left:auto;top:auto;width:auto;padding:8px';
   if(tag==='p:pic'){const b=el.getElementsByTagName('a:blip')[0];const t=b&&rm[b.getAttribute('r:embed')];
    if(t){const fp='ppt/'+t.replace(/^\.\.\//,'');const f=z.file(fp);if(f){const bl=await f.async('blob');body+=`<img style="${pos}" src="${objUrl(bl)}" alt="">`}}continue}
   let txt='';
   for(const p of el.getElementsByTagName('a:p')){
    const al=p.getElementsByTagName('a:pPr')[0],a=al&&al.getAttribute('algn');let line='';
    for(const r of p.getElementsByTagName('a:r')){const pr=r.getElementsByTagName('a:rPr')[0],t=r.getElementsByTagName('a:t')[0];if(!t)continue;
     const fs=pr&&pr.getAttribute('sz')?+pr.getAttribute('sz')/100:defSz,col=pr&&pr.getElementsByTagName('a:srgbClr')[0];
     line+=`<span style="font-size:${fs*12700*k}px;${pr&&pr.getAttribute('b')==='1'?'font-weight:700;':''}${pr&&pr.getAttribute('i')==='1'?'font-style:italic;':''}${col?'color:#'+col.getAttribute('val'):''}">${esc(t.textContent)}</span>`}
    txt+=`<p style="text-align:${a==='ctr'?'center':a==='r'?'right':'left'};min-height:${defSz*12700*k}px">${line}</p>`}
   if(txt.replace(/<[^>]+>/g,'').trim())body+=`<div class="sh" style="${pos}">${txt}</div>`;
  }
  html+=`<div class="slide" style="width:${W}px;height:${W*cy/cx}px">${body}</div><div class="snum">${i+1} / ${order.length}</div>`;
 }
 C.innerHTML=html||'<div class="msg"><h3>Slayd tapılmadı</h3></div>';
 $('#finfo').textContent+=' · '+order.length+' slayd';
};
HOOKS.zoom.push(()=>{if(PS&&$('#pdeck')){scaleDeck();return true}});
HOOKS.resize.push(()=>{if(PS&&$('#pdeck'))scaleDeck()});
HOOKS.open.push(()=>{PS=null});
})();
