const BB=13.7e9,S0=1e3,as=x=>Math.asinh(x/S0),sh=f=>Math.sinh(f)*S0;
const WIDE=[-0.6e9,14.3e9],COSMO=[-0.5e9,9.8e9],NEAR=[-0.15e6,0.95e6];
const OUT=[{n:'cosmological',a:0,b:9.1e9,fill:'#5646b8',ink:'#fff'},{n:'solar',a:9.1e9,b:13.1e9,fill:'#e8b923',ink:'#1a1405'},{n:'animal',a:13.1e9,b:BB-1.2e5,fill:'#a2602f',ink:'#fff',tc:'#e0a070'},{n:'human',a:BB-1.2e5,b:BB,fill:'#f28c28',ink:'#1a1405',tc:'#f28c28'}];
const SUB=[{n:'primordial',a:0,b:380e3,fill:'#e0527a',st:'from the Big Bang',dur:'380 ka'},{n:'atomic',a:380e3,b:200e6,fill:'#f2a23c',st:'starts 380 ka',dur:'200 Ma'},{n:'stellar',a:200e6,b:1e9,fill:'#e6d84a',st:'starts 200 Ma',dur:'800 Ma'},{n:'galactic',a:1e9,b:9.1e9,fill:'#3cc2c2',st:'starts 1 Ga',dur:'8.1 Ga'}];
const cam=c=>({fa:as(c[0]),fb:as(c[1])});
const OB={o0:1,o1:1,o2:1,o3:1};
function fmt(v,z){if(v<=0)return z;const p=x=>String(parseFloat(x.toPrecision(3)));return v>=1e9?p(v/1e9)+' Ga':v>=1e6?p(v/1e6)+' Ma':v>=1e3?p(v/1e3)+' ka':p(v)+' yr'}
function ticks(c,A,B,X,alpha,nw,flagOn){
  if(alpha<.02)return;
  const vlo=nw?Math.max(A,0):Math.max(BB-B,0), vhi=nw?Math.min(B,BB):BB-Math.max(A,0);
  const sp=B-A,t=Math.log10(sp/6),kk=Math.floor(t),fr=t-kk,step=Math.pow(10,kk);
  const i0=Math.ceil(vlo/step),i1=Math.floor(vhi/step);
  for(let i=i0;i<=i1&&i-i0<400;i++){
    const v=i*step,s=nw?v:BB-v,x=X(s),big=i%10===0,a=(big?1:Math.pow(1-fr,1.5))*alpha;
    if(a<.03||x<-4||x>904)continue;
    L(c,x,236,x,236+(big?9:5),'#8e97b3',1.2,a);
    if(v===0&&flagOn)continue;
    T(c,fmt(v,nw?'0':'now'),clamp(x,24,876),262,{al:'c',c:'#aab2cc',a:a,f:'13px '+SANS});
  }
}
function callout(c,txt,cx,lane,col,a,right){
  if(a<.02)return;L(c,cx,lane+8,cx,168,col,1.5,a);
  T(c,txt,right?cx-8:cx+8,lane+4,{al:right?'r':'l',c:col,a:a,f:'600 14px '+SANS});
}
return {
VW:900,VH:380,
DEF:Object.assign({fa:as(WIDE[0]),fb:as(WIDE[1]),sub:0,dim:0,flip:0,mk:0,lad:0,rd:0,o0:0,o1:0,o2:0,o3:0},{}),
RATE:{fa:1.5,fb:1.5,flip:1.3},
SLIDES:[
'<p>Recall in the last unit we divided all of history into four eras:</p>',
'<p>This lesson is about the <strong>cosmological</strong> era.</p><p>The cosmological era starts from the beginning of the Universe 13.7 Ga and ends with the formation of the Solar System 4.6 Ga. The formation of the Solar System is a good ending point because we want to discuss the formation and evolution of the Solar System and because the large-scale Universe has not changed significantly since formation of the Solar System.</p>',
'<p>The cosmological era is divided into four eras:</p><ul><li>the <em>primordial</em> era, beginning with the Big Bang, when the Universe contained only radiation and atomic nuclei;</li><li>the <em>atomic</em> era, when the Universe cooled enough for atoms to form, 380 ka;</li><li>the <em>stellar era</em>, when stars began to form 200 Ma after the Big Bang; and</li><li>the <em>galactic</em> era, when galaxies formed, 1 Ga after the Big Bang.</li></ul>',
'<p>Because of the vast times involved, we reverse the direction of time and count the beginning of the Universe as 0 and move forward. Previously when discussing <em>human history</em> we counted now as zero and worked backwards.</p>',
'<p>Notice as we go back in time events occur more quickly. This, an example of <em>physical history</em> works in the opposite direction of the trend in <em>human history</em>, when events occur more quickly as we approach the present.</p>'
],
TARGET:[
 Object.assign({},cam(WIDE),{o0:1}),
 Object.assign({},OB,cam(COSMO),{dim:1,mk:1,rd:1}),
 Object.assign({},OB,cam(COSMO),{dim:1,sub:1,mk:1,rd:1}),
 Object.assign({},OB,cam(COSMO),{dim:1,sub:1,mk:1,rd:1,flip:1}),
 Object.assign({},OB,cam(NEAR),{dim:1,sub:1,flip:1,rd:1,lad:1})
],
ENTER:[ s=>{['o1','o2','o3'].forEach((k,n)=>{s.tgt[k]=0;s.later(600+n*600,()=>{s.tgt[k]=1})})} ],
draw(c,k){
  const A=sh(k.fa),B=sh(k.fb),sp=B-A,X=s=>900*(s-A)/sp,bandY=168,bh=48,axisY=236;
  // outer bands
  OUT.forEach((e,i)=>{
    const o=k['o'+i];if(o<.02)return;
    let al=o*(i===0?1-.82*k.sub:1-.78*k.dim);
    const xa=X(e.a),xb=X(e.b);let x1=Math.max(-5,xa),x2=Math.min(905,xb);if(x2<x1)return;if(x2-x1<1.8)x2=x1+1.8;
    c.globalAlpha=al;c.fillStyle=e.fill;c.fillRect(x1,bandY,x2-x1,bh);c.globalAlpha=1;
    c.font='600 14px '+SANS;const lab=e.n+' era',tw=c.measureText(lab).width,vw=Math.min(900,x2)-Math.max(0,x1);
    const fit=clamp((vw-tw-16)/24,0,1);
    if(i===0&&k.sub>.5)return;
    T(c,lab,(Math.max(0,x1)+Math.min(900,x2))/2,bandY+bh/2+5,{al:'c',c:e.ink,a:al*fit});
    if(i>=2&&fit<1)callout(c,lab,clamp((x1+x2)/2,2,898),i===2?100:130,e.tc,(1-fit)*al,true);
  });
  // sub-eras replace the cosmological band
  if(k.sub>.02){
    SUB.forEach((e,i)=>{
      const x1=Math.max(-5,X(e.a)),x2raw=Math.min(905,X(e.b));let x2=x2raw;if(x2<x1)return;if(x2-x1<1.8)x2=x1+1.8;
      c.globalAlpha=k.sub;c.fillStyle=e.fill;c.fillRect(x1,bandY,x2-x1,bh);c.globalAlpha=1;
      const lab=e.n+(k.lad>.5?' · '+e.dur:' · '+e.st);c.font='600 14px '+SANS;const tw=c.measureText(lab).width,vw=Math.min(900,x2)-Math.max(0,x1);
      const fit=clamp((vw-tw-14)/24,0,1);
      T(c,lab,(Math.max(0,x1)+Math.min(900,x2))/2,bandY+bh/2+5,{al:'c',c:'#1a1405',a:k.sub*fit});
      if(fit<1&&x1<900&&x2>0)callout(c,lab,clamp(x1+1,2,898),[64,90,116,64][i],e.fill,(1-fit)*k.sub,false);
    });
  }
  // axis and the two label sets (old: counting back from now; new: counting forward from the Big Bang)
  L(c,0,axisY,900,axisY,'#8e97b3',1.4);
  ticks(c,A,B,X,1-k.flip,false,k.rd>.02);ticks(c,A,B,X,k.flip,true,k.rd>.02);
  // origin flag slides from "now" to the Big Bang
  const ox=X(lerp(BB,0,k.flip));
  if(ox>-10&&ox<910&&k.rd>.02){
    L(c,ox,axisY,ox,282,'#f2c14e',2,k.rd,[4,4]);
    const lx=clamp(ox,70,830);
    T(c,'now = 0',lx,300,{al:'c',c:'#f2c14e',a:k.rd*(1-k.flip),f:'700 15px '+SANS});
    T(c,'Big Bang = 0',lx,300,{al:'c',c:'#f2c14e',a:k.rd*k.flip,f:'700 15px '+SANS});
  }
  T(c,'← counting back from now',450,340,{al:'c',c:'#aab2cc',a:k.rd*(1-k.flip),f:'15px '+SANS});
  T(c,'counting forward from the Big Bang →',450,340,{al:'c',c:'#aab2cc',a:k.rd*k.flip,f:'15px '+SANS});
  // markers
  [[0,'Big Bang · ','13.7 Ga ago','0',false],[9.1e9,'Solar System forms · ','4.6 Ga ago','9.1 Ga',true]].forEach(m=>{
    const x=X(m[0]);if(k.mk<.02||x<-10||x>910)return;
    L(c,x,36,x,axisY,'#c9d0ea',1,k.mk*.5);DOT(c,x,axisY,4.5,'#fff',k.mk);
    const al=m[4]?'r':'l',tx=m[4]?x-8:x+8;
    T(c,m[1]+m[2],tx,32,{al,a:k.mk*(1-k.flip),f:'600 14px '+SANS});
    T(c,m[1]+m[3],tx,32,{al,a:k.mk*k.flip,f:'600 14px '+SANS});
  });
  if(k.lad>.02)T(c,'← going back in time, events come faster',450,36,{al:'c',c:'#f2c14e',a:k.lad,f:'700 16px '+SANS});
  if(k.rd>.02)T(c,'Stage shows '+fmt(sp,'')+' of time',886,368,{al:'r',c:'#aab2cc',a:k.rd,f:'13px '+SANS});
}
};
