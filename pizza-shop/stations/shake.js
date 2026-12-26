// 奶昔站：选水果/巧克力放进搅拌机 → 倒牛奶 → 按住搅拌 → 倒进奶昔杯。
PizzaStations.define('shake',K=>{'use strict';
let ctx=K.ctx;K.onCtx(c=>{ctx=c});// 框架画缓存时会临时换画布
const{G,A,inR,mid}=K,M=globalThis.PizzaMenu,{SHAKE_FLAVORS,SHAKE_FLAVOR_IDS}=M;
const S=()=>G.st.shake,want=()=>{const t=K.target('shake');return t&&t.part};
const BLEND_RATE=.5;
const fresh=()=>({phase:'fruit',flavor:null,milkP:0,blendP:0,hold:false,pourP:0,t:0});
const steps=[['🍓','放水果或巧克力'],['🥛','倒进香香的牛奶'],['🌀','按住搅拌打匀'],['🥤','倒进奶昔杯'],['🛎️','端给客人']];
const cur=()=>({fruit:0,milk:1,blend:2,pour:3,pack:3,ready:4})[S().phase];
const go=p=>{const s=S();s.phase=p;s.t=0;G.idle=0};
const fit=(z,name,kw=.9,kh=.9)=>{const r=A.ratio(name),w=Math.min(z.w*kw,z.h*kh/r);return{x:z.x+z.w/2,y:z.y+z.h/2,w,h:w*r}};

// ----- 位置 -----
const blender=()=>fit(K.zones().main,'blender',.82,.92);
const milkAt=()=>fit(K.zones().side,'milk',.56,.78);
const cupAt=()=>fit(K.zones().side,'shake_cup',.62,.82);
function fruitCards(){const z=K.zones().side,row=z.w>z.h,g=10,w=row?(z.w-g*4)/3:z.w-16,h=row?z.h-16:(z.h-g*4)/3;
  return Object.fromEntries(SHAKE_FLAVOR_IDS.map((id,i)=>[id,K.rect(z.x+(row?g+i*(w+g):8),z.y+(row?8:g+i*(h+g)),w,h)]))}
function drawFruitIcon(id,x,y,s){if(id==='strawberry')K.drawIng(ctx,'strawberry',x,y,s);else A.pic(ctx,'ing_'+id,x,y,s)}

// ----- 动作 -----
function addFruit(id){const s=S();if(s.phase!=='fruit'||!SHAKE_FLAVORS[id])return;s.flavor=id;K.play('plop');K.sayEn(SHAKE_FLAVORS[id].card);
  const b=blender();K.burst(b.x,b.y-b.h*.15,SHAKE_FLAVORS[id].color,14);go('milk');K.voice('zh_sh_milk');
  const w=want();if(w&&w.flavor!==id)K.toast('客人想要'+SHAKE_FLAVORS[w.flavor].name+'奶昔，也没关系～')}
function pourMilk(){const s=S();if(s.phase!=='milk'||s.milkP>0)return;s.milkP=.01;K.play('pour');K.sayEn('milk');G.idle=0}
function startBlend(){const s=S();if(s.phase!=='blend'||s.blendP>=1)return;s.hold=true;G.idle=0}
function pourCup(){const s=S();if(s.phase!=='pour'||s.pourP>0)return;s.pourP=.01;K.play('fizz');G.idle=0}

function update(dt){const s=S();s.t+=dt;
  if(s.phase==='milk'&&s.milkP>0){s.milkP=Math.min(1,s.milkP+dt/.75);
    if(s.milkP>=1){go('blend');K.play('star');K.voice('zh_sh_blend')}}
  if(s.phase==='blend'&&s.hold){G.idle=0;s.blendP=Math.min(1,s.blendP+dt*BLEND_RATE);
    if(s.blendP>=1){s.hold=false;go('pour');K.play('ding');K.play('star');K.voice('zh_sh_pour');const b=blender();K.burst(b.x,b.y-b.h*.1,SHAKE_FLAVORS[s.flavor||'strawberry'].hi,18)}}
  if(s.phase==='pour'&&s.pourP>0){s.pourP=Math.min(1,s.pourP+dt/.7);if(s.pourP>=1){go('pack');K.play('pop')}}
  if(s.phase==='pack'&&s.t>=.55)K.finish('shake',{kind:'shake',flavor:s.flavor||'strawberry'},cupAt())}

// ----- 画 -----
function drawBlender(){const s=S(),b=blender(),sh=s.hold?Math.sin(G.t*55)*3.5:0;
  A.shadow(ctx,b.x,b.y+b.h*.48,b.w*.88,b.h*.08,.28);
  // 杯内液体/漩涡（画在搅拌机后，叠加在杯身上半透显示）。
  const col=SHAKE_FLAVORS[s.flavor||'strawberry'];
  const lv=s.phase==='milk'?s.milkP*.75:s.phase==='blend'?.78:s.phase==='pour'?.78*(1-s.pourP):0;
  A.pic(ctx,'blender',b.x+sh,b.y,b.w);
  if(lv>0){ctx.save();ctx.globalAlpha=.72;const jw=b.w*.48,jh=b.h*.42*lv,jy=b.y+b.h*.06-jh;
    ctx.fillStyle=s.phase==='milk'?'#fffaf0':col.color;K.rr(b.x+sh-jw/2,jy,jw,jh,14);ctx.fill();
    if(s.hold){ctx.strokeStyle='#ffffffaa';ctx.lineWidth=4;for(let i=0;i<3;i++){const a=G.t*12+i*2.1;ctx.beginPath();ctx.arc(b.x+sh,jy+jh*.5,jw*.26,a,a+1.4);ctx.stroke()}}
    ctx.restore()}
  if(s.flavor&&(s.phase==='milk'||s.phase==='blend'&&s.blendP<.4)){
    ctx.save();ctx.globalAlpha=1-(s.blendP/.4);drawFruitIcon(s.flavor,b.x+sh,b.y-b.h*.04,b.w*.3);ctx.restore()}
  if(s.phase==='blend'){const rr=Math.max(22,b.w*.12);K.timerRing(ctx,b.x+b.w*.38,b.y-b.h*.32,rr,s.blendP,[[0,1,col.color]]);
    K.tag(s.hold?'嗡嗡嗡… 搅拌中':'按住搅拌机！',b.x,b.y+b.h*.38,Math.max(24,b.w*.095),'#e2553e')}}
function draw(){const s=S(),w=want();drawBlender();
  if(s.phase==='fruit'){const cs=fruitCards();
    for(const id of SHAKE_FLAVOR_IDS){const r=cs[id],hot=w&&w.flavor===id;
      ctx.fillStyle=hot?'#fff1c4':'#fffdf8';K.rr(r.x,r.y,r.w,r.h,22);ctx.fill();
      ctx.strokeStyle=hot?'#ffa92e':'#f0d8c0';ctx.lineWidth=hot?6:3;ctx.stroke();
      const s2=Math.min(r.w*.68,r.h-44)*(hot?1+.05*Math.sin(G.t*6):1);
      drawFruitIcon(id,r.x+r.w/2,r.y+(r.h-30)/2,s2);K.label(SHAKE_FLAVORS[id].name,r.x+r.w/2,r.y+r.h-18,22,'#7a4313',r.w-8)}}
  else if(s.phase==='milk'){const m=milkAt(),rot=s.milkP>0?-Math.min(1,s.milkP*2)*1.1:Math.sin(G.t*4)*.06;
    if(!(K.drag&&K.drag.type==='milk')){A.shadow(ctx,m.x,m.y+m.h*.46,m.w*.8,m.h*.12,.22);A.pic(ctx,'milk',m.x,m.y,m.w,{rot})}
    K.tag('点一下倒牛奶',m.x,m.y+m.h*.46,Math.max(24,m.w*.16),'#2f7ab8')}
  else if(s.phase==='pour'||s.phase==='pack'){const c=cupAt(),k=s.phase==='pack'?1+Math.sin(Math.min(1,s.t/.4)*Math.PI)*.06:1;
    A.shadow(ctx,c.x,c.y+c.h*.46,c.w*.8,c.h*.12,.22);
    A.pic(ctx,s.pourP>=.6||s.phase==='pack'?'shake_'+(s.flavor||'strawberry'):'shake_cup',c.x,c.y,c.w*k);
    if(s.phase==='pour'&&!s.pourP)K.tag('倒进奶昔杯',c.x,c.y+c.h*.44,Math.max(24,c.w*.14),'#e2553e')}}
function drawDrag(d){if(d.type==='fruit')drawFruitIcon(d.id,d.x,d.y,blender().w*.34);else if(d.type==='milk')A.pic(ctx,'milk',d.x,d.y,milkAt().w*.8,{rot:-.4})}

// ----- 手势 -----
function down(p){const s=S(),z=K.zones();
  if(s.phase==='fruit'){const cs=fruitCards();for(const id of SHAKE_FLAVOR_IDS)if(inR(p,cs[id]))return{type:'fruit',id};return null}
  if(s.phase==='milk'){if(inR(p,z.side))return{type:'milk'};if(inR(p,z.main))pourMilk();return null}
  if(s.phase==='blend'){if(inR(p,K.L.stage)){startBlend();return{type:'blend'}}return null}
  if(s.phase==='pour'){if(inR(p,K.L.stage))pourCup();return null}
  return null}
function up(p,d,moved,cancel){const s=S();if(d.type==='blend'){s.hold=false;return}if(cancel)return;
  if(d.type==='fruit'){if(!moved||inR(p,K.zones().main))addFruit(d.id);else K.play('no')}
  else if(d.type==='milk'){if(!moved||inR(p,K.zones().main))pourMilk();else K.play('no')}}
function act(){const s=S(),w=want();
  if(s.phase==='fruit'){const id=(w&&w.flavor)||'strawberry';return{do:'drag',from:mid(fruitCards()[id]),to:blender(),ghost:(x,y)=>drawFruitIcon(id,x,y,blender().w*.3)}}
  if(s.phase==='milk')return{do:'tap',at:milkAt()};
  if(s.phase==='blend')return{do:'hold',at:blender()};
  if(s.phase==='pour'&&!s.pourP)return{do:'tap',at:cupAt()};
  return null}
const art=(c,it,x,y,s)=>A.pic(c,'shake_'+(it.flavor||'strawberry'),x,y,s*.52);
function card(r,part){const s=Math.min(r.w*.92,r.h-52);art(ctx,part,r.x+r.w/2,r.y+s/2+4,s);
  K.label(SHAKE_FLAVORS[part.flavor].name+'奶昔',r.x+r.w/2,r.y+r.h-22,26,'#7a4313',r.w-10)}
return{name:'奶昔',icon:'shake_strawberry',kind:'shake',hello:'zh_sh_fruit',steps,cur,fresh,update,draw,drawDrag,down,up,act,card,art,icon2:art,
  busy:()=>S().phase!=='fruit',alert:()=>false,loops:()=>S().phase==='blend'&&S().hold?['blend']:[],
  step(){const s=S(),w=want();if(s.phase==='fruit')addFruit((w&&w.flavor)||'strawberry');else if(s.phase==='milk'){s.milkP=1;go('blend')}else if(s.phase==='blend'){s.blendP=1;go('pour')}else if(s.phase==='pour'){s.pourP=1;go('pack')}else if(s.phase==='pack')s.t=1}};
});