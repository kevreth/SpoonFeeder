(() => {
const D=DEMO, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv=document.getElementById('cv'), ctx=cv.getContext('2d');
const textEl=document.getElementById('text'), posEl=document.getElementById('pos');
const goBtn=document.getElementById('go'), backBtn=document.getElementById('back');
const RATE=D.RATE||{}, LIN=D.LIN||{};
let idx=0, cur=Object.assign({},D.DEF), tgt=Object.assign({},D.DEF), timers=[], pending=0, raf=0, last=0, W=900, H=380, sc=1, dpr=1;
function later(ms,fn){pending++;timers.push(setTimeout(()=>{pending--;fn();kick()},reduce?0:ms))}
function go(i){
  idx=Math.max(0,Math.min(D.SLIDES.length-1,i));
  timers.forEach(clearTimeout);timers=[];pending=0;
  Object.assign(tgt,D.DEF,D.TARGET[idx]||{});
  if(D.ENTER&&D.ENTER[idx]) D.ENTER[idx]({cur,tgt,later,idx});
  textEl.classList.add('swap');
  setTimeout(()=>{textEl.innerHTML=D.SLIDES[idx];textEl.classList.remove('swap')},reduce?0:160);
  posEl.textContent=(idx+1)+' / '+D.SLIDES.length;
  backBtn.disabled=idx===0;
  goBtn.textContent=idx===D.SLIDES.length-1?'Replay':'Continue';
  kick();
}
function kick(){if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}}
function frame(now){
  raf=0;const dt=Math.min(.05,(now-last)/1000);last=now;let busy=false;
  for(const k in tgt){
    const d=tgt[k]-(cur[k]||0);
    if(Math.abs(d)<=.002){cur[k]=tgt[k];continue}
    busy=true;
    if(reduce) cur[k]=tgt[k];
    else if(LIN[k]){const s=LIN[k]*dt;cur[k]=(cur[k]||0)+Math.sign(d)*Math.min(Math.abs(d),s)}
    else cur[k]=(cur[k]||0)+d*(1-Math.exp(-dt*(RATE[k]||2.4)));
  }
  draw();
  if(busy||pending>0) raf=requestAnimationFrame(frame);
}
function size(){
  dpr=window.devicePixelRatio||1;W=cv.clientWidth||900;sc=W/D.VW;H=D.VH*sc;
  cv.style.height=H+'px';cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);kick();
}
function draw(){
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  ctx.setTransform(dpr*sc,0,0,dpr*sc,0,0);
  D.draw(ctx,cur,idx,performance.now()/1000);
}
goBtn.onclick=()=>go(idx===D.SLIDES.length-1?0:idx+1);
backBtn.onclick=()=>go(idx-1);
addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(idx===D.SLIDES.length-1?idx:idx+1);else if(e.key==='ArrowLeft')go(idx-1)});
addEventListener('resize',size);
window.__sf={go,draw,cur,tgt};
size();go(0);
})();
