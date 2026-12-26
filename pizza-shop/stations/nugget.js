// 鸡块站：挑形状（星星/恐龙/爱心）→ 裹面糊 → 滚面包糠 → 下油锅炸 → 装盒挑蘸酱。
PizzaStations.define('nugget',K=>{'use strict';
let ctx=K.ctx;K.onCtx(c=>{ctx=c});// 框架画缓存时会临时换画布
const{G,A,inR,mid}=K,M=globalThis.PizzaMenu,{NUG_SHAPES,NUG_SHAPE_IDS,NUG_COUNT,NUG_DIPS,NUG_DIP_IDS}=M;
const{FRY_TIME,friesState}=K.rules;
const S=()=>G.st.nugget,want=()=>{const t=K.target('nugget');return t&&t.part};
const fresh=()=>({phase:'shape',shape:null,nugs:Array.from({length:NUG_COUNT},()=>({st:0,pop:0})),p:0,lift:1,fried:null,dip:null,beepT:0,rang:false,t:0});
const steps=[['⭐','挑个喜欢的形状'],['🥣','蘸一蘸面糊'],['✨','滚满面包糠'],['🍤','炸金黄就捞起来'],['🥫','挑一种蘸酱'],['🛎️','端给客人']];
const cur=()=>({shape:0,batter:1,crumb:2,fry:3,dip:4,pack:4,ready:5})[S().phase];
const go=p=>{const s=S();s.phase=p;s.t=0;G.idle=0};
const fit=(z,name,kw=.94,kh=.86)=>{const r=A.ratio(name),w=Math.min(z.w*kw,z.h*kh/r);return{x:z.x+z.w/2,y:z.y+z.h/2,w,h:w*r}};

// ----- 位置 -----
function shapeCards(){const s=K.L.stage,g=12,w=(s.w-g*4)/3,h=Math.min(s.h*.78,w*1.35),y=s.y+(s.h-h)/2;
  return Object.fromEntries(NUG_SHAPE_IDS.map((id,i)=>[id,K.rect(s.x+g+i*(w+g),y,w,h)]))}
const bowl=()=>fit(K.zones().main,'batter_bowl',.86,.82);
const crumbTray=()=>fit(K.zones().main,'crumb_tray',.94,.82);
const plate=()=>fit(K.zones().side,'plate',.96,.82);
function onPlate(i){const p=plate(),c=i%2,r=Math.floor(i/2);return{x:p.x+(c-.5)*p.w*.42,y:p.y-p.h*.08+(r-.5)*p.h*.38,w:p.w*.36}}
function inMain(i,box){const c=i%2,r=Math.floor(i/2);return{x:box.x+(c-.5)*box.w*.34,y:box.y-box.h*.04+(r-.5)*box.h*.32,w:box.w*.28}}
const fryer=()=>fit(K.zones().main,'fryer',.94,.84);
function basketAt(f,lift){const w=f.w*.56;return{x:f.x+f.w*.03,y:f.y-f.h*(.24+lift*.17),w,h:w*A.ratio('basket_back')}}
function mainBox(){const z=K.zones().main,s=Math.min(z.w*.86,z.h*.84);return{x:z.x+z.w/2,y:z.y+z.h*.5,s}}
function dipCards(){const z=K.zones().side,row=z.w>z.h,g=10,w=row?(z.w-g*4)/3:z.w-16,h=row?z.h-16:(z.h-g*4)/3;
  return Object.fromEntries(NUG_DIP_IDS.map((id,i)=>[id,K.rect(z.x+(row?g+i*(w+g):8),z.y+(row?8:g+i*(h+g)),w,h)]))}
const nugImg=(sh,st)=>'nug_'+(sh||'star')+'_'+(['raw','batter','crumb','fried'][st]||'raw');

// ----- 动作 -----
function pickShape(id){const s=S();if(s.phase!=='shape'||!NUG_SHAPES[id])return;s.shape=id;K.play('pop');go('batter');K.voice('zh_nug_batter');
  const w=want();if(w&&w.shape!==id)K.toast('客人想要'+NUG_SHAPES[w.shape].name+'鸡块，也没关系～')}
function coat(i,stage){const s=S(),q=s.nugs[i];if(!q||q.st!==stage-1)return;q.st=stage;q.pop=.3;G.idle=0;
  const box=stage===1?bowl():crumbTray(),a=inMain(i,box);
  K.play(stage===1?'squish':'crunch');K.burst(a.x,a.y,stage===1?'#fff4cc':'#f5c55a',12);
  const done=s.nugs.filter(x=>x.st>=stage).length;K.float(String(done),a.x,a.y-a.w*.4,'#e09a1d',38);
  if(done>=NUG_COUNT){if(stage===1){go('crumb');K.play('star');K.voice('zh_nug_crumb')}
    else{s.p=0;s.lift=1;s.beepT=0;s.rang=false;go('fry');K.play('dropin');K.voice('zh_nug_fry')}}}
function lift(auto){const s=S();if(s.phase!=='fry')return;if(s.p<.45&&!auto){K.toast('还要炸一会儿，等变金黄～');K.play('no');return}
  s.fried=friesState(s.p);s.nugs.forEach(q=>q.st=3);K.play('pop');go('dip');K.play('star');K.voice('zh_nug_dip')}
function pickDip(id){const s=S();if(s.phase!=='dip'||!NUG_DIPS[id])return;s.dip=id;K.play('squish');K.sayEn(NUG_DIPS[id].card);
  const b=mainBox();K.burst(b.x+b.s*.3,b.y+b.s*.3,NUG_DIPS[id].color,16);go('pack');K.play('star')}

function update(dt){const s=S();s.t+=dt;
  for(const q of s.nugs)q.pop=Math.max(0,q.pop-dt);
  if(s.phase==='fry'){s.lift=Math.max(0,s.lift-dt*2.5);s.p=Math.min(1,s.p+dt/FRY_TIME);
    if(s.p>=.45){if(!s.rang){s.rang=true;K.play('ding');K.voice('zh_fry_ok')}s.beepT-=dt;if(s.beepT<=0){s.beepT=.9;K.play('beep')}}
    if(s.p>=1)lift(true)}
  if(s.phase==='pack'&&s.t>=.65)K.finish('nugget',{kind:'nugget',shape:s.shape||'star',fried:s.fried||'golden',dip:s.dip},mainBox())}

// ----- 画 -----
function drawShape(){const w=want(),cs=shapeCards();
  for(const id of NUG_SHAPE_IDS){const r=cs[id],hot=w&&w.shape===id,k=hot?1+.04*Math.sin(G.t*6):1;
    ctx.save();ctx.translate(r.x+r.w/2,r.y+r.h/2);ctx.scale(k,k);
    ctx.fillStyle=hot?'#fff1c4':'#fffdf8f0';K.rr(-r.w/2,-r.h/2,r.w,r.h,28);ctx.fill();
    ctx.strokeStyle=hot?'#ffa92e':'#f0d8c0';ctx.lineWidth=hot?6:3;ctx.stroke();
    const pw=Math.min(r.w*.76,(r.h-72)/A.ratio(nugImg(id,3)));
    A.shadow(ctx,0,r.h*.16,pw*.8,pw*.2,.2);A.pic(ctx,nugImg(id,3),0,-18,pw);
    K.label(NUG_SHAPES[id].name+'鸡块',0,r.h/2-30,26,'#7a4313',r.w-12);ctx.restore()}}
function drawCoat(stage){const s=S(),box=stage===1?bowl():crumbTray(),pl=plate();
  A.shadow(ctx,box.x,box.y+box.h*.44,box.w*.92,box.h*.18,.26);A.pic(ctx,stage===1?'batter_bowl':'crumb_tray',box.x,box.y,box.w);
  A.shadow(ctx,pl.x,pl.y+pl.h*.42,pl.w*.9,pl.h*.2,.2);A.pic(ctx,'plate',pl.x,pl.y,pl.w);
  s.nugs.forEach((q,i)=>{if(K.drag&&K.drag.type==='nug'&&K.drag.i===i)return;
    const done=q.st>=stage,a=done?inMain(i,box):onPlate(i),sc=1+q.pop*.8;
    A.shadow(ctx,a.x,a.y+a.w*.25,a.w*.85,a.w*.3,.18);A.pic(ctx,nugImg(s.shape,q.st),a.x,a.y,a.w*sc)});
  const n=s.nugs.filter(q=>q.st>=stage).length;
  K.tag((stage===1?'裹面糊 ':'滚面包糠 ')+n+'/'+NUG_COUNT,box.x,box.y+box.h*.42,Math.max(24,box.w*.07),'#e2553e')}
function drawFry(){const s=S(),f=fryer(),b=basketAt(f,s.lift);
  A.shadow(ctx,f.x,f.y+f.h*.48,f.w*.95,f.h*.1,.3);A.pic(ctx,'fryer',f.x,f.y,f.w);
  ctx.save();ctx.translate(b.x+Math.sin(G.t*20)*1.2,b.y);A.pic(ctx,'basket_back',0,0,b.w);
  const pts=[[-.18,.08],[.18,.08],[-.12,.22],[.14,.22]];
  pts.forEach(([dx,dy],i)=>{const n=nugImg(s.shape,s.p<.45?2:3);A.pic(ctx,n,dx*b.w,dy*b.h,b.w*.34,{rot:i*.4-.6,tint:s.p>=.85?'brown':null})});
  A.slice(ctx,'basket_back',0,0,b.w,.82,1);ctx.restore();
  if(s.lift<.6){const oy=f.y-f.h*.2,ow=f.w*.4,oh=f.h*.2;ctx.save();ctx.globalAlpha=.38*(1-s.lift);A.el(ctx,f.x+f.w*.03,oy+f.h*.02,ow*.86,oh*.9,'#f7b52c');ctx.restore();
    for(let i=0;i<26;i++){const q=(G.t*(1.1+i%5*.2)+i*.37)%1,an=i*2.4,r=Math.sqrt((i*53%100)/100);ctx.globalAlpha=(1-q)*.85;A.el(ctx,f.x+f.w*.03+Math.cos(an)*r*ow*.9,oy+Math.sin(an)*r*oh*.8-q*8,f.w*(.006+.01*q),f.w*(.006+.01*q),'#fff2b8')}ctx.globalAlpha=1}
  A.slice(ctx,'fryer',f.x,f.y,f.w,.515,1);
  const ok=s.p>=.45,rad=Math.max(24,f.w*.075),tx=f.x+f.w*.4,ty=f.y-f.h*.42;
  K.timerRing(ctx,tx,ty,rad,s.p,[[0,.45,'#e3d2bd'],[.45,.85,'#57c15a'],[.85,1,'#ff9a3c']]);
  const lx=f.x-f.w*.4,on=Math.sin(G.t*(ok?14:5))>0;ctx.save();if(on)A.glow(ctx,lx,ty,rad*1.15,ok?'#5cff6a':'#ff6040');
  A.el(ctx,lx,ty,rad*.62,rad*.62,'#fff');A.el(ctx,lx,ty,rad*.48,rad*.48,ok?(on?'#4fe05c':'#2f8a35'):(on?'#ff5a3c':'#b0402c'));ctx.restore();
  K.tag(ok?'滴滴！点我捞起来':'炸一炸…',f.x,f.y+f.h*.32,Math.max(26,f.w*.075)*(ok?1+.06*Math.sin(G.t*10):1),ok?'#2f8a35':'#e2553e')}
function drawDip(){const s=S(),b=mainBox(),w=want(),rs=dipCards(),k=s.phase==='pack'?1+Math.sin(Math.min(1,s.t/.4)*Math.PI)*.06:1;
  A.shadow(ctx,b.x,b.y+b.s*.44,b.s*.8,b.s*.16,.26);A.nuggetBox(ctx,b.x,b.y,b.s*k,{shape:s.shape,fried:s.fried,dip:s.dip});
  for(const id of NUG_DIP_IDS){const r=rs[id],hot=w&&w.dip===id&&!s.dip;
    ctx.fillStyle=hot?'#fff1c4':'#fffdf8';K.rr(r.x,r.y,r.w,r.h,22);ctx.fill();
    ctx.strokeStyle=hot||s.dip===id?'#ffa92e':'#f0d8c0';ctx.lineWidth=hot?6:3;ctx.stroke();
    const pw=Math.min(r.w*.74,(r.h-44)/A.ratio('dip_'+id))*(hot?1+.05*Math.sin(G.t*6):1);
    A.pic(ctx,'dip_'+id,r.x+r.w/2,r.y+(r.h-32)/2,pw);K.label(NUG_DIPS[id].name,r.x+r.w/2,r.y+r.h-18,22,'#7a4313',r.w-8)}}
function draw(){const p=S().phase;if(p==='shape')drawShape();else if(p==='batter')drawCoat(1);else if(p==='crumb')drawCoat(2);else if(p==='fry')drawFry();else if(p==='dip'||p==='pack')drawDip()}
function drawDrag(d){if(d.type==='nug')A.pic(ctx,nugImg(S().shape,d.st),d.x,d.y,plate().w*.42)}

// ----- 手势 -----
function down(p){const s=S(),z=K.zones();
  if(s.phase==='shape'){const cs=shapeCards();for(const id of NUG_SHAPE_IDS)if(inR(p,cs[id])){pickShape(id);return null}return null}
  if(s.phase==='batter'||s.phase==='crumb'){const stage=s.phase==='batter'?1:2;
    for(let i=0;i<NUG_COUNT;i++)if(s.nugs[i].st===stage-1){const a=onPlate(i);if(Math.hypot(p.x-a.x,p.y-a.y)<a.w*.7)return{type:'nug',i,stage,st:s.nugs[i].st}}
    if(inR(p,z.main)||inR(p,z.side)){const i=s.nugs.findIndex(q=>q.st===stage-1);if(i>=0)coat(i,stage)}return null}
  if(s.phase==='fry'){if(inR(p,z.main))lift(false);return null}
  if(s.phase==='dip'){const rs=dipCards();for(const id of NUG_DIP_IDS)if(inR(p,rs[id])){pickDip(id);return null}}
  return null}
function up(p,d,moved,cancel){if(cancel)return;
  if(d.type==='nug'){if(!moved||inR(p,K.zones().main))coat(d.i,d.stage);else K.play('no')}}
function act(){const s=S(),w=want();
  if(s.phase==='shape')return{do:'tap',at:mid(shapeCards()[(w&&w.shape)||'star'])};
  if(s.phase==='batter'||s.phase==='crumb'){const stage=s.phase==='batter'?1:2,i=s.nugs.findIndex(q=>q.st===stage-1);
    if(i>=0){const to=stage===1?bowl():crumbTray();return{do:'drag',from:onPlate(i),to:{x:to.x,y:to.y},ghost:(x,y)=>A.pic(ctx,nugImg(s.shape,stage-1),x,y,plate().w*.36)}}}
  if(s.phase==='fry')return s.p>=.45?{do:'tap',at:fryer()}:null;
  if(s.phase==='dip')return{do:'tap',at:mid(dipCards()[(w&&w.dip)||'tomato'])};
  return null}
const art=(c,it,x,y,s)=>A.nuggetBox(c,x,y,s,{shape:it.shape||'star',fried:it.fried||'golden',dip:it.dip});
function card(r,part){const s=Math.min(r.w*.92,r.h-52);art(ctx,{shape:part.shape,dip:part.dip},r.x+r.w/2,r.y+s/2+4,s);
  K.label(NUG_SHAPES[part.shape].name+'鸡块'+(part.dip?'+'+NUG_DIPS[part.dip].name:''),r.x+r.w/2,r.y+r.h-22,24,'#7a4313',r.w-10)}
return{name:'鸡块',icon:'nugget_box_full',kind:'nugget',hello:'zh_nug_shape',steps,cur,fresh,update,draw,drawDrag,down,up,act,card,art,icon2:art,
  busy:()=>S().phase!=='shape',alert:()=>{const s=S();return s.phase==='fry'&&s.p>=.45},loops:()=>S().phase==='fry'?['sizzle']:[],
  step(){const s=S(),w=want();if(s.phase==='shape')pickShape((w&&w.shape)||'star');else if(s.phase==='batter'){s.nugs.forEach(q=>q.st=1);go('crumb')}else if(s.phase==='crumb'){s.nugs.forEach(q=>q.st=2);s.p=0;s.lift=0;go('fry')}else if(s.phase==='fry'){s.p=.6;lift(false)}else if(s.phase==='dip')pickDip((w&&w.dip)||'tomato');else if(s.phase==='pack')s.t=1}};
});