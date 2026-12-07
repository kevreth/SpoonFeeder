const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const MONO='ui-monospace,Menlo,Consolas,monospace', SANS='system-ui,-apple-system,Segoe UI,sans-serif';
// text; o: f font, c colour, al l|c|r, a alpha. returns width
function T(c,t,x,y,o){o=o||{};c.font=o.f||('16px '+SANS);const w=c.measureText(t).width;const l=o.al==='r'?x-w:o.al==='c'?x-w/2:x;c.globalAlpha=o.a==null?1:o.a;c.fillStyle=o.c||'#e9ecf5';c.textBaseline='alphabetic';c.fillText(t,l,y);c.globalAlpha=1;return w}
function R(c,x,y,w,h,r,o){o=o||{};c.globalAlpha=o.a==null?1:o.a;c.beginPath();c.roundRect(x,y,w,h,r);if(o.fill){c.fillStyle=o.fill;c.fill()}if(o.stroke){c.strokeStyle=o.stroke;c.lineWidth=o.lw||1.5;c.setLineDash(o.dash||[]);c.stroke();c.setLineDash([])}c.globalAlpha=1}
function L(c,x1,y1,x2,y2,col,lw,a,dash){c.globalAlpha=a==null?1:a;c.strokeStyle=col;c.lineWidth=lw||1.5;c.setLineDash(dash||[]);c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.setLineDash([]);c.globalAlpha=1}
function AR(c,x1,y1,x2,y2,col,lw,a){L(c,x1,y1,x2,y2,col,lw,a);const g=Math.atan2(y2-y1,x2-x1),s=9;c.globalAlpha=a==null?1:a;c.fillStyle=col;c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-s*Math.cos(g-.45),y2-s*Math.sin(g-.45));c.lineTo(x2-s*Math.cos(g+.45),y2-s*Math.sin(g+.45));c.closePath();c.fill();c.globalAlpha=1}
function DOT(c,x,y,r,col,a){c.globalAlpha=a==null?1:a;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.globalAlpha=1}
