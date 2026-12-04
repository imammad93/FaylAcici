/* Excel — FA modulu (Agent B). Qlobal köməkçilər: $, esc, C, lib, objUrl, busy, info, fail, openFile, cur, zoom, R, HOOKS, addTool, ext, size, LABEL
   Görünüş: Excel kimi şəbəkə (sətir/sütun başlıqları, dondurulmuş panellər, gizli sətir/sütun, birləşmiş xanalar, mətn daşması),
   üslublar + tema rəngləri, şərti formatlama (rəng şkalası, data bar, ikonlar, qaydalar), Excel cədvəlləri, rich text, linklər, şərhlər,
   vərəq üzərində qrafiklər (FAChart), şəkillər (EMF də), fiqurlar/mətn qutuları, vərəq tab rəngləri.
   Redaktə: xana dəyəri/formula, sətir/sütun əlavə et/sil, yenidən hesablama (hot-formula-parser), orijinal xlsx XML-i yamaqlanaraq saxlanır. */
(function(){
'use strict';
/* ---------- stil ---------- */
const st=document.createElement('style');st.textContent=`
.xlv{display:flex;flex-direction:column;gap:0;margin:-14px -10px -40px;min-height:calc(100vh - 60px)}
.xlv .xsc{position:relative;overflow:auto;flex:1;height:calc(100vh - 112px);background:#fff;-webkit-overflow-scrolling:touch}
.xlz{position:relative;width:max-content;transform-origin:0 0}
.xlt{border-collapse:collapse;table-layout:fixed;font:14.67px/1.2 Calibri,Carlito,"Segoe UI",Roboto,Arial,sans-serif;color:#000;background:#fff}
.xlt td{padding:0 3px;white-space:nowrap;overflow:hidden;vertical-align:bottom;border:1px solid #e1e1e1;position:relative;box-sizing:border-box}
.xlt.ng td{border-color:transparent}
.xlt td.ov{overflow:visible;z-index:1}
.xlt td.wr{white-space:pre-wrap;word-break:break-word}
.xlt th{background:#f3f3f3;color:#444;font:12px Roboto,Arial,sans-serif;border:1px solid #c8c8c8;font-weight:400;position:sticky;z-index:4;padding:0 2px;box-sizing:border-box}
.xlt thead th{top:0;height:22px}.xlt tbody th{left:0;text-align:center}.xlt thead th:first-child{left:0;z-index:6}
.xlt td.fz{position:sticky;z-index:3;background-clip:padding-box}
.xlt th.sel{background:#d3e4d3;color:#185c37}
.xlt td.cm::after{content:"";position:absolute;right:0;top:0;border:4px solid transparent;border-top-color:#d00;border-right-color:#d00}
.xlt td.selc{outline:2px solid #217346;outline-offset:-2px;z-index:2}
.xlt a{color:inherit}
.xlt .db{position:absolute;left:1px;top:2px;bottom:2px;z-index:0;pointer-events:none}.xlt .tx{position:relative;z-index:1}
.xlt .ic{display:inline-block;vertical-align:-2px;margin-right:3px}
.xld{position:absolute;left:0;top:0;pointer-events:none;z-index:2}
.xld>*{position:absolute}
.xld .shp{display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;font:14.67px/1.2 Calibri,Carlito,Roboto,sans-serif}
.xld .shp p{margin:0}
.xtabs{display:flex;gap:2px;overflow-x:auto;background:#e8e8e8;padding:0 4px;border-top:1px solid #c8c8c8;flex:none}
.xtabs button{flex:none;font:13px Roboto,sans-serif;color:#333;background:#e8e8e8;border:0;border-bottom:3px solid transparent;padding:8px 14px;min-height:40px;cursor:pointer}
.xtabs button.on{background:#fff;color:#217346;font-weight:700;border-bottom-color:#217346}
.xfb{display:flex;gap:6px;align-items:center;background:#f3f3f3;padding:6px;border-bottom:1px solid #c8c8c8;flex:none;flex-wrap:wrap}
.xfb b{font:600 13px Roboto,sans-serif;color:#333;min-width:48px;text-align:center}
.xfb input{flex:1;min-width:120px;height:40px;font:16px Roboto,sans-serif;border:1px solid #bbb;border-radius:8px;padding:0 10px;color:#000;background:#fff}
.xfb button{height:40px;min-width:40px;border-radius:8px;border:1px solid #bbb;background:#fff;color:#217346;font:600 15px Roboto,sans-serif;padding:0 10px;cursor:pointer}
.xfb .ops{display:flex;gap:4px;flex-wrap:wrap}
.xpop{position:fixed;z-index:40;max-width:280px;background:#fffbe0;color:#222;border:1px solid #c9b458;border-radius:6px;padding:8px 10px;font:14px/1.4 Roboto,sans-serif;box-shadow:0 6px 20px #0005;white-space:pre-wrap}
.xpop b{display:block;margin-bottom:4px}
.xnote{font:12px Roboto,sans-serif;color:#7a5b00;background:#fff4c2;padding:4px 10px;flex:none}
`;document.head.appendChild(st);

/* ---------- köməkçilər ---------- */
const colName=n=>{let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
const colIdx=s=>[...s.toUpperCase()].reduce((a,c)=>a*26+c.charCodeAt(0)-64,0)-1;
const A1=(r,c)=>colName(c)+(r+1);
const decA1=a=>{const m=/^\$?([A-Z]+)\$?(\d+)$/.exec(a);return m?{r:+m[2]-1,c:colIdx(m[1])}:null};
const decRange=s=>{const [a,b]=s.split(':');const p=decA1(a),q=decA1(b||a);return p&&q?{s:{r:Math.min(p.r,q.r),c:Math.min(p.c,q.c)},e:{r:Math.max(p.r,q.r),c:Math.max(p.c,q.c)}}:null};
const X=(s)=>new DOMParser().parseFromString(s,'application/xml');
const kids=(el,n)=>el?[...el.children].filter(c=>c.localName===n):[];
const kid=(el,n)=>{if(!el)return null;for(const c of el.children)if(c.localName===n)return c;return null};
const dsc=(el,n)=>el?el.getElementsByTagNameNS('*',n)[0]||null:null;
const rpath=(base,t)=>{if(!t)return'';if(t.startsWith('/'))return t.slice(1);const p=base.split('/');p.pop();for(const s of t.split('/')){if(s==='..')p.pop();else if(s!=='.')p.push(s)}return p.join('/')};
async function rels(zip,path){const rp=path.replace(/([^/]+)$/,'_rels/$1.rels');const f=zip.file(rp);const m={};if(!f)return m;
 for(const r of X(await f.async('string')).getElementsByTagNameNS('*','Relationship'))m[r.getAttribute('Id')]={t:rpath(path,r.getAttribute('Target')),type:r.getAttribute('Type')||'',ext:r.getAttribute('TargetMode')==='External',raw:r.getAttribute('Target')};return m}
const EMU=9525;
const INDEXED=['000000','FFFFFF','FF0000','00FF00','0000FF','FFFF00','FF00FF','00FFFF','000000','FFFFFF','FF0000','00FF00','0000FF','FFFF00','FF00FF','00FFFF','800000','008000','000080','808000','800080','008080','C0C0C0','808080','9999FF','993366','FFFFCC','CCFFFF','660066','FF8080','0066CC','CCCCFF','000080','FF00FF','FFFF00','00FFFF','800080','800000','008080','0000FF','00CCFF','CCFFFF','CCFFCC','FFFF99','99CCFF','FF99CC','CC99FF','FFCC99','3366FF','33CCCC','99CC00','FFCC00','FF9900','FF6600','666699','969696','003366','339966','003300','333300','993300','993366','333399','333333'];
function rgb2hsl(h){let [r,g,b]=[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let H=0,S=0;const L=(mx+mn)/2;
 if(mx!==mn){const d=mx-mn;S=L>.5?d/(2-mx-mn):d/(mx+mn);H=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;H/=6}return[H,S,L]}
function hsl2hex([h,s,l]){let r,g,b;if(!s)r=g=b=l;else{const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;const f=t=>{t<0&&(t+=1);t>1&&(t-=1);return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p};r=f(h+1/3);g=f(h);b=f(h-1/3)}
 return[r,g,b].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('')}
function tintHex(h,t){if(!t)return h;const x=rgb2hsl(h);x[2]=t<0?x[2]*(1+t):x[2]*(1-t)+t;return hsl2hex(x)}

/* ---------- vəziyyət ---------- */
let S=null; // {zip,wb(SheetJS),ex(ExcelJS),sheets:[{name,path,state,tab,ex,ws}],theme,themeArr,fileName,kind,edit,sel,dirty:Set,cur,patched}

R.sheet=async(ab,u,f)=>{
 const e=ext(f.name);
 const isZip=u[0]===0x50&&u[1]===0x4B;
 if(isZip&&!['ods','numbers'].includes(e)){try{return await openXlsx(ab,u,f)}catch(err){console.warn('xlsx',err)}}
 return openPlain(ab,u,f);
};
R.xlsxStyled=(ab,u)=>openXlsx(ab,u,cur||{name:'fayl.xlsx'});
R.sheetPlain=(ab,u,f)=>openPlain(ab,u,f);

async function openXlsx(ab,u,f,keepSheet){
 await lib('jszip.min.js');await lib('xlsx.full.min.js');
 const zip=await JSZip.loadAsync(ab);
 if(!zip.file('xl/workbook.xml'))throw new Error('workbook yoxdur');
 const wb=XLSX.read(u,{type:'array',cellNF:true,cellStyles:true,cellFormula:true,cellDates:false,sheetStubs:true,bookFiles:false});
 try{await getParser()}catch(e){console.warn('formula',e)}
 let ex=null;
 try{await lib('exceljs.min.js');ex=new ExcelJS.Workbook();await ex.xlsx.load(ab)}
 catch(e){
  /* ExcelJS bəzi fayllarda (məs. openpyxl: mütləq rəsm yolları) rəsmləri oxuyarkən çökür. Üslublar üçün rəsmsiz surəti yüklə — rəsmləri onsuz da özümüz çəkirik. */
  /* Səbəblər: .rels-də mütləq yollar (/xl/...) və prefikssiz rəsm/VML teqləri. Üslublar üçün təmiz surət hazırla:
     yolları nisbiyə çevir, rəsm və şərh əlaqələrini çıxar (rəsmləri və şərhləri orijinal zip-dən özümüz oxuyuruq). */
  try{const z2=await JSZip.loadAsync(ab);
   for(const n of Object.keys(z2.files)){const m=/^(.+\/)_rels\/[^/]+\.rels$/.exec(n);if(!m||z2.files[n].dir)continue;
    const dir=m[1].replace(/\/$/,'').split('/');let t=await z2.file(n).async('string');
    t=t.replace(/Target="\/([^"]+)"/g,(_,p)=>{const tp=p.split('/');let i=0;while(i<dir.length&&i<tp.length-1&&dir[i]===tp[i])i++;return'Target="'+'../'.repeat(dir.length-i)+tp.slice(i).join('/')+'"'});
    if(/^xl\/worksheets\/_rels\//.test(n))t=t.replace(/<Relationship\b[^>]*\/relationships\/(drawing|vmlDrawing|comments)"[^>]*\/>/g,'');
    z2.file(n,t)}
   for(const n of Object.keys(z2.files)){if(z2.files[n].dir)continue;
    if(/^xl\/worksheets\/[^/]+\.xml$/.test(n)){const t=await z2.file(n).async('string');z2.file(n,t.replace(/<(\w+:)?(drawing|legacyDrawing|legacyDrawingHF|picture)\b[^>]*\/>/g,''))}
    else if(/^xl\/(drawings|comments)|^xl\/comments\d*\.xml$/.test(n))z2.remove(n)}
   ex=new ExcelJS.Workbook();await ex.xlsx.load(await z2.generateAsync({type:'arraybuffer'}));
  }catch(e2){console.warn('ExcelJS',e,e2);ex=null}
 }
 const theme=window.FAChart?await FAChart.readTheme(zip):null;
 const T=theme||{lt1:'FFFFFF',dk1:'000000',lt2:'E7E6E6',dk2:'44546A',accent1:'4472C4',accent2:'ED7D31',accent3:'A5A5A5',accent4:'FFC000',accent5:'5B9BD5',accent6:'70AD47',hlink:'0563C1',folHlink:'954F72'};
 const themeArr=[T.lt1,T.dk1,T.lt2,T.dk2,T.accent1,T.accent2,T.accent3,T.accent4,T.accent5,T.accent6,T.hlink,T.folHlink];
 /* vərəqlər: workbook.xml + rels */
 const wx=X(await zip.file('xl/workbook.xml').async('string'));const wr=await rels(zip,'xl/workbook.xml');
 const sheets=[];
 for(const s of wx.getElementsByTagNameNS('*','sheet')){
  const rid=s.getAttribute('r:id')||s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
  const rel=wr[rid];if(!rel||!/worksheet/.test(rel.type))continue;
  const name=s.getAttribute('name');
  sheets.push({name,path:rel.t,state:s.getAttribute('state')||'visible',ws:wb.Sheets[name],ex:ex?ex.getWorksheet(name):null});
 }
 /* default şrift */
 let defFont={name:'Calibri',size:11};
 const sx=zip.file('xl/styles.xml');if(sx){const m=/<font>[\s\S]*?<\/font>|<font\b[\s\S]*?<\/font>/.exec(await sx.async('string'));if(m){const sz=/<sz val="([\d.]+)"/.exec(m[0]),nm=/<name val="([^"]+)"/.exec(m[0]);if(sz)defFont.size=+sz[1];if(nm)defFont.name=nm[1]}}
 const wbView=dsc(wx,'workbookView');let active=+(wbView&&wbView.getAttribute('activeTab')||0);
 S={zip,wb,ex,sheets,theme:T,themeArr,defFont,file:f,kind:'xlsx',edit:false,sel:null,dirty:new Set(),changed:new Map(),cur:0,bytes:u};
 try{fillUncached()}catch(e){console.warn('uncached',e)}
 const vis=sheets.map((s,i)=>i).filter(i=>sheets[i].state==='visible');
 S.cur=keepSheet!=null&&sheets[keepSheet]?keepSheet:(vis.includes(active)?active:vis[0]||0);
 buildShell();
 await showSheet(S.cur);
 addTools();
 if(window.FAEmbed)try{await FAEmbed.addTool(zip)}catch(e){}
}

async function openPlain(ab,u,f){
 await lib('xlsx.full.min.js');
 const e=ext(f.name);
 let wb;
 if(['csv','tsv','txt'].includes(e)){
  /* CSV: kodlaşdırmanı özümüz təyin et (UTF-8 BOM-suz fayllar SheetJS-də latin1 kimi oxunurdu) */
  let txt;try{txt=new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(_){
   if(u[0]===0xFF&&u[1]===0xFE)txt=new TextDecoder('utf-16le').decode(u);
   else{const w54=new TextDecoder('windows-1254').decode(u),w51=new TextDecoder('windows-1251').decode(u);const cyr=(w51.match(/[\u0400-\u04FF]/g)||[]).length;txt=cyr>w51.length*0.2?w51:w54}}
  txt=txt.replace(/^\uFEFF/,'');
  wb=XLSX.read(txt,{type:'string',cellNF:true,cellFormula:true,sheetStubs:true,raw:false,FS:e==='tsv'?'\t':undefined});
 }else wb=XLSX.read(u,{type:'array',cellNF:true,cellStyles:true,cellFormula:true,cellDates:false,sheetStubs:true});
 const sheets=wb.SheetNames.map(n=>({name:n,ws:wb.Sheets[n],state:(wb.Workbook&&wb.Workbook.Sheets&&(wb.Workbook.Sheets.find(x=>x.name===n)||{}).Hidden)?'hidden':'visible'}));
 const themeArr=['FFFFFF','000000','E7E6E6','44546A','4472C4','ED7D31','A5A5A5','FFC000','5B9BD5','70AD47','0563C1','954F72'];
 S={zip:null,wb,ex:null,sheets,theme:null,themeArr,defFont:{name:'Calibri',size:11},file:f,kind:['csv','tsv','txt'].includes(e)?'csv':'other',edit:false,sel:null,dirty:new Set(),changed:new Map(),cur:0};
 S.cur=Math.max(0,sheets.findIndex(s=>s.state==='visible'));
 if(S.kind==='csv'){try{const head=new TextDecoder().decode(u.subarray(0,4096)).split(/\r?\n/)[0]||'';const cnt=x=>head.split(x).length;S._sep=e==='tsv'?'\t':[';',',','\t'].sort((a,b)=>cnt(b)-cnt(a))[0]}catch(_){}}
 buildShell();await showSheet(S.cur);addTools();
}

/* ---------- qabıq: düstur sətri, şəbəkə, tablar ---------- */
function buildShell(){
 C.innerHTML=`<div class="xlv"><div class="xfb hide" id="xfb"><b id="xaddr">A1</b><input id="xin" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Dəyər və ya =DÜSTUR"><button id="xok" title="Təsdiqlə">✓</button><button id="xno" title="Ləğv et">✕</button>
 <span class="ops"><button data-op="ri" title="Yuxarıya sətir əlavə et">+ Sətir</button><button data-op="rd" title="Sətiri sil">− Sətir</button><button data-op="ci" title="Sola sütun əlavə et">+ Sütun</button><button data-op="cd" title="Sütunu sil">− Sütun</button></span></div>
 <div class="xsc" id="xsc"><div class="xlz" id="xlz"></div></div><div class="xtabs" id="xtabs"></div></div>`;
 const vis=S.sheets.map((s,i)=>[s,i]).filter(([s])=>s.state==='visible');
 $('#xtabs').innerHTML=vis.map(([s,i])=>{const tc=tabColor(s);return`<button data-i="${i}" style="${tc?`border-top:4px solid ${tc}`:''}">${esc(s.name)}</button>`}).join('');
 if(vis.length<2&&S.kind==='csv')$('#xtabs').style.display='none';
 $('#xtabs').onclick=e=>{const b=e.target.closest('button');if(b)showSheet(+b.dataset.i)};
 $('#xok').onclick=commit;$('#xno').onclick=()=>{selectCell(S.sel)};
 $('#xin').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit(true)}else if(e.key==='Escape')selectCell(S.sel)};
 $('#xfb').querySelector('.ops').onclick=e=>{const b=e.target.closest('button');if(b)structOp(b.dataset.op)};
 $('#xsc').addEventListener('click',onGridClick);
}
function tabColor(s){
 if(!s.ex||!s.ex.properties||!s.ex.properties.tabColor)return'';return colorCss(s.ex.properties.tabColor);
}
function colorCss(c){
 if(!c)return'';let h='';
 if(c.argb){h=c.argb.length===8?c.argb.slice(2):c.argb;if(c.argb.length===8&&c.argb.slice(0,2)==='00'&&false)return''}
 else if(c.theme!=null)h=S.themeArr[c.theme]||'000000';
 else if(c.indexed!=null){if(c.indexed===64)return'';h=INDEXED[c.indexed]||''}
 else if(c.rgb)h=c.rgb.length===8?c.rgb.slice(2):c.rgb;
 if(!h)return'';if(c.tint)h=tintHex(h,c.tint);return'#'+h;
}
function addTools(){
 const pen='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/></svg>';
 const disk='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/></svg>';
 const b=addTool('xlEdit','Redaktə',pen,()=>{S.edit=!S.edit;b.style.color=S.edit?'var(--acc)':'';$('#xfb').classList.toggle('hide',!S.edit);if(S.edit&&!S.sel)selectCell({r:0,c:0});else if(!S.edit)clearSel()});
 addTool('xlSave','Saxla',disk,saveFile);
}

/* ---------- vərəqin göstərilməsi ---------- */
async function showSheet(i){
 S.cur=i;const sh=S.sheets[i];
 document.querySelectorAll('#xtabs button').forEach(b=>b.classList.toggle('on',+b.dataset.i===i));
 S.sel=null;closePop();
 busy(true,'Vərəq hazırlanır…');
 try{
  if(S.kind==='xlsx'&&!sh.meta)sh.meta=await sheetMeta(sh);
  const html=buildGrid(sh);
  const z=$('#xlz');z.innerHTML=html.table+'<div class="xld" id="xld"></div>';
  sh._noteEl&&sh._noteEl.remove();
  if(html.note){const n=document.createElement('div');n.className='xnote';n.textContent=html.note+' ';
   if(html.more){const mb=document.createElement('button');mb.textContent='Daha çox göstər';mb.style.cssText='margin-left:8px;min-height:36px;padding:0 12px;border-radius:8px;border:1px solid #bbb;background:#fff;color:#217346;font-weight:600';mb.onclick=()=>{sh.more=(sh.more||0)+1;showSheet(S.cur)};n.appendChild(mb)}
   $('#xsc').before(n);sh._noteEl=n}
  applyZoom();
  layoutFrozen(sh);
  if(S.kind==='xlsx')await drawDrawings(sh);
  $('#xsc').scrollTo(0,0);
  if(S.edit)selectCell({r:0,c:0});
 }catch(e){console.warn(e);$('#xlz').innerHTML=`<p style="padding:16px;color:#000">Vərəq göstərilə bilmədi: ${esc(e.message||e)}</p>`}
 busy(false);
}
function applyZoom(){const sh=S.sheets[S.cur];const z=$('#xlz');if(!z)return;const k=((sh.meta&&sh.meta.zoom)||100)/100*zoom;z.style.zoom=k}
HOOKS.zoom.unshift(()=>{if($('#xlz')&&S){applyZoom();return true}});

/* vərəq XML-indən: görünüş, dondurma, şəbəkə, cədvəllər, rəsmlər */
async function sheetMeta(sh){
 const m={zoom:100,grid:true,fr:0,fc:0,tables:[],drawing:null,cf:[],rels:{}};
 const f=S.zip.file(sh.path);if(!f)return m;const xml=await f.async('string');
 const i=xml.search(/<(\w+:)?sheetData\b/);const head=i>0?xml.slice(0,i):xml.slice(0,4000);const j=Math.max(xml.lastIndexOf('</sheetData>'),xml.lastIndexOf(':sheetData>'));const tail=j>0?xml.slice(j):'';
 const sv=/<(?:\w+:)?sheetView\b[^>]*>/.exec(head);
 if(sv){if(/showGridLines="(0|false)"/.test(sv[0]))m.grid=false;const z=/zoomScale="(\d+)"/.exec(sv[0]);if(z)m.zoom=Math.max(10,Math.min(400,+z[1]))}
 const pn=/<(?:\w+:)?pane\b[^>]*>/.exec(head);
 if(pn&&/state="frozen(Split)?"/.test(pn[0])){const xs=/xSplit="([\d.]+)"/.exec(pn[0]),ys=/ySplit="([\d.]+)"/.exec(pn[0]);m.fc=xs?Math.round(+xs[1]):0;m.fr=ys?Math.round(+ys[1]):0}
 const dfr=/<(?:\w+:)?sheetFormatPr\b[^>]*>/.exec(head);if(dfr){const a=/defaultRowHeight="([\d.]+)"/.exec(dfr[0]),b=/defaultColWidth="([\d.]+)"/.exec(dfr[0]),c=/baseColWidth="([\d.]+)"/.exec(dfr[0]);if(a)m.defRowH=+a[1];if(b)m.defColW=+b[1];else if(c)m.defColW=+c[1]+0.71}
 m.rels=await rels(S.zip,sh.path);
 const dr=/<(?:\w+:)?drawing\b[^>]*?\br:id="([^"]+)"/.exec(tail);if(dr&&m.rels[dr[1]])m.drawing=m.rels[dr[1]].t;
 for(const t of tail.matchAll(/<(?:\w+:)?tablePart\b[^>]*?\br:id="([^"]+)"/g)){const r=m.rels[t[1]];if(!r)continue;const tf=S.zip.file(r.t);if(!tf)continue;
  const tx=X(await tf.async('string')).documentElement;const si=kid(tx,'tableStyleInfo');
  m.tables.push({ref:decRange(tx.getAttribute('ref')),hdr:+(tx.getAttribute('headerRowCount')??1),tot:+(tx.getAttribute('totalsRowCount')||0),
   style:si?si.getAttribute('name'):'TableStyleMedium2',rows:si?si.getAttribute('showRowStripes')!=='0':true,cols:si&&si.getAttribute('showColumnStripes')==='1',first:si&&si.getAttribute('showFirstColumn')==='1',last:si&&si.getAttribute('showLastColumn')==='1'})}
 return m;
}

/* ölçülər */
function colPx(sh,c){
 if(sh.ex){const col=sh.ex.getColumn(c+1);if(col.hidden)return 0;const w=col.width!=null?col.width:(sh.meta&&sh.meta.defColW)||8.43;return Math.round(Math.max(0,w)*7+5)}
 const cc=sh.ws['!cols']&&sh.ws['!cols'][c];if(cc){if(cc.hidden)return 0;if(cc.wpx)return Math.round(cc.wpx);if(cc.wch)return Math.round(cc.wch*7+5);if(cc.width)return Math.round(cc.width*7+5)}
 return S.kind==='csv'?90:64;
}
function rowPx(sh,r){
 if(sh.ex){const row=sh.ex.findRow?sh.ex.findRow(r+1):null;if(row&&row.hidden)return 0;if(row&&row.height)return Math.round(row.height*4/3);}
 else{const rr=sh.ws['!rows']&&sh.ws['!rows'][r];if(rr){if(rr.hidden)return 0;if(rr.hpx)return Math.round(rr.hpx);if(rr.hpt)return Math.round(rr.hpt*4/3)}}
 return Math.round(((sh.meta&&sh.meta.defRowH)||15)*4/3);
}

/* ---------- şəbəkə HTML ---------- */
const MAXR=5000,MAXC=200;
function usedRange(sh){
 let er=0,ec=0;const ref=sh.ws&&sh.ws['!ref'];if(ref){const d=XLSX.utils.decode_range(ref);er=d.e.r;ec=d.e.c}
 if(sh.ex){er=Math.max(er,(sh.ex.rowCount||1)-1);ec=Math.max(ec,(sh.ex.columnCount||1)-1)}
 if(sh.anch){er=Math.max(er,sh.anch.r);ec=Math.max(ec,sh.anch.c)}
 return{er,ec};
}
function buildGrid(sh){
 const ws=sh.ws||{};const ur=usedRange(sh);let note='';
 const nC=Math.min(ur.ec+1+(S.kind==='csv'?0:6),MAXC);
 /* telefon yaddaşı: xana sayı ilə məhdudlaşdır, "Daha çox" ilə artır */
 const k=1+(sh.more||0),capR=Math.min(MAXR*k,Math.max(300,Math.floor(60000*k/Math.max(1,nC))));
 const nR=Math.min(ur.er+1+(S.kind==='csv'?0:20),capR);
 let more=false;
 if(ur.er+1>capR||ur.ec+1>MAXC){note=`Böyük vərəq — ${ur.er+1} sətirdən ilk ${capR}${ur.ec+1>MAXC?` və ${MAXC} sütun`:''} göstərilir.`;more=ur.er+1>capR}
 sh.nR=nR;sh.nC=nC;
 const cw=[],rh=[];for(let c=0;c<nC;c++)cw.push(colPx(sh,c));for(let r=0;r<nR;r++)rh.push(rowPx(sh,r));sh.cw=cw;sh.rh=rh;
 /* birləşmələr */
 const skip=new Set(),span={};
 for(const m of (ws['!merges']||[])){if(m.s.r>=nR||m.s.c>=nC)continue;
  let rs=0,cs=0;for(let r=m.s.r;r<=Math.min(m.e.r,nR-1);r++)if(rh[r])rs++;for(let c=m.s.c;c<=Math.min(m.e.c,nC-1);c++)if(cw[c])cs++;
  span[m.s.r+','+m.s.c]={rs:Math.max(1,rs),cs:Math.max(1,cs),m};
  for(let r=m.s.r;r<=m.e.r;r++)for(let c=m.s.c;c<=m.e.c;c++)if(r!==m.s.r||c!==m.s.c)skip.add(r+','+c)}
 sh.span=span;
 const cf=S.kind==='xlsx'?computeCF(sh,nR,nC):{};
 const tbl=sh.meta?tableStyles(sh):{};
 const meta=sh.meta||{};
 let h=`<table class="xlt${meta.grid===false?' ng':''}" id="xlt"><colgroup><col style="width:42px">`;
 for(let c=0;c<nC;c++)if(cw[c])h+=`<col style="width:${cw[c]}px">`;
 h+='</colgroup><thead><tr><th></th>';
 for(let c=0;c<nC;c++)if(cw[c])h+=`<th data-c="${c}">${colName(c)}</th>`;
 h+='</tr></thead><tbody>';
 const df=S.defFont;
 for(let r=0;r<nR;r++){
  if(!rh[r])continue;
  h+=`<tr style="height:${rh[r]}px"><th data-r="${r}">${r+1}</th>`;
  for(let c=0;c<nC;c++){
   if(!cw[c])continue;const k=r+','+c;if(skip.has(k))continue;
   const sp=span[k];
   h+=cellHtml(sh,r,c,sp,cf[k],tbl[k],ws,nC,cw,skip);
  }
  h+='</tr>';
 }
 h+='</tbody></table>';
 return{table:h,note,more};
}

/* xananın mətni, üslubu */
function cellText(cell){
 if(!cell)return'';
 if(cell.w!=null&&cell.t!=='s'&&cell.t!=='str')return cell.w;
 if(cell.t==='b')return cell.v?'TRUE':'FALSE';
 if(cell.t==='e')return cell.w||'#ERR';
 if(cell.v==null)return'';
 if(cell.t==='n'&&cell.z&&typeof XLSX!=='undefined'){try{return XLSX.SSF.format(cell.z,cell.v)}catch(e){}}
 return String(cell.v);
}
function exStyle(sh,r,c){
 if(!sh.ex)return null;const row=sh.ex.findRow?sh.ex.findRow(r+1):null;
 if(row){const cell=row.findCell?row.findCell(c+1):row.getCell(c+1);if(cell)return{st:cell.style||{},cell}}
 const col=sh.ex.getColumn(c+1);if(col&&col.style&&Object.keys(col.style).length)return{st:col.style,cell:null};
 return null;
}
function fontCss(fo,defSize){
 let s='';if(!fo)return s;
 if(fo.bold)s+='font-weight:700;';if(fo.italic)s+='font-style:italic;';
 const dec=[];if(fo.underline)dec.push('underline');if(fo.strike)dec.push('line-through');if(dec.length)s+=`text-decoration:${dec.join(' ')};`;
 if(fo.size&&fo.size!==defSize)s+=`font-size:${(fo.size*4/3).toFixed(2)}px;`;
 if(fo.name&&fo.name!=='Calibri')s+=`font-family:'${String(fo.name).replace(/'/g,'')}',Calibri,Carlito,Roboto,sans-serif;`;
 const col=colorCss(fo.color);if(col)s+=`color:${col};`;
 if(fo.vertAlign==='superscript')s+='vertical-align:super;font-size:smaller;';else if(fo.vertAlign==='subscript')s+='vertical-align:sub;font-size:smaller;';
 return s;
}
function fillCss(fi){
 if(!fi)return'';
 if(fi.type==='pattern'){if(!fi.pattern||fi.pattern==='none')return'';const fg=colorCss(fi.fgColor)||(fi.pattern==='solid'?'':'#000'),bg=colorCss(fi.bgColor);
  if(fi.pattern==='solid')return fg?`background:${fg};`:(bg?`background:${bg};`:'');
  return`background:${bg||'#fff'} repeating-linear-gradient(45deg,${fg} 0 1px,transparent 1px 4px);`}
 if(fi.type==='gradient'&&fi.stops&&fi.stops.length){return`background:linear-gradient(${90-(fi.degree||0)}deg,${fi.stops.map(s=>colorCss(s.color)+' '+Math.round(s.position*100)+'%').join(',')});`}
 return'';
}
const BW={thin:'1px solid',hair:'1px dotted',dotted:'1px dotted',dashed:'1px dashed',dashDot:'1px dashed',dashDotDot:'1px dashed',medium:'2px solid',mediumDashed:'2px dashed',mediumDashDot:'2px dashed',mediumDashDotDot:'2px dashed',slantDashDot:'2px dashed',thick:'3px solid',double:'3px double'};
function borderCss(side,b){if(!b||!b.style)return'';return`border-${side}:${BW[b.style]||'1px solid'} ${colorCss(b.color)||'#000'};`}
function plainStyle(cell){
 /* SheetJS cellStyles (xls/ods): yalnız fon */
 const s=cell&&cell.s;if(!s)return'';let o='';
 if(s.patternType==='solid'||s.fgColor){const c=s.fgColor;if(c){const h=c.rgb?(c.rgb.length===8?c.rgb.slice(2):c.rgb):c.theme!=null?tintHex(S.themeArr[c.theme]||'FFFFFF',c.tint||0):c.indexed!=null&&c.indexed<64?INDEXED[c.indexed]:'';if(h&&h!=='FFFFFF'||s.patternType==='solid'&&h)o+=`background:#${h};`}}
 return o;
}
function cellHtml(sh,r,c,sp,cfv,tbv,ws,nC,cw,skip){
 const addr=A1(r,c);const cell=ws[addr];
 const es=exStyle(sh,r,c);const s=es?es.st:{};
 let style='',cls=[];
 const fo=s.font,al=s.alignment||{},bo=s.border||{};
 let txt=cellText(cell),inner='';
 /* rich text */
 const v=es&&es.cell?es.cell.value:null;
 if(v&&typeof v==='object'&&v.richText){inner=v.richText.map(t=>`<span style="${esc(fontCss(t.font,S.defFont.size))}">${esc(t.text)}</span>`).join('')}
 if(sh.ex)style+=fontCss(fo,S.defFont.size);
 let fill=sh.ex?fillCss(s.fill):plainStyle(cell);
 /* cədvəl üslubu (xanada öz fonu yoxdursa) */
 if(tbv){if(!fill&&tbv.bg)fill=`background:${tbv.bg};`;if(tbv.color&&!(fo&&fo.color))style+=`color:${tbv.color};`;if(tbv.bold)style+='font-weight:700;';if(tbv.bt)style+=`border-top:${tbv.bt};`;if(tbv.bb)style+=`border-bottom:${tbv.bb};`}
 /* şərti formatlama */
 if(cfv){if(cfv.bg)fill=`background:${cfv.bg};`;if(cfv.color)style+=`color:${cfv.color};`;if(cfv.bold)style+='font-weight:700;';if(cfv.italic)style+='font-style:italic;';if(cfv.strike)style+='text-decoration:line-through;';if(cfv.hide)txt='',inner=''}
 style+=fill;
 const isNum=cell&&(cell.t==='n'||cell.t==='d');const isBool=cell&&(cell.t==='b'||cell.t==='e');
 let ha=al.horizontal;if(!ha||ha==='general')ha=isNum?'right':isBool?'center':'';
 if(ha==='centerContinuous')ha='center';if(ha==='distributed')ha='justify';if(ha==='fill')ha='left';
 if(ha)style+=`text-align:${ha};`;
 if(al.vertical)style+=`vertical-align:${al.vertical==='middle'||al.vertical==='center'?'middle':al.vertical==='top'?'top':al.vertical==='justify'||al.vertical==='distributed'?'middle':'bottom'};`;
 if(al.indent)style+=`padding-${ha==='right'?'right':'left'}:${3+al.indent*9}px;`;
 if(al.textRotation===255)style+='writing-mode:vertical-rl;text-orientation:upright;';
 const wrap=al.wrapText||al.shrinkToFit&&false;if(wrap)cls.push('wr');
 if(al.shrinkToFit)style+='font-size:smaller;';
 /* haşiyələr (birləşmədə kənar xanalardan) */
 if(sh.ex){
  if(sp){const m=sp.m;const rb=exStyle(sh,m.s.r,Math.min(m.e.c,nC-1)),bb=exStyle(sh,m.e.r,m.s.c);
   style+=borderCss('top',bo.top)+borderCss('left',bo.left)+borderCss('right',rb&&rb.st.border&&rb.st.border.right||bo.right)+borderCss('bottom',bb&&bb.st.border&&bb.st.border.bottom||bo.bottom)}
  else{style+=borderCss('top',bo.top)+borderCss('left',bo.left)+borderCss('right',bo.right)+borderCss('bottom',bo.bottom);
   /* qonşu xananın sol/üst haşiyəsi */
   const rn=!bo.right&&exStyle(sh,r,c+1);if(rn&&rn.st.border&&rn.st.border.left)style+=borderCss('right',rn.st.border.left);
   const dn=!bo.bottom&&exStyle(sh,r+1,c);if(dn&&dn.st.border&&dn.st.border.top)style+=borderCss('bottom',dn.st.border.top)}
 }
 /* mətn daşması: sola düzlənmiş, wrap olmayan mətn, qonşu boşdursa */
 if(!wrap&&!sp&&txt&&!isNum&&(!ha||ha==='left')){const nx=ws[A1(r,c+1)];if((!nx||nx.v==null||nx.v==='')&&!skip.has(r+','+(c+1)))cls.push('ov')}
 if(!wrap&&!sp&&txt&&ha==='center'){cls.push('ov')}
 /* data bar / ikon */
 let pre='';
 if(cfv&&cfv.bar){const b=cfv.bar;pre+=`<span class="db" style="width:calc(${(b.pct*100).toFixed(1)}% - 2px);background:linear-gradient(90deg,${b.color},${b.color}22)${b.neg?';left:auto;right:1px':''}"></span>`}
 if(cfv&&cfv.icon)pre+=iconSvg(cfv.icon.set,cfv.icon.i,cfv.icon.n);
 /* link */
 if(cell&&cell.l&&cell.l.Target){const t=cell.l.Target;const inside=t.startsWith('#');
  txt=txt||t;inner=`<a ${inside?`data-go="${esc(t.slice(1))}" href="javascript:void 0"`:`href="${esc(/^[a-z]+:/i.test(t)?t:'https://'+t)}" target="_blank" rel="noopener"`} style="color:inherit">${inner||esc(txt)}</a>`;
  if(!(fo&&fo.color))style+='color:#0563C1;';if(!(fo&&fo.underline))style+='text-decoration:underline;'}
 if(cell&&cell.c&&cell.c.length)cls.push('cm');
 if(sh.meta&&(r<sh.meta.fr||c<sh.meta.fc))cls.push('fz'),cls.push(r<sh.meta.fr?'fzr':'',c<sh.meta.fc?'fzc':'');
 const attrs=`data-a="${addr}"${sp?` rowspan="${sp.rs}" colspan="${sp.cs}"`:''}${cls.length?` class="${cls.filter(Boolean).join(' ')}"`:''}${style?` style="${esc(style)}"`:''}`;
 return`<td ${attrs}>${pre}${pre?`<span class="tx">${inner||esc(txt)}</span>`:(inner||esc(txt))}</td>`;
}

/* ---------- ikon setləri ---------- */
const ICONS={
 Arrows:['#C00000:d','#FFC000:r','#00B050:u','#FFC000:dr','#FFC000:ur'],ArrowsGray:['#808080:d','#808080:r','#808080:u','#808080:dr','#808080:ur'],
 TrafficLights1:['#C00000:o','#FFC000:o','#00B050:o','#000:o'],TrafficLights2:['#C00000:o','#FFC000:o','#00B050:o'],Signs:['#C00000:dia','#FFC000:tri','#00B050:o'],
 Symbols:['#C00000:x','#FFC000:!','#00B050:v'],Symbols2:['#C00000:x','#FFC000:!','#00B050:v'],Flags:['#C00000:f','#FFC000:f','#00B050:f'],
 Stars:['#bbb:s','#FFC000:sh','#FFC000:s'],Triangles:['#C00000:td','#FFC000:dash','#00B050:tu'],RedToBlack:['#000:o','#808080:o','#E6B8B7:o','#C00000:o'],
 Rating:['#4472C4:b1','#4472C4:b2','#4472C4:b3','#4472C4:b4','#4472C4:b5'],Quarters:['#4472C4:q0','#4472C4:q1','#4472C4:q2','#4472C4:q3','#4472C4:q4'],Boxes:['#4472C4:x1','#4472C4:x2','#4472C4:x3','#4472C4:x4','#4472C4:x5']
};
function iconSvg(set,i,n){
 const key=set.replace(/^\d/,'');const fam=ICONS[key]||ICONS.TrafficLights1;
 let spec;
 if(/Arrows/.test(key)){const seqs={3:[0,1,2],4:[0,3,4,2],5:[0,3,1,4,2]};spec=fam[(seqs[n]||seqs[3])[i]]}
 else if(/Rating|Quarters|Boxes/.test(key)){spec=fam[Math.round(i*(4/(n-1)))]||fam[0]}
 else spec=fam[Math.min(i,fam.length-1)];
 const [col,shape]=spec.split(':');const w=14;let p='';
 switch(shape){
  case'u':p=`<path d="M7 1L13 8H9V13H5V8H1Z" fill="${col}"/>`;break;case'd':p=`<path d="M7 13L13 6H9V1H5V6H1Z" fill="${col}"/>`;break;
  case'r':p=`<path d="M13 7L6 1V5H1V9H6V13Z" fill="${col}"/>`;break;case'ur':p=`<path d="M12 2V10L9 7L3 13L1 11L7 5L4 2Z" fill="${col}"/>`;break;
  case'dr':p=`<path d="M12 12H4L7 9L1 3L3 1L9 7L12 4Z" fill="${col}"/>`;break;
  case'dia':p=`<path d="M7 1L13 7L7 13L1 7Z" fill="${col}"/>`;break;case'tri':case'tu':p=`<path d="M7 2L13 12H1Z" fill="${col}"/>`;break;case'td':p=`<path d="M7 12L13 2H1Z" fill="${col}"/>`;break;
  case'dash':p=`<rect x="2" y="5.5" width="10" height="3" fill="${col}"/>`;break;
  case'x':p=`<circle cx="7" cy="7" r="6" fill="${col}"/><path d="M4.5 4.5L9.5 9.5M9.5 4.5L4.5 9.5" stroke="#fff" stroke-width="1.8"/>`;break;
  case'!':p=`<circle cx="7" cy="7" r="6" fill="${col}"/><path d="M7 3.5V8" stroke="#fff" stroke-width="1.8"/><circle cx="7" cy="10.3" r="1" fill="#fff"/>`;break;
  case'v':p=`<circle cx="7" cy="7" r="6" fill="${col}"/><path d="M4 7.2L6.2 9.4L10 4.8" stroke="#fff" stroke-width="1.8" fill="none"/>`;break;
  case'f':p=`<path d="M3 1V13" stroke="#555"/><path d="M3 1.5H12L9.5 4.5L12 7.5H3Z" fill="${col}"/>`;break;
  case's':case'sh':p=`<path d="M7 1L8.8 5.2L13 5.5L9.8 8.4L10.8 13L7 10.6L3.2 13L4.2 8.4L1 5.5L5.2 5.2Z" fill="${shape==='s'?col:'#ddd'}" stroke="${col}"/>${shape==='sh'?`<path d="M7 1L5.2 5.2L1 5.5L4.2 8.4L3.2 13L7 10.6Z" fill="${col}"/>`:''}`;break;
  case'b1':case'b2':case'b3':case'b4':case'b5':{const k=+shape[1];p=[0,1,2,3].map(j=>`<rect x="${1+j*3.3}" y="${10-j*3}" width="2.4" height="${3+j*3}" fill="${j<k-1?col:'#ccc'}"/>`).join('');break}
  case'q0':case'q1':case'q2':case'q3':case'q4':{const k=+shape[1];p=`<circle cx="7" cy="7" r="6" fill="#fff" stroke="${col}"/>`+(k===4?`<circle cx="7" cy="7" r="6" fill="${col}"/>`:k?`<path d="M7 7V1A6 6 0 ${k>2?1:0} 1 ${7+6*Math.sin(k*Math.PI/2)} ${7-6*Math.cos(k*Math.PI/2)}Z" fill="${col}"/>`:'');break}
  case'x1':case'x2':case'x3':case'x4':case'x5':{const k=+shape[1];p=[0,1,2,3].map(j=>`<rect x="${1+(j%2)*6.5}" y="${1+Math.floor(j/2)*6.5}" width="5.5" height="5.5" fill="${j<k-1?col:'#ddd'}"/>`).join('');break}
  default:p=`<circle cx="7" cy="7" r="6" fill="${col}"/>`;
 }
 return`<svg class="ic" width="${w}" height="${w}" viewBox="0 0 14 14">${p}</svg>`;
}

/* ---------- şərti formatlama ---------- */
function numAt(ws,r,c){const x=ws[A1(r,c)];return x&&x.t==='n'?x.v:null}
function cfvoVal(cfvo,nums,r){
 const t=cfvo.type,v=cfvo.value;
 if(t==='min')return Math.min(...nums);if(t==='max')return Math.max(...nums);
 if(t==='num')return +v;if(t==='percent'){const mn=Math.min(...nums),mx=Math.max(...nums);return mn+(mx-mn)*(+v)/100}
 if(t==='percentile'){const a=nums.slice().sort((x,y)=>x-y);const k=(a.length-1)*(+v)/100,f=Math.floor(k);return a[f]+(a[Math.min(f+1,a.length-1)]-a[f])*(k-f)}
 if(t==='formula'){const n=+v;return isFinite(n)?n:Math.min(...nums)}
 if(t==='autoMin')return Math.min(0,...nums);if(t==='autoMax')return Math.max(0,...nums);
 return +v;
}
function lerpColor(a,b,t){const A=[0,2,4].map(i=>parseInt(a.substr(i+1,2),16)),B=[0,2,4].map(i=>parseInt(b.substr(i+1,2),16));return'#'+A.map((x,i)=>Math.round(x+(B[i]-x)*t).toString(16).padStart(2,'0')).join('')}
function dxf(style){const o={};if(!style)return o;
 if(style.fill){const f=style.fill;const c=colorCss(f.bgColor)||colorCss(f.fgColor);if(c)o.bg=c}
 if(style.font){const f=style.font;const c=colorCss(f.color);if(c)o.color=c;if(f.bold)o.bold=true;if(f.italic)o.italic=true;if(f.strike)o.strike=true}
 return o}
function computeCF(sh,nR,nC){
 const out={};if(!sh.ex||!sh.ex.conditionalFormattings)return out;
 const ws=sh.ws||{};
 const blocks=[];
 for(const cf of sh.ex.conditionalFormattings){for(const rule of cf.rules||[])blocks.push({ref:cf.ref,rule})}
 blocks.sort((a,b)=>(a.rule.priority||99)-(b.rule.priority||99));
 for(const {ref,rule} of blocks){
  const ranges=String(ref).split(/\s+/).map(decRange).filter(Boolean);
  const cells=[];for(const g of ranges)for(let r=g.s.r;r<=Math.min(g.e.r,nR-1);r++)for(let c=g.s.c;c<=Math.min(g.e.c,nC-1);c++)cells.push([r,c]);
  if(!cells.length)continue;
  const nums=cells.map(([r,c])=>numAt(ws,r,c)).filter(v=>v!=null);
  const put=(r,c,o)=>{const k=r+','+c;const cur=out[k]||(out[k]={});for(const x in o)if(cur[x]===undefined)cur[x]=o[x]};
  const t=rule.type;
  try{
  if(t==='colorScale'&&nums.length){
   const pts=rule.cfvo.map(v=>cfvoVal(v,nums)),cols=(rule.color||[]).map(colorCss);
   for(const [r,c] of cells){const v=numAt(ws,r,c);if(v==null)continue;let col;
    if(v<=pts[0])col=cols[0];else if(v>=pts[pts.length-1])col=cols[cols.length-1];
    else for(let i=0;i<pts.length-1;i++)if(v<=pts[i+1]){col=lerpColor(cols[i],cols[i+1],(v-pts[i])/((pts[i+1]-pts[i])||1));break}
    put(r,c,{bg:col})}
  }else if(t==='dataBar'&&nums.length){
   const lo=cfvoVal(rule.cfvo&&rule.cfvo[0]||{type:'min'},nums),hi=cfvoVal(rule.cfvo&&rule.cfvo[1]||{type:'max'},nums);
   const col=colorCss(rule.color)||'#638EC6';const mn=Math.min(0,lo);
   for(const [r,c] of cells){const v=numAt(ws,r,c);if(v==null)continue;const pct=Math.max(.02,Math.min(1,(v-mn)/((hi-mn)||1)));put(r,c,{bar:{pct,color:col,neg:v<0},hide:rule.showValue===false})}
  }else if(t==='iconSet'&&nums.length){
   const set=rule.iconSet||'3TrafficLights1';const n=parseInt(set)||3;const th=(rule.cfvo||[]).map(v=>cfvoVal(v,nums));
   for(const [r,c] of cells){const v=numAt(ws,r,c);if(v==null)continue;let i=0;for(let k=1;k<th.length;k++)if(v>=th[k])i=k;if(rule.reverse)i=n-1-i;put(r,c,{icon:{set,i,n},hide:rule.showValue===false})}
  }else{
   const style=dxf(rule.style);if(!Object.keys(style).length)continue;
   const test=cfTest(rule,ws,cells,nums,ranges[0]);
   for(const [r,c] of cells)if(test(r,c))put(r,c,style);
  }}catch(e){console.warn('CF',t,e)}
 }
 return out;
}
function cfTest(rule,ws,cells,nums,g0){
 const t=rule.type,val=(r,c)=>{const x=ws[A1(r,c)];return x?x.v:null};
 const f=(rule.formulae||[]).map(x=>String(x));
 const evalAt=(expr,r,c)=>evalFormula(shiftRel(expr,r-g0.s.r,c-g0.s.c),S.cur,r,c);
 switch(t){
  case'cellIs':{const op=rule.operator;return(r,c)=>{const v=val(r,c);if(v==null||v==='')return false;const a=evalAt(f[0],r,c),b=f[1]!=null?evalAt(f[1],r,c):null;
   switch(op){case'greaterThan':return v>a;case'lessThan':return v<a;case'greaterThanOrEqual':return v>=a;case'lessThanOrEqual':return v<=a;case'equal':return v==a;case'notEqual':return v!=a;case'between':return v>=Math.min(a,b)&&v<=Math.max(a,b);case'notBetween':return v<Math.min(a,b)||v>Math.max(a,b)}return false}}
  case'expression':return(r,c)=>{const x=evalAt(f[0],r,c);return x===true||(typeof x==='number'&&x!==0)};
  case'top10':{const a=nums.slice().sort((x,y)=>rule.bottom?x-y:y-x);const k=rule.percent?Math.max(1,Math.floor(a.length*rule.rank/100)):rule.rank;const lim=a[Math.min(a.length,k)-1];return(r,c)=>{const v=numAt(ws,r,c);return v!=null&&(rule.bottom?v<=lim:v>=lim)}}
  case'aboveAverage':{const avg=nums.reduce((a,b)=>a+b,0)/(nums.length||1);const below=rule.aboveAverage===false;return(r,c)=>{const v=numAt(ws,r,c);return v!=null&&(below?(rule.equalAverage?v<=avg:v<avg):(rule.equalAverage?v>=avg:v>avg))}}
  case'containsText':{const tx=String(rule.text||'').toLowerCase(),op=rule.operator;return(r,c)=>{const v=String(val(r,c)??'').toLowerCase();return op==='notContains'?!v.includes(tx):op==='beginsWith'?v.startsWith(tx):op==='endsWith'?v.endsWith(tx):v.includes(tx)}}
  case'duplicateValues':case'uniqueValues':{const cnt={};for(const [r,c] of cells){const v=val(r,c);if(v!=null&&v!=='')cnt[v]=(cnt[v]||0)+1}return(r,c)=>{const v=val(r,c);if(v==null||v==='')return false;return t==='duplicateValues'?cnt[v]>1:cnt[v]===1}}
  case'containsBlanks':return(r,c)=>{const v=val(r,c);return v==null||v===''};
  case'notContainsBlanks':return(r,c)=>{const v=val(r,c);return!(v==null||v==='')};
  case'containsErrors':return(r,c)=>{const x=ws[A1(r,c)];return!!x&&x.t==='e'};
  case'notContainsErrors':return(r,c)=>{const x=ws[A1(r,c)];return!(x&&x.t==='e')};
 }
 return()=>false;
}

/* ---------- Excel cədvəlləri (ListObject) ---------- */
function tableStyles(sh){
 const out={};const T=S.theme||{};
 for(const t of (sh.meta.tables||[])){
  if(!t.ref)continue;const m=/TableStyle(Light|Medium|Dark)(\d+)/.exec(t.style||'');if(!m)continue;
  const fam=m[1],n=+m[2];const g=Math.floor((n-1)/7),a=(n-1)%7;
  const acc=a===0?(fam==='Dark'?'000000':'000000'):T['accent'+a]||'4472C4';
  const tint=(h,k)=>'#'+tintHex(h,k);
  let hdr={},b1=null,b2=null,bt=null,bb=null,tot={};
  if(fam==='Light'){if(g===0){hdr={bold:true,bb:`1px solid #${acc}`};b1=tint(acc,a?.8:.85)}else if(g===1){hdr={bold:true,bb:`1px solid #${acc}`};b1=tint(acc,a?.8:.85);bt=`1px solid ${tint(acc,.4)}`}else{hdr={bg:'#'+acc,color:'#fff',bold:true};b1=tint(acc,a?.8:.85);bt=`1px solid ${tint(acc,.4)}`}}
  else if(fam==='Medium'){if(g===0){hdr={bg:'#'+acc,color:'#fff',bold:true};b1=tint(acc,a?.8:.75);b2=a?'#fff':'#fff';bt=`1px solid ${tint(acc,.4)}`}
   else if(g===1){hdr={bg:'#'+acc,color:'#fff',bold:true};b1=tint(acc,a?.6:.65);b2=tint(acc,a?.8:.85);bt='1px solid #fff'}
   else if(g===2){hdr={bg:'#000',color:'#fff',bold:true};b1=a?tint(acc,.6):'#bfbfbf';b2=a?tint(acc,.8):'#d9d9d9'}
   else{hdr={bg:tint(acc,.6),bold:true};b1=tint(acc,.6);b2=tint(acc,.8);bt='1px solid #fff'}}
  else{/* Dark */hdr={bg:'#000',color:'#fff',bold:true};const d='#'+tintHex(acc,-.25);b1=g?tint(acc,.6):d;b2=g?tint(acc,.8):'#'+tintHex(acc,-.5);if(!g)hdr.colorBody='#fff'}
  const {s,e}=t.ref;
  for(let r=s.r;r<=e.r;r++)for(let c=s.c;c<=e.c;c++){
   const k=r+','+c;const isH=r<s.r+t.hdr,isT=t.tot&&r>e.r-t.tot;const i=r-s.r-t.hdr;
   let o={};
   if(isH)o={bg:hdr.bg,color:hdr.color,bold:hdr.bold,bb:hdr.bb};
   else if(isT)o={bold:true,bt:`2px double #${acc}`,bg:b2||null};
   else{o.bg=t.rows?(i%2===0?b1:b2):b2;if(t.cols&&(c-s.c)%2===0)o.bg=b1;if(bt)o.bt=bt;if(hdr.colorBody)o.color=hdr.colorBody;
    if((t.first&&c===s.c)||(t.last&&c===e.c))o.bold=true}
   out[k]=o;
  }
 }
 return out;
}

/* ---------- dondurulmuş panellər ---------- */
function layoutFrozen(sh){
 const m=sh.meta;if(!m||(!m.fr&&!m.fc))return;
 const t=$('#xlt');if(!t)return;
 const hdrH=t.tHead.rows[0].offsetHeight;
 const rowTop={};let y=hdrH;for(const tr of t.tBodies[0].rows){const r=+tr.cells[0].dataset.r;rowTop[r]=y;y+=tr.offsetHeight;if(r>=m.fr)break}
 const colLeft={};let x=t.tHead.rows[0].cells[0].offsetWidth;for(const th of [...t.tHead.rows[0].cells].slice(1)){const c=+th.dataset.c;colLeft[c]=x;x+=th.offsetWidth;if(c>=m.fc)break}
 for(const td of t.querySelectorAll('td.fz')){const a=decA1(td.dataset.a);let s='';
  if(a.r<m.fr){s+=`top:${rowTop[a.r]}px;`}if(a.c<m.fc){s+=`left:${colLeft[a.c]}px;`}
  if(!/background/.test(td.getAttribute('style')||''))s+='background:#fff;';
  td.style.cssText+=s;if(a.r<m.fr&&a.c<m.fc)td.style.zIndex=4}
 /* sətir/sütun başlıqları da */
 for(const th of t.querySelectorAll('tbody th')){const r=+th.dataset.r;if(r<m.fr){th.style.top=rowTop[r]+'px';th.style.zIndex=5}}
 for(const th of t.querySelectorAll('thead th[data-c]')){const c=+th.dataset.c;if(c<m.fc){th.style.left=colLeft[c]+'px';th.style.zIndex=5}}
}

/* ---------- rəsmlər: qrafik, şəkil, fiqur ---------- */
function geom(){
 const t=$('#xlt');const hdr=t.tHead.rows[0];const colL=[],rowT=[];
 const x0=hdr.cells[0].offsetWidth;let x=x0;const sh=S.sheets[S.cur];
 const ths=[...hdr.cells].slice(1);let k=0;
 for(let c=0;c<sh.nC;c++){colL[c]=x;if(sh.cw[c]){const th=ths[k++];x+=th?th.offsetWidth:sh.cw[c]}}colL[sh.nC]=x;
 let y=hdr.offsetHeight;const rows=t.tBodies[0].rows;let j=0;
 for(let r=0;r<sh.nR;r++){rowT[r]=y;if(sh.rh[r]){const tr=rows[j++];y+=tr?tr.offsetHeight:sh.rh[r]}}rowT[sh.nR]=y;
 const X=(c,off)=>(c<=sh.nC?colL[Math.min(c,sh.nC)]:colL[sh.nC]+(c-sh.nC)*64)+(off||0)/EMU;
 const Y=(r,off)=>(r<=sh.nR?rowT[Math.min(r,sh.nR)]:rowT[sh.nR]+(r-sh.nR)*20)+(off||0)/EMU;
 return{X,Y};
}
async function drawDrawings(sh){
 const m=sh.meta;const layer=$('#xld');if(!m||!m.drawing||!layer)return;
 const dp=m.drawing;const f=S.zip.file(dp);if(!f)return;
 const dx=X(await f.async('string'));const dr=await rels(S.zip,dp);
 const G=geom();
 const anchors=[...dx.documentElement.children].filter(a=>/Anchor$/.test(a.localName));
 /* anchor-lar görünən sahədən kənardadırsa şəbəkəni genişləndir */
 let need=false;for(const a of anchors){const to=kid(a,'to');if(to){const r=+kid(to,'row').textContent,c=+kid(to,'col').textContent;if(r>=sh.nR||c>=sh.nC){sh.anch={r:Math.max(sh.anch?sh.anch.r:0,r+1),c:Math.max(sh.anch?sh.anch.c:0,c+1)};need=true}}}
 if(need&&!sh._grown){sh._grown=true;const html=buildGrid(sh);$('#xlz').innerHTML=html.table+'<div class="xld" id="xld"></div>';layoutFrozen(sh);return drawDrawings(sh)}
 for(const a of anchors){
  let x,y,w,h;
  const fr=kid(a,'from'),to=kid(a,'to'),pos=kid(a,'pos'),ext=kid(a,'ext');
  const cell=el=>({c:+kid(el,'col').textContent,co:+kid(el,'colOff').textContent,r:+kid(el,'row').textContent,ro:+kid(el,'rowOff').textContent});
  if(fr){const p=cell(fr);x=G.X(p.c,p.co);y=G.Y(p.r,p.ro)}else if(pos){x=+pos.getAttribute('x')/EMU;y=+pos.getAttribute('y')/EMU}
  if(to){const q=cell(to);w=G.X(q.c,q.co)-x;h=G.Y(q.r,q.ro)-y}else if(ext){w=+ext.getAttribute('cx')/EMU;h=+ext.getAttribute('cy')/EMU}
  if(!(w>0&&h>0))continue;
  for(const obj of a.children){if(['from','to','pos','ext','clientData'].includes(obj.localName))continue;
   const el=await drawObj(resolveAC(obj),dr,dp,w,h);if(!el)continue;
   el.style.position='absolute';el.style.left=x+'px';el.style.top=y+'px';if(!el.style.width)el.style.width=w+'px';if(!el.style.height)el.style.height=h+'px';layer.appendChild(el)}
 }
}
/* mc:AlternateContent: dəstəklədiyimiz Choice, yoxsa Fallback */
function resolveAC(el){
 if(el.localName!=='AlternateContent')return el;
 const choice=kid(el,'Choice');if(choice&&choice.firstElementChild){const g=dsc(choice,'graphicData');if(!g||/chart/.test(g.getAttribute('uri')||''))return choice.firstElementChild}
 const fb=kid(el,'Fallback');return fb&&fb.firstElementChild||(choice&&choice.firstElementChild);
}
async function drawObj(o,dr,dp,w,h){
 const n=o.localName;
 if(n==='graphicFrame'){
  const gd=dsc(o,'graphicData');if(!gd)return null;
  const ch=[...gd.children][0];if(!ch)return null;
  const rid=ch.getAttribute('r:id')||ch.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
  const rel=dr[rid];if(!rel)return null;const cf=S.zip.file(rel.t);if(!cf||!window.FAChart)return null;
  try{return await FAChart.render(await cf.async('string'),{zip:S.zip,path:rel.t,width:Math.round(w),height:Math.round(h),workbook:S.wb})}catch(e){console.warn('chart',e);return null}
 }
 if(n==='pic'){
  const blip=dsc(o,'blip');if(!blip)return null;
  const rid=blip.getAttribute('r:embed')||blip.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','embed');
  const rel=dr[rid];if(!rel)return null;const mf=S.zip.file(rel.t);if(!mf)return null;
  const e=ext(rel.t);let url=null;
  if((e==='emf'||e==='wmf')&&window.FAMeta)url=await FAMeta.toUrl(await mf.async('uint8array'),e);
  if(!url){const mime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',bmp:'image/bmp',svg:'image/svg+xml',webp:'image/webp',tif:'image/tiff',tiff:'image/tiff'}[e]||'';url=objUrl(new Blob([await mf.async('uint8array')],{type:mime}))}
  const img=document.createElement('img');img.src=url;img.alt='';img.style.objectFit='fill';
  const sp=shp(kid(o,'spPr'));if(sp.ln)img.style.border=sp.ln;
  const rot=xfrmRot(o);if(rot)img.style.transform=`rotate(${rot}deg)`;
  return img;
 }
 if(n==='sp'||n==='cxnSp')return shapeEl(o,w,h);
 if(n==='grpSp'){
  const d=document.createElement('div');d.style.position='absolute';
  const gx=dsc(kid(o,'grpSpPr'),'xfrm');let sx=1,sy=1,ox=0,oy=0,chx=0,chy=0;
  if(gx){const ext=kid(gx,'ext'),che=kid(gx,'chExt'),cho=kid(gx,'chOff'),off=kid(gx,'off');
   if(ext&&che){sx=(+ext.getAttribute('cx')||1)/(+che.getAttribute('cx')||1);sy=(+ext.getAttribute('cy')||1)/(+che.getAttribute('cy')||1)}
   if(off){ox=+off.getAttribute('x');oy=+off.getAttribute('y')}if(cho){chx=+cho.getAttribute('x');chy=+cho.getAttribute('y')}}
  for(const c of o.children){if(/^(nvGrpSpPr|grpSpPr)$/.test(c.localName))continue;const cc=resolveAC(c);
   const xf=dsc(kid(cc,'spPr')||kid(cc,'grpSpPr')||cc,'xfrm');if(!xf)continue;const off=kid(xf,'off'),ex2=kid(xf,'ext');if(!off||!ex2)continue;
   const cw=+ex2.getAttribute('cx')*sx/EMU,chh=+ex2.getAttribute('cy')*sy/EMU;
   const el=await drawObj(cc,dr,dp,cw,chh);if(!el)continue;
   el.style.position='absolute';el.style.left=((+off.getAttribute('x')-chx)*sx+ox-ox)/EMU+'px';el.style.top=((+off.getAttribute('y')-chy)*sy)/EMU+'px';
   if(!el.style.width)el.style.width=cw+'px';if(!el.style.height)el.style.height=chh+'px';d.appendChild(el)}
  return d;
 }
 return null;
}
function xfrmRot(o){const x=dsc(o,'xfrm');return x&&x.getAttribute('rot')?+x.getAttribute('rot')/60000:0}
function themeHexOf(el){if(!el||!window.FAChart)return null;return FAChart.colorOf(el,S.theme)}
function shp(spPr,style){
 const o={};
 const ref=(n)=>style&&kid(style,n);
 if(spPr&&kid(spPr,'noFill'))o.fill='transparent';
 else{const sf=spPr&&kid(spPr,'solidFill');if(sf)o.fill=themeHexOf(sf);
  else{const gf=spPr&&kid(spPr,'gradFill');if(gf){const st=[...gf.getElementsByTagNameNS('*','gs')].map(g=>themeHexOf(g)+' '+(+g.getAttribute('pos')/1000)+'%');o.fill=`linear-gradient(180deg,${st.join(',')})`}
   else if(ref('fillRef')&&+ref('fillRef').getAttribute('idx')>0)o.fill=themeHexOf(ref('fillRef'))}}
 const ln=spPr&&kid(spPr,'ln');
 if(ln&&kid(ln,'noFill'))o.ln='none';
 else{let c=ln&&kid(ln,'solidFill')?themeHexOf(kid(ln,'solidFill')):null;if(!c&&ref('lnRef')&&+ref('lnRef').getAttribute('idx')>0)c=themeHexOf(ref('lnRef'));
  const w=ln&&ln.getAttribute('w')?Math.max(1,+ln.getAttribute('w')/EMU):(c?1:0);
  const dash=ln&&kid(ln,'prstDash')&&kid(ln,'prstDash').getAttribute('val')!=='solid'?'dashed':'solid';
  if(c)o.ln=`${w.toFixed(1)}px ${dash} ${c}`,o.lnC=c,o.lnW=w}
 if(style&&ref('fontRef'))o.font=themeHexOf(ref('fontRef'));
 return o;
}
function shapeEl(o,w,h){
 const spPr=kid(o,'spPr'),style=kid(o,'style');const sp=shp(spPr,style);
 const geomEl=dsc(spPr,'prstGeom');const g=geomEl?geomEl.getAttribute('val'):(dsc(spPr,'custGeom')?'rect':'rect');
 const d=document.createElement('div');d.className='shp';
 const rot=xfrmRot(o);const xf=dsc(spPr,'xfrm');const flipH=xf&&xf.getAttribute('flipH')==='1',flipV=xf&&xf.getAttribute('flipV')==='1';
 let tr=[];if(rot)tr.push(`rotate(${rot}deg)`);if(flipH)tr.push('scaleX(-1)');if(flipV)tr.push('scaleY(-1)');
 const isLine=o.localName==='cxnSp'||/^(line|straightConnector1|bentConnector\d|curvedConnector\d)$/.test(g);
 if(isLine){
  const c=sp.lnC||'#4472C4',lw=sp.lnW||1;const head=dsc(spPr,'tailEnd'),hh=head&&head.getAttribute('type')&&head.getAttribute('type')!=='none';
  d.innerHTML=`<svg width="${w}" height="${h}" style="overflow:visible;position:absolute;inset:0"><defs><marker id="ah${w|0}${h|0}" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0L6,3L0,6Z" fill="${c}"/></marker></defs><line x1="0" y1="0" x2="${w}" y2="${h}" stroke="${c}" stroke-width="${lw}"${hh?` marker-end="url(#ah${w|0}${h|0})"`:''}/></svg>`;
  d.style.overflow='visible';if(tr.length)d.style.transform=tr.join(' ');return d;
 }
 const fill=sp.fill||(dsc(o,'txBox')||o.querySelector&&kid(kid(o,'nvSpPr'),'cNvSpPr')&&kid(kid(o,'nvSpPr'),'cNvSpPr').getAttribute('txBox')==='1'?'#fff':'transparent');
 const svgShapes={ellipse:`<ellipse cx="50%" cy="50%" rx="50%" ry="50%"/>`,triangle:`<polygon points="${w/2},0 ${w},${h} 0,${h}"/>`,rtTriangle:`<polygon points="0,0 ${w},${h} 0,${h}"/>`,
  diamond:`<polygon points="${w/2},0 ${w},${h/2} ${w/2},${h} 0,${h/2}"/>`,rightArrow:`<polygon points="0,${h*.25} ${w-h/2},${h*.25} ${w-h/2},0 ${w},${h/2} ${w-h/2},${h} ${w-h/2},${h*.75} 0,${h*.75}"/>`,
  leftArrow:`<polygon points="${w},${h*.25} ${h/2},${h*.25} ${h/2},0 0,${h/2} ${h/2},${h} ${h/2},${h*.75} ${w},${h*.75}"/>`,upArrow:`<polygon points="${w*.25},${h} ${w*.25},${w/2} 0,${w/2} ${w/2},0 ${w},${w/2} ${w*.75},${w/2} ${w*.75},${h}"/>`,
  downArrow:`<polygon points="${w*.25},0 ${w*.25},${h-w/2} 0,${h-w/2} ${w/2},${h} ${w},${h-w/2} ${w*.75},${h-w/2} ${w*.75},0"/>`,
  hexagon:`<polygon points="${w*.25},0 ${w*.75},0 ${w},${h/2} ${w*.75},${h} ${w*.25},${h} 0,${h/2}"/>`,parallelogram:`<polygon points="${w*.25},0 ${w},0 ${w*.75},${h} 0,${h}"/>`,
  trapezoid:`<polygon points="${w*.25},0 ${w*.75},0 ${w},${h} 0,${h}"/>`,pentagon:`<polygon points="0,0 ${w-h/2},0 ${w},${h/2} ${w-h/2},${h} 0,${h}"/>`,
  chevron:`<polygon points="0,0 ${w-h/2},0 ${w},${h/2} ${w-h/2},${h} 0,${h} ${h/2},${h/2}"/>`,
  star5:`<polygon points="${[...Array(10)].map((_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?.38:.5;return`${w/2+Math.cos(a)*w*r},${h/2+Math.sin(a)*h*r}`}).join(' ')}"/>`,
  wedgeRectCallout:`<polygon points="0,0 ${w},0 ${w},${h*.8} ${w*.4},${h*.8} ${w*.2},${h} ${w*.25},${h*.8} 0,${h*.8}"/>`,
  cloud:`<ellipse cx="50%" cy="50%" rx="50%" ry="45%"/>`,heart:`<path d="M${w/2},${h} C0,${h*.6} 0,${h*.1} ${w/4},${h*.05} C${w*.4},0 ${w/2},${h*.15} ${w/2},${h*.25} C${w/2},${h*.15} ${w*.6},0 ${w*.75},${h*.05} C${w},${h*.1} ${w},${h*.6} ${w/2},${h}Z"/>`};
 if(svgShapes[g]&&fill!=='transparent'||svgShapes[g]&&sp.lnC){
  d.innerHTML=`<svg width="${w}" height="${h}" style="position:absolute;inset:0;overflow:visible" fill="${/gradient/.test(fill)?'#4472C4':fill}" stroke="${sp.lnC||'none'}" stroke-width="${sp.lnW||0}">${svgShapes[g]}</svg>`;
 }else{
  d.style.background=fill;if(sp.ln)d.style.border=sp.ln;
  if(g==='roundRect'||g==='flowChartAlternateProcess')d.style.borderRadius=Math.min(w,h)*.16+'px';else if(g==='snipRoundRect'||g==='round2SameRect')d.style.borderRadius=Math.min(w,h)*.16+'px '+Math.min(w,h)*.16+'px 0 0';
  else if(g==='flowChartTerminator')d.style.borderRadius=h/2+'px';
 }
 if(tr.length)d.style.transform=tr.join(' ');
 /* mətn */
 const tb=kid(o,'txBody');
 if(tb){const bp=kid(tb,'bodyPr');const anchor=bp&&bp.getAttribute('anchor')||'t';
  const ins=k=>bp&&bp.getAttribute(k)!=null?+bp.getAttribute(k)/EMU:(k==='lIns'||k==='rIns'?9.6:4.8);
  const txt=document.createElement('div');txt.style.cssText=`position:relative;display:flex;flex-direction:column;justify-content:${anchor==='ctr'?'center':anchor==='b'?'flex-end':'flex-start'};height:100%;padding:${ins('tIns')}px ${ins('rIns')}px ${ins('bIns')}px ${ins('lIns')}px;box-sizing:border-box;overflow:hidden`;
  if(bp&&bp.getAttribute('vert')==='vert')txt.style.writingMode='vertical-rl';
  const defCol=sp.font||(fill==='transparent'||fill==='#fff'?'#000':'#fff');
  let html='';
  for(const p of kids(tb,'p')){const pPr=kid(p,'pPr');const al=pPr&&pPr.getAttribute('algn');
   let line='';
   for(const r of p.children){if(r.localName==='r'||r.localName==='fld'){const rp=kid(r,'rPr');const t=kid(r,'t');let s='';
     if(rp){if(rp.getAttribute('sz'))s+=`font-size:${(+rp.getAttribute('sz')/100*4/3).toFixed(1)}px;`;if(rp.getAttribute('b')==='1')s+='font-weight:700;';if(rp.getAttribute('i')==='1')s+='font-style:italic;';if(rp.getAttribute('u')&&rp.getAttribute('u')!=='none')s+='text-decoration:underline;';
      const sf=kid(rp,'solidFill');if(sf)s+=`color:${themeHexOf(sf)};`;const lt=kid(rp,'latin');if(lt&&lt.getAttribute('typeface')&&!/^\+/.test(lt.getAttribute('typeface')))s+=`font-family:'${lt.getAttribute('typeface').replace(/'/g,'')}',Calibri,Carlito,sans-serif;`}
     line+=`<span style="${esc(s)}">${esc(t?t.textContent:'')}</span>`}else if(r.localName==='br')line+='<br>'}
   const ep=kid(p,'endParaRPr');const esz=ep&&ep.getAttribute('sz')?(+ep.getAttribute('sz')/100*4/3).toFixed(1)+'px':'';
   html+=`<p style="text-align:${al==='ctr'?'center':al==='r'?'right':al==='just'?'justify':'left'};${esz&&!line?`min-height:${esz}`:''};font-size:${esz||'14.67px'}">${line||'&nbsp;'}</p>`}
  txt.style.color=defCol;txt.innerHTML=html;d.appendChild(txt)}
 return d;
}

/* ---------- toxunuşlar: link, şərh, seçim ---------- */
let pop=null;function closePop(){if(pop){pop.remove();pop=null}}
function onGridClick(e){
 const go=e.target.closest('a[data-go]');
 if(go&&!S.edit){e.preventDefault();const t=go.dataset.go;const m=/^'?(.+?)'?!(.+)$/.exec(t);const nm=m?m[1].replace(/''/g,"'"):t;const i=S.sheets.findIndex(s=>s.name===nm);if(i>=0){showSheet(i).then(()=>{if(m){const a=decA1(m[2].split(':')[0]);const td=a&&document.querySelector(`#xlt td[data-a="${A1(a.r,a.c)}"]`);td&&td.scrollIntoView({block:'center',inline:'center'})}})}return}
 if(e.target.closest('a[href]')&&!S.edit)return;
 const td=e.target.closest('#xlt td');closePop();
 if(!td)return;const a=decA1(td.dataset.a);
 if(S.edit){selectCell(a);return}
 const sh=S.sheets[S.cur];const cell=sh.ws&&sh.ws[td.dataset.a];
 if(cell&&cell.c&&cell.c.length){pop=document.createElement('div');pop.className='xpop';
  pop.innerHTML=cell.c.map(x=>`${x.a?`<b>${esc(x.a)}</b>`:''}${esc(String(x.t||'').replace(/^[^:\n]+:\n/,''))}`).join('<hr style="border:0;border-top:1px solid #d8c97a">');
  document.body.appendChild(pop);const rc=td.getBoundingClientRect();pop.style.left=Math.min(innerWidth-290,Math.max(4,rc.right+4))+'px';pop.style.top=Math.min(innerHeight-120,rc.top)+'px';
  setTimeout(()=>document.addEventListener('click',closePop,{once:true}),0)}
}

/* ---------- redaktə ---------- */
function clearSel(){document.querySelectorAll('#xlt .selc').forEach(x=>x.classList.remove('selc'));document.querySelectorAll('#xlt th.sel').forEach(x=>x.classList.remove('sel'))}
function selectCell(a){
 if(!a)return;const sh=S.sheets[S.cur];
 /* birləşmənin içindədirsə sol-üst xanaya keç */
 for(const k in sh.span){const m=sh.span[k].m;if(a.r>=m.s.r&&a.r<=m.e.r&&a.c>=m.s.c&&a.c<=m.e.c){a={r:m.s.r,c:m.s.c};break}}
 S.sel=a;clearSel();
 const td=document.querySelector(`#xlt td[data-a="${A1(a.r,a.c)}"]`);if(td)td.classList.add('selc');
 const ch=document.querySelector(`#xlt thead th[data-c="${a.c}"]`),rh=document.querySelector(`#xlt tbody th[data-r="${a.r}"]`);ch&&ch.classList.add('sel');rh&&rh.classList.add('sel');
 $('#xaddr').textContent=A1(a.r,a.c);
 const cell=sh.ws?sh.ws[A1(a.r,a.c)]:null;
 $('#xin').value=cell?(cell.f?'='+cell.f:cell.t==='n'&&cell.z&&/%/.test(cell.z)?(+(cell.v*100).toPrecision(12))+'%':cell.t==='b'?(cell.v?'TRUE':'FALSE'):cell.v==null?'':String(cell.v)):'';
}
function parseInput(s){
 s=s.trim();if(s==='')return{t:'z'};
 if(s[0]==='='&&s.length>1)return{f:s.slice(1)};
 if(/^(true|false|doğru|yanlış)$/i.test(s))return{t:'b',v:/^(true|doğru)$/i.test(s)};
 let n=s.replace(/\s/g,'');let pct=false;if(/%$/.test(n)){pct=true;n=n.slice(0,-1)}
 if(/^-?\d+(,\d+)?$/.test(n))n=n.replace(',','.');
 if(/^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(n)){let v=+n;if(pct)v/=100;return{t:'n',v,pct}}
 return{t:'s',v:s};
}
async function commit(moveDown){
 const a=S.sel;if(!a)return;const sh=S.sheets[S.cur];if(!sh.ws){sh.ws={};S.wb.Sheets[sh.name]=sh.ws}
 const addr=A1(a.r,a.c);const old=sh.ws[addr];const p=parseInput($('#xin').value);
 const cell=old?{...old}:{};delete cell.w;delete cell.f;delete cell.F;delete cell.h;delete cell.r;
 if(p.f){cell.f=p.f;cell.t='n';cell.v=0}
 else if(p.t==='z'){cell.t='z';delete cell.v}
 else{cell.t=p.t;cell.v=p.v;if(p.pct&&!(cell.z&&/%/.test(cell.z)))cell.z='0%'}
 sh.ws[addr]=cell;
 const ref=sh.ws['!ref']?XLSX.utils.decode_range(sh.ws['!ref']):{s:{r:0,c:0},e:{r:0,c:0}};ref.e.r=Math.max(ref.e.r,a.r);ref.e.c=Math.max(ref.e.c,a.c);sh.ws['!ref']=XLSX.utils.encode_range(ref);
 markChanged(S.cur,addr,true);
 busy(true,'Hesablanır…');
 try{await recalc()}catch(e){console.warn(e)}
 finally{busy(false)}
 const sc=$('#xsc');const pos=[sc.scrollLeft,sc.scrollTop];
 const html=buildGrid(sh);$('#xlz').innerHTML=html.table+'<div class="xld" id="xld"></div>';layoutFrozen(sh);
 if(S.kind==='xlsx')await drawDrawings(sh);
 sc.scrollLeft=pos[0];sc.scrollTop=pos[1];
 selectCell(moveDown===true?{r:a.r+1,c:a.c}:a);
}
function markChanged(si,addr,user){S.dirty.add(si);let m=S.changed.get(si);if(!m)S.changed.set(si,m=new Map());m.set(addr,user||m.get(addr)||false)}

/* --- düsturlar: istinadları dəyişənlərə çevir və hot-formula-parser ilə hesabla --- */
let parser=null;
async function getParser(){if(parser)return parser;await lib('formula-parser.min.js');parser=new formulaParser.Parser();return parser}
const REF_RE=/(\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?|\$?[A-Z]{1,3}:\$?[A-Z]{1,3}|\$?\d+:\$?\d+)(?![\w(])/g;
/* düsturu tokenlərə böl: sətir literalları toxunulmaz qalır */
function mapRefs(f,fn){
 let out='',i=0;
 const re=/("([^"]|"")*")|((?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!)?(\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?|\$?[A-Z]{1,3}:\$?[A-Z]{1,3}|\$?\d+:\$?\d+)(?![\w(!])/g;
 let m;while((m=re.exec(f))){
  const pre=f[m.index-1];
  if(m[1]){out+=f.slice(i,re.lastIndex);i=re.lastIndex;continue}
  if(pre&&/[\w.$]/.test(pre)&&!m[3]){continue}
  out+=f.slice(i,m.index)+fn(m[3]?m[3].slice(0,-1).replace(/^'|'$/g,'').replace(/''/g,"'"):null,m[4],m[0]);i=re.lastIndex;
 }
 return out+f.slice(i);
}
function shiftRel(f,dr,dc){
 if(!dr&&!dc)return f;
 return mapRefs(f,(sheet,ref,whole)=>{
  const sh=t=>t.replace(/(\$?)([A-Z]{1,3})(\$?)(\d+)/g,(_,a,c,b,r)=>(a?a+c:colName(Math.max(0,colIdx(c)+dc)))+(b?b+r:Math.max(1,+r+dr)));
  return whole.replace(ref,sh(ref));
 });
}
function cellVal(ws,r,c){const x=ws&&ws[A1(r,c)];if(!x||x.v==null)return x&&x.t==='z'?null:null;if(x.t==='e')return x.w||'#N/A';return x.v}
function evalFormula(f,si,r0,c0){
 if(!parser)return null;
 const vars={};let k=0;const sh0=S.sheets[si];
 let ex=mapRefs(String(f).replace(/^=/,''),(sheet,ref)=>{
  const ws=sheet?(S.wb.Sheets[sheet]||S.wb.Sheets[Object.keys(S.wb.Sheets).find(n=>n.toLowerCase()===sheet.toLowerCase())]):sh0.ws;
  const name='FAV_'+(n=>{let t='';do{t=String.fromCharCode(97+n%26)+t;n=Math.floor(n/26)-1}while(n>=0);return t})(k++);
  const clean=ref.replace(/\$/g,'');let rg;
  if(/^[A-Z]+:[A-Z]+$/.test(clean)){const [a,b]=clean.split(':');const d=ws&&ws['!ref']?XLSX.utils.decode_range(ws['!ref']):{e:{r:0}};rg={s:{r:0,c:colIdx(a)},e:{r:d.e.r,c:colIdx(b)}}}
  else if(/^\d+:\d+$/.test(clean)){const [a,b]=clean.split(':');const d=ws&&ws['!ref']?XLSX.utils.decode_range(ws['!ref']):{e:{c:0}};rg={s:{r:+a-1,c:0},e:{r:+b-1,c:d.e.c}}}
  else rg=decRange(clean);
  if(!rg)return ref;
  if(rg.s.r===rg.e.r&&rg.s.c===rg.e.c&&!clean.includes(':')){const v=cellVal(ws,rg.s.r,rg.s.c);vars[name]=v==null?0:v}
  else{const arr=[];const er=Math.min(rg.e.r,rg.s.r+20000);for(let r=rg.s.r;r<=er;r++){const row=[];for(let c=rg.s.c;c<=rg.e.c;c++){const v=cellVal(ws,r,c);row.push(v==null?null:v)}arr.push(row)}vars[name]=arr}
  return name;
 });
 ex=ex.replace(/\bROW\(\)/gi,String((r0||0)+1)).replace(/\bCOLUMN\(\)/gi,String((c0||0)+1));
 for(const n in vars)parser.setVariable(n,vars[n]);
 const res=parser.parse(ex);
 for(const n in vars)parser.setVariable(n,undefined);
 if(res.error)return{err:res.error};
 let v=res.result;if(Array.isArray(v))v=Array.isArray(v[0])?v[0][0]:v[0];
 return v;
}
/* keşlənmiş dəyəri olmayan düsturlar (openpyxl və s. ilə yazılmış fayllar): Excel kimi açılışda hesabla, saxlamağa təsir etmədən */
function fillUncached(){
 if(!parser)return;
 const list=[];
 S.sheets.forEach((sh,si)=>{const ws=sh.ws;if(!ws)return;for(const a in ws){if(a[0]==='!')continue;const c=ws[a];if(c&&c.f&&(c.t==='z'||c.v==null))list.push([si,a,c])}});
 if(!list.length||list.length>30000)return;
 for(let pass=0;pass<6;pass++){
  let changed=0;
  for(const [si,a,c] of list){
   const p=decA1(a);let v;try{v=evalFormula(c.f,si,p.r,p.c)}catch(e){continue}
   if(v==null||(typeof v==='object'&&v.err&&/#NAME|#ERROR/.test(v.err)))continue;
   let t,nv;
   if(typeof v==='object'&&v.err){t='e';nv=v.err}else if(typeof v==='number'){t='n';nv=v}else if(typeof v==='boolean'){t='b';nv=v}else{t='s';nv=String(v)}
   if(c.v!==nv||c.t!==t){c.v=nv;c.t=t;delete c.w;if(t==='e')c.w=nv;else if(t==='n'&&c.z&&c.z!=='General'){try{c.w=XLSX.SSF.format(c.z,nv)}catch(_){}}changed++}
  }
  if(!changed)break;
 }
}
async function recalc(){
 await getParser();
 /* bütün düsturlu xanalar */
 const list=[];
 S.sheets.forEach((sh,si)=>{const ws=sh.ws;if(!ws)return;for(const a in ws){if(a[0]==='!')continue;const c=ws[a];if(c&&c.f&&!c.F)list.push([si,a,c])}});
 if(list.length>30000)return;
 for(let pass=0;pass<4;pass++){
  let changed=0;
  for(const [si,a,c] of list){
   const p=decA1(a);let v;try{v=evalFormula(c.f,si,p.r,p.c)}catch(e){v={err:'#ERROR!'}}
   if(v&&typeof v==='object'&&v.err){if(/#NAME|#ERROR/.test(v.err)){continue}v={err:v.err}}
   let t,nv;
   if(v&&v.err){t='e';nv=v.err}else if(typeof v==='number'){t='n';nv=v}else if(typeof v==='boolean'){t='b';nv=v}else if(v==null){t='n';nv=0}else{t='s';nv=String(v)}
   if(c.v!==nv||c.t!==t){c.v=nv;c.t=t;if(t==='e')c.w=nv;else delete c.w;markChanged(si,a,false);changed++}
  }
  if(!changed)break;
 }
}

/* --- sətir/sütun əlavə/sil: XML-də dəyişib faylı yenidən aç --- */
async function structOp(op){
 if(!S.sel)return;
 if(S.kind!=='xlsx'){return structPlain(op)}
 const axis=op[0]==='r'?'r':'c',del=op[1]==='d',at=axis==='r'?S.sel.r:S.sel.c;
 busy(true,'Dəyişdirilir…');
 try{
  const zip=await buildPatchedZip();
  await shiftWorkbook(zip,S.cur,axis,at,del?-1:1);
  const u=await zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
  const keep=S.cur,sel=S.sel,ed=S.edit;
  await openXlsx(u.buffer,u,S.file,keep);
  S.dirty.add(keep);S.patchedOnce=true;S.edit=ed;if(ed){$('#xfb').classList.remove('hide');const b=document.getElementById('xlEdit');if(b)b.style.color='var(--acc)';selectCell(sel)}
 }catch(e){console.warn(e);busy(false)}
 busy(false);
}
function structPlain(op){
 const sh=S.sheets[S.cur];const ws=sh.ws;const axis=op[0]==='r'?'r':'c',del=op[1]==='d',at=axis==='r'?S.sel.r:S.sel.c;
 const d=XLSX.utils.decode_range(ws['!ref']||'A1');const nw={};
 for(const k in ws){if(k[0]==='!')continue;const p=decA1(k);let v=p[axis];if(v>=at){if(del&&v===at)continue;v+=del?-1:1}const q={...p,[axis]:v};nw[A1(q.r,q.c)]=ws[k]}
 for(const k in ws)if(k[0]!=='!')delete ws[k];Object.assign(ws,nw);
 if(axis==='r')d.e.r+=del?-1:1;else d.e.c+=del?-1:1;ws['!ref']=XLSX.utils.encode_range(d);
 if(ws['!merges'])ws['!merges']=ws['!merges'].filter(m=>!(del&&m.s[axis]===at&&m.e[axis]===at)).map(m=>{const f=v=>v>=at?v+(del?-1:1):v;return{s:{...m.s,[axis]:f(m.s[axis])},e:{...m.e,[axis]:f(m.e[axis])}}});
 S.dirty.add(S.cur);S.changed.set(S.cur,new Map());
 const html=buildGrid(sh);$('#xlz').innerHTML=html.table+'<div class="xld" id="xld"></div>';selectCell(S.sel);
}
/* istinadı sür: axis 'r'|'c', at — 0-indeks, d=+1/-1 */
function shiftA1(ref,axis,at,d){
 /* ref: A1, A1:B2, A:B, 1:2 (dollarlı ola bilər) → yeni və ya '#REF!' */
 const parts=ref.split(':');
 const one=(p,isEnd)=>{const m=/^(\$?)([A-Z]{0,3})(\$?)(\d*)$/.exec(p);if(!m)return p;let [_,a,c,b,r]=m;
  if(axis==='c'&&c){let i=colIdx(c);if(i>=at){if(d<0&&i===at)return null;i+=d}c=colName(i)}
  if(axis==='r'&&r){let i=+r-1;if(i>=at){if(d<0&&i===at)return null;i+=d}r=String(i+1)}
  return a+c+b+r};
 if(parts.length===1){const x=one(parts[0]);return x==null?'#REF!':x}
 let a=one(parts[0]),b=one(parts[1]);
 if(a==null&&b==null){/* tək sətir/sütunlu aralıq tamamilə silindi */return'#REF!'}
 if(a==null){/* başlanğıc silindi → eyni mövqe (növbəti) */a=parts[0]}
 if(b==null){const m=/^(\$?)([A-Z]{0,3})(\$?)(\d*)$/.exec(parts[1]);if(axis==='r'&&m[4])b=m[1]+m[2]+m[3]+(+m[4]-1);else if(m[2])b=m[1]+colName(colIdx(m[2])-1)+m[3]+m[4];else b=parts[1]}
 return a+':'+b;
}
function shiftFormula(f,curName,axis,at,d,ownSheet){
 return mapRefs(f,(sheet,ref,whole)=>{const target=sheet||ownSheet;if(target!==curName)return whole;return whole.slice(0,whole.length-ref.length)+shiftA1(ref,axis,at,d)});
}
async function shiftWorkbook(zip,si,axis,at,d){
 const sh=S.sheets[si];const name=sh.name;
 const ser=new XMLSerializer();
 /* hədəf vərəq */
 const doc=X(await zip.file(sh.path).async('string'));
 const sd=dsc(doc,'sheetData');
 for(const row of [...kids(sd,'row')]){
  let r=+row.getAttribute('r')-1;
  if(axis==='r'&&r>=at){if(d<0&&r===at){row.remove();continue}r+=d;row.setAttribute('r',r+1)}
  for(const c of [...kids(row,'c')]){const p=decA1(c.getAttribute('r'));if(!p)continue;
   if(axis==='c'&&p.c>=at){if(d<0&&p.c===at){c.remove();continue}p.c+=d}
   if(axis==='r')p.r=r;c.setAttribute('r',A1(p.r,p.c))}
  if(axis==='c'&&row.getAttribute('spans'))row.removeAttribute('spans');
 }
 for(const f of doc.getElementsByTagNameNS('*','f')){f.textContent=shiftFormula(f.textContent,name,axis,at,d,name);if(f.getAttribute('ref'))f.setAttribute('ref',shiftA1(f.getAttribute('ref'),axis,at,d))}
 const sq=(el,attr)=>{const v=el.getAttribute(attr);if(!v)return;const nv=v.split(/\s+/).map(x=>shiftA1(x,axis,at,d)).filter(x=>x!=='#REF!').join(' ');if(nv)el.setAttribute(attr,nv);else el.remove()};
 for(const m of [...doc.getElementsByTagNameNS('*','mergeCell')]){sq(m,'ref');const r=m.getAttribute('ref');if(r&&!r.includes(':'))m.remove()}
 const mc=dsc(doc,'mergeCells');if(mc)mc.setAttribute('count',kids(mc,'mergeCell').length);
 for(const n of ['conditionalFormatting','dataValidation','selection','protectedRange'])for(const e of [...doc.getElementsByTagNameNS('*',n)])sq(e,'sqref');
 for(const n of ['hyperlink','autoFilter','dimension'])for(const e of [...doc.getElementsByTagNameNS('*',n)])sq(e,'ref');
 for(const n of ['formula','formula1','formula2'])for(const e of doc.getElementsByTagNameNS('*',n))e.textContent=shiftFormula(e.textContent,name,axis,at,d,name);
 if(axis==='c'){const cols=dsc(doc,'cols');if(cols)for(const c of [...kids(cols,'col')]){let mn=+c.getAttribute('min')-1,mx=+c.getAttribute('max')-1;
  if(d>0){if(mn>=at)mn++;if(mx>=at)mx++}else{if(mn===at&&mx===at){c.remove();continue}if(mn>at)mn--;if(mx>=at)mx--}
  c.setAttribute('min',mn+1);c.setAttribute('max',mx+1)}}
 zip.file(sh.path,ser.serializeToString(doc));
 /* digər vərəqlərdəki istinadlar */
 for(const o of S.sheets){if(o===sh)continue;const ff=zip.file(o.path);if(!ff)continue;let x=await ff.async('string');if(!x.includes(name+'!')&&!x.includes("'"+name.replace(/'/g,"''")+"'!"))continue;
  const od=X(x);for(const f of od.getElementsByTagNameNS('*','f'))f.textContent=shiftFormula(f.textContent,name,axis,at,d,o.name);zip.file(o.path,ser.serializeToString(od))}
 /* adlandırılmış diapazonlar */
 const wd=X(await zip.file('xl/workbook.xml').async('string'));
 for(const dn of wd.getElementsByTagNameNS('*','definedName'))dn.textContent=shiftFormula(dn.textContent,name,axis,at,d,null);
 zip.file('xl/workbook.xml',ser.serializeToString(wd));
 /* qrafiklərin c:f istinadları */
 for(const p of Object.keys(zip.files).filter(p=>/^xl\/charts\/chart\w*\.xml$/.test(p))){const x=await zip.file(p).async('string');if(!x.includes('!'))continue;
  const cd=X(x);let ch=false;for(const f of cd.getElementsByTagNameNS('*','f')){const n=shiftFormula(f.textContent,name,axis,at,d,null);if(n!==f.textContent){f.textContent=n;ch=true}}if(ch)zip.file(p,ser.serializeToString(cd))}
 /* rəsm anchor-ları */
 const meta=sh.meta||await sheetMeta(sh);
 if(meta.drawing&&zip.file(meta.drawing)){const dd=X(await zip.file(meta.drawing).async('string'));const tag=axis==='r'?'row':'col';
  for(const n of ['from','to'])for(const e of dd.getElementsByTagNameNS('*',n)){const k=kid(e,tag);if(k&&+k.textContent>=at&&!(d<0&&+k.textContent===at&&n==='from'))k.textContent=Math.max(0,+k.textContent+d)}
  zip.file(meta.drawing,ser.serializeToString(dd))}
 /* cədvəllər */
 for(const r of Object.values(meta.rels||{})){if(!/table$/.test(r.type))continue;const tf=zip.file(r.t);if(!tf)continue;const td=X(await tf.async('string'));
  sq(td.documentElement,'ref');for(const af of td.getElementsByTagNameNS('*','autoFilter'))sq(af,'ref');zip.file(r.t,ser.serializeToString(td))}
 /* VML şərhlər: sadəlik üçün şərhlər faylında ref-lər */
 for(const r of Object.values(meta.rels||{})){if(!/comments$/.test(r.type))continue;const cf=zip.file(r.t);if(!cf)continue;const cd=X(await cf.async('string'));
  for(const c of [...cd.getElementsByTagNameNS('*','comment')]){const n=shiftA1(c.getAttribute('ref'),axis,at,d);if(n==='#REF!')c.remove();else c.setAttribute('ref',n)}zip.file(r.t,ser.serializeToString(cd))}
 await dropCalcChain(zip);
}

/* --- saxlama: orijinal XML-i yamaqla --- */
function xmlEsc(s){return String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'')}
async function dropCalcChain(zip){
 if(zip.file('xl/calcChain.xml'))zip.remove('xl/calcChain.xml');
 const ct=zip.file('[Content_Types].xml');if(ct){const s=await ct.async('string');zip.file('[Content_Types].xml',s.replace(/<Override[^>]*calcChain[^>]*\/>/g,''))}
 const wr=zip.file('xl/_rels/workbook.xml.rels');if(wr){const s=await wr.async('string');zip.file('xl/_rels/workbook.xml.rels',s.replace(/<Relationship[^>]*calcChain[^>]*\/>/g,''))}
 const wb=zip.file('xl/workbook.xml');if(wb){let s=await wb.async('string');
  if(/<calcPr\b/.test(s))s=s.replace(/<calcPr\b([^>]*?)(\/?)>/,(m,a,c)=>`<calcPr${a.replace(/\s*fullCalcOnLoad="[^"]*"/,'')} fullCalcOnLoad="1"${c}>`);
  else{const m=/<(oleSize|customWorkbookViews|pivotCaches|smartTagPr|smartTagTypes|webPublishing|fileRecoveryPr|webPublishObjects|extLst)\b/.exec(s);const ins='<calcPr calcId="191029" fullCalcOnLoad="1"/>';s=m?s.slice(0,m.index)+ins+s.slice(m.index):s.replace('</workbook>',ins+'</workbook>')}
  zip.file('xl/workbook.xml',s)}
}
function setCellXml(doc,c,cell,expandShared){
 const NS=doc.documentElement.namespaceURI;
 for(const k of [...c.children])k.remove();
 c.removeAttribute('t');c.removeAttribute('cm');c.removeAttribute('vm');
 const add=(n,t)=>{const e=doc.createElementNS(NS,n);e.textContent=t;c.appendChild(e);return e};
 if(!cell||cell.t==='z'&&!cell.f||(cell.v==null&&!cell.f))return;
 if(cell.f){add('f',cell.f);
  if(cell.t==='s'||cell.t==='str'){c.setAttribute('t','str');add('v',xmlEsc(cell.v))}else if(cell.t==='b'){c.setAttribute('t','b');add('v',cell.v?'1':'0')}else if(cell.t==='e'){c.setAttribute('t','e');add('v',cell.v)}else add('v',String(cell.v??0));return}
 if(cell.t==='n'){add('v',String(cell.v));return}
 if(cell.t==='b'){c.setAttribute('t','b');add('v',cell.v?'1':'0');return}
 if(cell.t==='e'){c.setAttribute('t','e');add('v',String(cell.v));return}
 c.setAttribute('t','inlineStr');const is=doc.createElementNS(NS,'is');const t=doc.createElementNS(NS,'t');t.setAttribute('xml:space','preserve');t.textContent=String(cell.v);is.appendChild(t);c.appendChild(is);
}
async function buildPatchedZip(){
 const zip=S.zip;const ser=new XMLSerializer();
 for(const [si,map] of S.changed){
  if(!map.size)continue;const sh=S.sheets[si];const f=zip.file(sh.path);if(!f)continue;
  const doc=X(await f.async('string'));const NS=doc.documentElement.namespaceURI;const sd=dsc(doc,'sheetData');
  const rows={};for(const r of kids(sd,'row'))rows[+r.getAttribute('r')]=r;
  /* paylaşılan düstur qruplarını genişləndir (ana xana dəyişəndə) */
  const sharedHit=new Set();
  for(const addr of map.keys()){const p=decA1(addr);const row=rows[p.r+1];if(!row)continue;const c=[...kids(row,'c')].find(x=>x.getAttribute('r')===addr);const fe=c&&kid(c,'f');if(fe&&fe.getAttribute('t')==='shared')sharedHit.add(fe.getAttribute('si'))}
  if(sharedHit.size)for(const fe of [...doc.getElementsByTagNameNS('*','f')]){if(fe.getAttribute('t')==='shared'&&sharedHit.has(fe.getAttribute('si'))){const c=fe.parentNode;const cell=sh.ws[c.getAttribute('r')];if(cell&&cell.f){fe.removeAttribute('t');fe.removeAttribute('si');fe.removeAttribute('ref');fe.textContent=cell.f}}}
  for(const addr of map.keys()){
   const p=decA1(addr);const cell=sh.ws[addr];
   let row=rows[p.r+1];
   if(!row){row=doc.createElementNS(NS,'row');row.setAttribute('r',p.r+1);const after=Object.keys(rows).map(Number).filter(n=>n>p.r+1).sort((a,b)=>a-b)[0];sd.insertBefore(row,after?rows[after]:null);rows[p.r+1]=row}
   row.removeAttribute('spans');
   let c=[...kids(row,'c')].find(x=>x.getAttribute('r')===addr);
   if(!c){c=doc.createElementNS(NS,'c');c.setAttribute('r',addr);const nx=[...kids(row,'c')].find(x=>{const q=decA1(x.getAttribute('r'));return q&&q.c>p.c});row.insertBefore(c,nx||null);
    if(cell&&cell.z&&cell.z!=='General'&&cell.z==='0%')c.setAttribute('s',String(pctStyle||0))}
   const user=map.get(addr);
   if(!user){/* yalnız hesablanmış dəyər: düsturu saxla, <v>-ni yenilə */const fe=kid(c,'f');if(fe&&cell){const fx=fe.cloneNode(true);setCellXml(doc,c,cell);const nf=kid(c,'f');if(nf)c.replaceChild(fx,nf)}continue}
   setCellXml(doc,c,cell);
  }
  const dim=dsc(doc,'dimension');if(dim&&sh.ws['!ref'])dim.setAttribute('ref',sh.ws['!ref']);
  zip.file(sh.path,ser.serializeToString(doc));
 }
 S.changed=new Map();
 await dropCalcChain(zip);
 return zip;
}
let pctStyle=0;
async function saveFile(){
 const name=S.file&&S.file.name||'cedvel.xlsx';
 if(!S.dirty.size&&!S.patchedOnce){toastMsg('Dəyişiklik yoxdur');}
 busy(true,'Saxlanılır…');
 let blob,outName=name;
 try{
  if(S.kind==='xlsx'){const zip=await buildPatchedZip();for(const n of Object.keys(zip.files))if(zip.files[n].dir)delete zip.files[n];blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
  else if(S.kind==='csv'){const sh=S.sheets[0];const e=ext(name);blob=new Blob(['\ufeff'+XLSX.utils.sheet_to_csv(sh.ws,{FS:e==='tsv'?'\t':detectSep()})],{type:'text/csv'})}
  else{outName=name.replace(/\.[^.]+$/,'')+'.xlsx';const u=XLSX.write(S.wb,{type:'array',bookType:'xlsx'});blob=new Blob([u],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
 }catch(e){busy(false);toastMsg('Saxlamaq alınmadı: '+(e.message||e));return}
 busy(false);
 let ok=false;
 if(window.FASave){ok=await (outName===name&&FASave.save?FASave.save(blob,outName):FASave.saveAs(blob,outName))}
 else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=outName;document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),3000);ok=true}
 if(ok){S.dirty.clear();S.patchedOnce=false}
}
function detectSep(){return S._sep||','}
function toastMsg(t){if(window.FASave&&FASave.toast)return FASave.toast(t);let el=document.getElementById('fatoast');if(!el){el=document.createElement('div');el.id='fatoast';el.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#2f1f38;color:#fff;padding:12px 18px;border-radius:12px;z-index:50;font:15px Roboto,sans-serif;transition:opacity .3s';document.body.appendChild(el)}el.textContent=t;el.style.opacity=1;clearTimeout(el._t);el._t=setTimeout(()=>el.style.opacity=0,2600)}

/* test/yoxlama üçün */
window.FAExcel={get state(){return S},recalc,buildPatchedZip,shiftA1,shiftFormula,evalFormula,getParser,parseInput,commit,selectCell,structOp};
HOOKS.resize.push(()=>{});
})();
