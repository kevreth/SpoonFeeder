const ACC='#f2c14e',BL='#6ea8ff',GR='#5fd39a',JSY='#f0db4f',PAGE='#f6f4ef',INK='#1b2347';
const BR={x:420,y:30,w:450,h:320}, CA={x:432,y:72,w:426,h:266}, SV={x:30,y:60,w:200,h:260};
const SRC='<b>This is boldface</b>';
function frame(c,a,dim){
  R(c,BR.x,BR.y,BR.w,BR.h,12,{fill:'#10162e',stroke:'#3a4570',lw:1.5,a:a*dim});
  [0,1,2].forEach(i=>DOT(c,BR.x+20+i*16,BR.y+16,5,['#ff7b7b','#f2c14e','#5fd39a'][i],a*dim));
  R(c,BR.x+86,BR.y+7,BR.w-100,20,10,{fill:'#1c2447',a:a*dim});T(c,'www.example.com',BR.x+102,BR.y+22,{c:'#aab2cc',a:a*dim,f:'13px '+SANS});
  R(c,CA.x,CA.y-8,CA.w,CA.h+8,6,{fill:PAGE,a:a*dim});
}
function server(c,a){
  R(c,SV.x,SV.y,SV.w,SV.h,12,{fill:'rgba(255,255,255,.04)',stroke:'#8e97b3',lw:1.5,a});
  T(c,'Server',SV.x+16,SV.y+28,{c:'#8e97b3',a,f:'600 15px '+SANS});
  for(let i=0;i<3;i++){R(c,SV.x+16,SV.y+170+i*26,SV.w-32,18,5,{fill:'#1c2447',stroke:'#3a4570',a});DOT(c,SV.x+30,SV.y+179+i*26,3.5,GR,a)}
}
function pageDoc(c,x,y,a){R(c,x,y,120,76,8,{fill:PAGE,stroke:'#cfd6ee',lw:1.5,a});R(c,x+10,y+10,70,10,3,{fill:'#2f5fd0',a});for(let i=0;i<3;i++)R(c,x+10,y+30+i*13,100-i*14,6,3,{fill:'#9aa1b5',a})}
function jsBadge(c,x,y,s,a){R(c,x-36*s,y-36*s,72*s,72*s,10*s,{fill:JSY,a});T(c,'JS',x+30*s,y+30*s,{al:'r',c:'#1a1405',a,f:'800 '+Math.round(34*s)+'px '+SANS})}
return {
VW:900,VH:380,
DEF:{brw:0,srv:0,csC:0,csS:0,page:0,jsA:0,jsm:0,l1:0,l2:0,l3:0,ptr:0,res:0,ren:0,srcA:0,codeA:0,run:0,hw:0,fl:0,dim:1},
RATE:{page:1.1,run:1.5,ren:1.6,ptr:1.8},
SLIDES:[
'<p>JavaScript is a computer programming language primarily used for client-side Web programming.</p>',
'<p><strong>Client-side Web programming</strong> is programming the browser. This contrasts from <strong>server-side programming</strong> which programs the server a Web page originates from.</p>',
'<p>JavaScript is one of three technologies used for client-side programming. The full list is:</p><ol><li>HTML</li><li>CSS</li><li>JavaScript</li></ol><p>HTML and CSS each have dedicated courses. Client-side JavaScript cannot be used independently of HTML, so we will cover basic HTML here. Basic CSS will be covered much later in this course.</p>',
'<p>HTML stands for Hypertext Markup Language. <em>Hypertext</em> means text content that is "active" such as the ability to use hyperlinks. Printed documents cannot use hypertext, only computers can.</p><p>A <em>Markup Language</em> is a type of computer language that isn\'t for programming. Instead, it is used to describe text documents. For example <code>&lt;b&gt;This is boldface&lt;/b&gt;</code>. The <code>&lt;b&gt;</code> and <code>&lt;/b&gt;</code> are markup to indicate the text should be displayed as boldface.</p>',
'<p>Example:</p><p><code>document.write("Hello World");</code></p><p>This is a very short JavaScript program that will display "Hello World" on an otherwise blank Web page.</p>',
'<p>All JavaScript programs are contained in plain-text computer files ending with "js". For example, <code>HelloWorld.js</code>.</p>'
],
TARGET:[
 {brw:1,jsA:1,csC:1},
 {brw:1,srv:1,csC:1,csS:1,jsA:1,jsm:1,page:1},
 {brw:1,srv:1,jsA:1,jsm:1,page:1},
 {brw:1,srcA:1},
 {brw:1,codeA:1},
 {brw:1,fl:1,dim:.12}
],
ENTER:[
 s=>{s.cur.jsm=0},
 s=>{s.cur.page=0;s.cur.jsm=0;s.tgt.page=0;s.later(500,()=>{s.tgt.page=1})},
 s=>{s.cur.l1=0;s.cur.l2=0;s.cur.l3=0;s.cur.ptr=0;s.cur.res=0;s.tgt.l1=0;s.tgt.l2=0;s.tgt.l3=0;s.tgt.ptr=0;s.tgt.res=0;
     s.later(300,()=>{s.tgt.l1=1});s.later(1400,()=>{s.tgt.l2=1});s.later(2500,()=>{s.tgt.l3=1});s.later(3100,()=>{s.tgt.ptr=1});s.later(4100,()=>{s.tgt.res=1})},
 s=>{s.cur.ren=0;s.tgt.ren=0;s.later(1500,()=>{s.tgt.ren=1})},
 s=>{s.cur.run=0;s.cur.hw=0;s.tgt.run=0;s.tgt.hw=0;s.later(500,()=>{s.tgt.run=1});s.later(1700,()=>{s.tgt.hw=1})},
 null
],
draw(c,k,idx,t){
  if(k.srv>.02)server(c,k.srv);
  frame(c,k.brw,k.dim);
  const dm=k.dim;
  // client / server labels
  if(k.csC>.02)T(c,'client-side programming',BR.x+BR.w/2,22,{al:'c',c:JSY,a:k.csC*dm,f:'700 15px '+SANS});
  if(k.csS>.02)T(c,'server-side programming',SV.x+SV.w/2,44,{al:'c',c:GR,a:k.csS,f:'700 14px '+SANS});
  // page originates on the server and travels to the browser
  if(idx===1||idx===2){
    const p=ease(k.page);
    if(p<.98){const x=lerp(SV.x+40,CA.x+150,p),y=lerp(SV.y+60,CA.y+90,p);if(k.srv>.02)AR(c,SV.x+SV.w,SV.y+98,Math.max(SV.x+SV.w+10,x-4),y+38,'#8e97b3',1.5,.5);pageDoc(c,x,y,1-clamp((p-.8)*5,0,1))}
    if(idx===1&&p>.8){const a=clamp((p-.8)*5,0,1),x=CA.x+24,y=CA.y+8;R(c,x,y+4,250,28,5,{fill:'#2f5fd0',a});[330,290,310].forEach((w,i)=>R(c,x,y+46+i*22,w,14,4,{fill:'#c9cdda',a}));R(c,x,y+126,120,34,8,{fill:'#1d7a4d',a})}
    
  }
  // JS badge: big in the browser, then a small corner badge
  if(k.jsA>.02&&idx<3){const s=lerp(1.6,.55,ease(k.jsm));jsBadge(c,lerp(CA.x+CA.w/2,CA.x+CA.w-44,ease(k.jsm)),lerp(CA.y+CA.h/2,CA.y+44,ease(k.jsm)),s,k.jsA*dm)}
  // three layers of a page
  if(idx===2){
    const x=CA.x+24,y=CA.y+8;
    if(k.l1>.02){ // HTML: structure only
      c.globalAlpha=k.l1;c.strokeStyle='#8a90a6';c.lineWidth=1.5;c.setLineDash([5,4]);
      c.strokeRect(x,y+4,250,28);c.strokeRect(x,y+46,330,14);c.strokeRect(x,y+68,290,14);c.strokeRect(x,y+90,310,14);c.strokeRect(x,y+126,120,34);c.setLineDash([]);c.globalAlpha=1;
      T(c,'Heading',x+8,y+24,{c:'#5c6070',a:k.l1*(1-k.l2),f:'15px '+MONO});T(c,'Button',x+22,y+148,{c:'#5c6070',a:k.l1*(1-k.l2),f:'14px '+MONO});
      R(c,x+270,y+4,0,0,0,{});
      R(c,x,y+176,92,28,14,{fill:INK,a:k.l1});T(c,'HTML',x+46,y+195,{al:'c',c:'#fff',a:k.l1,f:'700 14px '+SANS});
    }
    if(k.l2>.02){ // CSS: look
      R(c,x,y+4,250,28,5,{fill:'#2f5fd0',a:k.l2});T(c,'Heading',x+12,y+24,{c:'#fff',a:k.l2,f:'700 16px '+SANS});
      [330,290,310].forEach((w,i)=>R(c,x,y+46+i*22,w,14,4,{fill:'#c9cdda',a:k.l2}));
      R(c,x,y+126,120,34,8,{fill:'#1d7a4d',a:k.l2});T(c,'Button',x+60,y+148,{al:'c',c:'#fff',a:k.l2,f:'700 14px '+SANS});
      R(c,x+100,y+176,92,28,14,{fill:'#2f5fd0',a:k.l2});T(c,'CSS',x+146,y+195,{al:'c',c:'#fff',a:k.l2,f:'700 14px '+SANS});
    }
    if(k.l3>.02){ // JavaScript: behaviour
      R(c,x+200,y+176,110,28,14,{fill:JSY,a:k.l3});T(c,'JavaScript',x+255,y+195,{al:'c',c:'#1a1405',a:k.l3,f:'700 14px '+SANS});
      if(k.ptr>.02){const px=lerp(x+260,x+84,ease(k.ptr)),py=lerp(y+230,y+152,ease(k.ptr));
        c.globalAlpha=Math.min(1,k.ptr*2);c.fillStyle='#111';c.beginPath();c.moveTo(px,py);c.lineTo(px+4,py+18);c.lineTo(px+9,py+13);c.lineTo(px+18,py+16);c.closePath();c.fill();c.globalAlpha=1;
        if(k.ptr>.9){R(c,x-3,y+123,126,40,10,{stroke:JSY,lw:3,a:Math.min(1,(k.ptr-.9)*10)})}}
      if(k.res>.02){R(c,x+140,y+130,190,28,8,{fill:INK,a:k.res});T(c,'The page reacts: JavaScript',x+235,y+149,{al:'c',c:'#fff',a:k.res,f:'700 13px '+SANS})}
    }
  }
  // HTML markup becomes the thing it describes
  if(idx===3){
    const cx=CA.x+CA.w/2,cy=CA.y+CA.h/2,F='26px '+MONO;
    c.font=F;const wAll=c.measureText(SRC).width,wTag=c.measureText('<b>').width,wClose=c.measureText('</b>').width;
    const x0=cx-wAll/2,a=k.srcA*(1-k.ren);
    T(c,'<b>',x0,cy,{f:F,c:'#b4690e',a});
    T(c,'This is boldface',x0+wTag,cy,{f:F,c:INK,a});
    T(c,'</b>',x0+wAll-wClose,cy,{f:F,c:'#b4690e',a});
    T(c,'This is boldface',cx,cy,{al:'c',c:INK,a:k.srcA*k.ren,f:'800 34px '+SANS});
    T(c,'markup',cx,cy+54,{al:'c',c:'#5c6070',a:k.srcA*(1-k.ren),f:'600 14px '+SANS});
    T(c,'what the browser displays',cx,cy+54,{al:'c',c:'#5c6070',a:k.srcA*k.ren,f:'600 14px '+SANS});
  }
  // Hello World
  if(idx===4&&k.codeA>.02){
    R(c,CA.x+16,CA.y+6,CA.w-32,44,8,{fill:'#10162e',a:k.codeA});
    const F='15px '+MONO,code='document.write("Hello World");';c.font=F;const w=c.measureText(code).width,x=CA.x+30;
    if(k.run>.02&&k.run<.98){R(c,x-4,CA.y+16,(w+8)*k.run,24,4,{fill:'rgba(242,193,78,.28)'})}
    T(c,code,x,CA.y+34,{f:F,c:'#e9ecf5',a:k.codeA});
    T(c,'Hello World',CA.x+CA.w/2,CA.y+CA.h/2+40,{al:'c',c:INK,a:k.hw,f:'800 40px '+SANS});
  }
  // a JavaScript program lives in a plain-text .js file
  if(k.fl>.02){
    const fx=360,fy=96,fw=180,fh=210,a=k.fl;
    c.globalAlpha=a;c.fillStyle='#fff';c.strokeStyle='#cfd6ee';c.lineWidth=2;c.beginPath();c.moveTo(fx,fy);c.lineTo(fx+fw-34,fy);c.lineTo(fx+fw,fy+34);c.lineTo(fx+fw,fy+fh);c.lineTo(fx,fy+fh);c.closePath();c.fill();c.stroke();
    c.fillStyle='#dfe3ef';c.beginPath();c.moveTo(fx+fw-34,fy);c.lineTo(fx+fw-34,fy+34);c.lineTo(fx+fw,fy+34);c.closePath();c.fill();c.globalAlpha=1;
    T(c,'document.write(',fx+14,fy+90,{f:'13px '+MONO,c:INK,a});T(c,'  "Hello World");',fx+14,fy+110,{f:'13px '+MONO,c:INK,a});
    T(c,'plain text',fx+fw/2,fy+fh-20,{al:'c',c:'#5c6070',a,f:'600 13px '+SANS});
    const w1=T(c,'HelloWorld',fx+fw/2-32,fy+fh+36,{al:'c',f:'700 24px '+MONO,a});
    T(c,'.js',fx+fw/2-32+w1/2+2,fy+fh+36,{al:'l',c:ACC,f:'700 24px '+MONO,a});
  }
}
};
