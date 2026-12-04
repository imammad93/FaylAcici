/* Word (docx/doc) — FA modulu (Agent A).
   Axın: docx → preprocess (docx-preview-un göstərə bilmədiyi obyektləri marker şəkillə əvəz et, simvolları çevir,
   abzaslara gizli əlfəcin qoy) → docx-preview → postprocess (markerləri qrafik/fiqur/mətn qutusu/SmartArt/OLE ilə əvəz et,
   EMF/WMF, sətir altı qeydlər, səhifə haşiyəsi, su nişanı) → redaktə (contenteditable) → document.xml yamağı → saxla.
   Qlobal köməkçilər: $, esc, C, lib, objUrl, busy, info, fail, openFile, cur, zoom, R, HOOKS, addTool, ext, size, LABEL */
(()=>{
const NS={
 w:'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
 r:'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
 a:'http://schemas.openxmlformats.org/drawingml/2006/main',
 pic:'http://schemas.openxmlformats.org/drawingml/2006/picture',
 wp:'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing',
 mc:'http://schemas.openxmlformats.org/markup-compatibility/2006',
 v:'urn:schemas-microsoft-com:vml',o:'urn:schemas-microsoft-com:office:office',
 rel:'http://schemas.openxmlformats.org/package/2006/relationships'
};
const PIC_URI='http://schemas.openxmlformats.org/drawingml/2006/picture';
const EMU_PX=1/9525;
const kids=(el,n)=>el?[...el.children].filter(c=>!n||c.localName===n):[];
const kid=(el,n)=>{if(!el)return null;for(const c of el.children)if(c.localName===n)return c;return null};
const desc=(el,n)=>el?el.getElementsByTagNameNS('*',n):[];
const d1=(el,n)=>el?el.getElementsByTagNameNS('*',n)[0]||null:null;
const wattr=(el,n)=>el?(el.getAttributeNS(NS.w,n)??el.getAttribute('w:'+n)):null;
const ancestor=(el,names)=>{for(let p=el.parentElement;p;p=p.parentElement)if(names.includes(p.localName))return p;return null};
const parseX=s=>new DOMParser().parseFromString(s,'application/xml');
const serX=d=>new XMLSerializer().serializeToString(d);
const dirOf=p=>p.includes('/')?p.slice(0,p.lastIndexOf('/')+1):'';
function resolve(base,t){if(t.startsWith('/'))return t.slice(1);const parts=(dirOf(base)+t).split('/'),o=[];for(const x of parts){if(x==='..')o.pop();else if(x!=='.')o.push(x)}return o.join('/')}
const relsPath=p=>dirOf(p)+'_rels/'+p.split('/').pop()+'.rels';
async function readRels(zip,part){
 const f=zip.file(relsPath(part));const m={};if(!f)return m;
 const x=parseX(await f.async('string'));
 for(const r of x.getElementsByTagName('Relationship'))m[r.getAttribute('Id')]={type:r.getAttribute('Type')||'',target:r.getAttribute('Target')||'',ext:r.getAttribute('TargetMode')==='External',path:r.getAttribute('TargetMode')==='External'?null:resolve(part,r.getAttribute('Target')||'')};
 return m;
}

/* ---------- CSS ---------- */
const st=document.createElement('style');
st.textContent=`
.dwrap{margin:0 auto;width:max-content;max-width:none}
.dwrap.fa-paged section.docx>article:last-of-type>:last-child{margin-bottom:0!important}
.dwrap .docx-wrapper{background:transparent!important;padding:0!important;display:flex;flex-direction:column;align-items:center}
.dwrap .docx-wrapper>section.docx{margin:0 0 14px!important;box-shadow:0 8px 30px -10px #000a!important;color:#000;position:relative}
.fa-obj{display:inline-block;position:relative;vertical-align:bottom;overflow:visible}
.fa-shape{position:absolute;overflow:visible}
.fa-shape>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.fa-shape>.fa-tx{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;line-height:1.15}
.fa-tx p{margin:0}
.fa-ole{cursor:pointer;outline:1px dashed #8f7aa8;outline-offset:1px}
.fa-ole:after{content:'Aç ↗';position:absolute;right:2px;bottom:2px;font:600 10px Roboto,sans-serif;background:#ff8fa3;color:#2a0d16;padding:1px 5px;border-radius:6px}
.fa-ole img{width:100%;height:100%;object-fit:contain}
.fa-chartph{display:flex;align-items:center;justify-content:center;border:1px solid #ccc;background:#fafafa;color:#555;font:13px Roboto,sans-serif;text-align:center;width:100%;height:100%}
.fa-wm{position:absolute;left:50%;top:50%;white-space:nowrap;pointer-events:none;z-index:0;font-family:Calibri,Carlito,sans-serif;opacity:.35;user-select:none}
.fa-pgb{position:absolute;pointer-events:none;z-index:2}
.fa-fn{margin-top:8pt;font-size:9pt;line-height:1.2}
.fa-fn hr{width:33%;margin:0 0 4pt;border:0;border-top:.75pt solid #000}
.fa-fn p{margin:0 0 2pt}
.dwrap.fa-edit section.docx>article{outline:2px dashed #ff8fa3;outline-offset:4px}
.dwrap.fa-edit [contenteditable=true]:focus{outline:none}
#faEdBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));z-index:7;display:flex;gap:4px;background:var(--bg2);padding:6px;border-radius:16px;box-shadow:0 10px 30px #000a;max-width:calc(100vw - 16px);overflow-x:auto}
#faEdBar button{min-width:44px;height:44px;border-radius:12px;font-weight:700;padding:0 10px;flex:none}
#faEdBar button:active{background:var(--bg3)}
#faEdBar .sv{background:var(--acc);color:#2a0d16}
#faEdBar .sep{width:1px;background:#ffffff22;margin:6px 2px}`;
document.head.appendChild(st);

/* ---------- simvol cədvəlləri (Symbol / Wingdings → Unicode) ---------- */
const SYMF={};
'αβχδεφγηιϕκλμνοπθρστυϖωξψζ'.split('').forEach((c,i)=>SYMF['abcdefghijklmnopqrstuvwxyz'.charCodeAt(i)]=c);
'ΑΒΧΔΕΦΓΗΙϑΚΛΜΝΟΠΘΡΣΤΥςΩΞΨΖ'.split('').forEach((c,i)=>SYMF['ABCDEFGHIJKLMNOPQRSTUVWXYZ'.charCodeAt(i)]=c);
Object.assign(SYMF,{0x22:'∀',0x24:'∃',0x27:'∋',0x2A:'∗',0x2D:'−',0x40:'≅',0x5C:'∴',0x5E:'⊥',0x60:'‾',0x7E:'∼',0xA1:'ϒ',0xA2:'′',0xA3:'≤',0xA4:'⁄',0xA5:'∞',0xA6:'ƒ',0xA7:'♣',0xA8:'♦',0xA9:'♥',0xAA:'♠',0xAB:'↔',0xAC:'←',0xAD:'↑',0xAE:'→',0xAF:'↓',0xB0:'°',0xB1:'±',0xB2:'″',0xB3:'≥',0xB4:'×',0xB5:'∝',0xB6:'∂',0xB7:'•',0xB8:'÷',0xB9:'≠',0xBA:'≡',0xBB:'≈',0xBC:'…',0xC0:'ℵ',0xC4:'⊗',0xC5:'⊕',0xC6:'∅',0xC7:'∩',0xC8:'∪',0xC9:'⊃',0xCA:'⊇',0xCB:'⊄',0xCC:'⊂',0xCD:'⊆',0xCE:'∈',0xCF:'∉',0xD0:'∠',0xD1:'∇',0xD2:'®',0xD3:'©',0xD4:'™',0xD5:'∏',0xD6:'√',0xD7:'⋅',0xD8:'¬',0xD9:'∧',0xDA:'∨',0xDB:'⇔',0xDC:'⇐',0xDD:'⇑',0xDE:'⇒',0xDF:'⇓',0xE0:'◊',0xE5:'∑',0xF2:'∫'});
const WING={0x21:'✏',0x22:'✂',0x23:'✁',0x28:'☎',0x29:'✆',0x2A:'✉',0x36:'⌛',0x37:'⌨',0x3E:'✇',0x3F:'✍',0x40:'✌',0x41:'✌',0x43:'👍',0x44:'👎',0x45:'☜',0x46:'☞',0x47:'☝',0x48:'☟',0x4A:'☺',0x4B:'😐',0x4C:'☹',0x4E:'☠',0x51:'✈',0x52:'☼',0x54:'❄',0x56:'✞',0x58:'✠',0x59:'✡',0x5A:'☪',0x5B:'☯',0x6C:'●',0x6D:'❍',0x6E:'■',0x6F:'□',0x70:'◻',0x71:'❑',0x72:'❒',0x73:'⬧',0x74:'⧫',0x75:'◆',0x76:'❖',0x77:'⬥',0x78:'⌧',0x7B:'❀',0x7C:'❁',0x7D:'❝',0x7E:'❞',0x9F:'•',0xA1:'○',0xA2:'⭕',0xA4:'◉',0xA7:'▪',0xA8:'◻',0xAA:'✦',0xAB:'★',0xAC:'✶',0xAE:'✹',0xB1:'⌖',0xD5:'⌫',0xD6:'⌦',0xD8:'➢',0xDF:'⇦',0xE0:'⇨',0xE1:'⇧',0xE2:'⇩',0xE8:'➔',0xEF:'⇦',0xF0:'⇨',0xF1:'⇧',0xF2:'⇩',0xFB:'✗',0xFC:'✓',0xFD:'☒',0xFE:'☑'};
function mapSym(font,s){
 const f=(font||'').toLowerCase();const T=f.includes('wingding')||f.includes('webding')?WING:f.includes('symbol')?SYMF:null;
 if(!T)return s;
 return s.replace(/[\s\S]/g,ch=>{let c=ch.charCodeAt(0);if(c>=0xF000&&c<=0xF0FF)c-=0xF000;return T[c]||(c>=0x20&&c<0x7F&&T===SYMF?String.fromCharCode(c):c<0x20?ch:'•')});
}
const SYMCSS={'':'•','':'▪','':'❖','':'➢','':'✓','':'■','':'❑','':'□','':'➔','':'➔','':'●','':'○','':'-','':'✗','':'☑'};
function fixSymbols(styles){
 for(const s of styles){const t=s.textContent;if(!/[-]|Symbol|Wingdings/.test(t))continue;
  s.textContent=t.replace(/[-]/g,c=>SYMCSS[c]||'•').replace(/font-family:\s*"?(Symbol|Wingdings[^;"]*)"?;/g,'')}
}
window.fixSymbols=fixSymbols;

/* ---------- tema rəngləri ---------- */
const DEF_THEME={dk1:'000000',lt1:'FFFFFF',dk2:'44546A',lt2:'E7E6E6',accent1:'4472C4',accent2:'ED7D31',accent3:'A5A5A5',accent4:'FFC000',accent5:'5B9BD5',accent6:'70AD47',hlink:'0563C1',folHlink:'954F72'};
async function readTheme(zip,path){
 const t={...DEF_THEME};const f=zip.file(path||'word/theme/theme1.xml');if(!f)return t;
 try{const x=parseX(await f.async('string'));const cs=d1(x,'clrScheme');
  for(const c of kids(cs)){const s=d1(c,'srgbClr'),y=d1(c,'sysClr');const v=s?s.getAttribute('val'):y?(y.getAttribute('lastClr')||(y.getAttribute('val')==='window'?'FFFFFF':'000000')):null;if(v)t[c.localName]=v}
 }catch(e){}
 return t;
}
const SCHEME_ALIAS={tx1:'dk1',bg1:'lt1',tx2:'dk2',bg2:'lt2',phClr:'accent1'};
const PRST_CLR={black:'000000',white:'FFFFFF',red:'FF0000',green:'008000',blue:'0000FF',yellow:'FFFF00',gray:'808080',grey:'808080',orange:'FFA500',lightGray:'D3D3D3',darkGray:'A9A9A9',navy:'000080',darkBlue:'00008B',darkRed:'8B0000',darkGreen:'006400',cyan:'00FFFF',magenta:'FF00FF'};
function hexToRgb(h){return[0,2,4].map(i=>parseInt(h.substr(i,2),16))}
function rgbToHsl([r,g,b]){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0;const l=(mx+mn)/2;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6}return[h,s,l]}
function hslToRgb([h,s,l]){if(!s){const v=Math.round(l*255);return[v,v,v]}const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;const f=t=>{t<0&&(t+=1);t>1&&(t-=1);return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p};return[f(h+1/3),f(h),f(h-1/3)].map(v=>Math.round(v*255))}
/* a:srgbClr / a:schemeClr / a:prstClr / a:sysClr + modifikatorlar → {c:'#rrggbb', a:alpha} */
function dmlColor(el,theme,phClr){
 if(!el)return null;
 let hex=null;const n=el.localName;
 if(n==='srgbClr')hex=el.getAttribute('val');
 else if(n==='schemeClr'){const v=el.getAttribute('val');hex=v==='phClr'&&phClr?phClr:theme[SCHEME_ALIAS[v]||v]||theme[v]}
 else if(n==='prstClr')hex=PRST_CLR[el.getAttribute('val')]||'000000';
 else if(n==='sysClr')hex=el.getAttribute('lastClr')||'000000';
 else if(n==='scrgbClr')hex=['r','g','b'].map(k=>Math.round(+el.getAttribute(k)/100000*255).toString(16).padStart(2,'0')).join('');
 else return null;
 if(!hex)return null;
 let rgb=hexToRgb(hex),alpha=1;
 for(const m of el.children){const v=+m.getAttribute('val')/100000;
  switch(m.localName){
   case'lumMod':{const h=rgbToHsl(rgb);h[2]*=v;rgb=hslToRgb(h);break}
   case'lumOff':{const h=rgbToHsl(rgb);h[2]=Math.min(1,h[2]+v);rgb=hslToRgb(h);break}
   case'tint':rgb=rgb.map(c=>Math.round(c+(255-c)*(1-v)));break;
   case'shade':rgb=rgb.map(c=>Math.round(c*v));break;
   case'alpha':alpha=v;break;
  }}
 return{c:'#'+rgb.map(x=>Math.max(0,Math.min(255,x)).toString(16).padStart(2,'0')).join(''),a:alpha};
}
const firstColor=(el,theme,ph)=>{if(!el)return null;for(const c of el.children){const r=dmlColor(c,theme,ph);if(r)return r}return null};

/* ---------- preset həndəsə → SVG ---------- */
function geomPath(prst,w,h,av){
 const m=Math.min(w,h),adj=(k,d)=>av&&av[k]!=null?av[k]/100000:d;
 const P=pts=>'M'+pts.map(p=>p.join(',')).join('L')+'Z';
 switch(prst){
  case'ellipse':case'flowChartConnector':case'cloud':return`M0,${h/2}A${w/2},${h/2} 0 1 0 ${w},${h/2}A${w/2},${h/2} 0 1 0 0,${h/2}Z`;
  case'roundRect':case'flowChartAlternateProcess':case'plaque':{const r=m*adj('adj',.16667);return`M${r},0H${w-r}Q${w},0 ${w},${r}V${h-r}Q${w},${h} ${w-r},${h}H${r}Q0,${h} 0,${h-r}V${r}Q0,0 ${r},0Z`}
  case'flowChartTerminator':{const r=h/2;return`M${r},0H${w-r}A${r},${r} 0 0 1 ${w-r},${h}H${r}A${r},${r} 0 0 1 ${r},0Z`}
  case'triangle':case'flowChartExtract':return P([[w*adj('adj',.5),0],[w,h],[0,h]]);
  case'rtTriangle':return P([[0,0],[w,h],[0,h]]);
  case'diamond':case'flowChartDecision':return P([[w/2,0],[w,h/2],[w/2,h],[0,h/2]]);
  case'parallelogram':case'flowChartInputOutput':{const o=m*adj('adj',.25);return P([[o,0],[w,0],[w-o,h],[0,h]])}
  case'trapezoid':{const o=m*adj('adj',.25);return P([[o,0],[w-o,0],[w,h],[0,h]])}
  case'pentagon':return P([[w/2,0],[w,h*.38],[w*.81,h],[w*.19,h],[0,h*.38]]);
  case'hexagon':{const o=m*adj('adj',.25);return P([[o,0],[w-o,0],[w,h/2],[w-o,h],[o,h],[0,h/2]])}
  case'octagon':{const o=m*adj('adj',.29289);return P([[o,0],[w-o,0],[w,o],[w,h-o],[w-o,h],[o,h],[0,h-o],[0,o]])}
  case'homePlate':{const o=m*adj('adj',.5);return P([[0,0],[w-o,0],[w,h/2],[w-o,h],[0,h]])}
  case'chevron':{const o=m*adj('adj',.5);return P([[0,0],[w-o,0],[w,h/2],[w-o,h],[0,h],[o,h/2]])}
  case'rightArrow':{const t=h*adj('adj1',.5)/2,o=m*adj('adj2',.5);return P([[0,h/2-t],[w-o,h/2-t],[w-o,0],[w,h/2],[w-o,h],[w-o,h/2+t],[0,h/2+t]])}
  case'leftArrow':{const t=h*adj('adj1',.5)/2,o=m*adj('adj2',.5);return P([[w,h/2-t],[o,h/2-t],[o,0],[0,h/2],[o,h],[o,h/2+t],[w,h/2+t]])}
  case'upArrow':{const t=w*adj('adj1',.5)/2,o=m*adj('adj2',.5);return P([[w/2-t,h],[w/2-t,o],[0,o],[w/2,0],[w,o],[w/2+t,o],[w/2+t,h]])}
  case'downArrow':{const t=w*adj('adj1',.5)/2,o=m*adj('adj2',.5);return P([[w/2-t,0],[w/2-t,h-o],[0,h-o],[w/2,h],[w,h-o],[w/2+t,h-o],[w/2+t,0]])}
  case'leftRightArrow':{const t=h*adj('adj1',.5)/2,o=m*adj('adj2',.5);return P([[0,h/2],[o,0],[o,h/2-t],[w-o,h/2-t],[w-o,0],[w,h/2],[w-o,h],[w-o,h/2+t],[o,h/2+t],[o,h]])}
  case'star5':{const pts=[];for(let i=0;i<10;i++){const r=i%2?.38:.5,a=-Math.PI/2+i*Math.PI/5;pts.push([w/2+Math.cos(a)*w*r,h/2+Math.sin(a)*h*r])}return P(pts)}
  case'line':case'straightConnector1':case'bentConnector3':case'curvedConnector3':return`M0,0L${w},${h}`;
  case'flowChartDocument':return`M0,0H${w}V${h*.83}C${w*.66},${h*.66} ${w*.33},${h*1.05} 0,${h*.88}Z`;
  case'can':case'flowChartMagneticDisk':{const r=h*.1;return`M0,${r}A${w/2},${r} 0 0 1 ${w},${r}V${h-r}A${w/2},${r} 0 0 1 0,${h-r}Z M0,${r}A${w/2},${r} 0 0 0 ${w},${r}`}
  case'wedgeRectCallout':case'wedgeRoundRectCallout':return P([[0,0],[w,0],[w,h*.8],[w*.42,h*.8],[w*.2,h*1.1],[w*.25,h*.8],[0,h*.8]]);
  case'wedgeEllipseCallout':return`M0,${h*.4}A${w/2},${h*.4} 0 1 0 ${w},${h*.4}A${w/2},${h*.4} 0 1 0 0,${h*.4}Z M${w*.25},${h*.7}L${w*.15},${h}L${w*.4},${h*.78}`;
  default:return`M0,0H${w}V${h}H0Z`;
 }
}
function custPath(cg,w,h){
 let d='';
 for(const p of desc(cg,'path')){
  const pw=+p.getAttribute('w')||w,ph=+p.getAttribute('h')||h,sx=w/pw,sy=h/ph;
  const pt=e=>{const q=d1(e,'pt');return q?`${+q.getAttribute('x')*sx},${+q.getAttribute('y')*sy}`:'0,0'};
  for(const c of p.children){
   if(c.localName==='moveTo')d+='M'+pt(c);
   else if(c.localName==='lnTo')d+='L'+pt(c);
   else if(c.localName==='cubicBezTo')d+='C'+[...desc(c,'pt')].map(q=>`${+q.getAttribute('x')*sx},${+q.getAttribute('y')*sy}`).join(' ');
   else if(c.localName==='quadBezTo')d+='Q'+[...desc(c,'pt')].map(q=>`${+q.getAttribute('x')*sx},${+q.getAttribute('y')*sy}`).join(' ');
   else if(c.localName==='close')d+='Z';
  }
 }
 return d||`M0,0H${w}V${h}H0Z`;
}

/* ---------- mətn: WordprocessingML (mətn qutusu) və DrawingML (SmartArt) ---------- */
const HL={yellow:'#ffff00',green:'#00ff00',cyan:'#00ffff',magenta:'#ff00ff',blue:'#0000ff',red:'#ff0000',darkBlue:'#000080',darkCyan:'#008080',darkGreen:'#008000',darkMagenta:'#800080',darkRed:'#800000',darkYellow:'#808000',darkGray:'#808080',lightGray:'#c0c0c0',black:'#000'};
function wRunsHtml(p,theme){
 let h='';
 for(const r of desc(p,'r')){
  if(ancestor(r,['txbxContent'])!==ancestor(p,['txbxContent']))continue;
  const rp=kid(r,'rPr');let s='';
  if(rp){
   const on=n=>{const e=kid(rp,n);return e&&wattr(e,'val')!=='0'&&wattr(e,'val')!=='false'};
   if(on('b'))s+='font-weight:700;';if(on('i'))s+='font-style:italic;';
   const u=kid(rp,'u');if(u&&wattr(u,'val')!=='none')s+='text-decoration:underline;';if(on('strike'))s+='text-decoration:line-through;';
   const c=kid(rp,'color');if(c&&wattr(c,'val')&&wattr(c,'val')!=='auto')s+=`color:#${wattr(c,'val')};`;
   else if(c&&wattr(c,'themeColor')){const t=theme[SCHEME_ALIAS[wattr(c,'themeColor').replace('text1','tx1').replace('background1','bg1')]||wattr(c,'themeColor')];if(t)s+=`color:#${t};`}
   const sz=kid(rp,'sz');if(sz)s+=`font-size:${+wattr(sz,'val')/2}pt;`;
   const f=kid(rp,'rFonts');if(f&&wattr(f,'ascii'))s+=`font-family:'${wattr(f,'ascii').replace(/'/g,'')}',sans-serif;`;
   const hl=kid(rp,'highlight');if(hl&&HL[wattr(hl,'val')])s+=`background:${HL[wattr(hl,'val')]};`;
   const va=kid(rp,'vertAlign');if(va)s+=`vertical-align:${wattr(va,'val')==='superscript'?'super':'sub'};font-size:smaller;`;
  }
  let t='';
  for(const c of r.children){if(c.localName==='t')t+=esc(c.textContent);else if(c.localName==='tab')t+='&emsp;';else if(c.localName==='br')t+='<br>';else if(c.localName==='sym')t+=esc(mapSym(wattr(c,'font'),String.fromCharCode(parseInt(wattr(c,'char'),16))))}
  if(t)h+=s?`<span style="${s}">${t}</span>`:t;
 }
 return h;
}
function wParasHtml(txc,theme){
 let h='';
 for(const p of desc(txc,'p')){
  if(ancestor(p,['txbxContent'])!==txc)continue;
  const pp=kid(p,'pPr'),jc=pp&&kid(pp,'jc');let s='';
  if(jc){const v=wattr(jc,'val');s+=`text-align:${v==='center'?'center':v==='right'||v==='end'?'right':v==='both'?'justify':'left'};`}
  h+=`<p style="${s}">${wRunsHtml(p,theme)||'&nbsp;'}</p>`;
 }
 return h;
}
function aParasHtml(txBody,theme,scale,fontRefColor){
 let h='';
 for(const p of kids(txBody,'p')){
  const pp=kid(p,'pPr'),al=pp&&pp.getAttribute('algn');
  let s=`text-align:${al==='ctr'?'center':al==='r'?'right':al==='just'?'justify':'left'};`;
  let inner='';
  for(const r of p.children){
   if(r.localName==='br'){inner+='<br>';continue}
   if(r.localName!=='r'&&r.localName!=='fld')continue;
   const rp=kid(r,'rPr'),t=kid(r,'t');if(!t)continue;
   let rs='';const sz=rp&&rp.getAttribute('sz');rs+=`font-size:${(sz?+sz/100:14)*scale}pt;`;
   if(rp&&rp.getAttribute('b')==='1')rs+='font-weight:700;';if(rp&&rp.getAttribute('i')==='1')rs+='font-style:italic;';
   if(rp&&rp.getAttribute('u')&&rp.getAttribute('u')!=='none')rs+='text-decoration:underline;';
   const col=rp&&firstColor(kid(rp,'solidFill'),theme);if(col)rs+=`color:${col.c};`;else if(fontRefColor)rs+=`color:${fontRefColor};`;
   const lat=rp&&kid(rp,'latin');if(lat&&lat.getAttribute('typeface')&&!lat.getAttribute('typeface').startsWith('+'))rs+=`font-family:'${lat.getAttribute('typeface').replace(/'/g,'')}',sans-serif;`;
   inner+=`<span style="${rs}">${esc(t.textContent)}</span>`;
  }
  const end=kid(p,'endParaRPr');const esz=end&&end.getAttribute('sz');
  h+=`<p style="${s}">${inner||`<span style="font-size:${(esz?+esz/100:10)*scale}pt">&nbsp;</span>`}</p>`;
 }
 return h;
}

/* ---------- fiqur (wps:wsp / dsp:sp / p:sp-ə bənzər) ---------- */
async function imgUrl(zip,path){
 const f=zip.file(path);if(!f)return null;
 const u=await f.async('uint8array');const e=ext(path);
 if((e==='emf'||e==='wmf')&&window.FAMeta)return await FAMeta.toUrl(u,e);
 const mt={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',bmp:'image/bmp',webp:'image/webp'}[e]||'';
 return objUrl(new Blob([u],{type:mt}));
}
async function shapeEl(sp,box,cx){ /* box: {x,y,w,h} px; cx: {theme,zip,rels,scale} */
 const d=document.createElement('div');d.className='fa-shape';
 d.style.cssText=`left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px`;
 const spPr=kid(sp,'spPr'),style=kid(sp,'style');
 const xf=spPr&&kid(spPr,'xfrm');const rot=xf&&+xf.getAttribute('rot');
 let tr='';if(rot)tr+=`rotate(${rot/60000}deg) `;if(xf&&xf.getAttribute('flipH')==='1')tr+='scaleX(-1) ';if(xf&&xf.getAttribute('flipV')==='1')tr+='scaleY(-1)';
 if(tr)d.style.transform=tr;
 const pg=spPr&&kid(spPr,'prstGeom'),cg=spPr&&kid(spPr,'custGeom');
 const prst=pg?pg.getAttribute('prst'):cg?null:'rect';
 const av={};if(pg)for(const g of desc(pg,'gd')){const m=/val\s+(-?\d+)/.exec(g.getAttribute('fmla')||'');if(m)av[g.getAttribute('name')]=+m[1]}
 const w=Math.max(box.w,.5),h=Math.max(box.h,.5);
 const path=cg?custPath(cg,w,h):geomPath(prst,w,h,av);
 /* dolğu */
 let fill='none',fo=1;
 const sf=spPr&&kid(spPr,'solidFill'),gf=spPr&&kid(spPr,'gradFill'),nf=spPr&&kid(spPr,'noFill'),bf=spPr&&kid(spPr,'blipFill');
 let defs='';
 const refClr=n=>{const r=style&&kid(style,n);return r&&+r.getAttribute('idx')!==0?firstColor(r,cx.theme):null};
 if(sf){const c=firstColor(sf,cx.theme);if(c){fill=c.c;fo=c.a}}
 else if(gf){const gs=[...desc(gf,'gs')];if(gs.length){const id='g'+Math.random().toString(36).slice(2);const lin=d1(gf,'lin');const ang=lin?+lin.getAttribute('ang')/60000:90;
  const rad=ang*Math.PI/180;defs=`<linearGradient id="${id}" x1="${50-Math.cos(rad)*50}%" y1="${50-Math.sin(rad)*50}%" x2="${50+Math.cos(rad)*50}%" y2="${50+Math.sin(rad)*50}%">${gs.map(g=>{const c=firstColor(g,cx.theme)||{c:'#fff',a:1};return`<stop offset="${+g.getAttribute('pos')/1000}%" stop-color="${c.c}" stop-opacity="${c.a}"/>`}).join('')}</linearGradient>`;fill=`url(#${id})`}}
 else if(!nf&&!bf&&!(prst&&/line|Connector/.test(prst))){const c=refClr('fillRef');if(c){fill=c.c;fo=c.a}}
 /* xətt */
 let stroke='none',sw=0,dash='';
 const ln=spPr&&kid(spPr,'ln');
 if(ln&&kid(ln,'noFill')){}
 else{const c=ln&&firstColor(kid(ln,'solidFill'),cx.theme)||refClr('lnRef');
  if(c){stroke=c.c;sw=ln&&ln.getAttribute('w')?Math.max(.5,+ln.getAttribute('w')*EMU_PX*cx.scale):1;
   const pd=ln&&kid(ln,'prstDash');if(pd&&pd.getAttribute('val')!=='solid')dash=`stroke-dasharray="${sw*3},${sw*2}"`}}
 let marker='';
 if(ln&&kid(ln,'tailEnd')&&kid(ln,'tailEnd').getAttribute('type')&&kid(ln,'tailEnd').getAttribute('type')!=='none'){const id='m'+Math.random().toString(36).slice(2);defs+=`<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10Z" fill="${stroke}"/></marker>`;marker=`marker-end="url(#${id})"`}
 let img='';
 if(bf){const b=d1(bf,'blip'),rid=b&&(b.getAttributeNS(NS.r,'embed')||b.getAttribute('r:embed'));const rel=rid&&cx.rels[rid];if(rel&&rel.path){const u=await imgUrl(cx.zip,rel.path);if(u)img=`<image href="${u}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/>`}}
 const effect=spPr&&d1(spPr,'outerShdw')?`filter:drop-shadow(2px 2px 2px #0006);`:'';
 d.innerHTML=`<svg viewBox="0 0 ${w} ${h}" style="${effect}"><defs>${defs}</defs>${img}<path d="${path}" fill="${img&&fill==='none'?'none':fill}" fill-opacity="${fo}" stroke="${stroke}" stroke-width="${sw}" ${dash} ${marker}/></svg>`;
 /* mətn */
 const bodyPr=kid(sp,'bodyPr')||d1(sp,'bodyPr');
 const ins=k=>{const v=bodyPr&&bodyPr.getAttribute(k);return(v!=null?+v:(k[0]==='l'||k[0]==='r'?91440:45720))*EMU_PX*cx.scale};
 let html='';
 const txbx=d1(sp,'txbxContent');const txBody=kid(sp,'txBody');
 const fr=style&&kid(style,'fontRef');const frc=fr&&firstColor(fr,cx.theme);
 if(txbx)html=wParasHtml(txbx,cx.theme);else if(txBody)html=aParasHtml(txBody,cx.theme,cx.scale,frc&&frc.c);
 if(html){
  const tx=document.createElement('div');tx.className='fa-tx';
  const anc=bodyPr&&bodyPr.getAttribute('anchor');
  tx.style.cssText=`padding:${ins('tIns')}px ${ins('rIns')}px ${ins('bIns')}px ${ins('lIns')}px;justify-content:${anc==='ctr'?'center':anc==='b'?'flex-end':'flex-start'};${frc&&!txbx?`color:${frc.c};`:''}`;
  const txf=kid(sp,'txXfrm');
  if(txf&&cx.txOrigin){const o=kid(txf,'off'),e=kid(txf,'ext');if(o&&e){tx.style.inset='auto';tx.style.left=(+o.getAttribute('x')*EMU_PX*cx.scale-box.x+cx.txOrigin.x)+'px';tx.style.top=(+o.getAttribute('y')*EMU_PX*cx.scale-box.y+cx.txOrigin.y)+'px';tx.style.width=(+e.getAttribute('cx')*EMU_PX*cx.scale)+'px';tx.style.height=(+e.getAttribute('cy')*EMU_PX*cx.scale)+'px'}}
  if(bodyPr&&bodyPr.getAttribute('vert')&&bodyPr.getAttribute('vert')!=='horz')tx.style.writingMode='vertical-rl';
  tx.innerHTML=html;if(tr)tx.style.transform=rot&&xf&&xf.getAttribute('flipH')!=='1'?'':'';
  d.appendChild(tx);
 }
 return d;
}
async function picEl(pic,box,cx){
 const b=d1(pic,'blip'),rid=b&&(b.getAttributeNS(NS.r,'embed')||b.getAttribute('r:embed'));const rel=rid&&cx.rels[rid];
 const d=document.createElement('div');d.className='fa-shape';d.style.cssText=`left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px`;
 if(rel&&rel.path){const u=await imgUrl(cx.zip,rel.path);if(u)d.innerHTML=`<img src="${u}" style="width:100%;height:100%;object-fit:fill" alt="">`}
 return d;
}
const xfrmBox=(xf,s)=>{const o=kid(xf,'off'),e=kid(xf,'ext');return{x:o?+o.getAttribute('x'):0,y:o?+o.getAttribute('y'):0,cx:e?+e.getAttribute('cx'):0,cy:e?+e.getAttribute('cy'):0}};
async function groupInto(host,grp,map,cx){ /* map(x,y,cx,cy) EMU → px box */
 const gp=kid(grp,'grpSpPr');const xf=gp&&kid(gp,'xfrm');
 let inner=map;
 if(xf){const b=xfrmBox(xf),co=kid(xf,'chOff'),ce=kid(xf,'chExt');
  const chx=co?+co.getAttribute('x'):0,chy=co?+co.getAttribute('y'):0,cw=ce?+ce.getAttribute('cx')||1:b.cx||1,chh=ce?+ce.getAttribute('cy')||1:b.cy||1;
  const outer=map;inner=(x,y,w,h)=>outer(b.x+(x-chx)*b.cx/cw,b.y+(y-chy)*b.cy/chh,w*b.cx/cw,h*b.cy/chh);}
 for(const c of grp.children){
  const n=c.localName;
  if(n==='wsp'||n==='sp'||n==='cxnSp'){const x=d1(kid(c,'spPr'),'xfrm');const b=x?xfrmBox(x):{x:0,y:0,cx:0,cy:0};host.appendChild(await shapeEl(c,inner(b.x,b.y,b.cx,b.cy),cx))}
  else if(n==='pic'){const x=d1(kid(c,'spPr'),'xfrm');const b=x?xfrmBox(x):{x:0,y:0,cx:0,cy:0};host.appendChild(await picEl(c,inner(b.x,b.y,b.cx,b.cy),cx))}
  else if(n==='grpSp')await groupInto(host,c,inner,cx);
 }
}

/* ---------- preprocess ---------- */
const MARK_SVG=i=>`<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1" data-fa="${i}"/>`;
function picXml(rid,cx,cy){
 return`<pic:pic xmlns:pic="${NS.pic}" xmlns:a="${NS.a}" xmlns:r="${NS.r}"><pic:nvPicPr><pic:cNvPr id="0" name="fa"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>`;
}
function inlineXml(rid,cx,cy){
 return`<w:drawing xmlns:w="${NS.w}" xmlns:wp="${NS.wp}" xmlns:a="${NS.a}"><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${90000+Math.floor(Math.random()*9999)}" name="fa"/><a:graphic><a:graphicData uri="${PIC_URI}">${picXml(rid,cx,cy)}</a:graphicData></a:graphic></wp:inline></w:drawing>`;
}
const frag=(doc,xml)=>doc.importNode(parseX(xml).documentElement,true);
/* sənədin "əsas" abzasları: mətn qutusu/AlternateContent içindəkilər xaric */
function bodyParas(x){
 const body=d1(x,'body');if(!body)return[];
 return[...body.getElementsByTagNameNS(NS.w,'p')].filter(p=>!ancestor(p,['txbxContent','AlternateContent','Fallback','pict','object']));
}
const vmlSize=sh=>{const s=(sh&&sh.getAttribute('style'))||'';const g=k=>{const m=new RegExp(k+'\\s*:\\s*([\\d.]+)(pt|px|in|cm|mm)?').exec(s);if(!m)return 0;const v=+m[1],u=m[2]||'px';return v*({pt:12700,px:9525,in:914400,cm:360000,mm:36000}[u])};return{cx:Math.round(g('width'))||914400,cy:Math.round(g('height'))||685800}};
async function preprocess(zip){
 const markers=[];const notes={fn:{},order:[]};let pgBorders=null,paraCount=0;
 const parts=Object.keys(zip.files).filter(n=>/^word\/(document|header\d*|footer\d*)\.xml$/.test(n));
 const ct=parseX(await zip.file('[Content_Types].xml').async('string'));
 if(![...ct.documentElement.children].some(e=>e.getAttribute('Extension')==='svg')){const e=ct.createElementNS(ct.documentElement.namespaceURI,'Default');e.setAttribute('Extension','svg');e.setAttribute('ContentType','image/svg+xml');ct.documentElement.appendChild(e)}
 zip.file('[Content_Types].xml',serX(ct));
 for(const part of parts){
  const x=parseX(await zip.file(part).async('string'));
  if(d1(x,'parsererror'))continue;
  const rp=relsPath(part);let rx=zip.file(rp)?parseX(await zip.file(rp).async('string')):parseX(`<Relationships xmlns="${NS.rel}"/>`);
  const addMarker=(info,cx,cy)=>{
   const i=markers.length;const rid='rIdFA'+i;
   zip.file(`word/media/_fa_${i}.svg`,MARK_SVG(i));
   const r=rx.createElementNS(NS.rel,'Relationship');r.setAttribute('Id',rid);r.setAttribute('Type',NS.r+'/image');r.setAttribute('Target',(part.split('/').length>2?'../':'')+`media/_fa_${i}.svg`);rx.documentElement.appendChild(r);
   markers.push({...info,part,cx,cy});return rid;
  };
  /* 1) AlternateContent: Choice-da DrawingML varsa onu saxla (fallback VML əvəzinə) */
  for(const ac of [...x.getElementsByTagNameNS(NS.mc,'AlternateContent')]){
   const ch=kid(ac,'Choice');if(ch&&d1(ch,'drawing')){const p=ac.parentNode;for(const c of [...ch.children])p.insertBefore(c,ac);p.removeChild(ac)}
  }
  /* 2) şəkil olmayan qrafik obyektlər → marker */
  for(const gd of [...x.getElementsByTagNameNS(NS.a,'graphicData')]){
   const uri=gd.getAttribute('uri')||'';if(uri===PIC_URI)continue;
   const wrap=ancestor(gd,['inline','anchor']);const ex=wrap&&kid(wrap,'extent');
   const cx=ex?+ex.getAttribute('cx'):914400,cy=ex?+ex.getAttribute('cy'):685800;
   const kind=/chart/.test(uri)?'chart':/wordprocessingShape/.test(uri)?'wsp':/wordprocessingGroup/.test(uri)?'wgp':/wordprocessingCanvas/.test(uri)?'wpc':/diagram/.test(uri)?'dgm':'unknown';
   const node=gd.cloneNode(true);
   const rid=addMarker({kind,node},cx,cy);
   while(gd.firstChild)gd.removeChild(gd.firstChild);
   gd.setAttribute('uri',PIC_URI);gd.appendChild(frag(x,picXml(rid,cx,cy)));
  }
  /* 3) OLE obyektləri (daxili fayllar) */
  for(const ob of [...x.getElementsByTagNameNS(NS.w,'object')]){
   const ole=d1(ob,'OLEObject'),im=d1(ob,'imagedata'),sh=d1(ob,'shape');
   const sz=vmlSize(sh);
   const info={kind:'ole',ole:ole&&(ole.getAttributeNS(NS.r,'id')||ole.getAttribute('r:id')),img:im&&(im.getAttributeNS(NS.r,'id')||im.getAttribute('r:id')),prog:ole&&ole.getAttribute('ProgID')};
   const rid=addMarker(info,sz.cx,sz.cy);
   ob.parentNode.replaceChild(frag(x,inlineXml(rid,sz.cx,sz.cy)),ob);
  }
  /* 4) VML su nişanı (textpath) */
  for(const tp of [...x.getElementsByTagNameNS(NS.v,'textpath')]){
   if(!tp.getAttribute('string'))continue;
   const pict=ancestor(tp,['pict']);if(!pict||!pict.parentNode)continue;const sh=ancestor(tp,['shape']);
   const info={kind:'wm',text:tp.getAttribute('string')||'',color:(sh&&sh.getAttribute('fillcolor'))||'#c0c0c0',style:(sh&&sh.getAttribute('style'))||''};
   const rid=addMarker(info,9525,9525);
   pict.parentNode.replaceChild(frag(x,inlineXml(rid,9525,9525)),pict);
  }
  /* 5) w:sym və Symbol/Wingdings şriftli mətn */
  for(const s of [...x.getElementsByTagNameNS(NS.w,'sym')]){
   const t=x.createElementNS(NS.w,'w:t');t.textContent=mapSym(wattr(s,'font'),String.fromCharCode(parseInt(wattr(s,'char')||'2022',16)));
   s.parentNode.replaceChild(t,s);
  }
  for(const f of [...x.getElementsByTagNameNS(NS.w,'rFonts')]){
   const fn=wattr(f,'ascii')||wattr(f,'hAnsi')||'';if(!/symbol|wingding|webding/i.test(fn))continue;
   const r=ancestor(f,['r']);if(!r)continue;
   for(const t of kids(r,'t'))t.textContent=mapSym(fn,t.textContent);
   f.parentNode.removeChild(f);
  }
  /* 5b) PAGE / NUMPAGES sahələri → səhifələmədən sonra dolduracağımız nişanlar */
  {
   const tokFor=ins=>/\bNUMPAGES\b|\bSECTIONPAGES\b/.test(ins)?'⁠NP⁠':/(^|\s)PAGE(\s|$|\\)/.test(ins.trim()+' ')?'⁠PG⁠':null;
   for(const fs of [...x.getElementsByTagNameNS(NS.w,'fldSimple')]){
    const tok=tokFor(wattr(fs,'instr')||'');if(!tok)continue;
    const ts=[...fs.getElementsByTagNameNS(NS.w,'t')];
    if(ts.length){ts[0].textContent=tok;ts.slice(1).forEach(t=>t.textContent='')}
    else{const r=x.createElementNS(NS.w,'w:r');const t=x.createElementNS(NS.w,'w:t');t.textContent=tok;r.appendChild(t);fs.appendChild(r)}
   }
   for(const p of [...x.getElementsByTagNameNS(NS.w,'p')]){
    let st=0,ins='',tok=null,first=null;
    for(const r of [...p.getElementsByTagNameNS(NS.w,'r')]){
     const fc=kid(r,'fldChar'),it=kid(r,'instrText');
     if(fc){const ty=wattr(fc,'fldCharType');
      if(ty==='begin'){st=1;ins='';tok=null;first=null}
      else if(ty==='separate'&&st===1){tok=tokFor(ins);st=2}
      else if(ty==='end'){if(st===1&&(tok=tokFor(ins))){const nr=x.createElementNS(NS.w,'w:r');const t=x.createElementNS(NS.w,'w:t');t.textContent=tok;nr.appendChild(t);r.parentNode.insertBefore(nr,r)}st=0}
      continue}
     if(it&&st===1){ins+=it.textContent;continue}
     if(st===2&&tok){for(const t of kids(r,'t')){if(!first){first=t;t.textContent=tok}else t.textContent=''}}
    }
   }
  }
  if(part==='word/document.xml'){
   /* 7b) təkrarlanan cədvəl başlıq sətirləri və "continuous" bölmə başlanğıcları üçün nişanlar */
   let thn=0;
   for(const tr of [...x.getElementsByTagNameNS(NS.w,'tr')]){
    const pr=kid(tr,'trPr');const th=pr&&kid(pr,'tblHeader');if(!th||/^(0|false|off)$/.test(wattr(th,'val')||''))continue;
    const p=d1(tr,'p');if(!p)continue;const bm=x.createElementNS(NS.w,'w:bookmarkStart');bm.setAttributeNS(NS.w,'w:id',String(700000+thn));bm.setAttributeNS(NS.w,'w:name','_fa_th'+(thn++));
    const pp=kid(p,'pPr');p.insertBefore(bm,pp?pp.nextSibling:p.firstChild);
   }
   const body=d1(x,'body');
   if(body){
    const secs=[...body.getElementsByTagNameNS(NS.w,'sectPr')];
    secs.forEach((sp,k)=>{
     if(k===0)return;const ty=kid(sp,'type');if(!ty||wattr(ty,'val')!=='continuous')return;
     const prevP=ancestor(secs[k-1],['p']);if(!prevP)return;
     let n=prevP.nextElementSibling;while(n&&n.localName!=='p'&&!d1(n,'p'))n=n.nextElementSibling;
     const p=n&&(n.localName==='p'?n:d1(n,'p'));if(!p)return;
     const bm=x.createElementNS(NS.w,'w:bookmarkStart');bm.setAttributeNS(NS.w,'w:id',String(600000+k));bm.setAttributeNS(NS.w,'w:name','_fa_sc'+k);
     const pp=kid(p,'pPr');p.insertBefore(bm,pp?pp.nextSibling:p.firstChild);
    });
   }
   /* 6) sətir altı qeydlər: istinadı nömrəyə çevir, mətni özümüz göstəririk */
   let n=0;
   for(const fr of [...x.getElementsByTagNameNS(NS.w,'footnoteReference'),...x.getElementsByTagNameNS(NS.w,'endnoteReference')].sort((a,b)=>a.compareDocumentPosition(b)&2?1:-1)){
    const id=wattr(fr,'id'),kindN=fr.localName.startsWith('foot')?'fn':'en';n++;
    const run=fr.parentNode;const bm=x.createElementNS(NS.w,'w:bookmarkStart');bm.setAttributeNS(NS.w,'w:id',String(800000+n));bm.setAttributeNS(NS.w,'w:name',`_fa_${kindN}_${id}_${n}`);
    run.parentNode.insertBefore(bm,run);
    const t=x.createElementNS(NS.w,'w:t');t.textContent=String(n);run.replaceChild(t,fr);
    let rp=kid(run,'rPr');if(!rp){rp=x.createElementNS(NS.w,'w:rPr');run.insertBefore(rp,run.firstChild)}
    if(!kid(rp,'vertAlign')){const va=x.createElementNS(NS.w,'w:vertAlign');va.setAttributeNS(NS.w,'w:val','superscript');rp.appendChild(va)}
    notes.order.push({kind:kindN,id,n});
   }
   /* 7) redaktə üçün abzas əlfəcinləri */
   const ps=bodyParas(x);paraCount=ps.length;
   ps.forEach((p,i)=>{const bm=x.createElementNS(NS.w,'w:bookmarkStart');bm.setAttributeNS(NS.w,'w:id',String(900000+i));bm.setAttributeNS(NS.w,'w:name','_fa_p'+i);
    const pp=kid(p,'pPr');p.insertBefore(bm,pp?pp.nextSibling:p.firstChild)});
   const sp=[...x.getElementsByTagNameNS(NS.w,'sectPr')].pop();const pb=sp&&kid(sp,'pgBorders');
   if(pb){pgBorders={offsetFrom:wattr(pb,'offsetFrom')||'text',sides:{}};for(const s of pb.children)pgBorders.sides[s.localName]={val:wattr(s,'val'),sz:+wattr(s,'sz')||4,space:+wattr(s,'space')||0,color:wattr(s,'color')};
    const all=[...x.getElementsByTagNameNS(NS.w,'sectPr')];
    if(all.length>1&&all.slice(0,-1).some(q=>!kid(q,'pgBorders'))){const inner=all[all.length-2];const pi=ps.indexOf(ancestor(inner,['p']));pgBorders.startPara=pi>=0?pi+1:null}
    const mar=kid(sp,'pgMar');pgBorders.mar=mar?{top:+wattr(mar,'top')/20,left:+wattr(mar,'left')/20,right:+wattr(mar,'right')/20,bottom:+wattr(mar,'bottom')/20}:null}
  }
  zip.file(part,serX(x));zip.file(rp,serX(rx));
 }
 /* qeyd mətnləri */
 for(const [k,file] of [['fn','word/footnotes.xml'],['en','word/endnotes.xml']]){
  const f=zip.file(file);if(!f)continue;
  const x=parseX(await f.async('string'));
  for(const fn of x.getElementsByTagNameNS(NS.w,k==='fn'?'footnote':'endnote')){
   const id=wattr(fn,'id');if(wattr(fn,'type'))continue;
   notes.fn[k+id]=[...fn.getElementsByTagNameNS(NS.w,'p')].map(p=>wRunsHtml(p,DEF_THEME)).join('<br>');
  }
 }
 return{markers,notes,pgBorders,paraCount};
}

/* ---------- postprocess ---------- */
function decodeMarker(src){
 if(!src||!src.startsWith('data:image/svg+xml'))return null;
 try{const s=src.includes(';base64,')?atob(src.split(',')[1]):decodeURIComponent(src.split(',')[1]);const m=/data-fa="(\d+)"/.exec(s);return m?+m[1]:null}catch(e){return null}
}
const ptToPx=v=>{if(!v)return 0;const n=parseFloat(v);return/pt$/.test(v)?n*96/72:/in$/.test(v)?n*96:/cm$/.test(v)?n*96/2.54:/mm$/.test(v)?n*96/25.4:n};
async function renderMarker(m,img,ctx){
 const w=ptToPx(img.style.width)||m.cx*EMU_PX,h=ptToPx(img.style.height)||m.cy*EMU_PX;
 const host=document.createElement('span');host.className='fa-obj';host.style.width=w+'px';host.style.height=h+'px';
 host.setAttribute('contenteditable','false');host.dataset.faSkip='1';
 const rels=await ctx.relsOf(m.part);const cx={theme:ctx.theme,zip:ctx.zip,rels,scale:1};
 const scaleMap=(x,y,cw,ch)=>({x:x*EMU_PX*(w/(m.cx*EMU_PX||1)),y:y*EMU_PX*(h/(m.cy*EMU_PX||1)),w:cw*EMU_PX*(w/(m.cx*EMU_PX||1)),h:ch*EMU_PX*(h/(m.cy*EMU_PX||1))});
 try{
  if(m.kind==='chart'){
   const c=d1(m.node,'chart');const rid=c&&(c.getAttributeNS(NS.r,'id')||c.getAttribute('r:id'));const rel=rid&&rels[rid];
   const xml=rel&&rel.path&&ctx.zip.file(rel.path)?await ctx.zip.file(rel.path).async('string'):null;
   if(xml&&window.FAChart){const el=await FAChart.render(xml,{zip:ctx.zip,path:rel.path,width:w,height:h,theme:ctx.themeObj});el.style.width=w+'px';el.style.height=h+'px';host.appendChild(el)}
   else{const t=xml?[...parseX(xml).getElementsByTagNameNS(NS.a,'t')].map(e=>e.textContent).join(' '):'';host.innerHTML=`<div class="fa-chartph">Qrafik${t?': '+esc(t):''}</div>`}
  }else if(m.kind==='wsp'){
   const sp=d1(m.node,'wsp');host.appendChild(await shapeEl(sp,{x:0,y:0,w,h},cx));
  }else if(m.kind==='wgp'||m.kind==='wpc'){
   const g=d1(m.node,m.kind==='wgp'?'wgp':'wpc');
   /* kök qrup: koordinatlar chOff/chExt-ə görə drawing ölçüsünə uyğunlaşır */
   const gp=kid(g,'grpSpPr'),xf=gp&&kid(gp,'xfrm');
   let map=scaleMap;
   if(xf){const co=kid(xf,'chOff'),ce=kid(xf,'chExt'),e=kid(xf,'ext');const chx=co?+co.getAttribute('x'):0,chy=co?+co.getAttribute('y'):0;
    const cw=ce?+ce.getAttribute('cx'):e?+e.getAttribute('cx'):m.cx,chh=ce?+ce.getAttribute('cy'):e?+e.getAttribute('cy'):m.cy;
    map=(x,y,a,b)=>({x:(x-chx)/cw*w,y:(y-chy)/chh*h,w:a/cw*w,h:b/chh*h})}
   const clone=g.cloneNode(true);const gp2=kid(clone,'grpSpPr');if(gp2)clone.removeChild(gp2);
   await groupInto(host,clone,map,cx);
  }else if(m.kind==='dgm'){
   const ri=d1(m.node,'relIds');const dm=ri&&(ri.getAttributeNS(NS.r,'dm')||ri.getAttribute('r:dm'));const dRel=dm&&rels[dm];
   let drawPath=null;
   if(dRel&&dRel.path&&ctx.zip.file(dRel.path)){const dx=parseX(await ctx.zip.file(dRel.path).async('string'));const ext=d1(dx,'dataModelExt');const id=ext&&ext.getAttribute('relId');if(id&&rels[id])drawPath=rels[id].path;
    if(!drawPath)drawPath=dRel.path.replace(/data(\d*)\.xml$/,'drawing$1.xml')}
   if(drawPath&&ctx.zip.file(drawPath)){
    const dx=parseX(await ctx.zip.file(drawPath).async('string'));const tree=d1(dx,'spTree');
    const drels=await ctx.relsOf(drawPath);
    const cx2={...cx,rels:drels,txOrigin:{x:0,y:0}};
    for(const sp of kids(tree)){
     if(sp.localName==='sp'){const xf=d1(kid(sp,'spPr'),'xfrm');const b=xf?xfrmBox(xf):{x:0,y:0,cx:0,cy:0};const box=scaleMap(b.x,b.y,b.cx,b.cy);cx2.txOrigin={x:box.x,y:box.y};cx2.txOrigin={x:0,y:0};
      const el=await shapeEl(sp,box,{...cx2,txOrigin:null});host.appendChild(el)}
     else if(sp.localName==='grpSp')await groupInto(host,sp,scaleMap,cx2);
    }
   }else host.innerHTML='<div class="fa-chartph">SmartArt</div>';
  }else if(m.kind==='ole'){
   host.classList.add('fa-ole');host.title='Daxili faylı aç';
   const ir=m.img&&rels[m.img];let u=null;if(ir&&ir.path)u=await imgUrl(ctx.zip,ir.path);
   host.innerHTML=u?`<img src="${u}" alt="">`:`<div class="fa-chartph">📎 ${esc(m.prog||'Obyekt')}</div>`;
   host.onclick=async e=>{e.preventDefault();e.stopPropagation();if(ctx.editing)return;
    const or=m.ole&&rels[m.ole];if(!or||!or.path)return;const f=ctx.zip.file(or.path);if(!f)return;
    let u8=await f.async('uint8array'),name=or.path.split('/').pop();
    if(/\.bin$/i.test(name)&&window.FAEmbed){try{const r=await FAEmbed.unpackOle(u8,name.replace(/\.bin$/i,''));u8=r.data;name=r.name}catch(err){}}
    openFile(new File([u8],name))};
  }else if(m.kind==='wm'){
   const page=img.closest('section.docx');host.style.width=host.style.height='0px';
   if(page&&!page.querySelector('.fa-wm')){
    const wm=document.createElement('div');wm.className='fa-wm';wm.textContent=m.text;
    const pw=page.offsetWidth||800;wm.style.fontSize=Math.max(24,pw*1.1/Math.max(4,m.text.length))+'px';
    wm.style.color=m.color.startsWith('#')?m.color:'#c0c0c0';
    const rot=/rotation:\s*(-?\d+)/.exec(m.style);wm.style.transform=`translate(-50%,-50%) rotate(${rot?+rot[1]:-45}deg)`;
    page.appendChild(wm);
   }
  }else{
   host.innerHTML='';
  }
 }catch(e){console.warn('word marker',m.kind,e);host.innerHTML=`<div class="fa-chartph">Obyekt</div>`}
 const par=img.parentNode;par.replaceChild(host,img);
 if(par.style&&par.style.display==='inline-block')par.style.overflow='visible';
}
/* ---------- səhifələmə: docx-preview yalnız açıq qırılmalarda bölür; Word kimi səhifə hündürlüyünə görə böl ---------- */
const isSec=e=>e&&e.tagName==='SECTION'&&e.classList.contains('docx');
function newPageLike(sec){
 const ns=sec.cloneNode(false);
 for(const c of sec.children){if(c.tagName==='ARTICLE')continue;const cl=c.cloneNode(true);cl.removeAttribute('id');cl.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));cl.dataset.faClone='1';ns.appendChild(cl)}
 return ns;
}
function placeArticle(ns,art){const f=[...ns.children].find(c=>c.tagName==='FOOTER'||c.classList.contains('fa-wm')||c.classList.contains('fa-pgb'));ns.insertBefore(art,f||null)}
/* bir bölmənin bütün bloklarını bir dəfə ölç, səhifə sərhədlərini hesabla, DOM-u bir dəfə qur (O(n)) */
const isHeadEl=e=>!!e&&(/^H[1-6]$/.test(e.tagName)||/docx_(heading|title|subtitle)/i.test(e.className||''));
function paginateSection(sec){
 const st=getComputedStyle(sec);const pageH=parseFloat(st.minHeight)||0;if(!pageH)return;
 const sr=sec.getBoundingClientRect();const z=sr.height/(sec.offsetHeight||1)||1;
 if(sr.height<=pageH*z+2)return;
 const Y=r=>(r-sr.top)/z;
 const foot=[...sec.children].find(c=>c.tagName==='FOOTER');
 const L=pageH-parseFloat(st.paddingBottom)-(foot&&foot.offsetHeight>48?foot.offsetHeight-48:0);
 const arts=[...sec.children].filter(c=>c.tagName==='ARTICLE');if(!arts.length)return;
 const artTop=Y(arts[0].getBoundingClientRect().top);
 /* ölçmə (bir layout) */
 const items=[];
 for(const art of arts){
  const multi=+getComputedStyle(art).columnCount>1;
  const bl=multi?[art]:[...art.children];
  for(const el of bl){const r=el.getBoundingClientRect();if(!r.height&&!r.width&&!multi){items.push({el,art,top:null});continue}
   const it={el,art,multi,top:Y(r.top)-(parseFloat(getComputedStyle(el).marginTop)||0),bot:Y(r.bottom)};
   if(!multi&&el.tagName==='TABLE'){
    it.rows=[...el.rows].filter(x=>x.parentElement.closest('table')===el).map(x=>{const q=x.getBoundingClientRect();return{el:x,top:Y(q.top),bot:Y(q.bottom),head:!!(x.dataset.faTh||x.querySelector('span[id^="_fa_th"]'))}});
    let n=0;while(n<it.rows.length&&it.rows[n].head)n++;it.nHead=n;it.headH=n?it.rows[n-1].bot-it.rows[0].top:0;
   }
   items.push(it)}
 }
 /* yerləşdirmə */
 const pages=[[]];let base=0,empty=true;
 const newPage=t=>{pages.push([]);base=t-artTop;empty=true};
 for(const it of items){
  const pg=()=>pages[pages.length-1];
  if(it.top==null){pg().push({it});continue}
  if(it.bot-base<=L+1||(empty&&!it.rows)){pg().push({it});empty=false;continue}
  if(it.rows&&it.rows.length>it.nHead){
   let piece={it,rows:[],first:true};let i0=it.nHead;
   /* başlıq + ən azı bir sətir bu səhifəyə sığmırsa, cədvəli növbəti səhifədən başlat */
   if(!empty&&it.rows[i0]&&it.rows[i0].bot-base>L+1){
    const cur=pg(),last=cur[cur.length-1];
    if(last&&!last.rows&&last.it.top!=null&&isHeadEl(last.it.el)&&cur.length>1){cur.pop();newPage(last.it.top);pg().push(last);empty=false;base=last.it.top-artTop}
    else newPage(it.top)}
   for(let i=i0;i<it.rows.length;i++){const r=it.rows[i];
    if(r.bot-base+(piece.first?0:it.headH)>L+1&&piece.rows.length){pg().push(piece);newPage(r.top-it.headH);piece={it,rows:[],first:false}}
    piece.rows.push(r)}
   pg().push(piece);empty=false;continue;
  }
  /* keepNext: əvvəlki element başlıqdırsa, onu da apar */
  const cur=pg();const last=cur[cur.length-1];
  if(last&&!last.rows&&isHeadEl(last.it.el)&&cur.length>1){cur.pop();newPage(last.it.top);pg().push(last);pg().push({it});empty=false;continue}
  newPage(it.top);pg().push({it});empty=false;
 }
 if(pages.length<2)return;
 /* qurma */
 let prevSec=sec;
 pages.forEach((entries,pi)=>{
  const host=pi===0?sec:newPageLike(sec);const artMap=new Map();
  const artFor=a=>{if(pi===0)return a;if(!artMap.has(a)){const na=a.cloneNode(false);na.removeAttribute('id');artMap.set(a,na);placeArticle(host,na)}return artMap.get(a)};
  for(const e of entries){
   if(e.it.multi){if(pi>0)placeArticle(host,e.it.el);continue}
   const tgt=artFor(e.it.art);
   if(e.rows){
    if(e.first){/* orijinal cədvəl: yalnız öz sətirləri qalsın */
     if(pi>0)tgt.appendChild(e.it.el);
    }else{
     const tbl=e.it.el,nt=tbl.cloneNode(false);for(const c of tbl.children)if(c.tagName==='COLGROUP')nt.appendChild(c.cloneNode(true));
     const tb=document.createElement('tbody');nt.appendChild(tb);
     for(const h of e.it.rows.slice(0,e.it.nHead)){const cl=h.el.cloneNode(true);cl.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));cl.dataset.faClone='1';cl.dataset.faTh='1';tb.appendChild(cl)}
     for(const r of e.rows)tb.appendChild(r.el);
     tgt.appendChild(nt);
    }
   }else if(pi>0)tgt.appendChild(e.it.el);
  }
  if(pi>0){prevSec.after(host);prevSec=host}
 });
}
function paginate(dw){
 const wrap=dw.querySelector('.docx-wrapper');if(!wrap)return;
 /* "continuous" bölmələri əvvəlki səhifəyə birləşdir */
 for(const sec of [...wrap.children].filter(isSec)){
  const art=[...sec.children].find(c=>c.tagName==='ARTICLE');if(!art)continue;
  const fb=art.firstElementChild;if(!fb||!fb.querySelector('span[id^="_fa_sc"]'))continue;
  const prev=sec.previousElementSibling;if(!isSec(prev))continue;
  for(const a of [...sec.children].filter(c=>c.tagName==='ARTICLE'))placeArticle(prev,a);
  sec.remove();
 }
 dw.classList.add('fa-paged');
 for(const sec of [...wrap.children].filter(isSec))paginateSection(sec);
 /* səhifə nömrələri */
 const pages=[...wrap.children].filter(isSec);
 pages.forEach((pg,i)=>{
  const w=document.createTreeWalker(pg,NodeFilter.SHOW_TEXT);const ns=[];while(w.nextNode())ns.push(w.currentNode);
  for(const n of ns)if(n.nodeValue.includes('⁠'))n.nodeValue=n.nodeValue.replace(/⁠PG⁠/g,String(i+1)).replace(/⁠NP⁠/g,String(pages.length));
 });
}
async function postprocess(pre,ctx){
 const dw=$('#dw');
 /* markerlər */
 const jobs=[];
 for(const img of [...dw.querySelectorAll('img')]){
  const i=decodeMarker(img.getAttribute('src'));
  if(i!=null&&pre.markers[i])jobs.push(renderMarker(pre.markers[i],img,ctx));
  else if(/^data:image\/(x-emf|x-wmf|emf|wmf)|^data:image\/x-msmetafile/.test(img.getAttribute('src')||'')&&window.FAMeta){
   jobs.push((async()=>{const s=img.getAttribute('src');const b=atob(s.split(',')[1]);const u=new Uint8Array(b.length);for(let k=0;k<b.length;k++)u[k]=b.charCodeAt(k);
    const url=await FAMeta.toUrl(u,/wmf/.test(s.slice(0,30))?'wmf':'emf');if(url)img.src=url})());
  }
 }
 await Promise.all(jobs);
 try{paginate(dw)}catch(e){console.warn('səhifələmə:',e)}
 /* sətir altı qeydlər hər səhifənin altında */
 if(pre.notes.order.length){
  for(const page of dw.querySelectorAll('section.docx')){
   const refs=[...page.querySelectorAll('span[id^="_fa_fn_"],span[id^="_fa_en_"]')];
   const seen=new Set();let h='';
   for(const r of refs){const [, ,k,id,n]=r.id.split('_');if(seen.has(n))continue;seen.add(n);
    const sib=r.nextElementSibling;if(sib){sib.dataset.faSkip='1';sib.setAttribute('contenteditable','false')}
    const t=pre.notes.fn[k+id];if(t!=null&&k==='fn')h+=`<p><sup>${n}</sup> ${t}</p>`}
   if(h){const art=page.querySelector('article')||page;const d=document.createElement('div');d.className='fa-fn';d.dataset.faSkip='1';d.innerHTML='<hr>'+h;art.appendChild(d)}
  }
  const ens=pre.notes.order.filter(o=>o.kind==='en');
  if(ens.length){const pages=dw.querySelectorAll('section.docx');const last=pages[pages.length-1];const art=last&&(last.querySelector('article')||last);
   if(art){const d=document.createElement('div');d.className='fa-fn';d.dataset.faSkip='1';d.innerHTML='<hr>'+ens.map(o=>`<p><sup>${o.n}</sup> ${pre.notes.fn['en'+o.id]||''}</p>`).join('');art.appendChild(d)}}
 }
 /* səhifə haşiyəsi */
 if(pre.pgBorders){
  const b=pre.pgBorders,css=s=>{if(!s||s.val==='none'||s.val==='nil')return'none';const w=Math.max(.5,s.sz/8);const sty={double:'double',dotted:'dotted',dashed:'dashed',dashSmallGap:'dashed',dotDash:'dashed',triple:'double',thinThickSmallGap:'double',thickThinSmallGap:'double'}[s.val]||'solid';return`${sty==='double'?Math.max(3,w*2):w}pt ${sty} ${s.color&&s.color!=='auto'?'#'+s.color:'#000'}`};
  const pages=[...dw.querySelectorAll('section.docx')];let from=0;
  if(b.startPara!=null){const sp=dw.querySelector('#_fa_p'+b.startPara);const pg=sp&&sp.closest('section.docx');from=pg?pages.indexOf(pg):pages.length}
  for(const page of pages.slice(from)){
   const d=document.createElement('div');d.className='fa-pgb';const S=b.sides;
   const off=k=>b.offsetFrom==='page'?(S[k]?S[k].space:24)+'pt':((b.mar?b.mar[k]:72)-(S[k]?S[k].space:4))+'pt';
   d.style.cssText=`top:${off('top')};left:${off('left')};right:${off('right')};bottom:${off('bottom')};border-top:${css(S.top)};border-left:${css(S.left)};border-right:${css(S.right)};border-bottom:${css(S.bottom)}`;
   page.appendChild(d);
  }
 }
}

/* ---------- R.docx ---------- */
let ctx=null;
const PEN='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>';
R.docx=async(ab,u,f)=>{
 endEdit(true);
 try{
  await lib('jszip.min.js');await lib('docx-preview.min.js');
  const orig=await JSZip.loadAsync(ab);
  const work=await JSZip.loadAsync(ab);
  let pre,pab,preOk=true;
  try{pre=await preprocess(work);pab=await work.generateAsync({type:'arraybuffer',compression:'STORE'})}
  catch(e){console.warn('docx ön emal:',e);preOk=false;pre={markers:[],notes:{fn:{},order:[]},pgBorders:null,paraCount:0};pab=ab}
  C.innerHTML='<div class="dwrap" id="dw"></div>';
  await docx.renderAsync(pab,$('#dw'),null,{className:'docx',inWrapper:true,ignoreWidth:false,ignoreHeight:false,ignoreFonts:false,breakPages:true,
   ignoreLastRenderedPageBreak:true,experimental:true,renderHeaders:true,renderFooters:true,renderFootnotes:false,renderEndnotes:false,renderComments:false,useBase64URL:true});
  fixSymbols(document.querySelectorAll('style'));
  const theme=await readTheme(orig);
  const relCache={};
  ctx={ab,orig,zip:orig,pre,theme,themeObj:Object.fromEntries(Object.entries(theme).map(([k,v])=>[k,v])),name:(f&&f.name)||(cur&&cur.name)||'sened.docx',editing:false,
   relsOf:async p=>relCache[p]||(relCache[p]=await readRels(orig,p))};
  await postprocess(pre,ctx);
  fitDocx();
  snapshot();
  if(preOk)addTool('wordEdit','Redaktə et',PEN,startEdit);
  if(window.FAEmbed)FAEmbed.addTool(orig);
 }catch(e){
  console.warn('docx-preview alınmadı:',e);
  await lib('mammoth.browser.min.js');
  const r=await mammoth.convertToHtml({arrayBuffer:ab});
  C.innerHTML=`<p class="warn">Sənəd sadələşdirilmiş görünüşdə açıldı.</p><article class="page">${r.value||'<p><i>Sənəd boşdur.</i></p>'}</article>`;
 }
};
function fitDocx(){
 const w=$('#dw');if(!w)return;const pg=w.querySelector('section.docx');if(!pg)return;
 w.style.zoom=1;const pw=pg.offsetWidth+16;
 w.style.zoom=Math.min(1,(C.clientWidth-8)/pw)*zoom;
}
window.fitDocx=fitDocx;

/* ---------- redaktə ---------- */
function paraEls(){
 const dw=$('#dw');if(!dw)return[];
 return[...dw.querySelectorAll('section.docx > article p')].filter(p=>!p.closest('[data-fa-skip],[data-fa-clone],.fa-obj,.fa-fn'));
}
const pIdx=p=>{const s=p.querySelector('span[id^="_fa_p"]');return s?+s.id.slice(5):null};
function snapshot(){if(!ctx)return;ctx.snap={};for(const p of paraEls()){const i=pIdx(p);if(i!=null&&!(i in ctx.snap))ctx.snap[i]=p.innerHTML}}
function startEdit(){
 if(!ctx||ctx.editing)return;ctx.editing=true;
 const dw=$('#dw');dw.classList.add('fa-edit');
 dw.querySelectorAll('section.docx > article').forEach(a=>a.setAttribute('contenteditable','true'));
 dw.querySelectorAll('.fa-obj,.fa-fn,[data-fa-skip],[data-fa-clone]').forEach(e=>e.setAttribute('contenteditable','false'));
 const bar=document.createElement('div');bar.id='faEdBar';
 const B=(t,title,fn,cls)=>{const b=document.createElement('button');b.innerHTML=t;b.title=title;b.setAttribute('aria-label',title);if(cls)b.className=cls;b.onmousedown=e=>e.preventDefault();b.onclick=fn;bar.appendChild(b);return b};
 B('<b>B</b>','Qalın',()=>document.execCommand('bold'));
 B('<i>I</i>','Kursiv',()=>document.execCommand('italic'));
 B('<u>U</u>','Altdan xətt',()=>document.execCommand('underline'));
 B('↶','Geri al',()=>document.execCommand('undo'));
 B('↷','Təkrarla',()=>document.execCommand('redo'));
 const s=document.createElement('span');s.className='sep';bar.appendChild(s);
 B('Ləğv et','Dəyişiklikləri at',()=>{endEdit();busy(true,'Açılır…');R.docx(ctx.ab,null,{name:ctx.name}).finally(()=>busy(false))});
 B('Saxla','Saxla',saveDoc,'sv');
 document.body.appendChild(bar);
 const first=dw.querySelector('section.docx > article');if(first)first.focus();
 const t=$('#wordEdit');if(t)t.style.color='var(--acc)';
}
function endEdit(silent){
 const bar=$('#faEdBar');if(bar)bar.remove();
 const dw=$('#dw');if(dw){dw.classList.remove('fa-edit');dw.querySelectorAll('[contenteditable=true]').forEach(a=>a.removeAttribute('contenteditable'))}
 if(ctx)ctx.editing=false;
}
HOOKS.open&&HOOKS.open.push(()=>endEdit(true));
/* HTML abzas → [{t, b,i,u, br, tab}] seqmentləri */
function segments(p){
 const out=[];
 const walk=n=>{
  if(n.nodeType===3){if(n.nodeValue){const el=n.parentElement;const cs=getComputedStyle(el);
   out.push({t:n.nodeValue.replace(/ /g,' '),b:+cs.fontWeight>=600,i:cs.fontStyle==='italic',u:(cs.textDecorationLine||'').includes('underline')})}return}
  if(n.nodeType!==1)return;
  if(n.dataset&&n.dataset.faSkip)return;
  if(n.tagName==='BR'){out.push({br:1});return}
  if(n.className&&String(n.className).includes('tab-stop')){out.push({tab:1});return}
  for(const c of n.childNodes)walk(c);
 };
 walk(p);return out;
}
function plainOfStatic(el){let o='';const walk=n=>{if(n.nodeType===3){o+=n.nodeValue.replace(/\u00a0/g,' ');return}if(n.nodeType!==1)return;if(n.dataset&&n.dataset.faSkip)return;if(n.tagName==='BR'){o+='\n';return}if(n.className&&String(n.className).includes('tab-stop')){o+='\t';return}for(const c of n.childNodes)walk(c)};walk(el);return o}
const plain=segs=>segs.map(s=>s.t||(s.tab?'\t':s.br?'\n':'')).join('');
function isSimple(px){
 for(const c of px.children){const n=c.localName;
  if(['pPr','bookmarkStart','bookmarkEnd','proofErr','permStart','permEnd'].includes(n))continue;
  if(n!=='r')return false;
  for(const rc of c.children)if(!['rPr','t','tab','br','lastRenderedPageBreak','noBreakHyphen','softHyphen'].includes(rc.localName))return false;
 }
 return true;
}
function buildRuns(x,px,segs){
 const fr=d1(px,'r');const base=fr&&kid(fr,'rPr')?kid(fr,'rPr').cloneNode(true):null;
 const runs=[];
 for(const s of segs){
  const r=x.createElementNS(NS.w,'w:r');
  let rp=base?base.cloneNode(true):x.createElementNS(NS.w,'w:rPr');
  for(const k of['b','bCs','i','iCs','u'])for(const e of kids(rp,k))rp.removeChild(e);
  const add=(k,v)=>{const e=x.createElementNS(NS.w,'w:'+k);if(v)e.setAttributeNS(NS.w,'w:val',v);rp.insertBefore(e,rp.firstChild)};
  if(s.u)add('u','single');if(s.i)add('i');if(s.b)add('b');
  if(rp.children.length)r.appendChild(rp);
  if(s.br)r.appendChild(x.createElementNS(NS.w,'w:br'));
  else if(s.tab)r.appendChild(x.createElementNS(NS.w,'w:tab'));
  else{const t=x.createElementNS(NS.w,'w:t');t.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');t.textContent=s.t;r.appendChild(t)}
  runs.push(r);
 }
 /* eyni formatlı qonşu mətnləri birləşdir */
 return runs;
}
function rewritePara(x,px,segs,oldPlain){
 if(isSimple(px)){
  for(const c of [...px.children])if(c.localName==='r'||c.localName==='proofErr')px.removeChild(c);
  for(const r of buildRuns(x,px,segs))px.appendChild(r);
 }else{
  /* mürəkkəb abzas (sahə, şəkil, link): yalnız dəyişən mətn hissəsini yamaqla */
  const ts=[...px.getElementsByTagNameNS(NS.w,'t')].filter(t=>!ancestor(t,['txbxContent']));
  const txt=plain(segs);
  if(oldPlain!=null&&ts.length){
   const strip=q=>q.replace(/[\t\n]/g,'');const oT=ts.map(t=>t.textContent).join(''),oR=strip(oldPlain),nR=strip(txt);
   if(oT===oR){
    let a=0;while(a<oR.length&&a<nR.length&&oR[a]===nR[a])a++;
    let b=0;while(b<oR.length-a&&b<nR.length-a&&oR[oR.length-1-b]===nR[nR.length-1-b])b++;
    const ins=nR.slice(a,nR.length-b),delEnd=oR.length-b;let pos=0,done=false;
    for(const t of ts){const L=t.textContent.length,st=pos,en=pos+L;pos=en;
     const s0=Math.max(a,st),e0=Math.min(delEnd,en);let v=t.textContent;
     if(!done&&a>=st&&a<=en&&(a<en||en===delEnd||L===0||a===oR.length)){v=v.slice(0,a-st)+ins+v.slice(Math.max(0,Math.min(L,delEnd-st)));done=true}
     else if(s0<e0)v=v.slice(0,s0-st)+v.slice(e0-st);
     if(v!==t.textContent){t.textContent=v;t.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve')}}
    if(done){applyFmt(x,px,segs);return}
   }
  }
  if(ts.length){ts[0].textContent=txt;ts[0].setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');ts.slice(1).forEach(t=>t.textContent='')}
  else if(txt){const r=buildRuns(x,px,[{t:txt}]);r.forEach(e=>px.appendChild(e))}
  applyFmt(x,px,segs);
 }
}
/* mürəkkəb abzasda qalın/kursiv/altdan xətti simvol səviyyəsində tətbiq et (lazım olsa run-u böl) */
function applyFmt(x,px,segs){
 try{
  const fm=[];for(const s of segs)if(s.t)for(const ch of s.t.replace(/[\t\n]/g,''))fm.push((s.b?'b':'')+(s.i?'i':'')+(s.u?'u':''));
  const ts=[...px.getElementsByTagNameNS(NS.w,'t')].filter(t=>!ancestor(t,['txbxContent']));
  if(ts.map(t=>t.textContent).join('').length!==fm.length)return;
  const on=(rp,k)=>{const e=rp&&kid(rp,k);if(!e)return false;const v=wattr(e,'val');return!(v==='0'||v==='false'||v==='none')};
  let pos=0;
  for(const t of ts){
   const L=t.textContent.length,r=t.parentNode;const my=fm.slice(pos,pos+L);pos+=L;if(!L||r.localName!=='r')continue;
   const rp=kid(r,'rPr');const curF=(on(rp,'b')?'b':'')+(on(rp,'i')?'i':'')+(on(rp,'u')?'u':'');
   if(my.every(f=>f===curF))continue;
   /* bölmələr */
   const parts=[];for(let i=0;i<L;i++){if(!parts.length||parts[parts.length-1].f!==my[i])parts.push({f:my[i],s:''});parts[parts.length-1].s+=t.textContent[i]}
   if(kids(r,'t').length!==1||r.children.length>(rp?2:1))continue; /* run-da başqa elementlər varsa toxunma */
   for(const pt of parts){
    const nr=r.cloneNode(true);let np=kid(nr,'rPr');if(!np){np=x.createElementNS(NS.w,'w:rPr');nr.insertBefore(np,nr.firstChild)}
    for(const k of['b','bCs','i','iCs','u'])for(const e of kids(np,k))np.removeChild(e);
    const add=(k,v)=>{const e=x.createElementNS(NS.w,'w:'+k);if(v)e.setAttributeNS(NS.w,'w:val',v);np.insertBefore(e,np.firstChild)};
    if(pt.f.includes('u'))add('u','single');if(pt.f.includes('i'))add('i');if(pt.f.includes('b'))add('b');
    if(!np.children.length)nr.removeChild(np);
    const nt=kid(nr,'t');nt.textContent=pt.s;nt.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');
    r.parentNode.insertBefore(nr,r);
   }
   r.parentNode.removeChild(r);
  }
 }catch(e){console.warn('format:',e)}
}
async function saveDoc(){
 if(!ctx)return;busy(true,'Saxlanılır…');
 try{
  const zip=await JSZip.loadAsync(ctx.ab);
  const x=parseX(await zip.file('word/document.xml').async('string'));
  const ps=bodyParas(x);
  const els=paraEls();const used=new Set();let prevX=null;const keep=new Set();
  for(const el of els){
   let i=pIdx(el);
   if(i!=null&&!used.has(i)&&ps[i]){
    used.add(i);keep.add(i);prevX=ps[i];
    if(ctx.snap[i]!==el.innerHTML){const segs=segments(el);const tmp=document.createElement('div');tmp.innerHTML=ctx.snap[i];rewritePara(x,ps[i],segs,plainOfStatic(tmp))}
   }else if(prevX){
    /* yeni abzas: əvvəlkinin formatını götür */
    const np=x.createElementNS(NS.w,'w:p');const pp=kid(prevX,'pPr');
    if(pp){const c=pp.cloneNode(true);for(const s of kids(c,'sectPr'))c.removeChild(s);np.appendChild(c)}
    const fr=d1(prevX,'r');if(fr&&kid(fr,'rPr')){const r0=x.createElementNS(NS.w,'w:r');r0.appendChild(kid(fr,'rPr').cloneNode(true));np.appendChild(r0)}
    for(const r of buildRuns(x,np,segments(el)))np.appendChild(r);
    const r0=kid(np,'r');if(r0&&!kid(r0,'t'))np.removeChild(r0);
    prevX.parentNode.insertBefore(np,prevX.nextSibling);prevX=np;
   }
  }
  /* silinmiş abzaslar */
  ps.forEach((p,i)=>{
   if(keep.has(i)||!(i in ctx.snap))return;
   const pp=kid(p,'pPr');
   if(pp&&kid(pp,'sectPr')||p.parentNode.localName==='tc'&&kids(p.parentNode,'p').length<=1){for(const c of [...p.children])if(c.localName!=='pPr')p.removeChild(c)}
   else p.parentNode.removeChild(p);
  });
  zip.file('word/document.xml',serX(x));
  const blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE'});
  const name=ctx.name.replace(/\.(docm|dotx|dotm)$/i,'.docx');
  busy(false);
  const ok=window.FASave?(FASave.save?await FASave.save(blob,name):await FASave.saveAs(blob,name)):(()=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();return true})();
  window.__faLastDocx=blob;
  if(ok!==false){endEdit();const ab2=await blob.arrayBuffer();ctx.ab=ab2;busy(true,'Yenilənir…');await R.docx(ab2,null,{name});if(cur){try{const nf=new File([blob],name,{type:blob.type});if(typeof hist!=='undefined'&&hist.length)hist[hist.length-1]=nf;cur=nf}catch(e){}}}
 }catch(e){console.error(e);alertMsg('Saxlamaq alınmadı: '+(e.message||e))}
 busy(false);
}
function alertMsg(t){const d=document.createElement('div');d.className='warn';d.style.cssText='position:fixed;left:8px;right:8px;top:70px;z-index:9';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),4000)}
window.FAWord={saveDoc,startEdit,endEdit,get ctx(){return ctx}};

/* ---------- köhnə .doc (Word 97-2003): parça cədvəli ilə dəqiq mətn, abzaslar və cədvəllər ---------- */
async function docParse(u){
 await lib('xlsx.full.min.js');
 const cfb=XLSX.CFB.read(u,{type:'array'});
 const get=n=>{const e=XLSX.CFB.find(cfb,n);return e&&e.content?new Uint8Array(e.content):null};
 const wd=get('WordDocument');if(!wd)throw new Error('WordDocument yoxdur');
 const dv=new DataView(wd.buffer,wd.byteOffset,wd.byteLength);
 if(dv.getUint16(0,true)!==0xA5EC)throw new Error('FIB');
 const flags=dv.getUint16(0x0A,true);if(flags&0x0100)throw new Error('Sənəd şifrələnib');
 const tbl=get(flags&0x0200?'1Table':'0Table');if(!tbl)throw new Error('Table axını yoxdur');
 /* FibRgFcLcb97: csw(2)+fibRgW(28)+cslw(2)+fibRgLw(88)+cbRgFcLcb(2) = 0x9A-dan sonra; fcClx index 33 */
 const csw=dv.getUint16(32,true);let p=34+csw*2;const cslw=dv.getUint16(p,true);p+=2+cslw*4;p+=2;
 const fcClx=dv.getUint32(p+33*8,true),lcbClx=dv.getUint32(p+33*8+4,true);
 const tv=new DataView(tbl.buffer,tbl.byteOffset,tbl.byteLength);let q=fcClx;const end=fcClx+lcbClx;
 while(q<end&&tbl[q]===1){q+=3+tv.getUint16(q+1,true)}
 if(tbl[q]!==2)throw new Error('Clx');
 const lcb=tv.getUint32(q+1,true);q+=5;const n=(lcb-4)/12;
 const cps=[];for(let i=0;i<=n;i++)cps.push(tv.getUint32(q+i*4,true));
 let txt='';const cp1252=new TextDecoder('windows-1252'),u16=new TextDecoder('utf-16le');
 for(let i=0;i<n;i++){
  const pcd=q+(n+1)*4+i*8;let fc=tv.getUint32(pcd+2,true);const len=cps[i+1]-cps[i];
  if(fc&0x40000000){fc=(fc&0x3FFFFFFF)/2;txt+=cp1252.decode(wd.subarray(fc,fc+len))}
  else txt+=u16.decode(wd.subarray(fc,fc+len*2));
 }
 const ccpText=dv.getInt32(0x4C,true);/* fibRgLw.ccpText */
 return ccpText>0&&ccpText<=txt.length?txt.slice(0,ccpText):txt;
}
function docHtml(t){
 /* sahələr: \x13 kod \x14 nəticə \x15 → nəticə */
 let o='',depth=0,skip=[];
 for(const ch of t){if(ch==='\x13'){skip.push(true);continue}if(ch==='\x14'){skip[skip.length-1]=false;continue}if(ch==='\x15'){skip.pop();continue}if(skip.some(Boolean))continue;o+=ch}
 o=o.replace(/[\x01\x08\x02\x05]/g,'').replace(/\x0b/g,'\n').replace(/\x1e/g,'-').replace(/\x1f/g,'');
 const items=[];let buf='';
 for(const ch of o){if(ch==='\r'||ch==='\x07'||ch==='\x0c'){items.push({t:buf,cell:ch==='\x07',pb:ch==='\x0c'});buf=''}else buf+=ch}
 if(buf)items.push({t:buf});
 let h='',i=0;
 while(i<items.length){
  if(!items[i].cell){const it=items[i++];h+=it.pb?'<hr style="border:0;border-top:1px dashed #bbb;margin:18px 0">':`<p>${esc(it.t)||'&nbsp;'}</p>`;continue}
  /* cədvəl: ardıcıl hüceyrə qrupları; boş "sətir sonu" işarəsi sətrin bitməsini göstərir */
  const cells=[];while(i<items.length&&items[i].cell)cells.push(items[i++]);
  /* sütun sayını tap: ilk boş hüceyrə sətir sonudur */
  const flat=cells.map(c=>c.t);let w=flat.indexOf('');if(w<1)w=flat.length;
  const rr=[];for(let k=0;k<flat.length;k+=w+1)rr.push(flat.slice(k,k+w));
  h+='<table style="border-collapse:collapse;width:100%;margin:6px 0">'+rr.filter(r=>r.length).map(r=>'<tr>'+r.map(c=>`<td style="border:1px solid #999;padding:3px 6px;vertical-align:top">${esc(c).replace(/\n/g,'<br>')||'&nbsp;'}</td>`).join('')+'</tr>').join('')+'</table>';
 }
 return h;
}
const docImpl=async(ab,u)=>{
 try{
  const t=await docParse(u);
  C.innerHTML='<p class="warn">Köhnə Word (.doc) formatı — mətn, abzaslar və cədvəllər göstərilir; şrift, rəng və şəkillər yoxdur.</p><article class="page" id="docOld"></article>';
  $('#docOld').innerHTML=docHtml(t)||'<p><i>Mətn tapılmadı.</i></p>';
 }catch(e){
  console.warn('doc parser:',e);
  const tx=typeof oleText==='function'?await oleText(u):'';
  C.innerHTML='<p class="warn">Köhnə Word (.doc) formatı — yalnız mətn göstərilir.</p><article class="page" style="white-space:pre-wrap"></article>';
  C.querySelector('article').textContent=tx||'Mətn tapılmadı.';
 }
};
/* nüvə sonradan R.doc təyin edir — bizim versiya qalsın */
try{Object.defineProperty(R,'doc',{get:()=>docImpl,set:()=>{},configurable:true,enumerable:true})}catch(e){R.doc=docImpl}

HOOKS.zoom.push(()=>{if($('#dw')){fitDocx();return true}});
HOOKS.resize.push(()=>{if($('#dw'))fitDocx()});
})();
