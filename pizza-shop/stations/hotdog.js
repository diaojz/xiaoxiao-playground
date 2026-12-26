// 热狗站：煎香肠 → 夹进热狗面包 → 挤番茄酱 / 黄芥末波浪。
PizzaStations.define('hotdog',K=>{'use strict';
let ctx=K.ctx;K.onCtx(c=>{ctx=c});// 框架画缓存时会临时换画布
const{G,A,inR,mid}=K,M=globalThis.PizzaMenu,{HD_SAUCES,HD_SAUCE_IDS}=M;
const S=()=>G.st.hotdog,want=()=>{const t=K.target('hotdog');return t&&t.part};
const GRILL_T=3.2;
const fresh=()=>({phase:'grill',onGrill:false,p:0,land:0,sauces:[],wave:{ketchup:0,mustard:0},t:0});
const steps=[['🌭','香肠放上铁板'],['🔥','滋滋响，熟了点一下'],['🥖','把香肠夹进面包'],['🥫','挤上好吃的酱'],['🛎️','端给客人']];
const cur=()=>{const s=S();return{grill:s.onGrill?1:0,bun:2,sauce:3,pack:3,ready:4}[s.phase]};
const go=p=>{const s=S();s.phase=p;s.t=0;G.idle=0};
const fit=(z,name,kw=.94,kh=.86)=>{const r=A.ratio(name),w=Math.min(z.w*kw,z.h*kh/r);return{x:z.x+z.w/2,y:z.y+z.h/2,w,h:w*r}};

// ----- 位置 -----
const griddle=()=>fit(K.zones().main,'griddle',.96,.88);
const plate=()=>fit(K.zones().side,'plate',.94,.78);
const dogMain=()=>{const z=K.zones().main,w=Math.min(z.w*.88,z.h*.84/A.ratio('hotdog_bun'));return{x:z.x+z.w/2,y:z.y+z.h*.5,w}};
function sauceBtns(){const z=K.zones().side,row=z.w>z.h,ids=[...HD_SAUCE_IDS,'done'],g=10;
  const w=row?(z.w-g*4)/3:z.w-16,h=row?z.h-16:(z.h-g*4)/3;
  return Object.fromEntries(ids.map((id,i)=>[id,K.rect(z.x+(row?g+i*(w+g):8),z.y+(row?8:g+i*(h+g)),w,h)]))}

// ----- 动作 -----
function putGrill(){const s=S();if(s.phase!=='grill'||s.onGrill)return;s.onGrill=true;s.p=0;s.land=.3;K.play('sizzle_in');
  const g=griddle();K.burst(g.x,g.y-g.h*.1,'#ffe9b0',12);G.idle=0;K.once('hd_grill',()=>K.voice('zh_hd_grill'))}
function takeGrill(){const s=S();if(s.phase!=='grill'||!s.onGrill)return;
  if(s.p<1){s.land=.2;K.play('click');K.toast('滋滋滋… 再煎一小会儿');return}
  K.play('pop');const g=griddle();K.burst(g.x,g.y-g.h*.1,'#ffd54a',14);go('bun');K.play('star');K.voice('zh_hd_bun')}
function putInBun(){const s=S();if(s.phase!=='bun')return;K.play('plop');const d=dogMain();K.burst(d.x,d.y,'#ffd98a',12);
  go('sauce');K.play('star');K.voice('zh_hd_sauce')}
function addSauce(id){const s=S();if(s.phase!=='sauce'||!HD_SAUCES[id])return;
  if(!s.sauces.includes(id)){s.sauces.push(id);s.wave[id]=.01;K.play('squish');K.sayEn(id);
    const d=dogMain();K.burst(d.x,d.y-d.w*.05,HD_SAUCES[id].color,14);G.idle=0;
    const w=want();if(w&&(w.sauces||[]).every(x=>s.sauces.includes(x))){go('pack');K.play('star')}}}
function finishSauce(){const s=S();if(s.phase!=='sauce')return;if(!s.sauces.length){K.toast('先挤一点酱吧～');K.play('no');return}go('pack');K.play('star')}

function update(dt){const s=S();s.t+=dt;s.land=Math.max(0,s.land-dt);
  if(s.phase==='grill'&&s.onGrill&&s.p<1){const b=s.p;s.p=Math.min(1,s.p+dt/GRILL_T);if(b<1&&s.p>=1){K.play('beep');K.voice('zh_grill_ok')}}
  for(const id of HD_SAUCE_IDS)if(s.wave[id]>0&&s.wave[id]<1)s.wave[id]=Math.min(1,s.wave[id]+dt/.38);
  if(s.phase==='pack'&&s.t>=.65)K.finish('hotdog',{kind:'hotdog',sauces:[...s.sauces]},dogMain())}

// ----- 画 -----
function sausage(x,y,w,cook,o={}){A.pic(ctx,'sausage_raw',x,y,w,o);if(cook>0)A.pic(ctx,'sausage_cooked',x,y,w,{...o,a:cook})}
function drawGrill(){const s=S(),g=griddle(),p=plate();
  A.shadow(ctx,g.x,g.y+g.h*.48,g.w*.96,g.h*.14);A.pic(ctx,'griddle',g.x,g.y,g.w);
  A.shadow(ctx,p.x,p.y+p.h*.42,p.w*.9,p.h*.2);A.pic(ctx,'plate',p.x,p.y,p.w);
  ctx.save();ctx.globalAlpha=.10+.05*Math.sin(G.t*3);A.el(ctx,g.x,g.y-g.h*.12,g.w*.38,g.h*.2,'#ff6a2a');ctx.restore();
  if(!s.onGrill){const k=1+.04*Math.sin(G.t*5);ctx.save();ctx.setLineDash([12,10]);ctx.lineDashOffset=-G.t*26;ctx.strokeStyle='#ffd54a';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(g.x,g.y-g.h*.12,g.w*.34*k,g.h*.12*k,0,0,7);ctx.stroke();ctx.restore();
    if(!(K.drag&&K.drag.type==='sausage')){A.shadow(ctx,p.x,p.y+p.h*.1,p.w*.75,p.h*.2,.2);sausage(p.x,p.y-p.h*.05,p.w*.75,0)}
    K.tag('香肠放铁板',g.x,g.y+g.h*.28,Math.max(24,g.w*.07),'#e2553e');return}
  const j=Math.sin(G.t*28)*.8,sq=s.land*.4,sw=g.w*.62,sy=g.y-g.h*.13;
  A.shadow(ctx,g.x,sy+sw*.14,sw*.96,sw*.2,.3);
  for(let b=0;b<10;b++){const an=b*.628+G.t*.4,z=(G.t*2.4+b*.37)%1;ctx.globalAlpha=1-z;A.el(ctx,g.x+Math.cos(an)*sw*.46,sy+Math.sin(an)*sw*.15,sw*.02*z+2,sw*.02*z+2,'#fff3c4')}ctx.globalAlpha=1;
  sausage(g.x+j,sy,sw,s.p,{sx:1+sq,sy:1-sq});
  const done=s.p>=1,rr=Math.max(18,g.w*.07);K.timerRing(ctx,g.x+sw*.46,sy-sw*.26,rr,s.p,[[0,.98,done?'#57c15a':'#ffb24a'],[.98,1,'#57c15a']]);
  if(done)K.tag('熟啦！点我',g.x,g.y+g.h*.26,Math.max(26,g.w*.075)*(1+.06*Math.sin(G.t*9)),'#2f8a35');
  else K.tag('滋滋煎香肠…',g.x,g.y+g.h*.26,Math.max(24,g.w*.07),'#e2553e')}
function drawBun(){const d=dogMain(),p=plate();
  A.shadow(ctx,d.x,d.y+d.w*.22,d.w*.92,d.w*.18,.26);A.hotdogArt(ctx,d.x,d.y,d.w,{sausage:false});
  A.shadow(ctx,p.x,p.y+p.h*.42,p.w*.9,p.h*.2);A.pic(ctx,'plate',p.x,p.y,p.w);
  if(!(K.drag&&K.drag.type==='cooked'))sausage(p.x,p.y-p.h*.05,p.w*.78,1);
  K.tag('把香肠放进面包',d.x,d.y+d.w*.34,Math.max(24,d.w*.07),'#e2553e')}
function drawSauce(){const s=S(),d=dogMain(),w=want(),bs=sauceBtns(),k=s.phase==='pack'?1+Math.sin(Math.min(1,s.t/.4)*Math.PI)*.06:1;
  A.shadow(ctx,d.x,d.y+d.w*.22,d.w*.94,d.w*.18,.26);
  A.hotdogArt(ctx,d.x,d.y,d.w*k,{sauces:s.sauces,kP:s.wave.ketchup,mP:s.wave.mustard});
  for(const id of HD_SAUCE_IDS){const r=bs[id],have=s.sauces.includes(id),hot=w&&(w.sauces||[]).includes(id)&&!have;
    ctx.fillStyle=hot?'#fff1c4':have?'#e6f7dc':'#fffdf8';K.rr(r.x,r.y,r.w,r.h,22);ctx.fill();
    ctx.strokeStyle=hot?'#ffa92e':have?'#57c15a':'#f0d8c0';ctx.lineWidth=hot?6:3;ctx.stroke();
    const pw=Math.min(r.w*.78,r.h*.52);A.pic(ctx,'wave_'+id,r.x+r.w/2,r.y+(r.h-30)/2,pw);
    K.label((have?'✔ ':'')+HD_SAUCES[id].name,r.x+r.w/2,r.y+r.h-20,22,have?'#2f8a35':'#7a4313',r.w-8)}
  const dr=bs.done,can=s.sauces.length>0&&s.phase==='sauce';
  ctx.save();if(!can)ctx.globalAlpha=.45;ctx.fillStyle=can?'#ffd56e':'#f0e6dc';K.rr(dr.x,dr.y,dr.w,dr.h,22);ctx.fill();
  ctx.strokeStyle=can?'#e09a1d':'#d8c8b8';ctx.lineWidth=4;ctx.stroke();
  K.label('✔ 做好啦',dr.x+dr.w/2,dr.y+dr.h/2,24,'#7a4313',dr.w-8);ctx.restore()}
function draw(){const p=S().phase;if(p==='grill')drawGrill();else if(p==='bun')drawBun();else if(p==='sauce'||p==='pack')drawSauce()}
function drawDrag(d){if(d.type==='sausage')sausage(d.x,d.y,griddle().w*.58,0);else if(d.type==='cooked')sausage(d.x,d.y,dogMain().w*.86,1)}

// ----- 手势 -----
function down(p){const s=S(),z=K.zones();
  if(s.phase==='grill'){if(!s.onGrill){if(inR(p,z.side))return{type:'sausage'};if(inR(p,z.main)){putGrill();return null}}
    else if(inR(p,z.main))takeGrill();return null}
  if(s.phase==='bun'){if(inR(p,z.side))return{type:'cooked'};if(inR(p,z.main))putInBun();return null}
  if(s.phase==='sauce'){const bs=sauceBtns();
    for(const id of HD_SAUCE_IDS)if(inR(p,bs[id])){addSauce(id);return null}
    if(inR(p,bs.done)){finishSauce();return null}
    // 点热狗本体也挤下一种需要的酱。
    if(inR(p,z.main)){const w=want(),nx=(w&&w.sauces||HD_SAUCE_IDS).find(id=>!s.sauces.includes(id));if(nx)addSauce(nx);else finishSauce()}}
  return null}
function up(p,d,moved,cancel){if(cancel)return;
  if(d.type==='sausage'){if(!moved||inR(p,K.zones().main))putGrill();else K.play('no')}
  else if(d.type==='cooked'){if(!moved||inR(p,K.zones().main))putInBun();else K.play('no')}}
function act(){const s=S(),w=want();
  if(s.phase==='grill')return s.onGrill?(s.p>=1?{do:'tap',at:griddle()}:null):{do:'drag',from:plate(),to:griddle(),ghost:(x,y)=>sausage(x,y,griddle().w*.5,0)};
  if(s.phase==='bun')return{do:'drag',from:plate(),to:dogMain(),ghost:(x,y)=>sausage(x,y,dogMain().w*.7,1)};
  if(s.phase==='sauce'){const bs=sauceBtns(),nx=(w&&w.sauces||['ketchup']).find(id=>!s.sauces.includes(id));
    return{do:'tap',at:mid(nx?bs[nx]:bs.done)}}
  return null}
const art=(c,it,x,y,s)=>A.hotdogArt(c,x,y,s*.92,{sauces:it.sauces||[]});
function card(r,part){const s=Math.min(r.w*.92,r.h-52);art(ctx,part,r.x+r.w/2,r.y+r.h*.44,s);
  K.label((part.sauces||[]).map(id=>HD_SAUCES[id].name).join('+'),r.x+r.w/2,r.y+r.h-22,24,'#7a4313',r.w-10)}
return{name:'热狗',icon:'hotdog_done',kind:'hotdog',hello:'zh_hd_grill',steps,cur,fresh,update,draw,drawDrag,down,up,act,card,art,icon2:art,
  busy:()=>{const s=S();return s.phase!=='grill'||s.onGrill},alert:()=>{const s=S();return s.phase==='grill'&&s.onGrill&&s.p>=1},
  loops:()=>{const s=S();return s.phase==='grill'&&s.onGrill?['sizzle']:[]},
  step(){const s=S(),w=want();if(s.phase==='grill'){s.onGrill=true;s.p=1;takeGrill()}else if(s.phase==='bun')putInBun();else if(s.phase==='sauce'){s.sauces=[...(w&&w.sauces||['ketchup'])];s.wave={ketchup:s.sauces.includes('ketchup')?1:0,mustard:s.sauces.includes('mustard')?1:0};go('pack')}else if(s.phase==='pack')s.t=1}};
});