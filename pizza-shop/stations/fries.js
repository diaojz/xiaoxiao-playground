// 薯条站：削皮 → 切条 → 放进炸篮 → 下油锅（计时灯 + 滴滴声）→ 抖油 → 倒进保温槽 → 撒盐 → 铲进纸盒 → 挑蘸酱。
PizzaStations.define('fries',K=>{'use strict';
let ctx=K.ctx;K.onCtx(c=>{ctx=c});// 框架画缓存时会临时换画布
const{G,A,inR,mid}=K,{FRY_PEELS,FRY_CUTS,FRY_SHAKES,FRY_SALTS,FRY_TIME,FRY_SCOOPS,DIPS,DIP_IDS,friesState}=K.rules;
const S=()=>G.st.fries,want=()=>{const t=K.target('fries');return t&&t.part};
const fresh=()=>({phase:'peel',peel:0,cuts:0,p:0,shakes:0,salt:0,scoops:0,dip:null,fried:null,knead:K.knead.make(),t:0,lift:0,beepT:0,fly:null});
const steps=[['🥔','划一划，削皮'],['🔪','划一划，切成条'],['🧺','倒进炸篮下油锅'],['🍟','变金黄就捞起来'],['👋','左右抖一抖油'],['♨️','倒进保温槽'],['🧂','点一点，撒盐'],['🥡','铲进红盒子'],['🥫','挑一种蘸酱'],['🛎️','端给客人']];
const cur=()=>({peel:0,cut:1,basket:2,fry:3,shake:4,dump:5,salt:6,scoop:7,dip:8,pack:8,ready:9})[S().phase];
const go=p=>{const s=S();s.phase=p;s.t=0;G.idle=0};
// ----- 位置 -----
const fit=(z,name,kw=.98,kh=.96)=>{const r=A.ratio(name),w=Math.min(z.w*kw,z.h*kh/r);return{x:z.x+z.w/2,y:z.y+z.h/2,w,h:w*r}};
const board=()=>fit(K.zones().main,'board'),potato=()=>{const b=board(),w=b.w*.62;return{x:b.x,y:b.y-b.h*.03,w,h:w*A.ratio('potato_peeled')}};
const fryerSide=()=>fit(K.zones().side,'fryer',.98,.9),fryerMain=()=>fit(K.zones().main,'fryer',.96,.84);
// 篮子：沉下去 lift=0，提起来 lift=1。
function basketAt(f,lift){const w=f.w*.56;return{x:f.x+f.w*.03,y:f.y-f.h*(.24+lift*.17),w,h:w*A.ratio('basket_back')}}
const warmer=()=>{const z=K.zones().main,f=fit(z,'warmer',.96,.8);f.y=z.y+z.h*.56;return f};
const heapAt=()=>{const w=warmer();return{x:w.x,y:w.y+w.h*.04,w:w.w*.6}};
function boxAt(){const z=K.zones().side,s=Math.min(z.w*.95,z.h*.82);return{x:z.x+z.w/2,y:z.y+z.h*.52,s}}
function dips(){const z=K.zones().side,row=z.w>z.h,g=12,w=row?(z.w-g*3)/2:z.w-16,h=row?z.h-16:(z.h-g*3)/2;return Object.fromEntries(DIP_IDS.map((id,i)=>[id,K.rect(z.x+(row?g+i*(w+g):8),z.y+(row?8:g+i*(h+g)),w,h)]))}
function saltAt(){const h=heapAt();return{x:h.x+h.w*.42,y:h.y-h.w*.55,w:h.w*.22}}

// ----- 动作 -----
function peelOnce(){const s=S();if(s.phase!=='peel')return;s.peel++;K.play('peel');const P=potato();
  for(let i=0;i<7;i++)K.particle({x:P.x-P.w/2+P.w*(.2+Math.random()*.6),y:P.y-P.h*.2,vx:(Math.random()-.5)*260,vy:-160-Math.random()*120,g:700,r:4+Math.random()*5,c:'#b07a3e',life:.8});
  K.float(String(s.peel),P.x-P.w/2+P.w*s.peel/(FRY_PEELS+1),P.y-P.h*.6,'#b07a3e',40);G.idle=0;if(s.peel>=FRY_PEELS){go('cut');K.play('star');K.voice('zh_cut')}}
function chop(){const s=S();if(s.phase!=='cut')return;s.cuts++;K.play('chop');K.shake(.12);const P=potato(),x=P.x-P.w/2+P.w*s.cuts/(FRY_CUTS+1);K.burst(x,P.y,'#fff3c9',10);K.float(String(s.cuts),x,P.y-P.h*.65,'#e09a1d',40);G.idle=0;
  if(s.cuts>=FRY_CUTS){go('basket');K.play('star');K.voice('zh_fry_in')}}
function dropIn(){const s=S();if(s.phase!=='basket')return;s.p=0;s.lift=1;s.beepT=0;s.rang=false;go('fry');K.play('dropin');const f=fryerMain();K.burst(f.x,f.y-f.h*.2,'#ffe27a',18)}
function lift(auto){const s=S();if(s.phase!=='fry')return;if(s.p<.45&&!auto){K.toast('还要炸一会儿，等变金黄～');K.play('no');return}
  s.fried=friesState(s.p);s.shakes=0;s.knead=K.knead.make();go('shake');K.play('pop');K.voice('zh_shake')}
function shakeOnce(){const s=S();if(s.phase!=='shake')return;s.shakes++;K.play('shake');const b=basketAt(fryerMain(),1);
  for(let i=0;i<7;i++)K.particle({x:b.x+(Math.random()-.5)*b.w*.6,y:b.y+b.h*.45,vx:(Math.random()-.5)*50,vy:60,g:600,r:3+Math.random()*4,c:'#f6c95a',life:.6});G.idle=0;
  if(s.shakes>=FRY_SHAKES){go('dump');K.voice('zh_dump')}}
function dump(){const s=S();if(s.phase!=='dump'||s.fly!=null)return;s.fly=0;K.play('dump');G.idle=0}
function saltOnce(){const s=S();if(s.phase!=='salt'||s.salt>=FRY_SALTS)return;s.salt++;s.saltT=.35;K.play('salt');const h=heapAt();
  for(let i=0;i<18;i++)K.particle({x:h.x+(Math.random()-.5)*h.w*.6,y:h.y-h.w*.45,vx:(Math.random()-.5)*90,vy:90+Math.random()*80,g:420,r:2+Math.random()*2,c:'#fff',life:.55});G.idle=0;
  if(s.salt>=FRY_SALTS){go('scoop');K.voice('zh_scoop')}}
function scoopOnce(){const s=S();if(s.phase!=='scoop'||s.fly!=null)return;s.fly=0;K.play('scoop');G.idle=0}
function addDip(id){const s=S();if(s.phase!=='dip'||!DIPS[id])return;s.dip=id;K.play('squish');const b=mainBox();K.burst(b.x+b.s*.3,b.y+b.s*.3,DIPS[id].color,16);go('pack');K.play('star')}

function update(dt){const s=S();s.t+=dt;s.saltT=Math.max(0,(s.saltT||0)-dt);
  if(s.phase==='fry'){s.lift=Math.max(0,s.lift-dt*2.5);s.p=Math.min(1,s.p+dt/FRY_TIME);
    if(s.p>=.45){if(!s.rang){s.rang=true;K.play('ding');K.voice('zh_fry_ok')}s.beepT-=dt;if(s.beepT<=0){s.beepT=.9;K.play('beep')}}
    if(s.p>=1)lift(true)}
  else if(s.phase==='shake')s.lift=Math.min(1,s.lift+dt*4);
  if(s.phase==='dump'&&s.fly!=null){s.fly+=dt/.8;if(s.fly>=1){s.fly=null;go('salt');K.voice('zh_salt');const h=heapAt();K.burst(h.x,h.y,'#ffd54a',18)}}
  if(s.phase==='scoop'&&s.fly!=null){s.fly+=dt/.5;if(s.fly>=1){s.fly=null;s.scoops++;K.play('plop');const b=boxAt();K.burst(b.x,b.y-b.s*.2,'#ffd54a',12);K.float(String(s.scoops),b.x,b.y-b.s*.55,'#e09a1d',44);if(s.scoops>=FRY_SCOOPS){go('dip');K.voice('zh_dip')}}}
  if(s.phase==='pack'&&s.t>=.7)K.finish('fries',{kind:'fries',fried:s.fried||'golden',salt:s.salt,dip:s.dip},mainBox())}

// ----- 画 -----
function drawBoard(){const b=board();A.shadow(ctx,b.x,b.y+b.h*.47,b.w*.96,b.h*.14);A.pic(ctx,'board',b.x,b.y,b.w)}
// 一堆薯条：p 是炸的程度，生 → 金黄 → 深一点。
function heap(x,y,w,p,rot=0){if(p<.45)A.pic(ctx,'fries_raw',x,y,w,{rot});if(p>0)A.pic(ctx,'fries_heap',x,y,w,{rot,a:Math.min(1,p/.45),tint:p>=.85?'brown':null})}
// 装着薯条的篮子。
function basket(b,p,rot=0,full=1){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(rot);A.pic(ctx,'basket_back',0,0,b.w);if(full>0){const w=b.w*.66*Math.sqrt(full);heap(0,b.h*(.13+(1-full)*.1),w,p)}A.slice(ctx,'basket_back',0,0,b.w,.82,1);ctx.restore()}
function peelPotato(){const s=S(),P=potato();A.shadow(ctx,P.x,P.y+P.h*.43,P.w*.95,P.h*.22,.28);
  A.pic(ctx,'potato_peeled',P.x,P.y,P.w);
  // 还没削到的地方盖着皮，边缘弯弯的像真削过。
  const x0=P.x-P.w/2+P.w*s.peel/FRY_PEELS;if(s.peel<FRY_PEELS){ctx.save();ctx.beginPath();if(!s.peel)ctx.rect(P.x-P.w,P.y-P.h,P.w*2,P.h*2);else{ctx.moveTo(x0,P.y-P.h);for(let i=0;i<=12;i++)ctx.lineTo(x0+Math.sin(i*1.9)*P.w*.012+Math.sin(i/12*Math.PI)*P.w*.04,P.y-P.h*.6+P.h*1.2*i/12);ctx.lineTo(P.x+P.w,P.y+P.h);ctx.lineTo(P.x+P.w,P.y-P.h)}ctx.closePath();ctx.clip();A.pic(ctx,'potato_skin',P.x,P.y,P.w);ctx.restore()}
  const d=K.drag,at=d&&d.type==='peel'?d:{x:x0+P.w*.1,y:P.y-P.h*.1+Math.sin(G.t*3)*6};A.pic(ctx,'peeler',at.x+P.w*.13,at.y-P.w*.1,P.w*.34)}
function cutPotato(){const s=S(),P=potato(),n=FRY_CUTS+1,gap=P.w*.022;A.shadow(ctx,P.x,P.y+P.h*.43,P.w,P.h*.22,.28);
  // 切过的地方裂开一条缝。
  for(let i=0;i<n;i++){const a=P.w*i/n,dx=gap*(Math.min(i,s.cuts)-s.cuts/2);ctx.save();ctx.beginPath();ctx.rect(P.x-P.w/2+a+dx,P.y-P.h,P.w/n+(i>=s.cuts?1:0),P.h*2);ctx.clip();A.pic(ctx,'potato_peeled',P.x+dx,P.y,P.w);ctx.restore();
    if(i>0&&i<=s.cuts){const x=P.x-P.w/2+a+dx,hh=P.h*.5*Math.sqrt(Math.max(0,1-((a/P.w-.5)*2)**2));A.box(ctx,x-1,P.y-hh*.92,gap*.55,hh*1.84,3,'#fff6cf')}}
  const nx=P.x-P.w/2+P.w*Math.min(FRY_CUTS,s.cuts+1)/n,d=K.drag;ctx.save();ctx.setLineDash([12,10]);ctx.strokeStyle='#ff9a3c';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(nx,P.y-P.h*.62);ctx.lineTo(nx,P.y+P.h*.62);ctx.stroke();ctx.restore();
  const kw=P.w*.13,kh=kw*A.ratio('knife'),at=d&&d.type==='cut'?d:{x:nx,y:P.y-P.h*.3+Math.sin(G.t*4)*8};A.pic(ctx,'knife',at.x,at.y-kh*.22,kw)}
function oilFront(f){A.slice(ctx,'fryer',f.x,f.y,f.w,.515,1)}
function drawFryerBig(){const s=S(),f=fryerMain(),frying=s.phase==='fry',b=basketAt(f,s.lift);
  A.shadow(ctx,f.x,f.y+f.h*.48,f.w*.95,f.h*.1,.3);A.pic(ctx,'fryer',f.x,f.y,f.w);
  const sh=K.drag&&K.drag.type==='shake'?Math.max(-1,Math.min(1,(K.drag.x-K.drag.sx)/(b.w*.5))):0,x=b.x+(frying?Math.sin(G.t*22)*1.2:sh*b.w*.18);
  basket({...b,x},frying?s.p:s.p,sh*.12);
  if(frying&&s.lift<.6){const oy=f.y-f.h*.2,ow=f.w*.4,oh=f.h*.2;ctx.save();ctx.globalAlpha=.42*(1-s.lift);A.el(ctx,f.x+f.w*.03,oy+f.h*.02,ow*.86,oh*.9,'#f7b52c');ctx.restore();
    // 油泡泡：越炸越欢。
    for(let i=0;i<34;i++){const q=(G.t*(1.1+i%5*.22)+i*.37)%1,an=i*2.4,r=Math.sqrt((i*53%100)/100);ctx.globalAlpha=(1-q)*.9;const px=f.x+f.w*.03+Math.cos(an)*r*ow*.9,py=oy+Math.sin(an)*r*oh*.8-q*8,z=f.w*(.006+.012*q);A.el(ctx,px,py,z,z,'#fff2b8');A.el(ctx,px,py,z*.55,z*.55,'#ffd666')}ctx.globalAlpha=1}
  oilFront(f);
  for(let i=0;i<4;i++){const q=(G.t*.5+i/4)%1;ctx.globalAlpha=(1-q)*.3;A.el(ctx,f.x+(i-1.5)*f.w*.14+Math.sin(q*5+i)*10,f.y-f.h*.4-q*f.h*.16,f.w*(.03+q*.04),f.w*(.03+q*.04),'#fff')}ctx.globalAlpha=1;
  if(frying){const ok=s.p>=.45,rad=Math.max(24,f.w*.075),tx=f.x+f.w*.4,ty=f.y-f.h*.42;K.timerRing(ctx,tx,ty,rad,s.p,[[0,.45,'#e3d2bd'],[.45,.85,'#57c15a'],[.85,1,'#ff9a3c']]);
    // 计时灯：没好红灯慢闪，好了绿灯快闪。
    const lx=f.x-f.w*.4,on=Math.sin(G.t*(ok?14:5))>0;ctx.save();if(on)A.glow(ctx,lx,ty,rad*1.15,ok?'#5cff6a':'#ff6040');A.el(ctx,lx,ty,rad*.62,rad*.62,'#fff');A.el(ctx,lx,ty,rad*.48,rad*.48,ok?(on?'#4fe05c':'#2f8a35'):(on?'#ff5a3c':'#b0402c'));ctx.restore();
    K.tag(ok?'滴滴！点我捞起来':'炸一炸…',f.x,f.y+f.h*.3,Math.max(26,f.w*.075)*(ok?1+.06*Math.sin(G.t*10):1),ok?'#2f8a35':'#e2553e')}
  else K.tag(`左右抖一抖 ${s.shakes}/${FRY_SHAKES}`,f.x,f.y+f.h*.3,Math.max(26,f.w*.07),'#e2553e')}
function drawWarmer(){const s=S(),w=warmer(),h=heapAt();A.shadow(ctx,w.x,w.y+w.h*.47,w.w*.95,w.h*.14,.3);A.pic(ctx,'warmer',w.x,w.y,w.w);
  if(s.phase==='dump'){const q=s.fly||0,z=K.zones().main,bw=w.w*.38,b={x:w.x-w.w*.02,y:Math.max(z.y+bw*.5,w.y-w.h*.52),w:bw,h:bw*A.ratio('basket_back')},d=K.drag;
    if(q>0){heap(h.x,h.y,h.w*Math.min(1,q*1.15),s.p);for(let i=0;i<9;i++){const k=(q*1.8-i*.09);if(k>0&&k<1){ctx.save();ctx.translate(b.x+b.w*.25+(i%3-1)*b.w*.16,b.y+(h.y-b.y)*k);ctx.rotate(i+k*4);A.box(ctx,-bw*.14,-bw*.025,bw*.28,bw*.05,4,i%2?'#ffcf4a':'#f0aa22');ctx.restore()}}}
    if(d&&d.type==='dump')basket({...b,x:d.x,y:d.y},s.p,.15);else basket(b,s.p,q>0?Math.min(1,q*3)*1.9:Math.sin(G.t*3)*.05,Math.max(0,1-q*1.6));
    if(!q)K.tag('点一下，倒进去',w.x,w.y+w.h*.36,Math.max(26,w.w*.06),'#e2553e');return}
  const left=1-(s.phase==='scoop'?s.scoops/FRY_SCOOPS*.75:0);heap(h.x,h.y+(1-left)*h.w*.1,h.w*Math.sqrt(left),s.p);
  // 落在薯条上的盐粒。
  if(s.salt){ctx.fillStyle='#fff';for(let i=0;i<s.salt*16;i++){const an=i*2.4,r=Math.sqrt((i*37%100)/100);ctx.fillRect(h.x+Math.cos(an)*r*h.w*.4*left,h.y+Math.sin(an)*r*h.w*.24*left,3.5,3.5)}}
  ctx.save();ctx.globalAlpha=.10+.05*Math.sin(G.t*3);A.el(ctx,h.x,h.y-h.w*.1,h.w*.6,h.w*.35,'#ffb347');ctx.restore();
  if(s.phase==='salt'){const a=saltAt(),k=s.saltT>0;A.pic(ctx,'shaker_salt',a.x-(k?a.w*.8:0),a.y+(k?Math.sin(G.t*45)*8:Math.sin(G.t*3)*5),a.w,{rot:k?-2.3:-.35});K.tag(`点一点，撒盐 ${s.salt}/${FRY_SALTS}`,w.x,w.y+w.h*.36,Math.max(26,w.w*.06),'#e2553e')}
  if(s.phase==='scoop'){const b=boxAt();A.shadow(ctx,b.x,b.y+b.s*.47,b.s*.7,b.s*.14,.25);A.friesBox(ctx,b.x,b.y,b.s,{fill:s.scoops/FRY_SCOOPS,fried:s.fried,salt:s.salt});
    const sw=h.w*.44,d=K.drag;if(s.fly!=null){const q=s.fly,x=h.x+(b.x-h.x)*q,y=h.y+(b.y-b.s*.45-h.y)*q-Math.sin(q*Math.PI)*h.w*.3;scoop(x,y,sw,q)}else if(d&&d.type==='scoop')scoop(d.x,d.y,sw,0);else A.pic(ctx,'scoop',h.x+h.w*.3,h.y-h.w*.12+Math.sin(G.t*3)*5,sw);
    K.tag(`铲一铲 ${s.scoops}/${FRY_SCOOPS}`,w.x,w.y+w.h*.36,Math.max(26,w.w*.06),'#e2553e')}}
function scoop(x,y,w,q){ctx.save();ctx.translate(x,y);ctx.rotate(q>.7?-(q-.7)*3:0);A.pic(ctx,'scoop',0,0,w);heap(-w*.12,-w*.02,w*.55,S().p);ctx.restore()}
function mainBox(){const z=K.zones().main,s=Math.min(z.w*.85,z.h*.86);return{x:z.x+z.w/2,y:z.y+z.h*.5,s}}
function drawDip(){const s=S(),b=mainBox(),w=want(),rs=dips();A.shadow(ctx,b.x,b.y+b.s*.47,b.s*.8,b.s*.14,.28);const k=s.phase==='pack'?1+Math.sin(Math.min(1,s.t/.4)*Math.PI)*.06:1;
  A.friesBox(ctx,b.x,b.y,b.s*k,{fried:s.fried,salt:s.salt,dip:s.dip});
  for(const id of DIP_IDS){const r=rs[id],hot=w&&w.dip===id&&!s.dip;ctx.fillStyle=hot?'#fff1c4':'#fffdf8';K.rr(r.x,r.y,r.w,r.h,24);ctx.fill();ctx.strokeStyle=hot||s.dip===id?'#ffa92e':'#f0d8c0';ctx.lineWidth=hot?6:3;ctx.stroke();
    const q=Math.min(r.w*.8,r.h-48)*(hot?1+.05*Math.sin(G.t*6):1);K.dipBottle(ctx,id,r.x+r.w/2,r.y+(r.h-34)/2,q);K.label(DIPS[id].name,r.x+r.w/2,r.y+r.h-22,24,'#7a4313',r.w-8)}}
function draw(){const s=S(),p=s.phase;
  if(p==='peel'||p==='cut'||p==='basket'){drawBoard();const f=fryerSide();A.shadow(ctx,f.x,f.y+f.h*.48,f.w*.95,f.h*.1,.25);A.pic(ctx,'fryer',f.x,f.y,f.w);const b=basketAt(f,1);A.pic(ctx,'basket_back',b.x,b.y,b.w);oilFront(f);
    if(p==='peel')peelPotato();else if(p==='cut')cutPotato();else{const P=potato();if(!(K.drag&&K.drag.type==='strips')){const k=1+.03*Math.sin(G.t*5);A.shadow(ctx,P.x,P.y+P.w*.3,P.w*.8,P.w*.2);A.pic(ctx,'fries_raw',P.x,P.y,P.w*.8*k)}K.tag('放进炸篮',f.x,f.y+f.h*.3,Math.max(24,f.w*.09),'#e2553e')}
    return}
  if(p==='fry'||p==='shake')drawFryerBig();else if(p==='dip'||p==='pack')drawDip();else if(p!=='ready')drawWarmer()}
function drawDrag(d){if(d.type==='strips')A.pic(ctx,'fries_raw',d.x,d.y,potato().w*.7)}
// ----- 手势：点一下都算数，也支持划、搓、拖 -----
function down(p){const s=S(),z=K.zones(),M=inR(p,z.main),D=inR(p,z.side);
  if(s.phase==='peel')return M?{type:'peel',min:p.x,max:p.x}:null;
  if(s.phase==='cut')return M?{type:'cut',min:p.x,max:p.x,lo:p.y,hi:p.y}:null;
  if(s.phase==='basket'){if(D){dropIn();return null}return M?{type:'strips'}:null}
  if(s.phase==='fry'){if(M)lift(false);return null}
  if(s.phase==='shake'){if(!inR(p,K.L.stage))return null;K.knead.down(s.knead,p.x);return{type:'shake'}}
  if(s.phase==='dump')return M&&s.fly==null?{type:'dump'}:null;
  if(s.phase==='salt'){if(M)saltOnce();return null}
  if(s.phase==='scoop')return s.fly==null&&inR(p,K.L.stage)?{type:'scoop'}:null;
  if(s.phase==='dip'){const rs=dips();for(const id of DIP_IDS)if(inR(p,rs[id]))addDip(id);return null}
  return null}
// 返回 false 表示这一笔已经完成，框架会放掉拖动。
function move(p,d){const s=S(),P=potato();
  if(d.type==='peel'){d.min=Math.min(d.min,p.x);d.max=Math.max(d.max,p.x);if(d.max-d.min>P.w*.4){peelOnce();d.used=1;d.min=d.max=p.x}return s.phase==='peel'}
  if(d.type==='cut'){d.min=Math.min(d.min,p.x);d.max=Math.max(d.max,p.x);d.lo=Math.min(d.lo,p.y);d.hi=Math.max(d.hi,p.y);if(d.hi-d.lo>P.h*.55||d.max-d.min>P.w*.5){chop();d.used=1;d.min=d.max=p.x;d.lo=d.hi=p.y}return s.phase==='cut'}
  if(d.type==='shake'){const n=s.knead.count;K.knead.move(s.knead,p.x,basketAt(fryerMain(),1).w*.8);if(s.knead.count>n){d.used=1;shakeOnce()}return s.phase==='shake'}
  return true}
function up(p,d,moved,cancel){const s=S();if(d.type==='shake')s.knead.down=false;if(cancel)return;
  if(d.type==='peel'){if(!moved)peelOnce();return}if(d.type==='cut'){if(!d.used&&!moved)chop();return}if(d.type==='shake'){if(!moved&&!d.used)shakeOnce();return}
  if(d.type==='strips'){const f=fryerSide();if(!moved||Math.abs(p.x-f.x)<f.w*.65&&Math.abs(p.y-f.y)<f.h*.65)dropIn();else K.play('no');return}
  if(d.type==='dump')dump();else if(d.type==='scoop')scoopOnce()}
function act(){const s=S(),P=potato();
  if(s.phase==='peel')return{do:'rub',at:P,w:P.w*.6};
  if(s.phase==='cut'){const x=P.x-P.w/2+P.w*Math.min(FRY_CUTS,s.cuts+1)/(FRY_CUTS+1);return{do:'drag',from:{x,y:P.y-P.h*.5},to:{x,y:P.y+P.h*.5}}}
  if(s.phase==='basket'){const f=fryerSide();return{do:'drag',from:P,to:{x:f.x,y:f.y-f.h*.2},ghost:(x,y)=>A.pic(ctx,'fries_raw',x,y,P.w*.5)}}
  if(s.phase==='fry')return s.p>=.45?{do:'tap',at:fryerMain()}:null;
  if(s.phase==='shake'){const b=basketAt(fryerMain(),1);return{do:'rub',at:b,w:b.w*.8}}
  if(s.phase==='dump')return s.fly==null?{do:'tap',at:warmer()}:null;
  if(s.phase==='salt')return{do:'tap',at:heapAt()};
  if(s.phase==='scoop'){const b=boxAt();return s.fly==null?{do:'drag',from:heapAt(),to:{x:b.x,y:b.y-b.s*.2},ghost:(x,y)=>scoop(x,y,heapAt().w*.44,0)}:null}
  if(s.phase==='dip'){const w=want();return{do:'tap',at:mid(dips()[(w&&w.dip)||'ketchup'])}}
  return null}
const art=(c,it,x,y,s)=>A.friesBox(c,x,y,s,{fried:it.fried||'golden',salt:it.salt==null?1:it.salt,dip:it.dip});
function card(r,part){const s=Math.min(r.w*.95,r.h-44);art(ctx,part,r.x+r.w/2,r.y+s/2+4,s);K.label(part.dip?'薯条 + '+DIPS[part.dip].name:'一份薯条',r.x+r.w/2,r.y+r.h-20,26,'#7a4313',r.w-10)}
return{name:'薯条',icon:'fries',kind:'fries',steps,cur,fresh,update,draw,drawDrag,down,move,up,act,card,art,icon2:art,
  busy:()=>{const s=S();return s.phase!=='peel'||s.peel>0},alert:()=>{const s=S();return s.phase==='fry'&&s.p>=.45},loops:()=>S().phase==='fry'?['sizzle']:[],
  step(){const s=S();if(s.phase==='peel')while(s.phase==='peel')peelOnce();else if(s.phase==='cut')while(s.phase==='cut')chop();else if(s.phase==='basket')dropIn();else if(s.phase==='fry'){s.p=.6;lift(false)}else if(s.phase==='shake')while(s.phase==='shake')shakeOnce();else if(s.phase==='dump')go('salt');else if(s.phase==='salt')while(s.phase==='salt')saltOnce();else if(s.phase==='scoop'){s.scoops=FRY_SCOOPS;s.fly=null;go('dip')}else if(s.phase==='dip'){const w=want();addDip((w&&w.dip)||'ketchup')}else if(s.phase==='pack')s.t=1}};
});
