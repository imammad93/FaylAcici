/* Saxlama/paylaşma — FA modulu (Agent C).
   window.FASave = {
     async saveAs(blob,name)    → bool   istifadəçinin seçdiyi yerə saxla (Android: ACTION_CREATE_DOCUMENT; veb: endirmə)
     async share(blob,name)     → bool   başqa tətbiqlə paylaş (Android: ACTION_SEND; veb: navigator.share və ya endirmə)
     async overwrite(blob)      → bool   "Bununla aç" ilə açılan orijinal faylın üstünə yaz (yalnız icazə varsa)
     canOverwrite()             → bool
     async save(blob,name)      → bool   orijinalın üstünə yazmaq mümkündürsə soruşur, yoxsa saveAs
   } */
(function(){
 const A=()=>window.Android&&typeof Android.saveBegin==='function';
 const waiters={};
 window.__faSaveDone=(id,status)=>{const w=waiters[id];if(w){delete waiters[id];w(status)}};
 function toast(t){
  let el=document.getElementById('fatoast');
  if(!el){el=document.createElement('div');el.id='fatoast';el.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#2f1f38;color:#fff;padding:12px 18px;border-radius:12px;z-index:50;font-size:15px;box-shadow:0 8px 24px #0008;max-width:90vw;text-align:center;transition:opacity .3s';document.body.appendChild(el)}
  el.textContent=t;el.style.opacity=1;clearTimeout(el._t);el._t=setTimeout(()=>el.style.opacity=0,2600);
 }
 function b64(u8){let s='';const C=0x8000;for(let i=0;i<u8.length;i+=C)s+=String.fromCharCode.apply(null,u8.subarray(i,i+C));return btoa(s)}
 async function viaAndroid(blob,name,mode){
  const u8=new Uint8Array(await blob.arrayBuffer());
  const id=Android.saveBegin(name);
  const CH=768*1024; // base64-dən əvvəl ~768 KB hissələr
  for(let i=0;i<u8.length||i===0;i+=CH){
   if(!Android.saveChunk(id,b64(u8.subarray(i,i+CH))))throw new Error('Yazma alınmadı');
   if(u8.length===0)break;
  }
  const st=await new Promise(res=>{waiters[id]=res;Android.saveCommit(id,name,blob.type||'',mode)});
  if(st==='saved')toast('Saxlanıldı ✓');else if(st==='error')toast('Saxlamaq alınmadı');
  return st==='saved'||st==='shared';
 }
 function download(blob,name){
  try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name||'fayl';document.body.appendChild(a);a.click();
   setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);toast('Endirilir…');return true}catch(e){toast('Saxlamaq alınmadı');return false}
 }
 let origWritable=false;
 window.FASave={
  async saveAs(blob,name){busy&&busy(true,'Saxlanılır…');try{return A()?await viaAndroid(blob,name,'saveas'):download(blob,name)}catch(e){toast(e.message||'Xəta');return false}finally{busy&&busy(false)}},
  async share(blob,name){
   busy&&busy(true,'Hazırlanır…');
   try{
    if(A())return await viaAndroid(blob,name,'share');
    const f=new File([blob],name,{type:blob.type});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return true}
    return download(blob,name);
   }catch(e){return false}finally{busy&&busy(false)}
  },
  async print(blob,name){if(!A())return false;busy&&busy(true,'Hazırlanır…');try{return await viaAndroid(blob,name,'print')}catch(e){return false}finally{busy&&busy(false)}},
  canOverwrite(){return A()&&origWritable&&window.__faOrig===cur},
  async overwrite(blob){if(!this.canOverwrite())return false;busy&&busy(true,'Saxlanılır…');try{return await viaAndroid(blob,(cur&&cur.name)||'fayl','overwrite')}catch(e){return false}finally{busy&&busy(false)}},
  async save(blob,name){
   if(this.canOverwrite()){
    const c=await FASave.ask('Dəyişiklikləri harada saxlayım?',[['over','Orijinal faylın üstünə'],['new','Yeni fayl kimi'],['x','Ləğv et']]);
    if(c==='over')return this.overwrite(blob);if(c!=='new')return false;
   }
   return this.saveAs(blob,name);
  },
  /* sadə daxili dialoq (alert/confirm WebView-də yoxdur) → seçilən açar */
  ask(title,opts){return new Promise(res=>{
   const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;background:#000a;z-index:60;display:grid;place-items:center;padding:20px';
   o.innerHTML=`<div style="background:#24162b;color:#fff;border-radius:18px;padding:20px;max-width:380px;width:100%"><p style="margin:0 0 14px;font-size:17px">${esc(title)}</p>${opts.map(([k,t])=>`<button data-k="${esc(k)}" style="display:block;width:100%;min-height:48px;margin-top:8px;border-radius:12px;background:${k==='x'?'transparent':'#2f1f38'};color:#fff;font-size:16px">${esc(t)}</button>`).join('')}</div>`;
   o.onclick=e=>{const b=e.target.closest('button');if(b||e.target===o){o.remove();res(b?b.dataset.k:null)}};
   document.body.appendChild(o);
  })},
  toast,
  _setOrig(f,writable){window.__faOrig=f;origWritable=!!writable}
 };
})();
