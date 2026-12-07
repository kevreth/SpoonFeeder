const CMD='docker run hello-world', MF='16px '+MONO;
const ACC='#f2c14e', BL='#6ea8ff', GR='#5fd39a', RD='#ff7b7b';
const IMG={x0:44,y0:158,x1:292,y1:236,w:132,h:62}, CON={x:600,y:214,w:230,h:112}, PROC={x:715,y:268};
const DEPS=[[614,224],[752,224],[614,298],[752,298]];
function box(c,x,y,w,h,label,col,a){R(c,x,y,w,h,12,{fill:'rgba(255,255,255,.04)',stroke:col,lw:1.5,a});T(c,label,x+14,y+26,{c:col,a,f:'600 15px '+SANS})}
function image(c,x,y,a){R(c,x,y,IMG.w,IMG.h,8,{fill:'#24407a',stroke:BL,lw:2,a});T(c,'hello-world',x+IMG.w/2,y+IMG.h/2+5,{al:'c',a,f:'600 14px '+MONO});for(let i=0;i<3;i++)L(c,x+10,y+IMG.h+4+i*0,x+IMG.w-10,y+IMG.h+4,BL,0,0)}
return {
VW:900,VH:400,
DEF:{typed:0,out:0,dock:0,hl:0,pull:0,create:0,exec:0,lbl:0,sand:0,deps:0,ostat:0},
LIN:{typed:15},RATE:{pull:1.4,create:1.8,exec:1.2,out:3},
SLIDES:[
'<p>On a computer with Docker installed and running, we can type at a command prompt</p><p><code>docker run hello-world</code></p><p>and see in the output</p><p><code>Hello from Docker!</code></p>',
'<p><code>docker run</code> is an example of a <em>Docker command</em>.</p><p>A Docker command instructs Docker to do something.</p>',
'<p>Although the output (<code>Hello from Docker!</code>) is trivial, <code>docker run hello-world</code> completed the following:</p><ol><li>Pulled an <em>image</em> called <code>hello-world</code> from a <em>Docker repository</em>;</li><li>Created a <em>container</em> from the <code>hello-world</code> image; and</li><li>Executed a default command in the container to output <code>Hello from Docker!</code></li></ol>',
'<p>In the last slide Docker took two actions</p><ol><li>pull an <em>image</em></li><li>create a <em>container</em></li></ol><p>Images and containers are the most central concepts of Docker.</p>',
'<p>A <em>sandboxed</em> executing computer program ("process") has no access to or awareness of the host or other processes.</p><p>An operating system can see processes inside a sandbox, but a process inside a sandbox cannot see outside.</p>',
'<p>A <em>container</em> is a sandboxed process bundled with all dependencies required for its execution.</p>'
],
TARGET:[
 {typed:22,out:1},
 {typed:22,out:1,dock:1,hl:1},
 {typed:22,dock:1,pull:1,create:1,exec:1,out:1},
 {typed:22,dock:1,pull:1,create:1,exec:1,out:1,lbl:1},
 {typed:22,dock:1,pull:1,create:1,exec:1,out:1,sand:1},
 {typed:22,dock:1,pull:1,create:1,exec:1,out:1,sand:1,deps:1}
],
ENTER:[
 s=>{s.cur.typed=0;s.cur.out=0;s.tgt.out=0;s.later(22/15*1000+300,()=>{s.tgt.out=1})},
 null,
 s=>{s.cur.pull=0;s.cur.create=0;s.cur.exec=0;s.cur.out=0;s.tgt.pull=0;s.tgt.create=0;s.tgt.exec=0;s.tgt.out=0;
     s.later(300,()=>{s.tgt.pull=1});s.later(2100,()=>{s.tgt.create=1});s.later(3600,()=>{s.tgt.exec=1});s.later(4700,()=>{s.tgt.out=1})}
],
draw(c,k,idx,t){
  // repository
  box(c,24,60,170,250,'Docker repository','#8e97b3',1);
  // host
  box(c,250,24,626,332,'Your computer','#8e97b3',1);
  // terminal
  R(c,272,62,582,98,8,{fill:'#070b17',stroke:'#3a4570',lw:1.2});
  T(c,'Terminal',286,80,{c:'#8e97b3',f:'12px '+SANS});
  const nchar=Math.floor(k.typed),shown=CMD.slice(0,nchar);
  c.font=MF;const px=286;
  T(c,'$ ',px,112,{f:MF,c:GR});const pw=c.measureText('$ ').width;
  T(c,shown,px+pw,112,{f:MF,c:'#e9ecf5'});
  if(k.typed<22&&Math.floor(t*2)%2===0)R(c,px+pw+c.measureText(shown).width+2,98,9,16,1,{fill:'#e9ecf5'});
  if(k.hl>.02){const w=c.measureText('docker run').width;L(c,px+pw,119,px+pw+w,119,ACC,3,k.hl);T(c,'← a Docker command',px+pw+c.measureText(CMD).width+16,112,{c:ACC,a:k.hl,f:'700 15px '+SANS})}
  T(c,'Hello from Docker!',px,146,{f:MF,c:'#e9ecf5',a:k.out});
  // docker bar
  if(k.dock>.02){R(c,272,172,582,26,6,{fill:'#16336b',stroke:BL,a:k.dock});T(c,'Docker',563,190,{al:'c',c:'#cfe0ff',a:k.dock,f:'700 14px '+SANS})}
  // image: travels from the repository to the host
  const ip=ease(k.pull),ix=lerp(IMG.x0,IMG.x1,ip),iy=lerp(IMG.y0,IMG.y1,ip);
  if(ip>0&&ip<1){L(c,IMG.x0+IMG.w,IMG.y0+IMG.h/2,ix,iy+IMG.h/2,BL,1.5,.4,[5,5])}
  if(ip>0.02)R(c,IMG.x0,IMG.y0,IMG.w,IMG.h,8,{stroke:BL,lw:1.5,dash:[5,5],a:.35});
  image(c,ix,iy,1);
  if(k.lbl>.02){T(c,'image',ix+IMG.w/2,iy+IMG.h+24,{al:'c',c:BL,a:k.lbl,f:'700 16px '+SANS});DOT(c,ix-4,iy-4,13,BL,k.lbl);T(c,'1',ix-4,iy+1,{al:'c',c:'#06101f',a:k.lbl,f:'700 14px '+SANS})}
  // container
  if(k.create>.02){
    const cc=ease(k.create);
    L(c,IMG.x1+IMG.w,IMG.y1+IMG.h/2,lerp(IMG.x1+IMG.w,CON.x,cc),CON.y+CON.h/2,BL,1.5,.5*(1-k.sand*.8),[5,5]);
    const wall=k.sand>.5?ACC:GR;
    R(c,CON.x,CON.y,CON.w,CON.h,12,{fill:'rgba(95,211,154,.07)',stroke:wall,lw:lerp(2,5,k.sand),dash:k.sand>.5?[]:[7,5],a:cc});
    DOT(c,PROC.x,PROC.y,15,'#e9ecf5',cc);T(c,'process',PROC.x,PROC.y+34,{al:'c',a:cc,f:'13px '+SANS,c:'#aab2cc'});
    if(k.exec>.02&&k.exec<.98){c.globalAlpha=1-k.exec;c.strokeStyle=GR;c.lineWidth=2;c.beginPath();c.arc(PROC.x,PROC.y,15+k.exec*30,0,7);c.stroke();c.globalAlpha=1}
    if(k.exec>.02&&k.out<.98){const e=ease(k.exec);DOT(c,PROC.x,lerp(PROC.y-16,150,e),5,ACC,1-k.out)}
    if(k.lbl>.02){T(c,'container',CON.x+CON.w-12,CON.y+CON.h-12,{al:'r',c:GR,a:k.lbl,f:'700 16px '+SANS});DOT(c,CON.x+4,CON.y-2,13,GR,k.lbl);T(c,'2',CON.x+4,CON.y+3,{al:'c',c:'#06101f',a:k.lbl,f:'700 14px '+SANS})}
  }
  // sandbox: who can see whom
  if(k.sand>.02){
    const s=k.sand;
    R(c,452,226,118,28,14,{fill:'#16336b',stroke:BL,a:s});T(c,'Operating system',511,245,{al:'c',a:s,f:'600 12px '+SANS,c:'#cfe0ff'});
    AR(c,570,242,652,264,GR,2.5,s);T(c,'can see in',511,276,{al:'c',c:GR,a:s,f:'700 13px '+SANS});
    DOT(c,500,318,9,'#aab2cc',s);T(c,'host process',514,322,{c:'#aab2cc',a:s,f:'13px '+SANS});
    L(c,PROC.x-20,PROC.y+6,610,286,RD,2,s,[5,5]);
    L(c,598,279,612,293,RD,3.5,s);L(c,612,279,598,293,RD,3.5,s);
    T(c,'cannot see out',470,346,{c:RD,a:s,f:'700 13px '+SANS});
  }
  // dependencies bundled into the container
  if(k.deps>.02){
    DEPS.forEach((d,i)=>{const p=ease(clamp(k.deps*1.5-i*.18,0,1));const x=lerp(IMG.x1+30,d[0],p),y=lerp(IMG.y1+20,d[1],p);R(c,x,y,70,22,11,{fill:'#3b3470',stroke:'#9a8cff',lw:1.5});T(c,'dep',x+35,y+16,{al:'c',f:'12px '+MONO,c:'#e6e1ff'})});
    T(c,'container = sandboxed process + all its dependencies',650,386,{al:'c',c:ACC,a:k.deps,f:'700 14px '+SANS});
  }
}
};
