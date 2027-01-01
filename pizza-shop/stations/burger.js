// 汉堡站：煎肉饼（两面）→ 烤面包 → 按图叠料 → 盖面包 → 包起来。
PizzaStations.define('burger',K=>{'use strict';
let ctx=K.ctx;K.onCtx(c=>{ctx=c});// 框架画缓存时会临时换画布
const{G,A,inR,mid}=K,M=globalThis.PizzaMenu,{FILLS,FILL_IDS,MAX_LAYERS}=M;
const S=()=>G.st.burger,want=()=>{const t=K.target('burger');return t&&t.part};
const SIDE_T=[3,2.4],TOAST_T=2.2;
const fresh=()=>({phase:'grill',pt:[{at:'plate',side:0,p:0,flip:0,land:0}],toastP:0,popT:0,layers:[],topT:null,sq:0,wrapT:0,t:0});
// 肉饼放几块：看客人点了几层肉，还没下锅前随时跟着订单变。
const needPatty=()=>{const w=want();return w?Math.max(1,Math.min(2,w.layers.filter(x=>x==='patty').length)):1};
const steps=[['🥩','肉饼放上铁板'],['🍳','滋滋响，点一下翻面'],['🍞','按一下烤面包'],['🥬','照着图往上叠'],['🎀','点一下包起来'],['🛎️','端给客人']];
const cur=()=>{const s=S();return{grill:s.pt.some(q=>q.at==='grill')?1:0,bread:2,stack:3,wrap:4,ready:5}[s.phase]};

// ----- 位置 -----
const griddle=()=>{const{main}=K.zones(),r=A.ratio('griddle'),w=Math.min(main.w*.98,main.h*.9/r);return{x:main.x+main.w/2,y:main.y+main.h*.52,w,h:w*r}};
function pattyAt(i){const s=S(),g=griddle(),n=s.pt.length;return{x:g.x+(n===1?0:(i-.5)*g.w*.36),y:g.y-g.h*.13,w:g.w*(n===1?.36:.31)}}
function plateAt(){const{side}=K.zones(),r=A.ratio('plate'),w=Math.min(side.w*.96,side.h*.8/r);return{x:side.x+side.w/2,y:side.y+side.h*.52,w,h:w*r}}
const onPlate=i=>{const p=plateAt(),n=S().pt.length;return{x:p.x+(n===1?0:(i-.5)*p.w*.34),y:p.y-p.h*.1,w:p.w*(n===1?.5:.42)}};
const toaster=()=>{const{main}=K.zones(),w=Math.min(main.w*.72,main.h*.66);return{x:main.x+main.w/2,y:main.y+main.h*.64,w,h:w*A.ratio('toaster')}};
// 叠料：上面是盘子和汉堡，下面是一排配料格（7 种夹层 + 盖面包）。
const CELLS=[...FILL_IDS,'top'];
function tray(){const s=K.L.stage,land=K.L.land,cols=land?8:4,rows=8/cols,g=8,h=land?Math.min(130,s.h*.27):Math.min(230,s.h*.34),y=s.y+s.h-h-6,cw=(s.w-16-g*(cols-1))/cols,ch=(h-g*(rows-1))/rows;
  return{y,cells:CELLS.map((_,i)=>K.rect(s.x+8+(i%cols)*(cw+g),y+Math.floor(i/cols)*(ch+g),cw,ch))}}
function dish(){const s=K.L.stage,bot=tray().y-8,h=bot-s.y-10,ids=S().layers.map(l=>l.id),H=A.towerH(ids,true)+.1,w=Math.min(s.w*.46,h*.52,h*.86/H);return{x:s.x+s.w/2,base:bot-h*.1,w,area:K.rect(s.x+s.w*.1,s.y,s.w*.8,h+10),top:s.y+10}}

// ----- 动作 -----
const placed=()=>S().pt.filter(q=>q.at==='grill');
function place(i){const s=S(),q=s.pt[i];if(!q||q.at!=='plate')return;q.at='grill';q.side=0;q.p=0;q.land=.3;K.play('sizzle_in');const a=pattyAt(i);K.burst(a.x,a.y,'#ffe9b0',10);G.idle=0;K.once('b_grill',()=>K.voice('zh_grill'))}
function poke(i){const s=S(),q=s.pt[i];if(!q||q.at!=='grill'||q.flip>0)return;
  if(q.p<1){q.land=.2;K.play('click');K.toast('滋滋滋… 再煎一小会儿');return}
  G.idle=0;
  if(q.side===0){q.side=1;q.p=0;q.flip=1;K.play('flip');return}
  q.at='done';K.play('pop');const a=pattyAt(i);K.burst(a.x,a.y,'#ffd54a',12);
  if(s.pt.every(x=>x.at==='done')){s.t=0;s.phase='bread';K.play('star');K.voice('zh_toast_bun')}}
function lever(){const s=S();if(s.phase!=='bread'||s.toastP>0)return;s.toastP=.001;K.play('toaster_down');G.idle=0}
function add(id){const s=S();if(s.phase!=='stack'||s.topT!=null)return;G.idle=0;
  if(id==='top'){if(!s.layers.length){K.toast('先夹点好吃的吧');K.play('no');return}s.topT=0;K.play('whoosh');return}
  if(s.layers.length>=MAX_LAYERS){K.toast('哇，好高好高！盖上面包吧');K.play('no');return}
  s.layers.push({id,t:0});K.play('whoosh');K.sayEn(id)}
function landed(id){const s=S(),d=dish();s.sq=.16;K.play(id==='ketchup'?'squish':id==='lettuce'||id==='onion'||id==='pickle'?'crunch':'plop');K.burst(d.x,d.base-A.towerH(s.layers.map(l=>l.id),false)*d.w*.8,id==='top'?'#ffd98a':FILLS[id].color,8);
  const n=s.layers.length;if(id!=='top'&&n>=3)K.float(n+' 层',d.x+d.w*.62,d.base-d.w*.5,'#e2553e',34);
  if(id==='top'){s.phase='wrap';s.t=0;K.play('star');K.voice('zh_wrap');return}
  const w=want();if(w&&M.nextFill(w,s.layers.map(l=>l.id))==='top')K.once('b_top',()=>K.voice('zh_bun_top'))}
function wrap(){const s=S();if(s.phase!=='wrap'||s.wrapT>0||s.t<.25)return;s.wrapT=.001;K.play('wrap');G.idle=0}

function update(dt){const s=S();s.t+=dt;s.sq=Math.max(0,s.sq-dt*.55*(1+s.sq*4));
  if(s.phase==='grill'){
    if(s.pt.every(q=>q.at==='plate')){const n=needPatty();while(s.pt.length<n)s.pt.push(fresh().pt[0]);s.pt.length=n}
    s.pt.forEach((q,i)=>{q.land=Math.max(0,q.land-dt);if(q.at!=='grill')return;
      if(q.flip>0){q.flip=Math.max(0,q.flip-dt/.55);if(!q.flip){q.land=.3;K.play('sizzle_in');const a=pattyAt(i);K.burst(a.x,a.y,'#ffe9b0',10)}return}
      const b=q.p;q.p=Math.min(1,q.p+dt/SIDE_T[q.side]);if(b<1&&q.p>=1){K.play('beep');K.voice(q.side?'zh_grill_ok':'zh_flip')}})}
  if(s.phase==='bread'){if(s.toastP>0&&s.toastP<1){s.toastP=Math.min(1,s.toastP+dt/TOAST_T);if(s.toastP>=1){s.popT=.001;K.play('toaster_pop');K.play('ding');const t=toaster();K.burst(t.x,t.y-t.h*.4,'#ffe27a',18)}}
    if(s.popT>0){s.popT+=dt;if(s.popT>1){s.phase='stack';s.t=0;K.voice('zh_stack');G.idle=0}}}
  if(s.phase==='stack'){for(const l of s.layers)if(l.t<1){l.t+=dt/.26;if(l.t>=1){l.t=1;landed(l.id)}}
    if(s.topT!=null){s.topT+=dt/.3;if(s.topT>=1)landed('top')}}
  if(s.phase==='wrap'&&s.wrapT>0){s.wrapT+=dt/.7;if(s.wrapT>=1)K.finish('burger',{kind:'burger',layers:s.layers.map(l=>l.id)},dish())}
}

// ----- 画 -----
// 一块肉饼：朝上的一面 up=raw|mid|cooked 混色；seared 边缘慢慢变褐。
function patty(x,y,w,cook,o={}){A.pic(ctx,'patty_raw',x,y,w,o);if(cook>0)A.pic(ctx,'patty_cooked',x,y,w,{...o,a:cook})}
function smoke(x,y,w,n){for(let i=0;i<n;i++){const q=(G.t*.45+i/n)%1;ctx.globalAlpha=(1-q)*.35;A.el(ctx,x+Math.sin(i*2.1+q*4)*w*.18,y-q*w*.7,w*(.05+q*.09),w*(.05+q*.09),'#fff')}ctx.globalAlpha=1}
function drawGrill(){const s=S(),g=griddle(),p=plateAt();
  A.shadow(ctx,g.x,g.y+g.h*.48,g.w*.96,g.h*.14);A.pic(ctx,'griddle',g.x,g.y,g.w);
  A.shadow(ctx,p.x,p.y+p.h*.42,p.w*.9,p.h*.2);A.pic(ctx,'plate',p.x,p.y,p.w);
  // 铁板上发红的热气。
  ctx.save();ctx.globalAlpha=.10+.05*Math.sin(G.t*3);A.el(ctx,g.x,g.y-g.h*.12,g.w*.38,g.h*.2,'#ff6a2a');ctx.restore();
  if(!placed().length&&s.pt.some(q=>q.at==='plate')){const a=pattyAt(0),k=1+.05*Math.sin(G.t*5);s.pt.forEach((q,i)=>{const b=pattyAt(i);ctx.save();ctx.setLineDash([12,10]);ctx.lineDashOffset=-G.t*26;ctx.strokeStyle='#ffd54a';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(b.x,b.y,b.w*.5*k,b.w*.36*k,0,0,7);ctx.stroke();ctx.restore()})}
  s.pt.forEach((q,i)=>{
    if(q.at!=='grill'){if(K.drag&&K.drag.type==='patty'&&K.drag.i===i)return;const a=onPlate(i);A.shadow(ctx,a.x,a.y+a.w*.2,a.w*.9,a.w*.4,.18);patty(a.x,a.y,a.w,q.at==='done'?1:0);if(q.at==='done')smoke(a.x,a.y-a.w*.2,a.w,3);return}
    const a=pattyAt(i),j=q.flip>0?0:Math.sin(G.t*30+i)*.6,sq=q.land*.5;
    if(q.flip>0){const k=1-q.flip,up=Math.sin(k*Math.PI)*a.w*.75,cs=Math.cos(k*Math.PI);A.shadow(ctx,a.x,a.y+a.w*.12,a.w*(1-up/a.w*.4),a.w*.35,.3);
      patty(a.x,a.y-up,a.w,cs>0?.3:1,{sy:Math.max(.08,Math.abs(cs)),rot:Math.sin(k*Math.PI)*.12});return}
    A.shadow(ctx,a.x,a.y+a.w*.2,a.w*1.06,a.w*.5,.35);
    // 肉饼边上的小油泡。
    for(let b=0;b<10;b++){const an=b*.628+G.t*.4,z=(G.t*2.4+b*.37)%1;ctx.globalAlpha=1-z;A.el(ctx,a.x+Math.cos(an)*a.w*.5,a.y+a.w*.05+Math.sin(an)*a.w*.36,a.w*.03*z+2,a.w*.03*z+2,'#fff3c4')}ctx.globalAlpha=1;
    patty(a.x+j,a.y,a.w,q.side?1:q.p*.38,{sx:1+sq,sy:1-sq});smoke(a.x,a.y-a.w*.25,a.w,4);
    // 油星子：煎得越久跳得越欢。
    for(let b=0;b<7;b++){const q2=(G.t*(1.4+b*.13)+b*.31)%1,an=b*2.3+i,px=a.x+Math.cos(an)*a.w*(.34+q2*.12),py=a.y-q2*a.w*.38-Math.sin(q2*Math.PI)*a.w*.12;ctx.globalAlpha=(1-q2)*.85;A.el(ctx,px,py,a.w*.018*(1-q2*.4),a.w*.014*(1-q2*.4),b%2?'#ffe9a6':'#ffb347')}ctx.globalAlpha=1;
    const done=q.p>=1,rr=Math.max(17,a.w*.13);K.timerRing(ctx,a.x+a.w*.44,a.y-a.w*.42,rr,q.p,[[0,.98,done?'#57c15a':'#ffb24a'],[.98,1,'#57c15a']]);
    if(done){const k=1+.08*Math.sin(G.t*9);K.tag(q.side?'熟啦！点我':'点我翻面',a.x,a.y+a.w*.02,Math.max(24,a.w*.17)*k,'#e2553e')}})}
function drawToaster(){const s=S(),t=toaster(),p=plateAt(),bw=t.w*.5,on=s.toastP>0&&s.toastP<1;
  const pop=s.popT>0?Math.min(1,s.popT/.55):0,k=s.popT>0?1:0,down=on?Math.min(1,s.toastP*8):0;
  A.shadow(ctx,p.x,p.y+p.h*.42,p.w*.9,p.h*.2);A.pic(ctx,'plate',p.x,p.y,p.w);
  s.pt.forEach((q,i)=>{const a=onPlate(i);patty(a.x,a.y,a.w,1);smoke(a.x,a.y-a.w*.2,a.w,3)});
  const shake=on?Math.sin(G.t*50)*1.5:0;A.shadow(ctx,t.x,t.y+t.h*.47,t.w*.95,t.h*.12);A.pic(ctx,'toaster',t.x+shake,t.y,t.w);
  // 面包片插在槽里：露出一截；按下去往下沉，烤好跳起来。
  const bun=(name,sx,line,phase)=>{const up=s.popT>0?Math.sin(Math.min(1,s.popT/.7)*Math.PI)*t.h*.42:0,dip=down*bw*.17,y=line-bw*.16+dip-up;
    ctx.save();ctx.beginPath();ctx.rect(t.x-t.w,-9,t.w*2,line+9);ctx.clip();A.pic(ctx,name,t.x+sx,y,bw,{rot:up?Math.sin(s.popT*9+phase)*.12:0});ctx.restore()};
  bun('bun_bottom',-t.w*.03,t.y-t.h*.36,0);bun('bun_top',t.w*.0,t.y-t.h*.225,1);
  if(on){ctx.save();ctx.globalAlpha=.4+.2*Math.sin(G.t*8);ctx.globalCompositeOperation='lighter';for(const l of[-.36,-.225])A.el(ctx,t.x,t.y+t.h*l,t.w*.29,t.h*.045,'#ff7a1a');ctx.restore();smoke(t.x,t.y-t.h*.42,t.w*.6,3)}
  if(s.toastP===0){const q=1+.06*Math.sin(G.t*6);K.tag('点一下，按下去',t.x-t.w*.06,t.y+t.h*.16,Math.max(24,t.w*.09)*q,'#e2553e')}
  else if(on)K.tag('烤一烤…',t.x-t.w*.06,t.y+t.h*.16,Math.max(24,t.w*.09),'#c4621c');
  else K.tag('叮！香喷喷',t.x-t.w*.06,t.y+t.h*.16,Math.max(24,t.w*.09),'#2f8a35')}
function drawStack(){const s=S(),d=dish(),ids=s.layers.map(l=>l.id),pr=A.ratio('plate'),pw=d.w*1.75;
  A.shadow(ctx,d.x,d.base+d.w*.12,pw*.95,pw*pr*.55);A.pic(ctx,'plate',d.x,d.base-d.w*.08,pw,{r:Math.min(pr,.5)});
  const wob=Math.sin(G.t*2)*Math.max(0,ids.length-3)*.0016;ctx.save();ctx.translate(d.x,d.base);ctx.rotate(wob);ctx.translate(-d.x,-d.base);
  const fall=t=>(1-t*t)*Math.max(d.w*.8,d.base-d.top-d.w*.4);
  if(s.phase==='wrap'&&s.wrapT>0){const k=Math.min(1,s.wrapT),e=1-(1-k)**3;A.tower(ctx,ids,d.x,d.base,d.w*(1-.25*e),{top:true,sq:.1*Math.sin(k*Math.PI)});ctx.globalAlpha=Math.min(1,k*1.6);A.pic(ctx,'burger_wrap',d.x,d.base-d.w*.62,d.w*(1.5-.35*e),{rot:(1-e)*.5});ctx.globalAlpha=1}
  else A.tower(ctx,ids,d.x,d.base,d.w,{sq:s.sq,lift:i=>s.layers[i].t<1?fall(s.layers[i].t):0,top:s.phase==='wrap'?true:s.topT==null?false:fall(Math.min(1,s.topT))});
  ctx.restore();
  if(s.phase==='wrap'){if(!s.wrapT)K.tag('点一下，包起来！',d.x,Math.max(K.L.stage.y+24,d.base-(A.towerH(ids,true)+.16)*d.w),Math.max(26,d.w*.13)*(1+.05*Math.sin(G.t*6)),'#e2553e')}
  const w=want(),nx=w&&s.phase==='stack'?M.nextFill(w,ids):null,tr=tray(),en=K.save.english;
  tr.cells.forEach((r,i)=>{const id=CELLS[i],hot=nx===id&&s.topT==null,off=s.phase==='wrap'||id==='top'&&!ids.length;ctx.save();if(off)ctx.globalAlpha=.5;
    ctx.fillStyle=hot?'#fff1c4':'#fffdf8';K.rr(r.x,r.y,r.w,r.h,18);ctx.fill();ctx.strokeStyle=hot?'#ffa92e':'#f0d8c0';ctx.lineWidth=hot?5:3;ctx.stroke();
    const k=hot?1+.07*Math.sin(G.t*6):1,name=id==='top'?'bun_top':{patty:'patty_cooked',ketchup:'lay_sauce'}[id]||'lay_'+id,pw2=Math.min(r.w*.84,(r.h-32)/Math.max(.55,Math.min(.7,A.ratio(name))));
    A.pic(ctx,name,r.x+r.w/2,r.y+(r.h-24)/2,pw2*k,id==='patty'?{r:.6}:{});K.label(id==='top'?(en?'bun':'盖面包'):en?FILLS[id].en:FILLS[id].name,r.x+r.w/2,r.y+r.h-15,20,'#6a3d22',r.w-8);ctx.restore()})}
function draw(){const p=S().phase;p==='grill'?drawGrill():p==='bread'?drawToaster():drawStack()}
function drawDrag(d){if(d.type==='patty')patty(d.x,d.y,pattyAt(d.i).w,0);else if(d.type==='fill'){const w=dish().w,n=d.id==='top'?'bun_top':{patty:'patty_cooked',ketchup:'lay_sauce'}[d.id]||'lay_'+d.id;A.pic(ctx,n,d.x,d.y,w,d.id==='patty'?{r:.52}:{})}}

// ----- 手势 -----
function down(p){const s=S();
  if(s.phase==='grill'){const near=(a,k)=>Math.hypot(p.x-a.x,(p.y-a.y)*1.2)<a.w*k;
    for(let i=0;i<s.pt.length;i++){const q=s.pt[i];if(q.at==='plate'&&near(onPlate(i),.62))return{type:'patty',i};if(q.at==='grill'&&near(pattyAt(i),.6)){poke(i);return null}}
    // 点铁板或盘子的别处也算：优先处理能翻、能起锅的那块，再放没下锅的。
    const g=griddle(),pl=plateAt(),onG=Math.abs(p.x-g.x)<g.w/2&&Math.abs(p.y-g.y)<g.h/2,onP=Math.abs(p.x-pl.x)<pl.w/2&&Math.abs(p.y-pl.y)<pl.h/2;if(!onG&&!onP)return null;
    let i=s.pt.findIndex(q=>q.at==='grill'&&q.p>=1);if(i>=0&&onG){poke(i);return null}i=s.pt.findIndex(q=>q.at==='plate');if(i>=0)place(i);return null}
  if(s.phase==='bread'){if(inR(p,K.zones().main))lever();return null}
  if(s.phase==='wrap'){if(p.y<tray().y)wrap();return null}
  if(s.phase==='stack'){const tr=tray();for(let i=0;i<CELLS.length;i++)if(inR(p,tr.cells[i]))return{type:'fill',id:CELLS[i]};
    // 点最上面一层：拿掉。
    const d=dish(),n=s.layers.length;if(n&&s.layers[n-1].t>=1&&s.topT==null&&Math.abs(p.x-d.x)<d.w*.6){const y=d.base-(A.towerH(s.layers.map(l=>l.id),false)-.1)*d.w;if(Math.abs(p.y-y)<d.w*.24){s.layers.pop();K.play('pop');G.idle=0}}}
  return null}
function up(p,d,moved,cancel){if(cancel)return;
  if(d.type==='patty'){const g=griddle();if(!moved||Math.abs(p.x-g.x)<g.w*.6&&Math.abs(p.y-g.y)<g.h*.7)place(d.i);else K.play('no');return}
  if(d.type==='fill'){if(!moved||p.y<tray().y)add(d.id);else K.play('no')}}
function act(){const s=S();
  if(s.phase==='grill'){let i=s.pt.findIndex(q=>q.at==='grill'&&q.p>=1&&!q.flip);if(i>=0)return{do:'tap',at:pattyAt(i)};i=s.pt.findIndex(q=>q.at==='plate');if(i>=0)return{do:'drag',from:onPlate(i),to:pattyAt(i),ghost:(x,y)=>patty(x,y,pattyAt(i).w,0)};return null}
  if(s.phase==='bread')return s.toastP===0?{do:'tap',at:toaster()}:null;
  if(s.phase==='wrap')return s.wrapT?null:{do:'tap',at:{x:dish().x,y:dish().base-dish().w*.4}};
  if(s.phase==='stack'){if(s.topT!=null||s.layers.some(l=>l.t<1))return null;const w=want(),id=w?M.nextFill(w,s.layers.map(l=>l.id)):s.layers.length?'top':'patty',d=dish();return{do:'drag',from:mid(tray().cells[CELLS.indexOf(id)]),to:{x:d.x,y:d.base-d.w*.6},ghost:(x,y)=>drawDrag({type:'fill',id,x,y})}}
  return null}
// 订单大图：把汉堡一层层拆开，旁边写名字；做到哪层亮哪层。
function card(r,part){const ids=part.layers,all=[...ids,'top'],n=all.length+1,s=S(),mine=s.phase==='stack'?s.layers.map(l=>l.id):[],nx=s.phase==='stack'?M.nextFill(part,mine):null,ok=mine.every((id,i)=>id===ids[i]);
  const rh=Math.min(62,r.h/n),w=Math.min(r.w*.5,rh*2.1),x=r.x+r.w*.3;let y=r.y+(r.h+rh*n)/2-rh/2,hit=false;
  const row=(name,label,i,id)=>{const on=id!=null&&id===nx&&!hit&&(ok?i===mine.length:true);if(on){hit=true;ctx.fillStyle='#ffe9a8';K.rr(r.x+2,y-rh/2+1,r.w-4,rh-2,14);ctx.fill()}
    A.pic(ctx,name,x,y,w,name==='patty_cooked'?{r:.5}:name==='bun_top'||name==='bun_bottom'?{r:.5}:{});const done=ok&&i<mine.length&&i>=0||i<0&&(s.phase==='stack'||s.phase==='wrap');K.label((done?'✔ ':'')+label,r.x+r.w*.58,y,Math.max(20,Math.min(24,rh*.45)),done?'#2f8a35':'#6a3d22',r.w*.42,'left');y-=rh};
  row('bun_bottom','面包',-1,null);ids.forEach((id,i)=>row({patty:'patty_cooked',ketchup:'lay_sauce'}[id]||'lay_'+id,FILLS[id].name,i,id));row('bun_top','面包',ids.length,'top')}
return{name:'汉堡',icon:'burger',kind:'burger',steps,cur,fresh,update,draw,drawDrag,down,up,act,card,
  // 订单大图会跟着叠到第几层变：这几样变了才重画。
  cardKey:()=>{const s=S();return s.phase+(s.phase==='stack'?s.layers.map(l=>l.id):'')},
  busy:()=>{const s=S();return s.phase!=='grill'||s.pt.some(q=>q.at!=='plate')},
  // 切到别的站时：肉饼煎好在等、面包跳起来了，都算有事。
  alert:()=>{const s=S();return s.phase==='grill'&&s.pt.some(q=>q.at==='grill'&&q.p>=1&&!q.flip)},
  loops:()=>{const s=S();return s.phase==='grill'&&s.pt.some(q=>q.at==='grill'&&!q.flip)?['sizzle']:[]},
  art:(c,it,x,y,s)=>it.open?A.burgerIn(c,it.layers,x,y,s):A.pic(c,'burger_wrap',x,y,s*.84),
  icon2:(c,part,x,y,s)=>A.burgerIn(c,part.layers,x,y,s),
  step(){const s=S();if(s.phase==='grill'){s.pt.forEach(q=>{q.at='done'});s.phase='bread'}else if(s.phase==='bread'){s.phase='stack'}else if(s.phase==='stack'){const w=want();s.layers=(w?w.layers:['lettuce','patty','cheese']).map(id=>({id,t:1}));s.topT=1;s.phase='wrap';s.t=1}else if(s.phase==='wrap')wrap()}};
});
