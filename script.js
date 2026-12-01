(()=>{
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);let W=0,H=0,dpr=1,running=false,over=false,last=0,elapsed=0,score=0,best=Number(localStorage.getItem('policeChaseBest')||0),playerX=0,targetX=0,speed=0.58,roadScroll=0,spawn=0,traffic=[],particles=[],heat=0,policePulse=0;
$('best').textContent=best;
function resize(){const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
function poly(points,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fill()}
function roadAt(t){const horizon=H*.34;return {y:horizon+t*(H-horizon),x:W*.5+Math.sin(elapsed*.22+t*2.4)*W*.035*t,half:W*(.09+t*.38)}}
function drawWorld(dt){const sky=ctx.createLinearGradient(0,0,0,H*.43);sky.addColorStop(0,'#70c6ed');sky.addColorStop(1,'#d9f4fa');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
// distant hills
poly([[0,H*.37],[W*.12,H*.28],[W*.25,H*.36],[W*.42,H*.25],[W*.57,H*.35],[W*.78,H*.27],[W,H*.36],[W,H*.48],[0,H*.48]],'#5c9b83');
poly([[0,H*.41],[W*.2,H*.33],[W*.34,H*.4],[W*.57,H*.32],[W*.77,H*.4],[W,H*.34],[W,H],[0,H]],'#50875b');
// road trapezoid
const top=roadAt(0),bottom=roadAt(1);poly([[top.x-top.half,top.y],[top.x+top.half,top.y],[bottom.x+bottom.half,bottom.y],[bottom.x-bottom.half,bottom.y]],'#353e47');
// shoulder stripes
for(let side of [-1,1]){poly([[top.x+side*top.half,top.y],[top.x+side*(top.half+W*.015),top.y],[bottom.x+side*(bottom.half+W*.04),H],[bottom.x+side*bottom.half,H]],'#e9e7d9');}
// roadside dashed lines
const lanes=[-.333,.333];for(const lane of lanes){for(let i=0;i<14;i++){let t=((i/14+roadScroll)%1);let t2=Math.min(1,t+.025+t*.025);let a=roadAt(t),b=roadAt(t2);let x1=a.x+lane*a.half*2,x2=b.x+lane*b.half*2;let wid=1+t*5;ctx.strokeStyle='#f9f3d6';ctx.lineWidth=wid;ctx.beginPath();ctx.moveTo(x1,a.y);ctx.lineTo(x2,b.y);ctx.stroke()}}
// roadside trees and signs
for(let i=0;i<12;i++){let t=((i/12+roadScroll*.72)%1),a=roadAt(t);for(let side of [-1,1]){let x=a.x+side*(a.half+W*(.055+t*.03)),y=a.y,sz=5+t*22;ctx.fillStyle='#63442e';ctx.fillRect(x-sz*.1,y-sz*.15,sz*.2,sz*.6);ctx.fillStyle=i%2?'#226b48':'#2f8052';ctx.beginPath();ctx.arc(x,y-sz*.3,sz*.48,0,Math.PI*2);ctx.fill();}}
roadScroll=(roadScroll+dt*(.25+speed*.75))%1;
}
function car(x,y,w,h,color,police=false){ctx.save();ctx.translate(x,y);ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(0,h*.46,w*.7,h*.19,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-w*.48,h*.35);ctx.lineTo(-w*.42,-h*.2);ctx.quadraticCurveTo(-w*.35,-h*.48,-w*.2,-h*.5);ctx.lineTo(w*.2,-h*.5);ctx.quadraticCurveTo(w*.35,-h*.48,w*.42,-h*.2);ctx.lineTo(w*.48,h*.35);ctx.quadraticCurveTo(0,h*.52,-w*.48,h*.35);ctx.fill();ctx.fillStyle='#b9e4ed';ctx.beginPath();ctx.moveTo(-w*.3,-h*.17);ctx.lineTo(-w*.22,-h*.38);ctx.lineTo(w*.22,-h*.38);ctx.lineTo(w*.3,-h*.17);ctx.closePath();ctx.fill();ctx.fillStyle='#263744';ctx.fillRect(-w*.34,h*.04,w*.68,h*.12);ctx.fillStyle='#fff2c2';ctx.fillRect(-w*.36,h*.25,w*.17,h*.08);ctx.fillRect(w*.19,h*.25,w*.17,h*.08);ctx.fillStyle='#20252a';ctx.fillRect(-w*.53,-h*.05,w*.12,h*.27);ctx.fillRect(w*.41,-h*.05,w*.12,h*.27);if(police){ctx.fillStyle='#f3f6ff';ctx.fillRect(-w*.36,-h*.02,w*.72,h*.2);ctx.fillStyle='#e53b4c';ctx.fillRect(-w*.22,-h*.48,w*.22,h*.07);ctx.fillStyle='#378bff';ctx.fillRect(0,-h*.48,w*.22,h*.07);ctx.fillStyle='#fff';ctx.font=`bold ${Math.max(6,w*.19)}px sans-serif`;ctx.textAlign='center';ctx.fillText('POLICE',0,h*.12)}ctx.restore()}
function project(t,lane){const a=roadAt(t);return {x:a.x+lane*a.half*1.48,y:a.y,w:W*(.018+t*.064),h:H*(.035+t*.105)}}
function spawnCar(){const lane=[-.67,0,.67][Math.floor(Math.random()*3)];traffic.push({lane,t:.03,kind:Math.random()<.17?'barrier':'car',color:['#e5ad39','#48a4c8','#df5b5b','#e6e7eb','#a18be0'][Math.floor(Math.random()*5)]})}
function drawTraffic(dt){spawn-=dt;if(spawn<=0){spawn=Math.max(.45,1.25-score/120)+Math.random()*.55;spawnCar()}for(let i=traffic.length-1;i>=0;i--){let o=traffic[i];o.t+=dt*(.17+speed*.19);if(o.t>1.1){traffic.splice(i,1);continue}const p=project(o.t,o.lane);if(o.kind==='barrier'){ctx.fillStyle='#e9e9df';ctx.fillRect(p.x-p.w*.75,p.y-p.h*.24,p.w*1.5,p.h*.5);ctx.fillStyle='#ec3e3e';for(let j=0;j<4;j++)poly([[p.x-p.w*.65+j*p.w*.35,p.y-p.h*.24],[p.x-p.w*.45+j*p.w*.35,p.y-p.h*.24],[p.x-p.w*.3+j*p.w*.35,p.y+p.h*.25],[p.x-p.w*.5+j*p.w*.35,p.y+p.h*.25]],'#e94343')}else car(p.x,p.y,p.w,p.h,o.color);
if(o.t>.84&&o.t<.99&&Math.abs(playerX-o.lane)<.32&&!over){endGame('اصطدمت بسيارة!');}}
}
function drawPlayer(){const y=H*.79,w=Math.min(W*.105,72),h=w*1.45;const x=W*.5+playerX*W*.31;car(x,y,w,h,'#ffca45');
// police car following, flashes
policePulse+=.12;const py=H*.93, pw=w*.78,ph=h*.78;car(W*.5+playerX*W*.19,py,pw,ph,'#f4f5f5',true);ctx.globalAlpha=.4+Math.abs(Math.sin(policePulse))*.6;ctx.fillStyle='#ff334c';ctx.beginPath();ctx.arc(W*.5+playerX*W*.19-pw*.12,py-ph*.49,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#388dff';ctx.beginPath();ctx.arc(W*.5+playerX*W*.19+pw*.12,py-ph*.49,5,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
}
function draw(dt){drawWorld(dt);drawTraffic(dt);drawPlayer();}
function updateHud(){ $('distance').textContent=Math.floor(score);$('heat').style.width=Math.min(100,15+heat*8)+'%';}
function frame(now){if(!running)return;const dt=Math.min((now-last)/1000||0,.04);last=now;elapsed+=dt;score+=dt*(18+speed*10);heat=Math.min(11,heat+dt*.2);speed=Math.min(1.3,.58+score/900);playerX+=(targetX-playerX)*Math.min(1,dt*7);draw(dt);updateHud();requestAnimationFrame(frame)}
function start(){traffic=[];elapsed=0;score=0;heat=0;spawn=.3;roadScroll=0;playerX=targetX=0;speed=.58;running=true;over=false;$('overlay').style.display='none';$('tip').style.display='block';last=performance.now();requestAnimationFrame(frame)}
function endGame(reason){if(over)return;over=true;running=false;best=Math.max(best,Math.floor(score));localStorage.setItem('policeChaseBest',best);$('best').textContent=best;$('title').textContent=reason;$('message').textContent=`قطعت ${Math.floor(score)} مترًا قبل أن تتمكن الشرطة من إيقافك. هل تستطيع تحطيم رقمك القياسي؟`;$('start').textContent='العب مرة أخرى 🔁';$('overlay').style.display='flex';$('tip').style.display='none'}
$('start').addEventListener('click',start);
function steer(dir){targetX=Math.max(-1,Math.min(1,targetX+dir*.58))}
$('left').addEventListener('pointerdown',e=>{e.preventDefault();steer(-1);$('left').classList.add('active')});$('right').addEventListener('pointerdown',e=>{e.preventDefault();steer(1);$('right').classList.add('active')});for(const id of ['left','right']){const b=$(id);['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>b.classList.remove('active')))}
let boost=false;$('boost').addEventListener('pointerdown',e=>{e.preventDefault();boost=true;$('boost').classList.add('active')});['pointerup','pointercancel','pointerleave'].forEach(ev=>$('boost').addEventListener(ev,()=>{$('boost').classList.remove('active');boost=false}));
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','a','d','A','D',' '].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a')targetX=Math.max(-1,targetX-.25);if(e.key==='ArrowRight'||e.key.toLowerCase()==='d')targetX=Math.min(1,targetX+.25);if(e.key===' '&& !running)start()});
const baseDraw=draw;draw=function(dt){if(boost)score+=dt*12;baseDraw(dt)};
// Initial attractive scene
for(let i=0;i<4;i++)traffic.push({lane:[-.67,0,.67][i%3],t:.25+i*.18,kind:'car',color:['#e5ad39','#48a4c8','#df5b5b'][i%3]});draw(0);
})();
