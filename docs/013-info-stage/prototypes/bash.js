const ACC='#f2c14e',GR='#5fd39a',MF='17px '+MONO;
const N={root:{n:'/',x:48,y:72,d:true},home:{n:'home',x:78,y:112,d:true},bob:{n:'bob',x:108,y:152,d:true},mp4:{n:'corporate.retreat.mp4',x:138,y:192},txt:{n:'holiday.party.txt',x:138,y:232},sue:{n:'sue',x:138,y:272,d:true},etc:{n:'etc',x:78,y:312,d:true},usr:{n:'usr',x:78,y:342,d:true}};
const PAR={home:'root',bob:'home',mp4:'bob',txt:'bob',sue:'bob',etc:'root',usr:'root'};
const SCR=[
 {hdr:'/home/bob',lines:[]},
 {hdr:'/home/bob',lines:[{cmd:'cat /home/bob/holiday.party.txt',out:[]}]},
 {hdr:'/home/bob',lines:[]},
 {hdr:'/home/bob',lines:[{cmd:'pwd',out:['/home/bob']}]},
 {hdr:'/home',lines:[{cmd:'cd bob',out:[]},{cmd:'pwd',out:['/home/bob']}]},
 {hdr:'/home/bob',lines:[{cmd:'ls',out:['corporate.retreat.mp4','holiday.party.txt']}]},
 {hdr:'/home/bob',lines:[{cmd:'mkdir sue',out:[]},{cmd:'ls',out:['corporate.retreat.mp4','holiday.party.txt','sue']}]}
];
const PAD=7,RATE_C=16;
function total(i){return SCR[i].lines.reduce((a,l)=>a+l.cmd.length+PAD,0)}
function folder(c,x,y,a,hot){R(c,x,y-12,20,15,3,{fill:hot?ACC:'#c9a43a',a});R(c,x,y-15,9,5,2,{fill:hot?ACC:'#c9a43a',a})}
function file(c,x,y,a,hot){R(c,x+3,y-15,14,18,2,{fill:'#0d1226',stroke:hot?ACC:'#aab2cc',lw:1.5,a})}
return {
VW:900,VH:380,
DEF:{pinY:152,pinA:0,chain:0,home:0,typed:0,addr:0,hdr:1,ls:0,sue:0,fade:1},
LIN:{typed:RATE_C},RATE:{pinY:3,chain:2,sue:2.5,ls:3,addr:1.6,hdr:3},
SLIDES:[
'<p>Every Bash session has an associated <em>current working directory</em> (CWD). Think of the CWD as your current location on the filesystem.</p><p>The CWD is the place everything below is measured from.</p>',
'<p>The contents of the CWD can be addressed without using complete file paths. If our CWD is "bob" then we can address "holiday.party.txt" without preceding with "/home/bob/".</p>',
'<p>When starting Bash, your CWD is normally the <em>home directory</em> of the user you logged in as. Unless configured otherwise, the home directory follows the pattern</p><p><code>/home/&lt;username&gt;</code></p><p>So if you are logged in under "bob", your home directory, and where Bash starts, will be <code>/home/bob/</code>. The home directory is your personal space on the filesystem.</p>',
'<p>If the CWD is <code>/home/bob/</code>, then</p><pre>$ pwd\n/home/bob</pre>',
'<pre>$ cd bob\n$ pwd\n/home/bob</pre><p>(here the CWD starts as <code>/home</code>)</p>',
'<pre>$ ls\ncorporate.retreat.mp4 holiday.party.txt</pre><p><code>ls</code> by itself does not provide any indication of what the type of the objects are. We will see later how to view more object information.</p>',
'<pre>$ mkdir sue\n$ ls\ncorporate.retreat.mp4 holiday.party.txt sue</pre>'
],
TARGET:[
 {pinA:1,pinY:152},
 {pinA:1,pinY:152,chain:1},
 {pinA:1,pinY:152,chain:1,home:1},
 {pinA:1,pinY:152,chain:1},
 {pinA:1,pinY:112,chain:0},
 {pinA:1,pinY:152,ls:1},
 {pinA:1,pinY:152}
],
ENTER:[
 s=>{s.cur.pinA=0;s.cur.pinY=152},
 s=>{s.cur.typed=0;s.cur.addr=0;s.tgt.typed=total(1);s.later(31/RATE_C*1000+500,()=>{s.tgt.addr=1;s.tgt.chain=0})},
 null,
 s=>{s.cur.typed=0;s.tgt.typed=total(3)},
 s=>{s.cur.typed=0;s.cur.hdr=0;s.cur.pinY=112;s.cur.chain=0;s.tgt.typed=total(4);s.tgt.hdr=0;s.tgt.pinY=112;s.later(6/RATE_C*1000+700,()=>{s.tgt.pinY=152;s.tgt.hdr=1;s.tgt.chain=1})},
 s=>{s.cur.typed=0;s.cur.ls=0;s.tgt.typed=total(5);s.later(2/RATE_C*1000+500,()=>{s.tgt.ls=1})},
 s=>{s.cur.typed=0;s.cur.sue=0;s.tgt.typed=total(6);s.tgt.sue=0;s.later(9/RATE_C*1000+500,()=>{s.tgt.sue=1})}
],
draw(c,k,idx,t){
  const S=SCR[idx];
  // ---- filesystem panel
  R(c,24,24,400,332,12,{fill:'rgba(255,255,255,.04)',stroke:'#3a4570'});
  T(c,'Filesystem',40,50,{c:'#8e97b3',f:'600 14px '+SANS});
  // CWD highlight bar
  if(k.pinA>.02){R(c,34,k.pinY-24,380,34,8,{fill:'rgba(242,193,78,.14)',stroke:ACC,lw:2,a:k.pinA});T(c,'CWD',404,k.pinY-1,{al:'r',c:ACC,a:k.pinA,f:'700 15px '+SANS})}
  // connectors
  for(const id in PAR){const n=N[id],p=N[PAR[id]];const a=id==='sue'?k.sue:1;if(a<.02)continue;
    const hot=k.chain>.02&&(id==='home'||id==='bob');
    L(c,p.x+10,p.y+6,p.x+10,n.y-6,hot?ACC:'#4a5580',hot?2.5:1.3,a*(hot?.4+.6*k.chain:1));
    L(c,p.x+10,n.y-6,n.x-4,n.y-6,hot?ACC:'#4a5580',hot?2.5:1.3,a*(hot?.4+.6*k.chain:1))}
  for(const id in N){const n=N[id];const a=id==='sue'?k.sue:1;if(a<.02)continue;
    const onPath=k.chain>.02&&(id==='root'||id==='home'||id==='bob');
    const lsHot=k.ls>.02&&(id==='mp4'||id==='txt');
    const hot=onPath||lsHot;
    if(n.d)folder(c,n.x,n.y,a,hot);else file(c,n.x,n.y,a,hot);
    T(c,n.n,n.x+28,n.y,{a:a*(id==='etc'||id==='usr'?.55:1),c:hot?ACC:'#e9ecf5',f:'16px '+MONO});
    if(lsHot){R(c,n.x-6,n.y-22,200,30,6,{stroke:ACC,lw:2,a:k.ls*.9})}
  }
  if(k.home>.02)T(c,'← home directory',230,157,{c:ACC,a:k.home,f:'700 14px '+SANS});
  // ---- terminal
  R(c,456,24,420,332,12,{fill:'#070b17',stroke:'#3a4570'});
  T(c,'Terminal',472,50,{c:'#8e97b3',f:'600 14px '+SANS});
  const hx=860;
  T(c,'/home',hx,50,{al:'r',c:ACC,a:1-k.hdr,f:'600 14px '+MONO});
  T(c,'/home/bob',hx,50,{al:'r',c:ACC,a:k.hdr,f:'600 14px '+MONO});
  c.font=MF;const cw=c.measureText('M').width;
  let y=96,off=0;
  S.lines.forEach((ln,li)=>{
    const vis=clamp(k.typed-off,0,ln.cmd.length);
    T(c,'$ ',472,y,{f:MF,c:GR});
    let cmd=ln.cmd.slice(0,Math.floor(vis));
    if(idx===1){
      // prefix collapses once the CWD supplies it
      const pre='/home/bob/',cat='cat ',name='holiday.party.txt';
      const wc=cw*cat.length,wp=cw*pre.length;
      const part=Math.floor(vis);
      T(c,cat.slice(0,part),472+2*cw,y,{f:MF});
      if(part>cat.length){
        const pfx=pre.slice(0,Math.max(0,Math.min(pre.length,part-cat.length)));
        c.save();c.beginPath();c.rect(472+2*cw+wc,y-20,wp*(1-k.addr),28);c.clip();
        T(c,pfx,472+2*cw+wc,y,{f:MF,c:ACC,a:1-k.addr});c.restore();
        const nm=name.slice(0,Math.max(0,part-cat.length-pre.length));
        T(c,nm,472+2*cw+wc+wp*(1-k.addr),y,{f:MF});
      }
    } else T(c,cmd,472+2*cw,y,{f:MF});
    const done=k.typed>=off+ln.cmd.length+3;
    y+=30;
    ln.out.forEach(o=>{T(c,o,472,y,{f:MF,c:'#cfd6ee',a:clamp((k.typed-off-ln.cmd.length-3)/3,0,1)*(li===S.lines.length-1&&(idx===5||idx===6)?1:1)});y+=28});
    if(!ln.out.length&&done&&false)y+=0;
    off+=ln.cmd.length+PAD;y+=8;
  });
  // prompt with cursor
  if(Math.floor(t*2)%2===0&&k.typed>=total(idx)-1){T(c,'$ ',472,y,{f:MF,c:GR});R(c,472+2*cw,y-15,10,19,1,{fill:'#e9ecf5'})}
  else if(S.lines.length===0){T(c,'$ ',472,y,{f:MF,c:GR})}
  if(idx===1&&k.addr>.02)T(c,'the CWD supplies the prefix',472,330,{c:ACC,a:k.addr,f:'700 14px '+SANS});
}
};
