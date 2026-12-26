// 冰淇淋站：选口味按住挤满脆筒 → 加巧克力酱 / 糖粒 / 樱桃。
PizzaStations.define('icecream',K=>{'use strict';
let ctx=K.ctx;K.onCtx(c=>{ctx=c});// 框架画缓存时会临时换画布
const{G,A,inR,mid}=K,M=globalThis.PizzaMenu,{ICE_FLAVORS,ICE_FLAVOR_IDS,ICE_TOPS,ICE_TOP_IDS}=M;
const S=()=>G.st.icecream,want=()=>{const t=K.target('icecream');return t&&t.part};
const SWIRL_RATE=.48;
const fresh=()=>({phase:'swirl',flavor:null,fill:0,hold:null,tops:[],t:0});
const steps=[['🍦','按住口味挤冰淇淋'],['🍒','加上小装饰'],['🛎️','端给客人']];
const cur=()=>({swirl:0,top:1,pack:1,ready:2})[S().phase];
const go=p=>{const s=S();s.phase=p;s.t=0;G.idle=0};

// ----- 位置 -----
function mac(){const z=K.zones().main,r=A.ratio('ice_machine'),h=Math.min(z.h*.98,z.w*.92*r),w=h/r,x=z.x+z.w/2,y=z.y+z.h/2;
  const P=(a,b)=>({x:x+(a-.5)*w,y:y+(b-.5)*h});
  return{x,y,w,h,
    btn:{vanilla:{...P(.26,.34),r:w*.12},strawberry:{...P(.5,.34),r:w*.12},choco:{...P(.74,.34),r:w*.12}},
    noz:P(.5,.57),coneY:P(.5,.95).y,coneS:h*.42}}
function flavorBtns(){const z=K.zones().side,row=z.w>z.h,g=10,w=row?(z.w-g*4)/3:z.w-16,h=row?z.h-16:(z.h-g*4)/3;
  return Object.fromEntries(ICE_FLAVOR_IDS.map((id,i)=>[id,K.rect(z.x+(row?g+i*(w+g):8),z.y+(row?8:g+i*(h+g)),w,h)]))}
function topBtns(){const z=K.zones().side,row=z.w>z.h,ids=[...ICE_TOP_IDS,'done'],g=8;
  const cols=row?4:2,rows=Math.ceil(ids.length/cols),w=(z.w-g*(cols+1))/cols,h=(z.h-g*(rows+1))/rows;
  return Object.fromEntries(ids.map((id,i)=>[id,K.rect(z.x+g+(i%cols)*(w+g),z.y+g+Math.floor(i/cols)*(h+g),w,h)]))}
const coneMain=()=>{const z=K.zones().main,s=Math.min(z.w*.85,z.h*.92);return{x:z.x+z.w/2,y:z.y+z.h*.5,s}};

// ----- 动作 -----
function startHold(f){const s=S();if(s.phase!=='swirl'||s.fill>=1)return;s.flavor=f;s.hold=f;G.idle=0;K.once('ic_swirl',()=>K.sayEn(ICE_FLAVORS[f].card))}
function addTop(id){const s=S();if(s.phase!=='top'||!ICE_TOPS[id])return;
  if(!s.tops.includes(id)){s.tops.push(id);K.play(id==='choco'?'squish':'pop');K.sayEn(ICE_TOPS[id].card);
    const c=coneMain();K.burst(c.x,c.y-c.s*.1,ICE_TOPS[id].color,14);G.idle=0;
    const w=want();if(w&&(w.tops||[]).every(t=>s.tops.includes(t))){go('pack');K.play('star')}}}
function finishTop(){const s=S();if(s.phase!=='top')return;go('pack');K.play('star')}

function update(dt){const s=S();s.t+=dt;
  if(s.phase==='swirl'&&s.hold){G.idle=0;s.fill=Math.min(1,s.fill+dt*SWIRL_RATE);
    if(s.fill>=1){s.hold=null;go('top');K.play('star');K.voice('zh_ic_top');const m=mac();K.burst(m.x,m.coneY-m.coneS*.6,ICE_FLAVORS[s.flavor||'vanilla'].color,18)}}
  if(s.phase==='pack'&&s.t>=.65)K.finish('icecream',{kind:'icecream',flavor:s.flavor||'vanilla',tops:[...s.tops]},coneMain())}

// ----- 画 -----
function drawSwirl(){const s=S(),m=mac(),w=want(),bs=flavorBtns();
  A.shadow(ctx,m.x,m.y+m.h*.48,m.w*.92,m.h*.06,.28);A.pic(ctx,'ice_machine',m.x,m.y,m.w);
  // 挤出来的奶油柱。
  if(s.hold){const col=ICE_FLAVORS[s.hold];ctx.fillStyle=col.color;ctx.beginPath();ctx.roundRect?ctx.roundRect(m.noz.x-m.w*.045,m.noz.y,m.w*.09,m.coneY-m.coneS*.58-m.noz.y,8):ctx.fillRect(m.noz.x-m.w*.045,m.noz.y,m.w*.09,m.coneY-m.coneS*.58-m.noz.y);ctx.fill()}
  // 下方的脆筒与正在长高的旋涡。
  A.icecreamArt(ctx,m.x,m.coneY-m.coneS*.48,m.coneS,{flavor:s.flavor||'vanilla',fill:s.fill});
  // 进度条。
  const bx=m.x+m.w*.36,by=m.coneY-m.coneS*.85,bh=m.coneS*.75;ctx.fillStyle='#ffffffd8';K.rr(bx-7,by,14,bh,7);ctx.fill();
  ctx.fillStyle=ICE_FLAVORS[s.flavor||'vanilla'].color;K.rr(bx-5,by+bh*(1-s.fill)+2,10,Math.max(0,bh*s.fill-4),5);ctx.fill();
  // 侧边三个大口味按钮（按住挤）。
  for(const id of ICE_FLAVOR_IDS){const r=bs[id],on=s.hold===id,hot=w&&w.flavor===id&&!s.hold;
    ctx.fillStyle=on?'#ffe08a':hot?'#fff1c4':'#fffdf8';K.rr(r.x,r.y,r.w,r.h,22);ctx.fill();
    ctx.strokeStyle=on?'#e2553e':hot?'#ffa92e':'#f0d8c0';ctx.lineWidth=on||hot?6:3;ctx.stroke();
    const pw=Math.min(r.w*.58,(r.h-38)/A.ratio('swirl_'+id))*(on?.92:hot?1+.04*Math.sin(G.t*6):1);
    A.pic(ctx,'swirl_'+id,r.x+r.w/2,r.y+(r.h-30)/2,pw);K.label(ICE_FLAVORS[id].name,r.x+r.w/2,r.y+r.h-18,22,'#7a4313',r.w-8)}
  K.tag(s.hold?'挤出来啦…':'按住口味按钮',m.x,m.y-m.h*.38,Math.max(22,m.w*.08),'#e2553e')}
function drawTop(){const s=S(),c=coneMain(),w=want(),bs=topBtns(),k=s.phase==='pack'?1+Math.sin(Math.min(1,s.t/.4)*Math.PI)*.06:1;
  A.shadow(ctx,c.x,c.y+c.s*.46,c.s*.32,c.s*.08,.25);A.icecreamArt(ctx,c.x,c.y,c.s*k,{flavor:s.flavor||'vanilla',tops:s.tops});
  for(const id of ICE_TOP_IDS){const r=bs[id],have=s.tops.includes(id),hot=w&&(w.tops||[]).includes(id)&&!have;
    ctx.fillStyle=hot?'#fff1c4':have?'#e6f7dc':'#fffdf8';K.rr(r.x,r.y,r.w,r.h,20);ctx.fill();
    ctx.strokeStyle=hot?'#ffa92e':have?'#57c15a':'#f0d8c0';ctx.lineWidth=hot?6:3;ctx.stroke();
    const pw=Math.min(r.w*.62,(r.h-36)/A.ratio('top_'+id));
    A.pic(ctx,'top_'+id,r.x+r.w/2,r.y+(r.h-28)/2,pw);K.label((have?'✔ ':'')+ICE_TOPS[id].name,r.x+r.w/2,r.y+r.h-16,20,have?'#2f8a35':'#7a4313',r.w-6)}
  const dr=bs.done;ctx.fillStyle='#ffd56e';K.rr(dr.x,dr.y,dr.w,dr.h,20);ctx.fill();ctx.strokeStyle='#e09a1d';ctx.lineWidth=4;ctx.stroke();
  K.label('✔ 做好啦',dr.x+dr.w/2,dr.y+dr.h/2,24,'#7a4313',dr.w-8)}
function draw(){const p=S().phase;if(p==='swirl')drawSwirl();else if(p==='top'||p==='pack')drawTop()}

// ----- 手势 -----
function down(p){const s=S();
  if(s.phase==='swirl'){const bs=flavorBtns();
    for(const id of ICE_FLAVOR_IDS)if(inR(p,bs[id])){startHold(id);return{type:'swirl'}}
    if(inR(p,K.zones().main)){const w=want();startHold(s.flavor||(w&&w.flavor)||'vanilla');return{type:'swirl'}}return null}
  if(s.phase==='top'){const bs=topBtns();
    for(const id of ICE_TOP_IDS)if(inR(p,bs[id])){addTop(id);return null}
    if(inR(p,bs.done))finishTop()}
  return null}
function up(p,d){if(d.type==='swirl')S().hold=null}
function act(){const s=S(),w=want();
  if(s.phase==='swirl')return{do:'hold',at:mid(flavorBtns()[(w&&w.flavor)||s.flavor||'vanilla'])};
  if(s.phase==='top'){const bs=topBtns(),nx=(w&&w.tops||['cherry']).find(id=>!s.tops.includes(id));
    return{do:'tap',at:mid(nx?bs[nx]:bs.done)}}
  return null}
const art=(c,it,x,y,s)=>A.icecreamArt(c,x,y,s,{flavor:it.flavor||'vanilla',tops:it.tops||[]});
function card(r,part){const s=Math.min(r.w*.92,r.h-52);art(ctx,part,r.x+r.w/2,r.y+s/2+4,s);
  const t=(part.tops||[]).map(id=>ICE_TOPS[id].name).join('+');K.label(ICE_FLAVORS[part.flavor].name+(t?'+'+t:''),r.x+r.w/2,r.y+r.h-22,22,'#7a4313',r.w-10)}
return{name:'冰淇淋',icon:'icecream_done',kind:'icecream',hello:'zh_ic_swirl',steps,cur,fresh,update,draw,down,up,act,card,art,icon2:art,
  busy:()=>{const s=S();return s.phase!=='swirl'||s.fill>0},alert:()=>false,loops:()=>S().phase==='swirl'&&S().hold?['swirl']:[],
  step(){const s=S(),w=want();if(s.phase==='swirl'){s.flavor=(w&&w.flavor)||'vanilla';s.fill=1;go('top')}else if(s.phase==='top'){s.tops=[...(w&&w.tops||['cherry'])];go('pack')}else if(s.phase==='pack')s.t=1}};
});