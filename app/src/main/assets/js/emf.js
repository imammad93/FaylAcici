/* EMF/WMF vektor şəkillər → SVG. window.FAMeta.toUrl(bytes, 'emf'|'wmf') → blob URL | null
   EMF: öz renderimiz (GDI qeydləri: xətt, çoxbucaqlı, Bezier, yollar, fiqurlar, mətn, bitmap-lar, transformasiyalar);
        alınmasa rtf.js-in EMFJS-i (MIT). WMF: rtf.js-in WMFJS-i. */
(()=>{
const SVGNS='http://www.w3.org/2000/svg';
const f2=v=>Math.round(v*100)/100;
function colorref(dv,o){return`rgb(${dv.getUint8(o)},${dv.getUint8(o+1)},${dv.getUint8(o+2)})`}
function dibToUrl(u8,offBmi,cbBmi,offBits,cbBits){
 const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
 const hs=dv.getUint32(offBmi,true);let w,h,bpp,comp,clrUsed=0;
 if(hs===12){w=dv.getUint16(offBmi+4,true);h=dv.getInt16(offBmi+6,true);bpp=dv.getUint16(offBmi+10,true);comp=0}
 else{w=dv.getInt32(offBmi+4,true);h=dv.getInt32(offBmi+8,true);bpp=dv.getUint16(offBmi+14,true);comp=dv.getUint32(offBmi+16,true);clrUsed=dv.getUint32(offBmi+32,true)}
 if(comp===4||comp===5){return URL.createObjectURL(new Blob([u8.slice(offBits,offBits+cbBits)],{type:comp===4?'image/jpeg':'image/png'}))}
 const td=h<0;h=Math.abs(h);if(!w||!h||w*h>4e7)return null;
 const palN=bpp<=8?(clrUsed||1<<bpp):0;const palO=offBmi+hs+(comp===3&&hs===40?12:0);
 const pal=[];for(let i=0;i<palN;i++){const o=palO+i*(hs===12?3:4);pal.push([u8[o+2],u8[o+1],u8[o]])}
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');const id=ctx.createImageData(w,h);const D=id.data;
 const stride=Math.floor((w*bpp+31)/32)*4;
 for(let y=0;y<h;y++){
  const row=offBits+(td?y:h-1-y)*stride;
  for(let x=0;x<w;x++){
   let r=0,g=0,b=0,a=255;const k=(y*w+x)*4;
   if(bpp===32){const o=row+x*4;b=u8[o];g=u8[o+1];r=u8[o+2];a=comp===3||true?255:u8[o+3]}
   else if(bpp===24){const o=row+x*3;b=u8[o];g=u8[o+1];r=u8[o+2]}
   else if(bpp===16){const v=u8[row+x*2]|u8[row+x*2+1]<<8;r=(v>>10&31)<<3;g=(v>>5&31)<<3;b=(v&31)<<3}
   else if(bpp===8){[r,g,b]=pal[u8[row+x]]||[0,0,0]}
   else if(bpp===4){const v=u8[row+(x>>1)];[r,g,b]=pal[x&1?v&15:v>>4]||[0,0,0]}
   else if(bpp===1){const v=u8[row+(x>>3)];[r,g,b]=pal[(v>>(7-(x&7)))&1]||[0,0,0]}
   D[k]=r;D[k+1]=g;D[k+2]=b;D[k+3]=a;
  }
 }
 ctx.putImageData(id,0,0);return c.toDataURL('image/png');
}
function renderEMF(u8){
 const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
 if(dv.getUint32(0,true)!==1)throw new Error('EMF deyil');
 const bL=dv.getInt32(8,true),bT=dv.getInt32(12,true),bR=dv.getInt32(16,true),bB=dv.getInt32(20,true);
 const devCx=dv.getInt32(72,true)||1,mmCx=dv.getInt32(80,true)||1;const pxPerMM=devCx/mmCx;
 const W=Math.max(1,bR-bL+1),H=Math.max(1,bB-bT+1);
 const out=[];let defsN=0;const defs=[];
 const STOCK={0:{t:'b',style:0,color:'#fff'},1:{t:'b',style:0,color:'#c0c0c0'},2:{t:'b',style:0,color:'#808080'},3:{t:'b',style:0,color:'#404040'},4:{t:'b',style:0,color:'#000'},5:{t:'b',style:1},
  6:{t:'p',style:0,width:0,color:'#fff'},7:{t:'p',style:0,width:0,color:'#000'},8:{t:'p',style:5},
  10:{t:'f',h:-12,face:'Courier New'},11:{t:'f',h:-12,face:'Arial'},12:{t:'f',h:-12,face:'Arial'},13:{t:'f',h:-12,face:'Arial'},14:{t:'f',h:-12,face:'Arial'},16:{t:'f',h:-12,face:'Courier New'},17:{t:'f',h:-12,face:'Arial'}};
 const objs={};
 let S={mapMode:1,wOrg:[0,0],wExt:[1,1],vOrg:[0,0],vExt:[1,1],xf:[1,0,0,1,0,0],pen:STOCK[7],brush:STOCK[0],font:STOCK[13],txt:'#000',align:0,fill:'evenodd',bkMode:2,pos:[0,0],clip:null};
 const stack=[];
 const unitScale=()=>{switch(S.mapMode){case 2:return[.1*pxPerMM,-.1*pxPerMM];case 3:return[.01*pxPerMM,-.01*pxPerMM];case 4:return[.254*pxPerMM,-.254*pxPerMM];case 5:return[.0254*pxPerMM,-.0254*pxPerMM];case 6:return[25.4/1440*pxPerMM,-25.4/1440*pxPerMM];
  case 7:case 8:{let sx=S.vExt[0]/(S.wExt[0]||1),sy=S.vExt[1]/(S.wExt[1]||1);if(S.mapMode===7){const m=Math.min(Math.abs(sx),Math.abs(sy));sx=Math.sign(sx)*m;sy=Math.sign(sy)*m}return[sx,sy]}default:return[1,1]}};
 const T=(x,y)=>{const m=S.xf;const px=m[0]*x+m[2]*y+m[4],py=m[1]*x+m[3]*y+m[5];const [sx,sy]=unitScale();
  return[(px-S.wOrg[0])*sx+S.vOrg[0]-bL,(py-S.wOrg[1])*sy+S.vOrg[1]-bT]};
 const scl=()=>{const [sx,sy]=unitScale();const m=S.xf;return Math.sqrt(Math.abs((m[0]*m[3]-m[1]*m[2])*sx*sy))||1};
 const P=(x,y)=>{const p=T(x,y);return f2(p[0])+','+f2(p[1])};
 let path=null;
 const penAttr=()=>{const p=S.pen;if(!p||(p.style&15)===5)return'stroke="none"';const w=Math.max(1,(p.width||0)*(p.geometric||p.width>1?scl():1));
  let a=`stroke="${p.color}" stroke-width="${f2(w)}"`;const st=p.style&15;if(st===1)a+=` stroke-dasharray="${f2(w*4)},${f2(w*2)}"`;else if(st===2)a+=` stroke-dasharray="${f2(w)},${f2(w*2)}"`;else if(st===3)a+=` stroke-dasharray="${f2(w*4)},${f2(w*2)},${f2(w)},${f2(w*2)}"`;
  const cap=p.style&0xF00,join=p.style&0xF000;a+=` stroke-linecap="${cap===0x100?'square':cap===0x200?'butt':'round'}" stroke-linejoin="${join===0x1000?'bevel':join===0x2000?'miter':'round'}"`;return a};
 const brushAttr=()=>{const b=S.brush;if(!b||b.style===1)return'fill="none"';return`fill="${b.color}" fill-rule="${S.fill}"`};
 const clipA=()=>S.clip?` clip-path="url(#${S.clip})"`:'';
 const emit=(d,fill,stroke)=>{out.push(`<path d="${d}" ${fill?brushAttr():'fill="none"'} ${stroke?penAttr():'stroke="none"'}${clipA()}/>`)};
 const pts32=(o,n)=>{const a=[];for(let i=0;i<n;i++)a.push([dv.getInt32(o+i*8,true),dv.getInt32(o+i*8+4,true)]);return a};
 const pts16=(o,n)=>{const a=[];for(let i=0;i<n;i++)a.push([dv.getInt16(o+i*4,true),dv.getInt16(o+i*4+2,true)]);return a};
 const ellipseD=(l,t,r,b)=>{const [x1,y1]=T(l,t),[x2,y2]=T(r,b);const rx=Math.abs(x2-x1)/2,ry=Math.abs(y2-y1)/2,cx=(x1+x2)/2,cy=(y1+y2)/2;return`M${f2(cx-rx)},${f2(cy)}A${f2(rx)},${f2(ry)} 0 1 0 ${f2(cx+rx)},${f2(cy)}A${f2(rx)},${f2(ry)} 0 1 0 ${f2(cx-rx)},${f2(cy)}Z`};
 const arcD=(l,t,r,b,sx,sy,ex,ey,mode)=>{const [x1,y1]=T(l,t),[x2,y2]=T(r,b);const cx=(x1+x2)/2,cy=(y1+y2)/2,rx=Math.abs(x2-x1)/2,ry=Math.abs(y2-y1)/2;
  const [psx,psy]=T(sx,sy),[pex,pey]=T(ex,ey);const a1=Math.atan2((psy-cy)/ry,(psx-cx)/rx),a2=Math.atan2((pey-cy)/ry,(pex-cx)/rx);
  const p1=[cx+rx*Math.cos(a1),cy+ry*Math.sin(a1)],p2=[cx+rx*Math.cos(a2),cy+ry*Math.sin(a2)];let sw=a1-a2;while(sw<0)sw+=2*Math.PI;
  let d=`M${f2(p1[0])},${f2(p1[1])}A${f2(rx)},${f2(ry)} 0 ${sw>Math.PI?1:0} 0 ${f2(p2[0])},${f2(p2[1])}`;
  if(mode==='chord')d+='Z';else if(mode==='pie')d+=`L${f2(cx)},${f2(cy)}Z`;return d};
 const draw=(d,fill,stroke)=>{if(path!==null){path+=d;return}emit(d,fill,stroke)};
 let p=0,guard=0;
 while(p+8<=u8.length&&guard++<500000){
  const type=dv.getUint32(p,true),sz=dv.getUint32(p+4,true);if(sz<8||p+sz>u8.length)break;const o=p+8;
  switch(type){
   case 9:S.wExt=[dv.getInt32(o,true),dv.getInt32(o+4,true)];break;
   case 10:S.wOrg=[dv.getInt32(o,true),dv.getInt32(o+4,true)];break;
   case 11:S.vExt=[dv.getInt32(o,true),dv.getInt32(o+4,true)];break;
   case 12:S.vOrg=[dv.getInt32(o,true),dv.getInt32(o+4,true)];break;
   case 17:S.mapMode=dv.getUint32(o,true);break;
   case 18:S.bkMode=dv.getUint32(o,true);break;
   case 19:S.fill=dv.getUint32(o,true)===2?'nonzero':'evenodd';break;
   case 22:S.align=dv.getUint32(o,true);break;
   case 24:S.txt=colorref(dv,o);break;
   case 33:stack.push(JSON.parse(JSON.stringify({...S,pen:null,brush:null,font:null})));stack[stack.length-1]._o=[S.pen,S.brush,S.font];break;
   case 34:{let n=dv.getInt32(o,true);let s=null;if(n<0){while(n++<0&&stack.length)s=stack.pop()}else{s=stack[n-1];stack.length=n-1}
    if(s){const ob=s._o;delete s._o;S={...s,pen:ob[0],brush:ob[1],font:ob[2]}}break}
   case 35:S.xf=[0,1,2,3,4,5].map(i=>dv.getFloat32(o+i*4,true));break;
   case 36:{const m=[0,1,2,3,4,5].map(i=>dv.getFloat32(o+i*4,true)),mode=dv.getUint32(o+24,true);const a=S.xf;
    const mul=(x,y)=>[x[0]*y[0]+x[1]*y[2],x[0]*y[1]+x[1]*y[3],x[2]*y[0]+x[3]*y[2],x[2]*y[1]+x[3]*y[3],x[4]*y[0]+x[5]*y[2]+y[4],x[4]*y[1]+x[5]*y[3]+y[5]];
    S.xf=mode===1?[1,0,0,1,0,0]:mode===2?mul(m,a):mode===3?mul(a,m):m;break}
   case 37:{const ih=dv.getUint32(o,true);const ob=ih&0x80000000?STOCK[ih&0x7fffffff]:objs[ih];if(ob){if(ob.t==='p')S.pen=ob;else if(ob.t==='b')S.brush=ob;else if(ob.t==='f')S.font=ob}break}
   case 38:objs[dv.getUint32(o,true)]={t:'p',style:dv.getUint32(o+4,true),width:dv.getInt32(o+8,true),color:colorref(dv,o+16)};break;
   case 95:{const ih=dv.getUint32(o,true);const st=dv.getUint32(o+20,true);objs[ih]={t:'p',style:st,width:dv.getUint32(o+24,true),geometric:!!(st&0x10000),color:dv.getUint32(o+28,true)===1?'none':colorref(dv,o+32)};
    if(dv.getUint32(o+28,true)===1)objs[ih].style=5;break}
   case 39:{const ih=dv.getUint32(o,true),st=dv.getUint32(o+4,true);objs[ih]={t:'b',style:st===1?1:0,color:colorref(dv,o+8)};break}
   case 93:case 94:{const ih=dv.getUint32(o,true);objs[ih]={t:'b',style:0,color:'#808080'};break}/* naxışlı fırça → boz */
   case 40:delete objs[dv.getUint32(o,true)];break;
   case 82:{const ih=dv.getUint32(o,true),lf=o+4;let face='';for(let i=0;i<32;i++){const c=dv.getUint16(lf+28+i*2,true);if(!c)break;face+=String.fromCharCode(c)}
    objs[ih]={t:'f',h:dv.getInt32(lf,true),esc:dv.getInt32(lf+8,true),weight:dv.getInt32(lf+16,true),italic:u8[lf+20],underline:u8[lf+21],strike:u8[lf+22],face:face||'Arial'};break}
   case 27:S.pos=[dv.getInt32(o,true),dv.getInt32(o+4,true)];if(path!==null)path+='M'+P(...S.pos);break;
   case 54:{const q=[dv.getInt32(o,true),dv.getInt32(o+4,true)];draw((path!==null?'':'M'+P(...S.pos))+'L'+P(...q),false,true);S.pos=q;break}
   case 2:case 3:case 4:case 5:case 6:case 85:case 86:case 87:case 88:case 89:{
    const n=dv.getUint32(o+16,true);const a=type>=85?pts16(o+20,n):pts32(o+20,n);if(!a.length)break;
    const k=type>=85?type-83:type;/* 2 bez,3 polygon,4 polyline,5 bezTo,6 lineTo */
    let d='';
    if(k===2){d='M'+P(...a[0]);for(let i=1;i+2<a.length;i+=3)d+='C'+P(...a[i])+' '+P(...a[i+1])+' '+P(...a[i+2]);S.pos=a[a.length-1];draw(d,false,true)}
    else if(k===5){d=(path!==null?'':'M'+P(...S.pos));for(let i=0;i+2<a.length;i+=3)d+='C'+P(...a[i])+' '+P(...a[i+1])+' '+P(...a[i+2]);S.pos=a[a.length-1];draw(d,false,true)}
    else if(k===6){d=(path!==null?'':'M'+P(...S.pos))+a.map(q=>'L'+P(...q)).join('');S.pos=a[a.length-1];draw(d,false,true)}
    else{d='M'+a.map(q=>P(...q)).join('L')+(k===3?'Z':'');draw(d,k===3,true)}
    break}
   case 7:case 8:case 90:case 91:{
    const np=dv.getUint32(o+16,true);let q=o+24;const cnt=[];for(let i=0;i<np;i++)cnt.push(dv.getUint32(q+i*4,true));q+=np*4;
    let d='';for(const c of cnt){const a=type>=90?pts16(q,c):pts32(q,c);q+=c*(type>=90?4:8);if(a.length)d+='M'+a.map(z=>P(...z)).join('L')+((type===8||type===91)?'Z':'')}
    draw(d,type===8||type===91,true);break}
   case 42:draw(ellipseD(dv.getInt32(o,true),dv.getInt32(o+4,true),dv.getInt32(o+8,true),dv.getInt32(o+12,true)),true,true);break;
   case 43:{const [l,t,r,b]=[0,4,8,12].map(i=>dv.getInt32(o+i,true));draw(`M${P(l,t)}L${P(r,t)}L${P(r,b)}L${P(l,b)}Z`,true,true);break}
   case 44:{const [l,t,r,b,cw,chh]=[0,4,8,12,16,20].map(i=>dv.getInt32(o+i,true));const [x1,y1]=T(l,t),[x2,y2]=T(r,b);const [sx,sy]=unitScale();
    const rx=Math.min(Math.abs(cw*sx)/2,Math.abs(x2-x1)/2),ry=Math.min(Math.abs(chh*sy)/2,Math.abs(y2-y1)/2);const L=Math.min(x1,x2),Tp=Math.min(y1,y2),R=Math.max(x1,x2),B=Math.max(y1,y2);
    draw(`M${f2(L+rx)},${f2(Tp)}H${f2(R-rx)}A${f2(rx)},${f2(ry)} 0 0 1 ${f2(R)},${f2(Tp+ry)}V${f2(B-ry)}A${f2(rx)},${f2(ry)} 0 0 1 ${f2(R-rx)},${f2(B)}H${f2(L+rx)}A${f2(rx)},${f2(ry)} 0 0 1 ${f2(L)},${f2(B-ry)}V${f2(Tp+ry)}A${f2(rx)},${f2(ry)} 0 0 1 ${f2(L+rx)},${f2(Tp)}Z`,true,true);break}
   case 45:case 46:case 47:case 55:{const v=[0,4,8,12,16,20,24,28].map(i=>dv.getInt32(o+i,true));const d=arcD(...v,type===46?'chord':type===47?'pie':'arc');
    if(type===55)draw((path!==null?'L':'M'+P(...S.pos)+'L')+d.slice(1),false,true);else draw(d,type!==45,true);break}
   case 59:path='';break;
   case 60:break;
   case 61:if(path!==null)path+='Z';break;
   case 62:if(path)emit(path,true,false);path=null;break;
   case 63:if(path)emit(path,true,true);path=null;break;
   case 64:if(path)emit(path,false,true);path=null;break;
   case 67:{if(path){const id='c'+(defsN++);defs.push(`<clipPath id="${id}"><path d="${path}"/></clipPath>`);S.clip=id}path=null;break}
   case 68:path=null;break;
   case 30:{const [l,t,r,b]=[0,4,8,12].map(i=>dv.getInt32(o+i,true));const [x1,y1]=T(l,t),[x2,y2]=T(r,b);const id='c'+(defsN++);
    defs.push(`<clipPath id="${id}"><rect x="${f2(Math.min(x1,x2))}" y="${f2(Math.min(y1,y2))}" width="${f2(Math.abs(x2-x1))}" height="${f2(Math.abs(y2-y1))}"/></clipPath>`);S.clip=id;break}
   case 75:if(dv.getUint32(o+4,true)===5)S.clip=null;else if(dv.getUint32(o,true)===0)S.clip=null;break;
   case 83:case 84:{
    const gm=dv.getUint32(o+16,true);const et=o+28;const rx=dv.getInt32(et,true),ry=dv.getInt32(et+4,true),n=dv.getUint32(et+8,true),off=dv.getUint32(et+12,true),offDx=dv.getUint32(et+36,true);
    let s='';if(type===84){for(let i=0;i<n;i++)s+=String.fromCharCode(dv.getUint16(p+off+i*2,true))}else s=new TextDecoder('windows-1252').decode(u8.subarray(p+off,p+off+n));
    if(!s.trim())break;
    const f=S.font||STOCK[13];const [,sy]=unitScale();const m=S.xf;const ys=Math.abs(sy*Math.sqrt(m[2]*m[2]+m[3]*m[3]))||1;
    let fs=Math.abs(f.h||12)*ys;if(f.h>0)fs*=.82;if(fs<1)fs=1;
    let adv=0;if(offDx&&offDx<sz){for(let i=0;i<n;i++)adv+=dv.getInt32(p+offDx+i*4,true)}
    const [x,y]=T(rx,ry);const al=S.align;const h=(al&6)===6?'middle':(al&6)===2?'end':'start';
    const base=(al&24)===24?'':(al&8)?'text-after-edge':'text-before-edge';
    const rot=f.esc?` transform="rotate(${-f.esc/10} ${f2(x)} ${f2(y)})"`:'';
    const tl=adv>0?` textLength="${f2(adv*Math.abs(unitScale()[0]*(Math.sqrt(m[0]*m[0]+m[1]*m[1])||1)))}" lengthAdjust="spacingAndGlyphs"`:'';
    out.push(`<text x="${f2(x)}" y="${f2(y)}" font-family="'${(f.face||'Arial').replace(/['"<>&]/g,'')}',Arial,sans-serif" font-size="${f2(fs)}" fill="${S.txt}" text-anchor="${h}"${base?` dominant-baseline="${base}"`:''}${f.weight>=600?' font-weight="bold"':''}${f.italic?' font-style="italic"':''}${f.underline?' text-decoration="underline"':''}${tl}${rot}${clipA()} xml:space="preserve">${s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</text>`);
    break}
   case 81:case 76:case 77:{
    let x,y,w,h,offBmi,cbBmi,offBits,cbBits;
    if(type===81){x=dv.getInt32(o+16,true);y=dv.getInt32(o+20,true);offBmi=dv.getUint32(o+40,true);cbBmi=dv.getUint32(o+44,true);offBits=dv.getUint32(o+48,true);cbBits=dv.getUint32(o+52,true);w=dv.getInt32(o+64,true);h=dv.getInt32(o+68,true)}
    else{x=dv.getInt32(o+16,true);y=dv.getInt32(o+20,true);w=dv.getInt32(o+24,true);h=dv.getInt32(o+28,true);offBmi=dv.getUint32(o+76,true);cbBmi=dv.getUint32(o+80,true);offBits=dv.getUint32(o+84,true);cbBits=dv.getUint32(o+88,true)}
    if(!cbBmi||!cbBits){/* yalnız rəng doldurma (PATCOPY) */if(type!==81&&S.brush&&S.brush.style!==1){const [x1,y1]=T(x,y),[x2,y2]=T(x+w,y+h);out.push(`<rect x="${f2(Math.min(x1,x2))}" y="${f2(Math.min(y1,y2))}" width="${f2(Math.abs(x2-x1))}" height="${f2(Math.abs(y2-y1))}" fill="${S.brush.color}"/>`)}break}
    const url=dibToUrl(u8,p+offBmi,cbBmi,p+offBits,cbBits);if(!url)break;
    const [x1,y1]=T(x,y),[x2,y2]=T(x+w,y+h);
    out.push(`<image href="${url}" x="${f2(Math.min(x1,x2))}" y="${f2(Math.min(y1,y2))}" width="${f2(Math.abs(x2-x1))}" height="${f2(Math.abs(y2-y1))}" preserveAspectRatio="none"${clipA()}/>`);
    break}
   case 14:p=u8.length;continue;
  }
  p+=sz;
 }
 if(!out.length)throw new Error('boş EMF');
 return`<svg xmlns="${SVGNS}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="none"><defs>${defs.join('')}</defs>${out.join('')}</svg>`;
}
async function emfjs(u8){
 await lib('EMFJS.bundle.min.js');EMFJS.loggingEnabled&&EMFJS.loggingEnabled(false);
 const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
 const w=Math.max(1,dv.getInt32(16,true)-dv.getInt32(8,true)),h=Math.max(1,dv.getInt32(20,true)-dv.getInt32(12,true));
 const svg=new EMFJS.Renderer(u8.buffer.slice(u8.byteOffset,u8.byteOffset+u8.byteLength)).render({width:w+'px',height:h+'px',wExt:w,hExt:h,xExt:w,yExt:h,mapMode:8});
 svg.setAttribute('xmlns',SVGNS);return new XMLSerializer().serializeToString(svg);
}
async function wmfjs(u8){
 await lib('WMFJS.bundle.min.js');WMFJS.loggingEnabled&&WMFJS.loggingEnabled(false);
 const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
 let w=1000,h=1000,inch=1440;
 if(dv.getUint32(0,true)===0x9AC6CDD7){w=Math.abs(dv.getInt16(10,true)-dv.getInt16(6,true))||1000;h=Math.abs(dv.getInt16(12,true)-dv.getInt16(8,true))||1000;inch=dv.getUint16(14,true)||1440}
 const svg=new WMFJS.Renderer(u8.buffer.slice(u8.byteOffset,u8.byteOffset+u8.byteLength)).render({width:Math.round(w/inch*96)+'px',height:Math.round(h/inch*96)+'px',xExt:w,yExt:h,mapMode:8});
 svg.setAttribute('xmlns',SVGNS);return new XMLSerializer().serializeToString(svg);
}
window.FAMeta={
 renderEMF,
 async toUrl(src,kind){
  try{
   const u=src instanceof Uint8Array?src:new Uint8Array(await src.arrayBuffer());
   const dv=new DataView(u.buffer,u.byteOffset,u.byteLength);
   const isEmf=u.length>44&&dv.getUint32(0,true)===1&&dv.getUint32(40,true)===0x464D4520;
   if(!kind||kind==='emf'&&!isEmf||kind==='wmf'&&isEmf)kind=isEmf?'emf':'wmf';
   let s;
   if(kind==='emf'){try{s=renderEMF(u)}catch(e){console.warn('EMF render → EMFJS',e);s=await emfjs(u)}}
   else s=await wmfjs(u);
   if(!s)return null;
   return(typeof objUrl==='function'?objUrl:URL.createObjectURL)(new Blob([s],{type:'image/svg+xml'}));
  }catch(e){console.warn('FAMeta',e);return null}
 }
};
})();
