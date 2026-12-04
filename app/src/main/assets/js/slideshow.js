/* Slayd-şou — FA modulu (Agent C). window.FAShow = { start(i), stop(), active }
   Tam ekran (Android: üfüqi + immersive), toxunma/sürüşdürmə/klaviatura, keçid effektləri,
   animasiya addımları (giriş/çıxış), advTm avto-keçid, spiker qeydləri. */
(function(){
let S=null; // {i, step, ov, stage, cur, timer, notes}
const A=()=>window.Android;
function slides(){const ps=window.FAPptx&&FAPptx.state;return ps?ps.st.slides:[]}
function visible(i,dir){const sl=slides();while(i>=0&&i<sl.length&&sl[i].hidden)i+=dir;return i}
function fit(el){const st=FAPptx.state.st;const W=S.ov.clientWidth,H=S.ov.clientHeight;const s=Math.min(W/st.W,H/st.H);
 el.style.transform=`scale(${s})`;el.style.left=(W-st.W*s)/2+'px';el.style.top=(H-st.H*s)/2+'px'}
function make(i){
 const src=slides()[i].el;const box=document.createElement('div');box.className='shw-sl';
 const c=src.cloneNode(true);c.style.transform='none';c.querySelectorAll('[contenteditable]').forEach(e=>e.removeAttribute('contenteditable'));c.querySelectorAll('.editing').forEach(e=>e.classList.remove('editing'));
 box.appendChild(c);box.style.cssText='position:absolute;transform-origin:0 0';
 // animasiya: giriş effekti olan fiqurları gizlət
 const steps=slides()[i].builds||[];box._steps=steps;
 for(const st of steps)for(const it of st)if(it.cls==='entr')for(const id of it.ids)c.querySelectorAll(`[data-spid="${CSS.escape(id)}"]`).forEach(e=>{e.style.opacity=0;e.style.transition='opacity .45s, transform .45s'});
 return box;
}
function dur(tr){if(!tr)return 0;if(tr.dur)return tr.dur;return{fast:450,med:700,slow:1000}[tr.spd]||700}
function go(i,dir){
 if(!S)return;const sl=slides();
 i=visible(i,dir||1);if(i<0)return;if(i>=sl.length){end();return}
 clearTimeout(S.timer);
 const nb=make(i);S.stage.appendChild(nb);fit(nb);
 const tr=sl[i].transition,old=S.cur;
 const t=tr&&tr.type!=='none'&&tr.type!=='cut'&&old?tr.type:null,ms=t?dur(tr):0;
 if(old){
  if(t){
   const W=S.ov.clientWidth,H=S.ov.clientHeight;const d=(tr.dir||'l');
   const off={l:[W,0],r:[-W,0],u:[0,H],d:[0,-H],lu:[W,H],ld:[W,-H],ru:[-W,H],rd:[-W,-H]}[d]||[W,0];
   const base=nb.style.transform;
   if(/push|cover|pull|slide|reveal|uncover|wipe|split|ferris|gallery|conveyor|pan|switch|flip/.test(t)){
    const sgn=dir<0?-1:1;
    nb.style.transform=`translate(${off[0]*sgn}px,${off[1]*sgn}px) ${base}`;nb.style.transition=`transform ${ms}ms ease`;
    if(/push|pan|conveyor|gallery|switch|ferris/.test(t)){old.style.transition=`transform ${ms}ms ease`;requestAnimationFrame(()=>{old.style.transform=`translate(${-off[0]*sgn}px,${-off[1]*sgn}px) ${old.style.transform}`})}
    requestAnimationFrame(()=>requestAnimationFrame(()=>{nb.style.transform=base}));
   }else{nb.style.opacity=0;nb.style.transition=`opacity ${ms}ms ease`;requestAnimationFrame(()=>requestAnimationFrame(()=>{nb.style.opacity=1}))}
   setTimeout(()=>old.remove(),ms+50);
  }else old.remove();
 }
 S.cur=nb;S.i=i;S.step=0;
 S.cnt.textContent=`${i+1} / ${sl.length}`;
 S.notesEl.textContent=sl[i].notes||'Bu slaydda qeyd yoxdur.';
 // with/after effektləri ilk klikdən əvvəl də ola bilər: addım "kliksiz" başlayırsa dərhal göstər
 const steps=nb._steps;while(S.step<steps.length&&steps[S.step][0].kind!=='clickEffect'){reveal(steps[S.step]);S.step++}
 schedule();
}
function reveal(step){
 for(const it of step)for(const id of it.ids)S.cur.querySelectorAll(`[data-spid="${CSS.escape(id)}"]`).forEach(e=>{
  if(it.cls==='exit'){e.style.transition='opacity .45s';e.style.opacity=0}
  else if(it.cls==='entr'){e.style.opacity=1}
  else if(it.cls==='emph'){e.animate&&e.animate([{transform:'scale(1)'},{transform:'scale(1.08)'},{transform:'scale(1)'}],{duration:600})}
 });
}
function schedule(){
 const sl=slides()[S.i];if(!sl||!sl.transition||sl.transition.advTm==null)return;
 const left=S.cur._steps.length-S.step;
 S.timer=setTimeout(()=>next(),Math.max(0,sl.transition.advTm)+(left?0:0));
}
function next(){
 if(!S)return;const steps=S.cur._steps;
 if(S.step<steps.length){reveal(steps[S.step]);S.step++;while(S.step<steps.length&&steps[S.step][0].kind!=='clickEffect'){reveal(steps[S.step]);S.step++}clearTimeout(S.timer);schedule();return}
 const n=visible(S.i+1,1);if(n>=slides().length){end();return}go(n,1);
}
function prev(){if(!S)return;const p=visible(S.i-1,-1);if(p<0)return;go(p,-1);
 // geri gedəndə bütün addımlar göstərilsin
 const steps=S.cur._steps;while(S.step<steps.length){reveal(steps[S.step]);S.step++}}
function end(){
 if(!S)return;if(S.cur&&!S.endShown){S.endShown=true;const e=document.createElement('div');e.className='shw-end';e.textContent='Təqdimatın sonu. Çıxmaq üçün toxunun.';S.stage.appendChild(e);S.cur.style.opacity=.15;clearTimeout(S.timer);return}
 stop();
}
function key(e){
 if(!S)return;const k=e.key;
 if(['ArrowRight','ArrowDown','PageDown',' ','Enter','n','N'].includes(k)){e.preventDefault();S.endShown?stop():next()}
 else if(['ArrowLeft','ArrowUp','PageUp','Backspace','p','P'].includes(k)){e.preventDefault();if(S.endShown){S.endShown=false;S.stage.querySelector('.shw-end')?.remove();S.cur.style.opacity=1}else prev()}
 else if(k==='Escape'){e.preventDefault();stop()}
 else if(k==='Home'){e.preventDefault();go(visible(0,1),-1)}
 else if(k==='End'){e.preventDefault();go(visible(slides().length-1,-1),1)}
}
function start(i){
 if(!window.FAPptx||!FAPptx.state)return;if(S)stop();
 const ov=document.createElement('div');ov.className='shw';ov.tabIndex=-1;
 ov.innerHTML=`<div class="shw-stage"></div>
 <div class="shw-hud"><button class="shw-b" data-a="prev" aria-label="Əvvəlki">‹</button><span class="shw-cnt"></span><button class="shw-b" data-a="next" aria-label="Növbəti">›</button>
 <button class="shw-b shw-t" data-a="notes" aria-label="Qeydlər">Qeydlər</button><button class="shw-b" data-a="exit" aria-label="Çıx">✕</button></div>
 <div class="shw-notes hide"></div>`;
 document.body.appendChild(ov);
 S={i:0,step:0,ov,stage:ov.querySelector('.shw-stage'),cnt:ov.querySelector('.shw-cnt'),notesEl:ov.querySelector('.shw-notes'),cur:null,timer:0,hudT:0};
 try{A()&&A().setLandscape&&A().setLandscape(true);A()&&A().setImmersive&&A().setImmersive(true)}catch(e){}
 try{if(!A()&&ov.requestFullscreen)ov.requestFullscreen().catch(()=>{})}catch(e){}
 document.addEventListener('keydown',key,true);
 // toxunma
 let sx=0,sy=0,st=0;
 ov.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;st=Date.now()});
 ov.addEventListener('pointerup',e=>{
  if(e.target.closest('.shw-hud,.shw-notes,video,audio,a'))return;
  const dx=e.clientX-sx,dy=e.clientY-sy;showHud();
  if(S.endShown){stop();return}
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)){dx<0?next():prev();return}
  if(Math.abs(dx)<12&&Math.abs(dy)<12&&Date.now()-st<600){e.clientX<ov.clientWidth/3?prev():next()}
 });
 ov.querySelector('.shw-hud').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;showHud();
  if(a==='next')next();else if(a==='prev')prev();else if(a==='exit')stop();else if(a==='notes'){S.notesEl.classList.toggle('hide');b.classList.toggle('on')}});
 S.ro=new ResizeObserver(()=>{if(S&&S.cur)fit(S.cur)});S.ro.observe(ov);
 ov.focus();showHud();
 setTimeout(()=>{if(S)go(visible(i||0,1),1)},A()?250:0);
}
function showHud(){if(!S)return;S.ov.classList.add('hud');clearTimeout(S.hudT);S.hudT=setTimeout(()=>S&&S.ov.classList.remove('hud'),3000)}
function stop(){
 if(!S)return;clearTimeout(S.timer);clearTimeout(S.hudT);document.removeEventListener('keydown',key,true);
 S.ov.querySelectorAll('video,audio').forEach(m=>{try{m.pause()}catch(e){}});
 S.ro&&S.ro.disconnect();S.ov.remove();S=null;
 try{A()&&A().setLandscape&&A().setLandscape(false);A()&&A().setImmersive&&A().setImmersive(false)}catch(e){}
 try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(e){}
}
window.FAShow={start,stop,next,prev,get active(){return!!S},get index(){return S?S.i:-1},get step(){return S?S.step:-1}};
HOOKS.back.push(()=>{if(S){stop();return true}return false});
HOOKS.open.push(()=>{if(S)stop()});
})();
