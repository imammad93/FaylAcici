/* charts.js — DrawingML qrafik mühərriki (Excel/Word/PowerPoint üçün ortaq). SVG ilə çəkir, oflayn.
   API: window.FAChart.render(chartXml, {zip, path, width, height, scale, workbook, theme}) → Promise<HTMLElement>
     zip      — JSZip obyekti (tema, rels, daxili workbook üçün; ixtiyari)
     path     — qrafik faylının zip içindəki yolu (məs. 'xl/charts/chart1.xml'), rels oxumaq üçün
     width/height — px; scale — şrift miqyası (default 1, yəni 10pt=13.3px)
     workbook — hazır SheetJS workbook (keş olmayanda xanalar buradan oxunur)
     theme    — {dk1,lt1,dk2,lt2,accent1..6} hex (verilməsə zip-dən oxunur)
   Dəstək: sütun/zolaq (clustered/stacked/100%), xətt (marker, smooth), sahə, pasta, donut, nöqtəli, radar,
   qabarcıq, birjə, kombinasiya, ikinci ox, 3D→2D; chartex: waterfall, funnel, histogram, pareto, treemap, sunburst, boxWhisker. */
(function(){
'use strict';
const NS_ALL='*';
const ch=(el,n)=>{if(!el)return null;for(const c of el.children)if(c.localName===n)return c;return null};
const chs=(el,n)=>el?[...el.children].filter(c=>c.localName===n):[];
const d1=(el,n)=>el?el.getElementsByTagNameNS(NS_ALL,n)[0]||null:null;
const val=(el,d)=>{if(!el)return d;const v=el.getAttribute('val');return v==null?d:v};
const bval=(el,d)=>{if(!el)return d;const v=el.getAttribute('val');return v==null?true:(v==='1'||v==='true')};
const escX=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- rənglər ---------- */
const DEF_THEME={dk1:'000000',lt1:'FFFFFF',dk2:'44546A',lt2:'E7E6E6',accent1:'4472C4',accent2:'ED7D31',accent3:'A5A5A5',accent4:'FFC000',accent5:'5B9BD5',accent6:'70AD47',hlink:'0563C1',folHlink:'954F72'};
const themeCache=new WeakMap();
async function readTheme(zip){
 if(!zip)return DEF_THEME;if(themeCache.has(zip))return themeCache.get(zip);
 const p=Object.keys(zip.files).find(f=>/theme\/theme1\.xml$/.test(f));const t={...DEF_THEME};
 if(p){try{const x=new DOMParser().parseFromString(await zip.file(p).async('string'),'application/xml');const cs=d1(x,'clrScheme');
  if(cs)for(const c of cs.children){const s=ch(c,'srgbClr'),y=ch(c,'sysClr');const h=s?s.getAttribute('val'):y?(y.getAttribute('lastClr')||(y.getAttribute('val')==='window'?'FFFFFF':'000000')):null;if(h)t[c.localName]=h.toUpperCase()}}catch(e){}}
 themeCache.set(zip,t);return t;
}
const hex2rgb=h=>[0,2,4].map(i=>parseInt(h.substr(i,2),16));
const rgb2hex=a=>a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
function rgb2hsl([r,g,b]){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0;const l=(mx+mn)/2;
 if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6}return[h,s,l]}
function hsl2rgb([h,s,l]){if(!s)return[l*255,l*255,l*255];const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;
 const f=t=>{t<0&&(t+=1);t>1&&(t-=1);return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p};return[f(h+1/3)*255,f(h)*255,f(h-1/3)*255]}
const PRST={black:'000000',white:'FFFFFF',red:'FF0000',green:'008000',blue:'0000FF',yellow:'FFFF00',gray:'808080',orange:'FFA500'};
function applyMods(h,el){
 let rgb=hex2rgb(h),a=1;
 for(const m of el.children){const v=+m.getAttribute('val')/100000;
  switch(m.localName){
   case'lumMod':{const x=rgb2hsl(rgb);x[2]*=v;rgb=hsl2rgb(x);break}
   case'lumOff':{const x=rgb2hsl(rgb);x[2]=Math.min(1,x[2]+v);rgb=hsl2rgb(x);break}
   case'satMod':{const x=rgb2hsl(rgb);x[1]=Math.min(1,x[1]*v);rgb=hsl2rgb(x);break}
   case'tint':rgb=rgb.map(c=>c+(255-c)*(1-v));break;
   case'shade':rgb=rgb.map(c=>c*v);break;
   case'alpha':a=v;break;
  }}
 return{h:rgb2hex(rgb),a};
}
/* el — rəng elementlərini saxlayan valideyn (solidFill və s.) */
function colorOf(el,th){
 if(!el)return null;
 for(const c of el.children){
  let h=null;
  if(c.localName==='srgbClr')h=c.getAttribute('val');
  else if(c.localName==='schemeClr'){let k=c.getAttribute('val');k={tx1:'dk1',bg1:'lt1',tx2:'dk2',bg2:'lt2',phClr:'accent1'}[k]||k;h=th[k]||'000000'}
  else if(c.localName==='sysClr')h=c.getAttribute('lastClr')||(c.getAttribute('val')==='window'?'FFFFFF':'000000');
  else if(c.localName==='prstClr')h=PRST[c.getAttribute('val')]||'000000';
  else if(c.localName==='scrgbClr')h=rgb2hex(['r','g','b'].map(k=>(+c.getAttribute(k)/100000)*255));
  if(h){const r=applyMods(h,c);return r.a<1?`rgba(${hex2rgb(r.h).join(',')},${r.a.toFixed(3)})`:'#'+r.h}
 }
 return null;
}
/* spPr → {fill, stroke, sw, dash, noFill, noLine} */
function shapeProps(spPr,th){
 const o={};if(!spPr)return o;
 if(ch(spPr,'noFill'))o.noFill=true;
 const sf=ch(spPr,'solidFill');if(sf)o.fill=colorOf(sf,th);
 const gf=ch(spPr,'gradFill');if(gf&&!o.fill){const gs=d1(gf,'gs');if(gs)o.fill=colorOf(gs,th)}
 const pf=ch(spPr,'pattFill');if(pf&&!o.fill)o.fill=colorOf(ch(pf,'fgClr'),th);
 const ln=ch(spPr,'ln');
 if(ln){if(ch(ln,'noFill'))o.noLine=true;const lf=ch(ln,'solidFill');if(lf)o.stroke=colorOf(lf,th);
  const w=ln.getAttribute('w');if(w)o.sw=Math.max(.5,+w/12700*4/3);
  const pd=ch(ln,'prstDash');if(pd){const v=val(pd);o.dash=v==='solid'?null:/dot/i.test(v)?'2,3':'6,4'}}
 return o;
}
/* Excel 2013+ default seriya rəngləri: accent1..6, sonra tündləşmiş/açılmış variantlar */
function autoColor(i,th){
 const base=th['accent'+(i%6+1)];const cyc=Math.floor(i/6);
 if(!cyc)return'#'+base;
 const k=[1,.6,.8,.5,1.2][cyc%5];let x=rgb2hsl(hex2rgb(base));
 x[2]=k<1?x[2]*k:Math.min(1,x[2]+(1-x[2])*(k-1)*2);return'#'+rgb2hex(hsl2rgb(x));
}

/* ---------- mətn ---------- */
function richText(el){
 if(!el)return'';
 const rich=d1(el,'rich');
 if(rich)return chs(rich,'p').map(p=>[...p.getElementsByTagNameNS(NS_ALL,'t')].map(t=>t.textContent).join('')).join('\n');
 const sr=d1(el,'strRef');if(sr){const c=d1(sr,'strCache');if(c)return[...c.getElementsByTagNameNS(NS_ALL,'v')].map(v=>v.textContent).join(' ')}
 const v=d1(el,'v');return v?v.textContent:'';
}
function txProps(txPr,th,def){
 const o={size:def.size,color:def.color,bold:def.bold,rot:null};
 if(!txPr)return o;
 const bp=d1(txPr,'bodyPr');if(bp&&bp.getAttribute('rot'))o.rot=+bp.getAttribute('rot')/60000;
 const rp=d1(txPr,'defRPr')||d1(txPr,'rPr');
 if(rp){if(rp.getAttribute('sz'))o.size=+rp.getAttribute('sz')/100;if(rp.getAttribute('b')!=null)o.bold=rp.getAttribute('b')==='1';
  const sf=ch(rp,'solidFill');if(sf)o.color=colorOf(sf,th)||o.color}
 return o;
}
const tw=(s,px)=>String(s).length*px*0.56;

/* ---------- ədəd formatı ---------- */
let SSF=null;
function fmt(v,code){
 if(v==null||v==='')return'';
 if(typeof v!=='number'){const n=+v;if(v!==''&&isFinite(n))v=n;else return String(v)}
 if(code&&code!=='General'&&SSF){try{return SSF.format(code,v)}catch(e){}}
 if(Math.abs(v)>=1e15||(v!==0&&Math.abs(v)<1e-4))return v.toExponential(2);
 return String(+v.toPrecision(10)).replace('.',',').replace(/,(?=\d+$)/,',');
}
function fmtG(v,code){const s=fmt(v,code);return code&&code!=='General'?s:s.replace(',','.')}

/* ---------- data (keş və ya workbook) ---------- */
function parseRef(f){
 if(!f)return null;f=f.replace(/^\(|\)$/g,'').split(/,(?=(?:[^']*'[^']*')*[^']*$)/)[0];
 const m=/^(?:'?((?:[^']|'')+?)'?!)?\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/.exec(f.trim());
 if(!m)return null;const col=s=>[...s].reduce((a,c)=>a*26+c.charCodeAt(0)-64,0)-1;
 return{sheet:m[1]&&m[1].replace(/''/g,"'").replace(/^\[\d+\]/,''),c1:col(m[2]),r1:+m[3]-1,c2:col(m[4]||m[2]),r2:+(m[5]||m[3])-1};
}
async function getWorkbook(ctx){
 if(ctx.wb!==undefined)return ctx.wb;ctx.wb=null;
 try{
  if(ctx.opts.workbook){ctx.wb=ctx.opts.workbook;return ctx.wb}
  if(typeof XLSX==='undefined')return null;
  const zip=ctx.zip;if(!zip)return null;
  let bytes=null;
  if(ctx.path){const rp=ctx.path.replace(/([^/]+)$/,'_rels/$1.rels');const rf=zip.file(rp);
   if(rf){const rx=new DOMParser().parseFromString(await rf.async('string'),'application/xml');
    for(const r of rx.getElementsByTagNameNS(NS_ALL,'Relationship')){if(!/package|oleObject/.test(r.getAttribute('Type')))continue;
     const t=resolvePath(ctx.path,r.getAttribute('Target'));const ef=zip.file(t);if(ef){bytes=await ef.async('uint8array');break}}}}
  if(!bytes&&zip.file('xl/workbook.xml'))bytes=await zip.generateAsync({type:'uint8array'});
  if(bytes)ctx.wb=XLSX.read(bytes,{type:'array',cellNF:true});
 }catch(e){console.warn('FAChart workbook',e)}
 return ctx.wb;
}
function resolvePath(base,t){if(t.startsWith('/'))return t.slice(1);const p=base.split('/');p.pop();for(const s of t.split('/')){if(s==='..')p.pop();else if(s!=='.')p.push(s)}return p.join('/')}
async function rangeVals(f,ctx){
 const r=parseRef(f);if(!r)return null;const wb=await getWorkbook(ctx);if(!wb)return null;
 const ws=wb.Sheets[r.sheet||wb.SheetNames[0]]||(r.sheet&&wb.Sheets[Object.keys(wb.Sheets).find(k=>k.toLowerCase()===r.sheet.toLowerCase())]);if(!ws)return null;
 const out=[];for(let y=r.r1;y<=r.r2;y++)for(let x=r.c1;x<=r.c2;x++){const c=ws[XLSX.utils.encode_cell({r:y,c:x})];if(c&&c.t==='n'&&c.z&&c.z!=='General'&&!out.fmt)out.fmt=c.z;out.push(c?(c.t==='n'?c.v:(c.w!=null?c.w:c.v)):null)}
 return out;
}
/* c:val / c:cat / c:xVal ... → {vals:[], fmt, isNum} */
async function readData(el,ctx){
 const o={vals:[],fmt:null,isNum:true};if(!el)return o;
 const ref=ch(el,'numRef')||ch(el,'strRef')||ch(el,'multiLvlStrRef'),lit=ch(el,'numLit')||ch(el,'strLit');
 let cache=lit;
 if(ref)cache=ch(ref,'numCache')||ch(ref,'strCache')||ch(ref,'multiLvlStrCache');
 const isStr=!!(ch(el,'strRef')||ch(el,'strLit')||ch(el,'multiLvlStrRef'));o.isNum=!isStr;
 if(cache){
  const fc=ch(cache,'formatCode');if(fc)o.fmt=fc.textContent;
  let host=cache;if(cache.localName==='multiLvlStrCache'){const lv=chs(cache,'lvl');host=lv[0]||cache;o.levels=lv.map(l=>{const a=[];for(const p of chs(l,'pt'))a[+p.getAttribute('idx')]=d1(p,'v').textContent;return a})}
  const n=+val(ch(cache,'ptCount'),0);o.vals=new Array(n).fill(null);
  for(const p of chs(host,'pt')){const v=ch(p,'v');if(!v)continue;const i=+p.getAttribute('idx');const t=v.textContent;
   o.vals[i]=o.isNum?(t===''?null:+t):t;const pf=p.getAttribute('formatCode');if(pf&&!o.fmt)o.fmt=pf}
 }
 if((!cache||!o.vals.some(v=>v!=null))&&ref){const f=ch(ref,'f');if(f){const v=await rangeVals(f.textContent,ctx);if(v){
  /* bəzi proqramlar (openpyxl) mətn kateqoriyalarını numRef kimi yazır: rəqəm olmayan dəyər varsa mətn kimi saxla */
  if(o.isNum&&v.some(x=>x!=null&&x!==''&&typeof x!=='number'&&isNaN(+x)))o.isNum=false;
  o.vals=v.map(x=>o.isNum?(x==null||x===''?null:+x):(x==null?'':String(x)));if(o.isNum&&!o.fmt&&v.fmt)o.fmt=v.fmt}}}
 return o;
}

/* ---------- ölçü/ticks ---------- */
function nice(min,max,count,forceZero){
 if(!isFinite(min)||!isFinite(max)){min=0;max=1}
 if(forceZero){if(min>0)min=0;if(max<0)max=0}
 if(min===max){if(min===0)max=1;else if(min>0){min=forceZero?0:min*.9;max=max*1.1}else{max=0}}
 const span=max-min,raw=span/Math.max(2,count),mag=Math.pow(10,Math.floor(Math.log10(raw))),r=raw/mag;
 const step=(r<=1?1:r<=2?2:r<=2.5?2.5:r<=5?5:10)*mag;
 const lo=Math.floor(min/step+1e-9)*step,hi=Math.ceil(max/step-1e-9)*step;
 const ticks=[];for(let v=lo;v<=hi+step*1e-6;v+=step)ticks.push(+v.toPrecision(12));
 return{min:lo,max:hi,ticks,step};
}

/* ---------- SVG köməkçiləri ---------- */
function T(x,y,s,o){o=o||{};const a=o.anchor||'middle',sz=o.size||12,c=o.color||'#595959';
 const rot=o.rot?` transform="rotate(${o.rot} ${x} ${y})"`:'';
 const lines=String(s).split('\n');
 return lines.map((l,i)=>`<text x="${x.toFixed(1)}" y="${(y+i*sz*1.15).toFixed(1)}" font-size="${sz.toFixed(1)}" fill="${c}" text-anchor="${a}" dominant-baseline="${o.base||'middle'}"${o.bold?' font-weight="700"':''}${rot}>${escX(l)}</text>`).join('');
}
function fillAttr(p,def){const f=p.noFill?'none':(p.fill||def);return`fill="${f}"`}
function smoothPath(pts){
 if(pts.length<3)return'M'+pts.map(p=>p.join(',')).join('L');
 let d=`M${pts[0][0]},${pts[0][1]}`;
 for(let i=0;i<pts.length-1;i++){const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
  const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6],c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
  d+=`C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`}
 return d;
}
function marker(sym,x,y,sz,fill,stroke){
 const r=sz/2;if(sym==='none')return'';
 const st=`fill="${fill}" stroke="${stroke}" stroke-width="1"`;
 switch(sym){
  case'square':return`<rect x="${x-r}" y="${y-r}" width="${sz}" height="${sz}" ${st}/>`;
  case'diamond':return`<path d="M${x},${y-r}L${x+r},${y}L${x},${y+r}L${x-r},${y}Z" ${st}/>`;
  case'triangle':return`<path d="M${x},${y-r}L${x+r},${y+r}L${x-r},${y+r}Z" ${st}/>`;
  case'x':case'star':case'plus':case'dash':case'dot':return`<path d="M${x-r},${y-r}L${x+r},${y+r}M${x-r},${y+r}L${x+r},${y-r}" stroke="${stroke}" stroke-width="1.5"/>`;
  default:return`<circle cx="${x}" cy="${y}" r="${r}" ${st}/>`;
 }
}
const AUTO_SYM=['diamond','square','triangle','x','star','circle','plus','dash','dot'];

/* ---------- əsas render ---------- */
async function render(xml,opts){
 opts=opts||{};
 if(typeof XLSX!=='undefined'&&XLSX.SSF)SSF=XLSX.SSF;
 else if(typeof lib==='function'){try{await lib('xlsx.full.min.js');SSF=XLSX.SSF}catch(e){}}
 const W=Math.max(60,opts.width||480),H=Math.max(40,opts.height||300),S=opts.scale||1;
 const doc=typeof xml==='string'?new DOMParser().parseFromString(xml,'application/xml'):xml;
 const th={...DEF_THEME,...(opts.theme||await readTheme(opts.zip))};
 const ctx={zip:opts.zip,path:opts.path,opts,th};
 const root=doc.documentElement;
 let svgInner;
 try{
  svgInner=root.localName==='chartSpace'&&root.namespaceURI&&/chartex/.test(root.namespaceURI)?await renderEx(root,W,H,S,ctx):await renderC(root,W,H,S,ctx);
 }catch(e){console.warn('FAChart',e);svgInner=T(W/2,H/2,'Qrafik göstərilə bilmədi',{size:12*S})}
 const div=document.createElement('div');div.className='fa-chart';div.style.cssText=`width:${W}px;height:${H}px;position:relative;overflow:hidden`;
 div.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Calibri,Carlito,'Segoe UI',Roboto,Arial,sans-serif" style="display:block">${svgInner}</svg>`;
 return div;
}

async function renderC(cs,W,H,S,ctx){
 const th=ctx.th,chart=ch(cs,'chart');
 const baseTx=txProps(ch(cs,'txPr'),th,{size:10,color:'#595959',bold:false});
 const px=pt=>pt*4/3*S;
 const csp=shapeProps(ch(cs,'spPr'),th);
 let out=`<rect x="0" y="0" width="${W}" height="${H}" fill="${csp.noFill?'none':(csp.fill||'#fff')}" ${csp.stroke&&!csp.noLine?`stroke="${csp.stroke}"`:''}/>`;
 if(!chart)return out;
 const plot=ch(chart,'plotArea');
 /* başlıq */
 let top=8*S;
 const titleEl=ch(chart,'title');const autoDel=bval(ch(chart,'autoTitleDeleted'),false);
 /* seriyalar */
 const groups=[];let serIdx=0;
 const axes={};
 for(const a of plot.children){const n=a.localName;if(/Ax$/.test(n)){axes[val(ch(a,'axId'))]={el:a,type:n,pos:val(ch(a,'axPos'),'b'),del:bval(ch(a,'delete'),false)}}}
 for(const g of plot.children){
  const n=g.localName;if(!/Chart$/.test(n))continue;
  const type=n.replace(/3D/,'').replace(/Chart$/,'');
  const grp={type,el:g,dir:val(ch(g,'barDir'),'col'),grouping:val(ch(g,'grouping'),type==='bar'?'clustered':'standard'),
   vary:ch(g,'varyColors')?bval(ch(g,'varyColors'),false):/pie|doughnut/i.test(n),gap:+val(ch(g,'gapWidth'),150),overlap:+val(ch(g,'overlap'),0),
   axIds:chs(g,'axId').map(a=>val(a)),series:[],dLbls:ch(g,'dLbls'),marker:ch(g,'marker'),
   hole:+val(ch(g,'holeSize'),50),firstAng:+val(ch(g,'firstSliceAng'),0),scatterStyle:val(ch(g,'scatterStyle'),'lineMarker'),
   radarStyle:val(ch(g,'radarStyle'),'marker'),bubbleScale:+val(ch(g,'bubbleScale'),100),hiLow:ch(g,'hiLowLines'),upDown:ch(g,'upDownBars')};
  if(type==='ofPie')grp.type='pie';if(type==='surface')grp.type='line';
  for(const s of chs(g,'ser')){
   const idx=+val(ch(s,'idx'),serIdx),ord=+val(ch(s,'order'),serIdx);serIdx++;
   const sp=shapeProps(ch(s,'spPr'),th);
   let sname=richText(ch(s,'tx'));
   if(!sname){const sr=d1(ch(s,'tx'),'strRef'),f=sr&&ch(sr,'f');if(f){const v=await rangeVals(f.textContent,ctx);if(v)sname=v.filter(x=>x!=null&&x!=='').join(' ')}}
   const se={idx,order:ord,name:sname||('Seriya '+(ord+1)),sp,
    cat:await readData(ch(s,'cat')||ch(s,'xVal'),ctx),val:await readData(ch(s,'val')||ch(s,'yVal'),ctx),
    size:await readData(ch(s,'bubbleSize'),ctx),dLbls:ch(s,'dLbls')||grp.dLbls,marker:ch(s,'marker'),smooth:bval(ch(s,'smooth'),false),
    dPt:{},explosion:+val(ch(s,'explosion'),0),invNeg:bval(ch(s,'invertIfNegative'),false),trend:ch(s,'trendline')};
   for(const d of chs(s,'dPt'))se.dPt[+val(ch(d,'idx'))]=shapeProps(ch(d,'spPr'),th);
   se.color=sp.fill||sp.stroke||null;
   grp.series.push(se);
  }
  grp.series.sort((a,b)=>a.order-b.order);
  groups.push(grp);
 }
 if(!groups.length)return out+T(W/2,H/2,'Boş qrafik',{size:px(10)});
 const allSeries=groups.flatMap(g=>g.series);
 const single=allSeries.length===1;
 /* başlıq mətni */
 let title='';
 if(titleEl){title=richText(ch(titleEl,'tx'));if(!title&&!autoDel&&single)title=allSeries[0].name;if(!title&&!autoDel&&!ch(titleEl,'tx'))title=single?allSeries[0].name:'Qrafik başlığı'}
 else if(!autoDel&&single&&allSeries[0]&&allSeries[0].name)title=allSeries[0].name;
 if(title){const tp=txProps(ch(titleEl||cs,'txPr'),th,{size:14,color:'#595959',bold:false});
  const sz=px(tp.size);const lines=title.split('\n');out+=T(W/2,top+sz/2,title,{size:sz,color:tp.color,bold:tp.bold});top+=sz*1.2*lines.length+6*S}
 /* legend */
 const lg=ch(chart,'legend');let legendPos=lg?val(ch(lg,'legendPos'),'r'):null;
 const pieLike=groups.every(g=>['pie','doughnut'].includes(g.type));
 const varyLegend=pieLike||(single&&groups[0].vary&&groups[0].type!=='scatter');
 const delEntries=new Set();if(lg)for(const e of chs(lg,'legendEntry'))if(bval(ch(e,'delete'),false))delEntries.add(+val(ch(e,'idx')));
 const lgTx=txProps(lg&&ch(lg,'txPr'),th,{size:9,color:'#595959'});const lsz=px(lgTx.size);
 let items=[];
 if(lg){
  if(varyLegend){const s=allSeries[0];const n=Math.max(s.cat.vals.length,s.val.vals.length);for(let i=0;i<n;i++)items.push({name:fmt(s.cat.vals[i]??(i+1),s.cat.fmt),color:pointColor(s,i,groups[0],th),kind:'box'})}
  else for(const g of groups)for(const s of g.series)items.push({name:s.name,color:seriesColor(s,th),kind:(g.type==='line'||(g.type==='scatter'&&!/marker/i.test(g.scatterStyle)))?'line':'box',idx:s.idx});
  items=items.filter((it,i)=>!delEntries.has(it.idx!=null?it.idx:i));
 }
 let L=10*S,R=W-18*S,B=H-8*S;
 let legendSvg='';
 if(items.length){
  const ov=bval(ch(lg,'overlay'),false);
  if(legendPos==='r'||legendPos==='l'||legendPos==='tr'){
   const lw=Math.min(W*.4,Math.max(...items.map(i=>tw(i.name,lsz)))+lsz*2);const lh=items.length*lsz*1.5;
   const x0=legendPos==='l'?L:R-lw;let y0=legendPos==='tr'?top:Math.max(top,(top+B)/2-lh/2);
   items.forEach((it,i)=>{const y=y0+i*lsz*1.5+lsz/2;legendSvg+=legendSym(it,x0,y,lsz)+T(x0+lsz*1.4,y,clip(it.name,lw-lsz*1.5,lsz),{size:lsz,anchor:'start',color:lgTx.color})});
   if(!ov){if(legendPos==='l')L+=lw+6*S;else R-=lw+6*S}
  }else{
   const rows=[];let row=[],rw=0;const maxW=R-L;
   for(const it of items){const w=tw(it.name,lsz)+lsz*2.4;if(rw+w>maxW&&row.length){rows.push(row);row=[];rw=0}row.push({it,w});rw+=w}if(row.length)rows.push(row);
   const lh=rows.length*lsz*1.5;let y0=legendPos==='t'?top:B-lh;
   rows.forEach((r,ri)=>{const tot=r.reduce((a,b)=>a+b.w,0);let x=(L+R)/2-tot/2;const y=y0+ri*lsz*1.5+lsz/2;
    for(const {it,w} of r){legendSvg+=legendSym(it,x,y,lsz)+T(x+lsz*1.4,y,it.name,{size:lsz,anchor:'start',color:lgTx.color});x+=w}});
   if(!ov){if(legendPos==='t')top+=lh+4*S;else B-=lh+4*S}
  }
 }
 const box={L,R,T:top,B};
 const psp=shapeProps(ch(plot,'spPr'),th);
 let body='';
 if(pieLike)body=drawPies(groups,box,S,th,px,baseTx);
 else if(groups.some(g=>g.type==='radar'))body=drawRadar(groups.find(g=>g.type==='radar'),box,S,th,px,baseTx,axes);
 else body=drawXY(groups,axes,box,S,th,px,baseTx,psp);
 return out+body+legendSvg;
}
function clip(s,w,sz){const n=Math.max(3,Math.floor(w/(sz*.56)));return s.length>n?s.slice(0,n-1)+'…':s}
function legendSym(it,x,y,sz){
 if(it.kind==='line')return`<line x1="${x}" y1="${y}" x2="${x+sz}" y2="${y}" stroke="${it.color}" stroke-width="${Math.max(2,sz/5)}"/>`;
 return`<rect x="${x+sz*.15}" y="${y-sz*.35}" width="${sz*.7}" height="${sz*.7}" fill="${it.color}"/>`;
}
function seriesColor(s,th){return s.sp.noFill&&!s.sp.stroke?'none':(s.sp.fill||s.sp.stroke||autoColor(s.idx,th))}
function pointColor(s,i,g,th){
 if(s.dPt[i]&&(s.dPt[i].fill||s.dPt[i].noFill))return s.dPt[i].noFill?'none':s.dPt[i].fill;
 if(g.vary)return autoColor(i,th);
 return seriesColor(s,th);
}
function lblFlags(d){
 if(!d||bval(ch(d,'delete'),false))return null;
 const sepEl=ch(d,'separator');const f={sep:sepEl?sepEl.textContent:null,val:bval(ch(d,'showVal'),false),pct:bval(ch(d,'showPercent'),false),cat:bval(ch(d,'showCatName'),false),ser:bval(ch(d,'showSerName'),false),pos:val(ch(d,'dLblPos'),null),fmt:null,del:new Set()};
 const nf=ch(d,'numFmt');if(nf&&nf.getAttribute('sourceLinked')!=='1')f.fmt=nf.getAttribute('formatCode');
 for(const l of chs(d,'dLbl'))if(bval(ch(l,'delete'),false))f.del.add(+val(ch(l,'idx')));
 return(f.val||f.pct||f.cat||f.ser)?f:null;
}

/* ---------- pasta / donut ---------- */
function drawPies(groups,box,S,th,px,tx){
 let o='';const g=groups[0];const s=g.series[0];if(!s)return o;
 const vals=s.val.vals.map(v=>Math.max(0,+v||0));const tot=vals.reduce((a,b)=>a+b,0)||1;
 const cx=(box.L+box.R)/2,cy=(box.T+box.B)/2;const lf=lblFlags(s.dLbls);
 const outside=lf&&(lf.pos==='outEnd'||lf.pos==='bestFit');
 const r=Math.max(10,Math.min(box.R-box.L,box.B-box.T)/2*(outside?0.78:0.92));
 const rin=g.type==='doughnut'?r*g.hole/100:0;
 let a=(g.firstAng-90)*Math.PI/180;const fs=px(tx.size);
 const series=g.type==='doughnut'?g.series:[s];
 const ringW=(r-rin)/series.length;
 series.forEach((se,si)=>{
  const v=se.val.vals.map(x=>Math.max(0,+x||0)),t=v.reduce((p,q)=>p+q,0)||1;
  const ro=r-si*ringW,ri=g.type==='doughnut'?ro-ringW:0;let ang=(g.firstAng-90)*Math.PI/180;
  v.forEach((x,i)=>{
   const sw=x/t*2*Math.PI;if(!sw)return;const a2=ang+sw;const col=pointColor(se,i,g,th);
   const ex=(se.explosion||0)/100*ro*.3,mid=ang+sw/2,dx=Math.cos(mid)*ex,dy=Math.sin(mid)*ex;
   const P=(rr,aa)=>[(cx+dx+rr*Math.cos(aa)).toFixed(2),(cy+dy+rr*Math.sin(aa)).toFixed(2)];
   const lg=sw>Math.PI?1:0;let d;
   if(sw>=2*Math.PI-1e-6){d=ri?`M${P(ro,0)}A${ro},${ro} 0 1 1 ${P(ro,Math.PI)}A${ro},${ro} 0 1 1 ${P(ro,0)}M${P(ri,0)}A${ri},${ri} 0 1 0 ${P(ri,Math.PI)}A${ri},${ri} 0 1 0 ${P(ri,0)}Z`:`M${P(ro,0)}A${ro},${ro} 0 1 1 ${P(ro,Math.PI)}A${ro},${ro} 0 1 1 ${P(ro,0)}Z`}
   else d=ri?`M${P(ro,ang)}A${ro},${ro} 0 ${lg} 1 ${P(ro,a2)}L${P(ri,a2)}A${ri},${ri} 0 ${lg} 0 ${P(ri,ang)}Z`:`M${cx+dx},${cy+dy}L${P(ro,ang)}A${ro},${ro} 0 ${lg} 1 ${P(ro,a2)}Z`;
   const dp=se.dPt[i]||{};
   o+=`<path d="${d}" fill="${col}" stroke="${dp.stroke||se.sp.stroke||'#fff'}" stroke-width="${dp.sw||1}" fill-rule="evenodd"/>`;
   const f=lblFlags(se.dLbls);
   if(f&&!f.del.has(i)){
    const parts=[];if(f.ser)parts.push(se.name);if(f.cat)parts.push(fmt(se.cat.vals[i]??'',se.cat.fmt));if(f.val)parts.push(fmt(x,f.fmt||se.val.fmt));if(f.pct)parts.push(fmt(x/t,f.fmt&&/%/.test(f.fmt)?f.fmt:'0%'));
    const out=f.pos==='outEnd'||(f.pos==='bestFit'&&sw<0.35);
    const lr=out?ro+fs*1.2:(ri?(ro+ri)/2:ro*.62);const [lx,ly]=P(lr,mid).map(Number);
    const dark=!out&&isDark(col);
    o+=T(lx,ly,parts.join(f.sep!=null?(out?f.sep:f.sep.replace(/^[;,]\s*/,'\n')):(out?' ':'\n')),{size:fs,color:out?(tx.color||'#404040'):(dark?'#fff':'#404040'),anchor:out?(Math.cos(mid)>.1?'start':Math.cos(mid)<-.1?'end':'middle'):'middle'});
   }
   ang=a2;
  });
 });
 return o;
}
function isDark(c){if(!c||c[0]!=='#')return false;const [r,g,b]=hex2rgb(c.slice(1));return(r*299+g*587+b*114)/1000<140}

/* ---------- radar ---------- */
function drawRadar(g,box,S,th,px,tx){
 let o='';const n=Math.max(...g.series.map(s=>s.val.vals.length),3);const cats=(g.series[0]||{}).cat||{vals:[]};
 const fs=px(tx.size);const cx=(box.L+box.R)/2,cy=(box.T+box.B)/2+fs*.3;const r=Math.min(box.R-box.L-fs*8,box.B-box.T-fs*3)/2;
 const all=g.series.flatMap(s=>s.val.vals.filter(v=>v!=null).map(Number));const sc=nice(Math.min(0,...all),Math.max(...all),5,true);
 const pt=(i,v)=>{const a=-Math.PI/2+i/n*2*Math.PI,rr=(v-sc.min)/(sc.max-sc.min)*r;return[cx+rr*Math.cos(a),cy+rr*Math.sin(a)]};
 for(const t of sc.ticks){o+=`<path d="${[...Array(n)].map((_,i)=>(i?'L':'M')+pt(i,t).map(v=>v.toFixed(1)).join(',')).join('')}Z" fill="none" stroke="#d9d9d9"/>`;
  o+=T(cx-3,cy-(t-sc.min)/(sc.max-sc.min)*r,fmt(t),{size:fs*.9,anchor:'end'})}
 for(let i=0;i<n;i++){const [x,y]=pt(i,sc.max);o+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#d9d9d9"/>`;
  const [lx,ly]=pt(i,sc.max+(sc.max-sc.min)*.1);o+=T(lx,ly,fmt(cats.vals[i]??(i+1),cats.fmt),{size:fs,anchor:Math.abs(lx-cx)<4?'middle':lx>cx?'start':'end'})}
 g.series.forEach(s=>{const c=seriesColor(s,th);const pts=s.val.vals.map((v,i)=>pt(i,+v||0));
  o+=`<path d="${pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join('')}Z" fill="${g.radarStyle==='filled'?c:'none'}" fill-opacity="${g.radarStyle==='filled'?.5:0}" stroke="${c}" stroke-width="${s.sp.sw||2.25*S}"/>`;
  if(g.radarStyle==='marker')pts.forEach(p=>o+=marker('circle',p[0],p[1],5*S,c,c))});
 return o;
}

/* ---------- XY (sütun, zolaq, xətt, sahə, nöqtəli, qabarcıq, birjə) ---------- */
function drawXY(groups,axes,box,S,th,px,tx,psp){
 let o='';const fs=px(tx.size);
 const xy=groups.every(g=>g.type==='scatter'||g.type==='bubble');
 const horiz=groups.some(g=>g.type==='bar'&&g.dir==='bar');
 /* oxlar: valAx-ları qrup üzrə tap */
 const valAxOf=g=>g.axIds.map(id=>axes[id]).find(a=>a&&a.type==='valAx'&&!(xy&&(a.pos==='b'||a.pos==='t')))||g.axIds.map(id=>axes[id]).filter(a=>a&&a.type==='valAx').pop();
 const catAxOf=g=>g.axIds.map(id=>axes[id]).find(a=>a&&a!==valAxOf(g));
 const prim=valAxOf(groups[0]);
 for(const g of groups){g.vAx=valAxOf(g);g.cAx=catAxOf(g);g.sec=!!(g.vAx&&prim&&g.vAx!==prim)}
 let n=0,cats={vals:[],fmt:null};
 for(const g of groups)for(const s of g.series){n=Math.max(n,s.val.vals.length,s.cat.vals.length);if(!cats.vals.length&&s.cat.vals.length)cats=s.cat}
 if(!cats.vals.length)cats={vals:[...Array(n)].map((_,i)=>i+1),fmt:null};
 /* dəyər aralıqları */
 const range=sec=>{let mn=Infinity,mx=-Infinity,zero=false,pct=false;
  for(const g of groups.filter(g=>g.sec===sec)){
   if(g.type==='bar'||g.type==='area')zero=true;
   if(/stacked/i.test(g.grouping)&&g.type!=='scatter'){
    if(g.grouping==='percentStacked'){pct=true;mn=Math.min(mn,0);mx=Math.max(mx,1);for(let i=0;i<n;i++){let ng=0,ps=0,tot=0;for(const s of g.series){const v=+s.val.vals[i]||0;tot+=Math.abs(v)}for(const s of g.series){const v=(+s.val.vals[i]||0)/(tot||1);v<0?ng+=v:ps+=v}mn=Math.min(mn,ng);mx=Math.max(mx,ps)}continue}
    for(let i=0;i<n;i++){let ps=0,ng=0;for(const s of g.series){const v=+s.val.vals[i]||0;v<0?ng+=v:ps+=v}mn=Math.min(mn,ng);mx=Math.max(mx,ps)}
   }else for(const s of g.series)for(const v of s.val.vals)if(v!=null&&isFinite(v)){mn=Math.min(mn,+v);mx=Math.max(mx,+v)}
  }
  return{mn,mx,zero,pct};
 };
 const mkScale=(sec,ax)=>{
  const r=range(sec);if(r.mn===Infinity)return null;
  const sc=ax&&ch(ax.el,'scaling');const fmin=sc&&ch(sc,'min'),fmax=sc&&ch(sc,'max');
  /* Excel avtomatik ox: data aralığının ~5%-i qədər boşluq saxlayır (30 → 35, 240 → 300) */
  let amn=r.mn,amx=r.mx;if(!r.pct&&!(sc&&ch(sc,'logBase'))){const lo0=amn>0&&!(r.zero||(r.mn>=0&&r.mx>0&&(r.mx-r.mn)/r.mx>1/6))?amn:Math.min(0,amn),hi0=Math.max(0,amx);const pad=(Math.max(amx,0)-Math.min(lo0,0)||Math.abs(amx-amn))*0.05;if(!fmax&&amx>0)amx+=pad;if(!fmin&&amn<0)amn-=pad}
  const s=nice(fmin?+val(fmin):amn,fmax?+val(fmax):amx,horiz?Math.max(3,(box.R-box.L)/(fs*6)):Math.max(3,(box.B-box.T)/(fs*2.6)),r.zero||(r.mn>=0&&r.mx>0&&(r.mx-r.mn)/r.mx>1/6)||(r.mx<=0&&r.mn<0&&(r.mx-r.mn)/-r.mn>1/6));
  if(fmin)s.min=+val(fmin);if(fmax)s.max=+val(fmax);s.ticks=s.ticks.filter(t=>t>=s.min-1e-9&&t<=s.max+1e-9);
  const mu=ax&&ch(ax.el,'majorUnit');if(mu){const st=+val(mu);s.ticks=[];for(let v=s.min;v<=s.max+1e-9;v+=st)s.ticks.push(+v.toPrecision(12))}
  s.log=!!(sc&&ch(sc,'logBase'));s.rev=sc&&val(ch(sc,'orientation'))==='maxMin';
  const nf=ax&&ch(ax.el,'numFmt');s.fmt=nf?nf.getAttribute('formatCode'):(r.pct?'0%':null);
  if(s.fmt==='General'&&r.pct)s.fmt='0%';
  if(!nf||nf.getAttribute('sourceLinked')==='1'){const sr=groups.find(g=>g.sec===sec);const sf=sr&&sr.series[0]&&sr.series[0].val.fmt;if(sf)s.fmt=r.pct?'0%':sf}
  return s;
 };
 const ys=mkScale(false,prim),ys2=groups.some(g=>g.sec)?mkScale(true,groups.find(g=>g.sec).vAx):null;
 if(!ys)return o+T((box.L+box.R)/2,(box.T+box.B)/2,'Məlumat yoxdur',{size:fs});
 /* x şkalası (xy rejimi) */
 let xs=null;
 if(xy){let mn=Infinity,mx=-Infinity;for(const g of groups)for(const s of g.series)s.cat.vals.forEach((v,i)=>{const x=s.cat.isNum&&v!=null?+v:i+1;mn=Math.min(mn,x);mx=Math.max(mx,x)});
  const xa=groups[0].axIds.map(id=>axes[id]).find(a=>a&&a.type==='valAx'&&(a.pos==='b'||a.pos==='t'));
  xs=nice(mn,mx,Math.max(3,(box.R-box.L)/(fs*5)),false);if(xa){const sc=ch(xa.el,'scaling');const a=sc&&ch(sc,'min'),b=sc&&ch(sc,'max');if(a)xs.min=+val(a);if(b)xs.max=+val(b);const nf=ch(xa.el,'numFmt');xs.fmt=nf&&nf.getAttribute('formatCode');xs.ax=xa}}
 /* ox elementlərinin görünüşü */
 const axInfo=a=>{if(!a)return{show:false};const tl=val(ch(a.el,'tickLblPos'),'nextTo');const t=txProps(ch(a.el,'txPr'),th,{size:tx.size,color:tx.color});
  return{show:!a.del&&tl!=='none',grid:!!ch(a.el,'majorGridlines'),minor:!!ch(a.el,'minorGridlines'),title:ch(a.el,'title')?richText(ch(ch(a.el,'title'),'tx'))||'Ox başlığı':'',fs:px(t.size),color:t.color,rot:t.rot,
   line:shapeProps(ch(a.el,'spPr'),th),gridSp:ch(a.el,'majorGridlines')?shapeProps(ch(ch(a.el,'majorGridlines'),'spPr'),th):{}}};
 const vA=axInfo(prim),vA2=ys2?axInfo(groups.find(g=>g.sec).vAx):{show:false};
 const cAx=groups[0].cAx||(xs&&xs.ax);const cA=axInfo(cAx);
 const yLabels=(s,a)=>a.show?s.ticks.map(t=>fmt(t,s.fmt)):[];
 /* yerləşmə: kənarlar */
 let L=box.L,R=box.R,Tp=box.T+fs*.6,B=box.B;
 const catLbl=xy?xs.ticks.map(t=>fmt(t,xs.fmt)):cats.vals.map(v=>fmtG(v,cats.fmt));
 if(!horiz){
  if(vA.title)L+=vA.fs*1.6;if(vA2.title)R-=vA2.fs*1.6;
  const yl=yLabels(ys,vA);L+=yl.length?Math.max(...yl.map(s=>tw(s,vA.fs)))+6*S:0;
  if(ys2){const yl2=yLabels(ys2,vA2);R-=yl2.length?Math.max(...yl2.map(s=>tw(s,vA2.fs)))+6*S:0}
  if(cA.title)B-=cA.fs*1.6;
 }else{
  if(cA.title)L+=cA.fs*1.6;if(vA.title)B-=vA.fs*1.6;
  L+=cA.show?Math.min((R-L)*.4,Math.max(0,...catLbl.map(s=>tw(s,cA.fs))))+6*S:0;
  B-=vA.show?vA.fs*1.4:0;
 }
 /* kateqoriya label-larının hündürlüyü/fırlanması */
 let rot=0,step=1;
 if(!horiz){
  const slot=(R-L)/Math.max(1,xy?xs.ticks.length:n);const maxw=Math.max(0,...catLbl.map(s=>tw(s,cA.fs)));
  if(cA.show){if(cA.rot!=null&&cA.rot!==0)rot=cA.rot;else if(maxw>slot*1.05&&!xy){rot=-45}
   const lvH=rot?Math.min((B-Tp)*.45,Math.abs(Math.sin(rot*Math.PI/180))*maxw+cA.fs):cA.fs*1.4;
   if(rot&&maxw*.7>(B-Tp)*.45){step=1}
   if(!rot&&maxw>slot)step=Math.ceil(maxw/slot);
   B-=lvH+4*S;
   if(rot)step=Math.max(1,Math.ceil(cA.fs*1.2/slot));
  }
 }
 if(B-Tp<10||R-L<10)return o;
 /* plot sahəsi fonu */
 if(psp.fill&&!psp.noFill)o+=`<rect x="${L}" y="${Tp}" width="${R-L}" height="${B-Tp}" fill="${psp.fill}"/>`;
 const vpos=(v,s)=>{let t=s.log?(Math.log(Math.max(v,1e-12))-Math.log(Math.max(s.min,1e-12)))/(Math.log(s.max)-Math.log(Math.max(s.min,1e-12))):(v-s.min)/(s.max-s.min||1);if(s.rev)t=1-t;return horiz?L+t*(R-L):B-t*(B-Tp)};
 const xpos=v=>L+(v-xs.min)/(xs.max-xs.min||1)*(R-L);
 const catRev=cAx&&val(ch(ch(cAx.el,'scaling'),'orientation'))==='maxMin';
 const between=!groups.every(g=>g.type==='line'||g.type==='area')||!cAx||val(ch(cAx.el,'crossBetween'),null)!=='midCat';
 const crossBetween=prim&&val(ch(prim.el,'crossBetween'),'between');
 const onTick=crossBetween==='midCat'&&!groups.some(g=>g.type==='bar');
 const band=horiz?(B-Tp)/Math.max(1,n):(R-L)/Math.max(1,onTick?n-1:n);
 const cpos=i=>{const k=(horiz?!catRev:catRev)?n-1-i:i;return horiz?Tp+(k+.5)*band:(onTick?L+k*band:L+(k+.5)*band)};
 /* şəbəkə xətləri */
 const gc=a=>a.gridSp&&a.gridSp.stroke||'#d9d9d9';
 if(vA.grid)for(const t of ys.ticks){const p=vpos(t,ys);o+=horiz?`<line x1="${p}" y1="${Tp}" x2="${p}" y2="${B}" stroke="${gc(vA)}" stroke-width="${Math.max(.75,S*.75)}"/>`:`<line x1="${L}" y1="${p}" x2="${R}" y2="${p}" stroke="${gc(vA)}" stroke-width="${Math.max(.75,S*.75)}"/>`}
 if(cA.grid){if(xy)for(const t of xs.ticks){const p=xpos(t);o+=`<line x1="${p}" y1="${Tp}" x2="${p}" y2="${B}" stroke="${gc(cA)}"/>`}else for(let i=0;i<=n;i++){const p=horiz?Tp+i*band:L+i*band;o+=horiz?`<line x1="${L}" y1="${p}" x2="${R}" y2="${p}" stroke="${gc(cA)}"/>`:`<line x1="${p}" y1="${Tp}" x2="${p}" y2="${B}" stroke="${gc(cA)}"/>`}}
 /* seriyalar */
 const lblCol=tx.color||'#404040';
 const barGroups=groups.filter(g=>g.type==='bar');
 for(const g of groups){
  const sc=g.sec&&ys2?ys2:ys;const zero=vpos(Math.max(sc.min,Math.min(sc.max,0)),sc);const lf0=null;
  if(g.type==='bar'){
   const stacked=/stacked/i.test(g.grouping),pct=g.grouping==='percentStacked';
   const ns=stacked?1:g.series.length;const gap=g.gap/100,ov=stacked?0:-g.overlap/100;
   const bw=band/(ns+(ns-1)*ov+gap);const pos=[],neg=[];
   g.series.forEach((s,si)=>{
    const col=seriesColor(s,th);const lf=lblFlags(s.dLbls);
    for(let i=0;i<n;i++){
     let v=s.val.vals[i];if(v==null||!isFinite(v))continue;v=+v;
     let tot=1;if(pct){tot=g.series.reduce((a,q)=>a+Math.abs(+q.val.vals[i]||0),0)||1}
     const vv=v/tot;let a0=0;if(stacked){if(vv>=0){a0=pos[i]||0;pos[i]=a0+vv}else{a0=neg[i]||0;neg[i]=a0+vv}}
     const p0=vpos(a0,sc),p1=vpos(a0+vv,sc);
     const sk=horiz?ns-1-si:si;/* Excel üfüqi zolaqlarda 1-ci seriyanı aşağıda çəkir */
     const off=-band/2+bw*gap/2+sk*bw*(1+ov);const cc=cpos(i)+(stacked?-bw/2:off);
     let fill=pointColor(s,i,g,th);if(v<0&&s.invNeg)fill='#fff';
     const dp=s.dPt[i]||{};const st=(dp.stroke||s.sp.stroke)&&!s.sp.noLine?` stroke="${dp.stroke||s.sp.stroke}" stroke-width="${dp.sw||s.sp.sw||1}"`:'';
     if(horiz)o+=`<rect x="${Math.min(p0,p1).toFixed(1)}" y="${cc.toFixed(1)}" width="${Math.abs(p1-p0).toFixed(1)}" height="${bw.toFixed(1)}" fill="${fill}"${st}/>`;
     else o+=`<rect x="${cc.toFixed(1)}" y="${Math.min(p0,p1).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.abs(p1-p0).toFixed(1)}" fill="${fill}"${st}/>`;
     if(lf&&!lf.del.has(i)){const txt=lblText(lf,s,i,v,cats,pct?vv:null);const inside=stacked||lf.pos==='ctr'||lf.pos==='inEnd'||lf.pos==='inBase';
      if(horiz){const x=inside?(p0+p1)/2:(v>=0?p1+3*S:p1-3*S);o+=T(x,cc+bw/2,txt,{size:fs,anchor:inside?'middle':v>=0?'start':'end',color:inside&&isDark(fill)?'#fff':lblCol})}
      else{const y=inside?(p0+p1)/2:(v>=0?p1-fs*.7:p1+fs*.7);o+=T(cc+bw/2,y,txt,{size:fs,color:inside&&isDark(fill)?'#fff':lblCol})}}
    }
   });
  }else if(g.type==='line'||g.type==='area'||g.type==='stock'){
   const stacked=/stacked/i.test(g.grouping),pct=g.grouping==='percentStacked';const acc=[];
   const isStock=g.type==='stock';
   if(isStock&&g.series.length>=3){/* yüksək-aşağı xətləri */const hi=g.series[g.series.length-3],lo=g.series[g.series.length-2];
    for(let i=0;i<n;i++){const a=hi.val.vals[i],b=lo.val.vals[i];if(a!=null&&b!=null)o+=`<line x1="${cpos(i)}" y1="${vpos(+a,sc)}" x2="${cpos(i)}" y2="${vpos(+b,sc)}" stroke="#404040"/>`}}
   const polys=[];
   g.series.forEach((s,si)=>{
    const col=s.sp.stroke||s.sp.fill||autoColor(s.idx,th);const pts=[];
    for(let i=0;i<n;i++){let v=s.val.vals[i];if(v==null||!isFinite(v)){pts.push(null);continue}v=+v;
     if(pct){const t=g.series.reduce((a,q)=>a+Math.abs(+q.val.vals[i]||0),0)||1;v/=t}
     const base=stacked?(acc[i]||0):0;if(stacked)acc[i]=base+v;pts.push([cpos(i),vpos(base+v,sc),vpos(base,sc),v])}
    polys.push({s,col,pts});
   });
   if(g.type==='area'){for(const {s,col,pts} of polys.slice().reverse()){const p=pts.filter(Boolean);if(!p.length)continue;
     const d='M'+p.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join('L')+'L'+p.slice().reverse().map(q=>q[0].toFixed(1)+','+(stacked?q[2]:zero).toFixed(1)).join('L')+'Z';
     o+=`<path d="${d}" fill="${s.sp.noFill?'none':(s.sp.fill||autoColor(s.idx,th))}"${s.sp.stroke?` stroke="${s.sp.stroke}"`:''}/>`}}
   else for(const {s,col,pts} of polys){
    const noLine=s.sp.noLine||isStock;const sw=s.sp.sw||2.25*4/3*S;
    let segs=[],cur=[];for(const p of pts){if(p)cur.push([+p[0].toFixed(1),+p[1].toFixed(1)]);else if(cur.length){segs.push(cur);cur=[]}}if(cur.length)segs.push(cur);
    if(!noLine)for(const sg of segs)o+=`<path d="${s.smooth?smoothPath(sg):'M'+sg.map(q=>q.join(',')).join('L')}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"${s.sp.dash?` stroke-dasharray="${s.sp.dash}"`:''}/>`;
    const mk=markerInfo(s,g,th,col,S);if(mk)for(const p of pts)if(p)o+=marker(mk.sym,p[0],p[1],mk.size,mk.fill,mk.stroke);
   }
   for(const {s,pts} of polys){const lf=lblFlags(s.dLbls);if(!lf)continue;pts.forEach((p,i)=>{if(!p||lf.del.has(i))return;const pos=lf.pos;
    const y=pos==='b'?p[1]+fs:pos==='ctr'?p[1]:p[1]-fs*.8;o+=T(pos==='r'?p[0]+4*S:pos==='l'?p[0]-4*S:p[0],y,lblText(lf,s,i,s.val.vals[i],cats,pct?p[3]:null),{size:fs,color:lblCol,anchor:pos==='r'?'start':pos==='l'?'end':'middle'})})}
   if(g.upDown&&g.series.length>=2){const op=g.series[0],cl=g.series[g.series.length-1];for(let i=0;i<n;i++){const a=+op.val.vals[i],b=+cl.val.vals[i];if(!isFinite(a)||!isFinite(b))continue;const w=band*.3;o+=`<rect x="${cpos(i)-w/2}" y="${Math.min(vpos(a,sc),vpos(b,sc))}" width="${w}" height="${Math.abs(vpos(a,sc)-vpos(b,sc))}" fill="${b>=a?'#fff':'#404040'}" stroke="#404040"/>`}}
  }else if(g.type==='scatter'||g.type==='bubble'){
   const allSz=g.series.flatMap(s=>s.size.vals.filter(v=>v!=null).map(Number));const maxSz=Math.max(1,...allSz.map(Math.abs));
   const maxR=Math.min(R-L,B-Tp)/8*g.bubbleScale/100;
   g.series.forEach(s=>{
    const col=s.sp.fill||s.sp.stroke||autoColor(s.idx,th);
    const pts=s.val.vals.map((v,i)=>{if(v==null||!isFinite(v))return null;const xv=s.cat.isNum&&s.cat.vals[i]!=null?+s.cat.vals[i]:i+1;return[xs?xpos(xv):cpos(i),vpos(+v,sc),i]}).filter(Boolean);
    if(g.type==='bubble'){for(const p of pts){const z=Math.abs(+s.size.vals[p[2]]||0);const r=Math.sqrt(z/maxSz)*maxR;o+=`<circle cx="${p[0]}" cy="${p[1]}" r="${r.toFixed(1)}" fill="${col}" fill-opacity=".75" stroke="${s.sp.stroke||col}"/>`}}
    else{
     const st=g.scatterStyle;
     if(st!=='marker'&&!s.sp.noLine&&pts.length>1){const sg=pts.map(p=>[+p[0].toFixed(1),+p[1].toFixed(1)]);
      o+=`<path d="${(s.smooth||/smooth/i.test(st))?smoothPath(sg):'M'+sg.map(q=>q.join(',')).join('L')}" fill="none" stroke="${s.sp.stroke||col}" stroke-width="${s.sp.sw||2.25*4/3*S}"${s.sp.dash?` stroke-dasharray="${s.sp.dash}"`:''}/>`}
     const mk=markerInfo(s,g,th,col,S,true);if(mk)for(const p of pts)o+=marker(mk.sym,p[0],p[1],mk.size,mk.fill,mk.stroke);
    }
    const lf=lblFlags(s.dLbls);if(lf)for(const p of pts)if(!lf.del.has(p[2]))o+=T(p[0],p[1]-fs*.9,lblText(lf,s,p[2],s.val.vals[p[2]],cats),{size:fs,color:lblCol});
    if(s.trend){/* xətti trend */const P=pts.map(p=>[xs?(s.cat.isNum?+s.cat.vals[p[2]]:p[2]+1):p[2],+s.val.vals[p[2]]]);const m=P.length;if(m>1){const sx=P.reduce((a,p)=>a+p[0],0),sy=P.reduce((a,p)=>a+p[1],0),sxx=P.reduce((a,p)=>a+p[0]*p[0],0),sxy=P.reduce((a,p)=>a+p[0]*p[1],0);const k=(m*sxy-sx*sy)/(m*sxx-sx*sx||1),b=(sy-k*sx)/m;const x0=Math.min(...P.map(p=>p[0])),x1=Math.max(...P.map(p=>p[0]));
     o+=`<line x1="${xs?xpos(x0):cpos(x0)}" y1="${vpos(k*x0+b,sc)}" x2="${xs?xpos(x1):cpos(x1)}" y2="${vpos(k*x1+b,sc)}" stroke="${col}" stroke-dasharray="4,3" stroke-width="${1.5*S}"/>`}}
   });
  }
  /* line/bar seriyalarında trend xətti */
  if(g.type==='bar'||g.type==='line')for(const s of g.series){if(!s.trend)continue;const P=s.val.vals.map((v,i)=>[i,+v]).filter(p=>isFinite(p[1]));const m=P.length;if(m<2)continue;
   const sx=P.reduce((a,p)=>a+p[0],0),sy=P.reduce((a,p)=>a+p[1],0),sxx=P.reduce((a,p)=>a+p[0]*p[0],0),sxy=P.reduce((a,p)=>a+p[0]*p[1],0);const k=(m*sxy-sx*sy)/(m*sxx-sx*sx||1),b=(sy-k*sx)/m;
   const tsp=shapeProps(ch(s.trend,'spPr'),th);o+=`<line x1="${cpos(0)}" y1="${vpos(b,sc)}" x2="${cpos(n-1)}" y2="${vpos(k*(n-1)+b,sc)}" stroke="${tsp.stroke||seriesColor(s,th)}" stroke-dasharray="${tsp.dash||'4,3'}" stroke-width="${tsp.sw||1.5*S}"/>`}
 }
 /* ox xətləri və label-lar */
 const axLine=cA.line.stroke&&!cA.line.noLine?cA.line.stroke:'#bfbfbf';
 if(cA.show!==false||true){
  if(horiz){const zx=vpos(Math.max(ys.min,Math.min(ys.max,0)),ys);if(!(cA.line.noLine))o+=`<line x1="${zx}" y1="${Tp}" x2="${zx}" y2="${B}" stroke="${axLine}"/>`}
  else if(!xy){const zy=vpos(Math.max(ys.min,Math.min(ys.max,0)),ys);if(!(cA.line.noLine))o+=`<line x1="${L}" y1="${zy}" x2="${R}" y2="${zy}" stroke="${axLine}"/>`}
 }
 if(vA.line.stroke&&!vA.line.noLine)o+=horiz?`<line x1="${L}" y1="${B}" x2="${R}" y2="${B}" stroke="${vA.line.stroke}"/>`:`<line x1="${L}" y1="${Tp}" x2="${L}" y2="${B}" stroke="${vA.line.stroke}"/>`;
 if(vA.show)for(const t of ys.ticks){const p=vpos(t,ys);o+=horiz?T(p,B+vA.fs*.8,fmt(t,ys.fmt),{size:vA.fs,color:vA.color}):T(L-4*S,p,fmt(t,ys.fmt),{size:vA.fs,anchor:'end',color:vA.color})}
 if(ys2&&vA2.show)for(const t of ys2.ticks){const p=vpos(t,ys2);o+=T(R+4*S,p,fmt(t,ys2.fmt),{size:vA2.fs,anchor:'start',color:vA2.color})}
 if(cA.show){
  if(xy){for(const t of xs.ticks){const p=xpos(t);o+=T(p,B+cA.fs*.9,fmt(t,xs.fmt),{size:cA.fs,color:cA.color})}}
  else if(horiz){for(let i=0;i<n;i++)o+=T(L-4*S,cpos(i),clip(catLbl[i]??'',L-box.L-8*S,cA.fs),{size:cA.fs,anchor:'end',color:cA.color})}
  else for(let i=0;i<n;i+=step){const x=cpos(i);
   if(rot)o+=T(x,B+6*S,catLbl[i]??'',{size:cA.fs,anchor:'end',rot,color:cA.color,base:'middle'});
   else o+=T(x,B+cA.fs*.9,catLbl[i]??'',{size:cA.fs,color:cA.color})}
 }
 /* ox başlıqları */
 const at=(a,txt,x,y,r)=>txt?T(x,y,txt,{size:a.fs,rot:r,color:a.color,bold:false}):'';
 if(!horiz){o+=at(vA,vA.title,box.L+vA.fs*.7,(Tp+B)/2,-90);if(ys2)o+=at(vA2,vA2.title,box.R-vA2.fs*.7,(Tp+B)/2,90);o+=at(cA,cA.title,(L+R)/2,box.B-cA.fs*.6,0)}
 else{o+=at(cA,cA.title,box.L+cA.fs*.7,(Tp+B)/2,-90);o+=at(vA,vA.title,(L+R)/2,box.B-vA.fs*.6,0)}
 return o;
}
function markerInfo(s,g,th,col,S,scatter){
 const m=s.marker;let sym=null,size=null;
 if(m){sym=val(ch(m,'symbol'),null);size=ch(m,'size')?+val(ch(m,'size')):null}
 if(sym==='none')return null;
 if(!sym){if(g.marker&&!bval(g.marker,true))return null;if(!scatter&&g.type==='line'&&!m&&!g.marker)return null;
  if(scatter&&g.scatterStyle==='line'||g.scatterStyle==='smooth')return null;sym=sym||'circle'}
 if(sym==='auto')sym=AUTO_SYM[s.idx%AUTO_SYM.length];
 const sp=m&&shapeProps(ch(m,'spPr'),th)||{};
 return{sym,size:(size||5)*4/3*S,fill:sp.noFill?'none':(sp.fill||col),stroke:sp.stroke||col};
}
function lblText(lf,s,i,v,cats,pctV){
 const p=[];if(lf.ser)p.push(s.name);if(lf.cat)p.push(fmtG(cats.vals[i]??'',cats.fmt));
 if(lf.val)p.push(fmt(+v,lf.fmt||s.val.fmt));if(lf.pct&&pctV!=null)p.push(fmt(pctV,'0%'));return p.join(lf.sep!=null?lf.sep:', ');
}

/* ---------- chartex (Excel 2016+: waterfall, funnel, histogram, treemap ...) ---------- */
async function renderEx(cs,W,H,S,ctx){
 const th=ctx.th;let o=`<rect width="${W}" height="${H}" fill="#fff"/>`;const fs=13.3*S;
 const data={};
 for(const d of cs.getElementsByTagNameNS(NS_ALL,'data')){const id=d.getAttribute('id');const dim={cat:[],val:[],size:[]};
  for(const nd of d.children){const t=nd.getAttribute('type');const lvls=chs(nd,'lvl');const arr=lvls.map(l=>{const a=[];for(const p of chs(l,'pt'))a[+p.getAttribute('idx')]=nd.localName==='numDim'?+p.textContent:p.textContent;return a});
   if(!lvls.length){const f=ch(nd,'f');if(f){const v=await rangeVals(f.textContent,ctx);if(v)arr.push(v)}}
   if(t==='val'||t==='y'||t==='x'&&false)dim.val=arr[0]||[];else if(t==='size')dim.size=arr[0]||[];else dim.cat=arr;}
  data[id]=dim}
 const chart=d1(cs,'chart');const titleEl=chart&&ch(chart,'title');let top=8*S;
 const title=titleEl?[...titleEl.getElementsByTagNameNS(NS_ALL,'t')].map(t=>t.textContent).join('')||[...titleEl.getElementsByTagNameNS(NS_ALL,'v')].map(t=>t.textContent).join(''):'';
 if(title){o+=T(W/2,top+fs*.7,title,{size:fs*1.4});top+=fs*2}
 const sers=[...cs.getElementsByTagNameNS(NS_ALL,'series')];if(!sers.length)return o;
 const s0=sers[0];const lay=s0.getAttribute('layoutId');const dd=data[val(d1(s0,'dataId'),'0')]||Object.values(data)[0]||{cat:[],val:[]};
 const vals=dd.val.map(Number),cats=(dd.cat[0]||[]).map(x=>x??'');
 const box={L:8*S,R:W-8*S,T:top,B:H-8*S};const n=vals.length;
 const col=i=>autoColor(i,th);
 const sp=shapeProps(d1(s0,'spPr'),th);
 if(lay==='treemap'||lay==='sunburst'){
  /* ən üst səviyyəyə görə rəng, sadə dilimləmə (slice-and-dice) */
  const top=dd.cat[dd.cat.length-1]||cats;const groups=[...new Set(top)];const items=vals.map((v,i)=>({v:Math.max(0,v||0),i,g:groups.indexOf(top[i])}));
  const tot=items.reduce((a,b)=>a+b.v,0)||1;let x=box.L;const w=box.R-box.L,h=box.B-box.T;
  if(lay==='sunburst'){const cx=(box.L+box.R)/2,cy=(box.T+box.B)/2,r=Math.min(w,h)/2;let a=-Math.PI/2;
   for(const it of items){const sw=it.v/tot*2*Math.PI;const a2=a+sw;const P=(rr,aa)=>`${(cx+rr*Math.cos(aa)).toFixed(1)},${(cy+rr*Math.sin(aa)).toFixed(1)}`;
    o+=`<path d="M${P(r*.35,a)}L${P(r,a)}A${r},${r} 0 ${sw>Math.PI?1:0} 1 ${P(r,a2)}L${P(r*.35,a2)}A${r*.35},${r*.35} 0 ${sw>Math.PI?1:0} 0 ${P(r*.35,a)}Z" fill="${col(it.g)}" stroke="#fff"/>`;
    if(sw>.25){const m=a+sw/2;o+=T(cx+r*.68*Math.cos(m),cy+r*.68*Math.sin(m),String(cats[it.i]),{size:fs*.85,color:'#fff'})}a=a2}return o}
  for(const it of items){const ww=it.v/tot*w;o+=`<rect x="${x}" y="${box.T}" width="${ww}" height="${h}" fill="${col(it.g)}" stroke="#fff" stroke-width="2"/>`;
   if(ww>fs*2)o+=T(x+4*S,box.T+fs,clip(String(cats[it.i]),ww-6*S,fs*.85),{size:fs*.85,anchor:'start',color:'#fff'});x+=ww}
  return o;
 }
 if(lay==='funnel'){const mx=Math.max(...vals,1),bh=(box.B-box.T)/n;const cx=(box.L+box.R)/2,w=box.R-box.L-fs*6;
  vals.forEach((v,i)=>{const bw=v/mx*w;o+=`<rect x="${cx-bw/2}" y="${box.T+i*bh+bh*.1}" width="${bw}" height="${bh*.8}" fill="${sp.fill||col(0)}"/>`+T(cx,box.T+i*bh+bh/2,fmt(v),{size:fs,color:'#fff'})+T(box.L,box.T+i*bh+bh/2,String(cats[i]),{size:fs,anchor:'start'})});return o}
 let bars=[],cl=cats;
 if(lay==='waterfall'){const sub=new Set([...s0.getElementsByTagNameNS(NS_ALL,'idx')].map(e=>+(e.getAttribute('val')??e.textContent)));let run=0;
  vals.forEach((v,i)=>{if(sub.has(i)){bars.push({a:0,b:v,c:col(2)});run=v}else{bars.push({a:run,b:run+v,c:v>=0?col(0):col(1)});run+=v}})}
 else if(lay==='clusteredColumn'||lay==='paretoLine'){/* histogram: avtomatik intervallar */
  const xs=vals.filter(isFinite).sort((a,b)=>a-b);if(!xs.length)return o;const k=Math.max(1,Math.ceil(Math.sqrt(xs.length)));const mn=xs[0],mx=xs[xs.length-1],wd=(mx-mn)/k||1;
  const cnt=new Array(k).fill(0);for(const x of xs)cnt[Math.min(k-1,Math.floor((x-mn)/wd))]++;
  bars=cnt.map(c=>({a:0,b:c,c:sp.fill||col(0)}));cl=cnt.map((_,i)=>`[${fmt(+(mn+i*wd).toFixed(2))}, ${fmt(+(mn+(i+1)*wd).toFixed(2))}${i===k-1?']':')'}`)}
 else if(lay==='boxWhisker'){const groups={};vals.forEach((v,i)=>{(groups[cats[i]||'']=groups[cats[i]||'']||[]).push(v)});
  const keys=Object.keys(groups);const all=vals.filter(isFinite);const sc=nice(Math.min(...all),Math.max(...all),5,false);const bw=(box.R-box.L-40*S)/keys.length;
  const y=v=>box.B-fs*1.5-(v-sc.min)/(sc.max-sc.min)*(box.B-fs*1.5-box.T);
  for(const t of sc.ticks)o+=`<line x1="${box.L+40*S}" x2="${box.R}" y1="${y(t)}" y2="${y(t)}" stroke="#d9d9d9"/>`+T(box.L+36*S,y(t),fmt(t),{size:fs,anchor:'end'});
  keys.forEach((k,i)=>{const a=groups[k].slice().sort((p,q)=>p-q),q=p=>{const x=(a.length-1)*p,f=Math.floor(x);return a[f]+(a[Math.min(f+1,a.length-1)]-a[f])*(x-f)};
   const x=box.L+40*S+i*bw+bw*.25,w=bw*.5;o+=`<line x1="${x+w/2}" x2="${x+w/2}" y1="${y(a[0])}" y2="${y(a[a.length-1])}" stroke="#404040"/><rect x="${x}" y="${y(q(.75))}" width="${w}" height="${y(q(.25))-y(q(.75))}" fill="${col(i)}" stroke="#404040"/><line x1="${x}" x2="${x+w}" y1="${y(q(.5))}" y2="${y(q(.5))}" stroke="#404040"/>`+T(x+w/2,box.B-fs*.6,k,{size:fs})});
  return o}
 else bars=vals.map((v,i)=>({a:0,b:v,c:sp.fill||col(0)}));
 const lo=Math.min(0,...bars.map(b=>Math.min(b.a,b.b))),hi=Math.max(...bars.map(b=>Math.max(b.a,b.b)));const sc=nice(lo,hi,5,true);
 const L=box.L+Math.max(...sc.ticks.map(t=>tw(fmt(t),fs)))+8*S,B=box.B-fs*1.8,Tp=box.T;const band=(box.R-L)/bars.length;
 const y=v=>B-(v-sc.min)/(sc.max-sc.min)*(B-Tp);
 for(const t of sc.ticks)o+=`<line x1="${L}" x2="${box.R}" y1="${y(t)}" y2="${y(t)}" stroke="#d9d9d9"/>`+T(L-4*S,y(t),fmt(t),{size:fs,anchor:'end'});
 bars.forEach((b,i)=>{const x=L+i*band+band*.15;o+=`<rect x="${x}" y="${Math.min(y(b.a),y(b.b))}" width="${band*.7}" height="${Math.abs(y(b.a)-y(b.b))}" fill="${b.c}"/>`;
  o+=T(L+(i+.5)*band,B+fs*.9,clip(String(cl[i]??''),band,fs*.9),{size:fs*.9});
  if(lay==='waterfall')o+=T(L+(i+.5)*band,Math.min(y(b.a),y(b.b))-fs*.6,fmt(b.b-b.a),{size:fs*.85})});
 if(lay==='paretoLine'||[...cs.getElementsByTagNameNS(NS_ALL,'series')].some(s=>s.getAttribute('layoutId')==='paretoLine')){
  const tot=bars.reduce((a,b)=>a+b.b,0)||1;let c=0;const pts=bars.map((b,i)=>{c+=b.b;return[L+(i+.5)*band,B-(c/tot)*(B-Tp)]});
  o+=`<path d="M${pts.map(p=>p.join(',')).join('L')}" fill="none" stroke="${col(1)}" stroke-width="${2*S}"/>`}
 return o;
}

window.FAChart={render,readTheme,colorOf,shapeProps,autoColor,DEF_THEME,parseRef};
})();
