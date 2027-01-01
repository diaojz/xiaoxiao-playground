// 饮料站：选杯子 → 加冰 → 按住接饮料（满了自动停）→ 盖盖子插吸管。
PizzaStations.define('drink',K=>{'use strict';
let ctx=K.ctx;K.onCtx(c=>{ctx=c});// 框架画缓存时会临时换画布
const{G,A,inR,mid}=K,M=globalThis.PizzaMenu,{FLAVORS,FLAVOR_IDS,SIZES,ICE_NEED}=M;
const S=()=>G.st.drink,want=()=>{const t=K.target('drink');return t&&t.part};
const fresh=()=>({phase:'cup',size:null,ice:0,iceT:[],level:0,mix:{},hold:null,last:null,foam:0,lidT:null,x:0,t:0});
const steps=[['🥤','挑一个杯子'],['🧊','加三块冰'],['👇','按住圆钮接饮料'],['🎩','盖上盖子'],['🛎️','端给客人']];
const cur=()=>({cup:0,ice:1,pour:2,lid:3,ready:4})[S().phase];
// ----- 位置：机器在主区，冰桶 / 盖子在旁边 -----
function mac(){const{main}=K.zones(),r=A.ratio('drink_machine'),h=Math.min(main.h*.99,main.w*.95*r),w=h/r,x=main.x+main.w/2,y=main.y+main.h/2;const P=(a,b)=>({x:x+(a-.5)*w,y:y+(b-.5)*h});
  return{x,y,w,h,btn:{cola:{...P(.294,.331),r:w*.17},juice:{...P(.7,.331),r:w*.17}},noz:{cola:P(.3075,.592),juice:P(.69,.592)},base:P(.5,.955).y}}
const cupW=()=>{const m=mac();return m.w*(S().size==='s'?.33:.385)};
const cupX=()=>{const m=mac(),s=S();return m.x+(s.x-.5)*m.w};
const nozX=f=>f==='juice'?.69:.3075;
function bucket(){const{side}=K.zones(),w=Math.min(side.w*.82,side.h*.7);return{x:side.x+side.w/2,y:side.y+side.h*.5,w,h:w*A.ratio('ice_bucket')}}
function lidAt(){const{side}=K.zones(),w=Math.min(side.w*.6,side.h*.55);return{x:side.x+side.w/2,y:side.y+side.h*.5,w}}
// 选杯：台面上并排两个大杯子。
function cups(){const s=K.L.stage,w=Math.min(s.w*.42,s.h*.5),g=s.w*.04,h=Math.min(s.h*.8,w*1.5),y=s.y+(s.h-h)/2;return{s:K.rect(s.x+s.w/2-w-g/2,y,w,h),l:K.rect(s.x+s.w/2+g/2,y,w,h)}}
// ----- 动作 -----
function pickCup(z){const s=S();if(s.phase!=='cup')return;s.size=z;s.phase='ice';s.t=0;const w=want();s.x=nozX(w?w.flavor:'cola');K.play('cup');K.voice('zh_ice');G.idle=0;const w2=w&&w.size;if(w2&&w2!==z)K.toast('客人想要'+SIZES[w2].name+'，也没关系～')}
function addIce(){const s=S();if(s.phase!=='ice'||s.ice>=ICE_NEED)return;s.ice++;s.iceT.push(0);K.play('whoosh');G.idle=0;const b=bucket();K.float(String(s.ice),b.x,b.y-b.h*.6,'#3a8fd0',Math.max(34,b.w*.24))}
function hold(f){const s=S();if(s.phase!=='pour'||s.level>=1)return;s.hold=f;s.last=f;G.idle=0}
function putLid(){const s=S();if(s.phase!=='lid'||s.lidT!=null)return;s.lidT=0;K.play('whoosh');G.idle=0}
function update(dt){const s=S();s.t+=dt;s.foam=Math.max(0,s.foam-dt*.28);
  s.iceT=s.iceT.map((q,i)=>{if(q>=1)return 1;const n=q+dt/.32;if(n>=1){K.play('ice');if(i===ICE_NEED-1){s.phase='pour';s.t=0;K.voice('zh_pour')}}return Math.min(1,n)});
  if(s.phase==='pour'){if(s.hold){const tx=nozX(s.hold);s.x+=(tx-s.x)*Math.min(1,dt*12);
      if(Math.abs(tx-s.x)<.03){G.idle=0;s.foam=Math.min(1,s.foam+dt*1.1);if(M.pour(s,s.hold,dt)){s.hold=null;s.foam=1;s.phase='lid';s.t=0;K.play('fizz');K.play('star');K.voice('zh_lid');const m=mac();K.burst(cupX(),m.base-A.cupH(cupW())*.8,FLAVORS[M.mainFlavor(s.mix)].foam,20)}}}}
  if(s.phase==='lid'&&s.lidT!=null){const b=s.lidT;s.lidT+=dt/.35;if(b<1&&s.lidT>=1){K.play('lid');K.burst(cupX(),mac().base-A.cupH(cupW()),'#fff',12)}
    if(s.lidT>2.4)K.finish('drink',{kind:'drink',flavor:M.mainFlavor(s.mix),size:s.size},{x:cupX(),y:mac().base-60})}}
// ----- 画 -----
function stream(f){const s=S(),m=mac(),n=m.noz[f],col=FLAVORS[f],w=m.w*.03,h=A.cupH(cupW()),y1=m.base-h*(1-(.9-s.level*.62));
  const g=ctx.createLinearGradient(n.x-w,0,n.x+w,0);g.addColorStop(0,col.color);g.addColorStop(.4,col.hi);g.addColorStop(1,col.color);ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(n.x-w*.7,n.y-4);for(let i=0;i<=8;i++)ctx.lineTo(n.x-w*(.7+.12*Math.sin(G.t*30+i*1.7)),n.y+(y1-n.y)*i/8);for(let i=8;i>=0;i--)ctx.lineTo(n.x+w*(.7+.12*Math.sin(G.t*28+i*1.5)),n.y+(y1-n.y)*i/8);ctx.closePath();ctx.fill();
  for(let i=0;i<5;i++){const q=(G.t*3+i*.2)%1;ctx.globalAlpha=1-q;A.el(ctx,n.x+Math.sin(i*4+G.t*9)*w*3*q,y1-q*w*3,w*.3,w*.3,col.foam)}ctx.globalAlpha=1;
  // 落进杯口的飞溅小水珠和一圈涟漪。
  for(let i=0;i<7;i++){const q=(G.t*2.6+i*.37)%1,side=i%2?1:-1;ctx.globalAlpha=(1-q)*.85;A.el(ctx,n.x+side*w*(2+q*7),y1-q*w*2.4-Math.sin(q*Math.PI)*w*1.2,w*(.34-q*.2),w*(.34-q*.2),i%3?col.hi:col.foam)}ctx.globalAlpha=1;
  ctx.save();ctx.globalAlpha=.45;ctx.strokeStyle=col.foam;ctx.lineWidth=Math.max(2,w*.22);const rr=w*(1+((G.t*2.4)%1)*5);ctx.beginPath();ctx.ellipse(n.x,y1,rr,rr*.32,0,0,7);ctx.stroke();ctx.restore()}
function drawCups(){const w=want(),cs=cups();for(const z of['s','l']){const r=cs[z],hot=w&&w.size===z,k=hot?1+.03*Math.sin(G.t*6):1;ctx.save();ctx.translate(r.x+r.w/2,r.y+r.h/2);ctx.scale(k,k);ctx.fillStyle=hot?'#fff1c4':'#fffdf8e8';K.rr(-r.w/2,-r.h/2,r.w,r.h,30);ctx.fill();ctx.strokeStyle=hot?'#ffa92e':'#f0d8c0';ctx.lineWidth=hot?6:3;ctx.stroke();
    const cw=Math.min(r.w*.8,(r.h-90)/A.ratio('cup_empty'))*(z==='s'?.72:1);A.shadow(ctx,0,r.h/2-58,cw*.7,cw*.16);A.cup(ctx,0,r.h/2-56,cw);K.label(SIZES[z].name,0,r.h/2-28,28,'#7a4313',r.w-10);ctx.restore()}}
function draw(){const s=S();if(s.phase==='cup'){drawCups();return}
  const m=mac(),w=want();A.shadow(ctx,m.x,m.y+m.h*.49,m.w*.95,m.h*.05,.3);A.pic(ctx,'drink_machine',m.x,m.y,m.w);
  // 机器大圆钮：客人要的那种会发光，按住时凹下去。
  for(const f of FLAVOR_IDS){const b=m.btn[f],on=s.hold===f,hot=s.phase==='pour'&&(!w||w.flavor===f)&&!s.hold;
    if(on){ctx.fillStyle='#0003';ctx.beginPath();ctx.arc(b.x,b.y,b.r*.97,0,7);ctx.fill()}
    if(hot||on){ctx.strokeStyle=on?'#fff':`rgba(255,221,87,${.6+.4*Math.sin(G.t*6)})`;ctx.lineWidth=Math.max(6,b.r*.13);ctx.beginPath();ctx.arc(b.x,b.y,b.r*1.1,0,7);ctx.stroke()}
    K.outlineText(FLAVORS[f].name,b.x,b.y,Math.max(22,b.r*.46)*(on?.92:1),f==='cola'?'#7a2a16':'#d86a00')}
  if(s.hold&&Math.abs(nozX(s.hold)-s.x)<.03)stream(s.hold);
  const x=cupX(),cw=cupW();A.shadow(ctx,x,m.base-2,cw*.8,cw*.16,.35);
  if(s.phase==='ready')return;
  const h=A.cup(ctx,x,m.base,cw,{level:s.level,mix:s.mix,flavor:s.last||'cola',ice:s.ice,iceT:s.iceT,foam:s.foam,t:G.t});
  if(s.lidT!=null){const q=Math.min(1,s.lidT);A.pic(ctx,'lid',x,m.base-h*.98-(cw*.4)-(1-q*q)*h*.9,cw*1.1,{sy:s.lidT>1&&s.lidT<1.4?.93:1})}
  // 接到哪了：杯子旁边一根刻度。
  if(s.phase==='pour'){const bx=x+(s.x<.5?1:-1)*cw*.72,by=m.base-h*.92,bh=h*.8;ctx.fillStyle='#ffffffd8';K.rr(bx-8,by,16,bh,8);ctx.fill();ctx.fillStyle=FLAVORS[s.last||'cola'].color;K.rr(bx-6,by+bh*(1-s.level)+2,12,Math.max(0,bh*s.level-4),6);ctx.fill()}
  if(s.phase==='ice'){const b=bucket(),k=1+.03*Math.sin(G.t*6);A.shadow(ctx,b.x,b.y+b.h*.46,b.w*.8,b.h*.14);A.pic(ctx,'ice_bucket',b.x,b.y,b.w*k);K.tag(`点冰块 ${s.ice}/${ICE_NEED}`,b.x,b.y+b.h*.62,Math.max(24,Math.min(30,b.w*.15)),'#2f7ab8')}
  else if(s.phase==='lid'&&s.lidT==null){const l=lidAt(),k=1+.04*Math.sin(G.t*6);if(!(K.drag&&K.drag.type==='lid')){A.shadow(ctx,l.x,l.y+l.w*.5,l.w*.9,l.w*.2);A.pic(ctx,'lid',l.x,l.y,l.w*k)}K.tag('盖上盖子',l.x,l.y+l.w*.82,Math.max(24,Math.min(30,l.w*.16)),'#e2553e')}
  else if(s.phase==='pour'){const{side}=K.zones();K.tag(s.hold?'哗啦啦…':'按住不放',side.x+side.w/2,side.y+side.h*.42,Math.min(36,side.w*.16),'#e2553e');K.tag(Math.round(s.level*100)>=95?'快满啦！':s.level>.45?'继续继续':'接到杯口',side.x+side.w/2,side.y+side.h*.42+44,Math.min(28,side.w*.13),'#8a5a35')}}
function drawDrag(d){if(d.type==='ice')A.pic(ctx,'ice',d.x,d.y,cupW()*.32);else if(d.type==='lid')A.pic(ctx,'lid',d.x,d.y,cupW()*1.1)}
// ----- 手势 -----
function down(p){const s=S();
  if(s.phase==='cup'){const cs=cups();for(const z of['s','l'])if(inR(p,cs[z])){pickCup(z);return null}return null}
  if(s.phase==='ice'){return inR(p,K.L.stage)?{type:'ice'}:null}
  if(s.phase==='pour'){const m=mac();for(const f of FLAVOR_IDS){const b=m.btn[f];if(Math.hypot(p.x-b.x,p.y-b.y)<b.r*1.25){hold(f);return{type:'pour'}}}
    // 按住杯子也能接：接客人要的，或者上一次那种。
    if(Math.abs(p.x-m.x)<m.w/2&&p.y>m.y&&p.y<m.y+m.h/2){const w=want();hold(s.last||(w&&w.flavor)||'cola');return{type:'pour'}}return null}
  if(s.phase==='lid')return inR(p,K.L.stage)?{type:'lid'}:null;
  return null}
function up(p,d,moved,cancel){const s=S();if(d.type==='pour'){s.hold=null;return}if(cancel)return;
  if(d.type==='ice'){addIce();return}if(d.type==='lid')putLid()}
function act(){const s=S(),w=want(),m=mac();
  if(s.phase==='cup')return{do:'tap',at:mid(cups()[(w&&w.size)||'l'])};
  if(s.phase==='ice')return s.ice<ICE_NEED?{do:'drag',from:bucket(),to:{x:cupX(),y:m.base-A.cupH(cupW())*.8},ghost:(x,y)=>A.pic(ctx,'ice',x,y,cupW()*.32)}:null;
  if(s.phase==='pour')return{do:'hold',at:m.btn[(w&&w.flavor)||s.last||'cola']};
  if(s.phase==='lid'&&s.lidT==null)return{do:'drag',from:lidAt(),to:{x:cupX(),y:m.base-A.cupH(cupW())},ghost:(x,y)=>A.pic(ctx,'lid',x,y,cupW())};
  return null}
function art(c,it,x,y,s){A.pic(c,it.flavor,x,y+(it.size==='s'?s*.08:0),s*(it.size==='s'?.46:.57))}
function card(r,part){const h=Math.min(r.h*.72,r.w*1.1);art(ctx,{flavor:part.flavor,size:part.size||'l'},r.x+r.w/2,r.y+h*.5+4,h);K.label((part.size?SIZES[part.size].name:'')+FLAVORS[part.flavor].name,r.x+r.w/2,r.y+r.h-22,28,'#7a4313',r.w-10)}
return{name:'饮料',icon:'cola',kind:'drink',steps,cur,fresh,update,draw,drawDrag,down,up,act,card,art,
  busy:()=>S().phase!=='cup',alert:()=>false,loops:()=>S().phase==='pour'&&S().hold?['pour']:[],
  icon2:art,
  step(){const s=S(),w=want();if(s.phase==='cup')pickCup((w&&w.size)||'l');else if(s.phase==='ice'){s.ice=ICE_NEED;s.iceT=[1,1,1];s.phase='pour'}else if(s.phase==='pour'){const f=(w&&w.flavor)||'cola';s.level=1;s.mix={[f]:1};s.last=f;s.x=nozX(f);s.phase='lid'}else if(s.phase==='lid'&&s.lidT==null)s.lidT=1.5}};
});
