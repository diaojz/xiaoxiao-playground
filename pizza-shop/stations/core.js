// 站点登记处 + 各站共用的画法。每个站是一个独立文件，调用 PizzaStations.define(id, kit=>站点对象)。
// 站点对象约定（index.html 的框架只认这些字段，加新站不用改框架）：
//   name 站名, icon 图标（assets 下的文件名）, kind 做出来的东西（menu.js 登记的种类）
//   steps [[图标,做什么]…]；cur() 现在第几步（-1 没活）
//   fresh() 一份全新的状态；框架放在 G.st[id]，做完一份自动换新的
//   busy() 手上有没有做到一半的活（有就不自动切走）
//   alert() 有没有东西等着孩子点（切换条会跳）
//   update(dt) / draw() / loops() 正在响的循环音名字
//   down(p) 按下，返回拖动对象或 null；move(p,d)、up(p,d,moved,cancel)、drawDrag(d)
//   act() 现在推荐的手势，提示小手和自动测试共用：{do:'tap'|'drag'|'rub'|'hold'|'paint',…}；没事可做返回 null
//   cardKey() 可选：订单大图除了订单本身还跟什么有关（大图有缓存，这里变了才重画）
//   art(c,item,x,y,s) 画成品；card(rect,part,item) 画订单大图；step() 测试用：直接做完这一步
globalThis.PizzaStations=(()=>{'use strict';
const defs=[];
const define=(id,make)=>defs.push([id,make]);
const build=kit=>Object.fromEntries(defs.map(([id,make])=>[id,{id,...make(kit)}]));

// ===== 图片：[宽高比(高/宽), 缺图时的矢量画法(c,w,h)]。画的时候原点在图片中心。 =====
const el=(c,x,y,rx,ry,f)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),0,0,7);c.fill()};
const box=(c,x,y,w,h,r,f)=>{r=Math.min(r,w/2,h/2);c.fillStyle=f;c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fill()};
const disc=(a,b)=>(c,w,h)=>{el(c,0,h*.12,w/2,h*.38,b);el(c,0,-h*.08,w/2,h*.38,a)};
const sticks=(a,b)=>(c,w,h)=>{for(let i=0;i<16;i++){const x=((i*37)%100/100-.5)*w*.7,y=((i*61)%100/100-.5)*h*.6;c.save();c.translate(x,y);c.rotate((i*1.3)%3-1.5);box(c,-w*.2,-h*.05,w*.4,h*.1,4,i%2?a:b);c.restore()}};
const metal=(c,w,h,f)=>{box(c,-w/2,-h/2,w,h*.92,w*.06,'#aab4be');box(c,-w*.44,-h*.44,w*.88,h*.5,w*.04,f);box(c,-w/2,h*.16,w,h*.14,4,'#d8343a')};
const drinkArt=(col)=>(c,w,h)=>{c.fillStyle=col;c.beginPath();c.moveTo(-w*.42,-h*.2);c.lineTo(w*.42,-h*.2);c.lineTo(w*.28,h*.5);c.lineTo(-w*.28,h*.5);c.closePath();c.fill();el(c,0,-h*.2,w*.5,h*.06,'#ffffffcc');c.fillStyle='#e8453c';c.fillRect(-w*.04,-h*.5,w*.08,h*.32)};
const ART={
  bun_bottom:[.552,disc('#f6c877','#d98a35')],
  bun_top:[.575,(c,w,h)=>{c.fillStyle='#e0943c';c.beginPath();c.ellipse(0,h*.3,w/2,h*.8,0,Math.PI,0);c.closePath();c.fill();el(c,0,h*.3,w/2,h*.18,'#d98a35');for(const[a,b]of[[-.25,-.05],[0,-.25],[.25,-.05],[-.1,.1],[.12,.1]])el(c,a*w,b*h,w*.03,h*.03,'#fff2cc')}],
  patty_raw:[.76,disc('#e0605c','#b8403e')],patty_cooked:[.76,disc('#8a4f2c','#5e3017')],
  lay_lettuce:[.42,disc('#8ad85a','#4fa52e')],lay_tomato:[.45,disc('#f06a50','#c93020')],lay_cheese:[.5,disc('#ffd45a','#f0a91e')],lay_pickle:[.45,disc('#a5cc58','#6f9a2c')],lay_onion:[.45,disc('#f4e6fa','#b887cc')],lay_sauce:[.4,disc('#e8453c','#b8231c')],
  burger_wrap:[1.17,(c,w,h)=>{el(c,0,-h*.18,w*.4,h*.28,'#e0943c');c.fillStyle='#ffd35c';c.beginPath();c.moveTo(-w/2,-h*.1);c.lineTo(0,h*.12);c.lineTo(w/2,-h*.1);c.lineTo(w*.38,h/2);c.lineTo(-w*.38,h/2);c.closePath();c.fill()}],
  griddle:[.64,(c,w,h)=>metal(c,w,h,'#4a4744')],
  toaster:[.92,(c,w,h)=>{box(c,-w/2,-h/2,w,h*.95,w*.12,'#e0322e');box(c,-w*.46,-h*.14,w*.92,h*.52,w*.06,'#ffe9c4');for(const k of[-.42,-.28])box(c,-w*.3,h*k,w*.6,h*.09,6,'#5a2f16')}],
  plate:[.613,(c,w,h)=>{el(c,0,0,w/2,h/2,'#e0322e');el(c,0,0,w*.47,h*.46,'#fff');el(c,0,0,w*.36,h*.34,'#f1ece6')}],
  board:[.6,(c,w,h)=>{box(c,-w/2,-h/2,w,h,w*.06,'#dca56a');box(c,-w*.47,-h*.46,w*.94,h*.84,w*.05,'#f3cf9a')}],
  knife:[3.77,(c,w,h)=>{box(c,-w/2,-h/2,w,h*.45,w*.3,'#e0322e');box(c,-w*.4,-h*.05,w*.8,h*.55,w*.35,'#dfe5ea')}],
  peeler:[2.2,(c,w,h)=>{box(c,-w*.2,-h*.1,w*.4,h*.6,w*.2,'#e0322e');box(c,-w/2,-h/2,w,h*.3,w*.1,'#cfd8e0')}],
  potato_skin:[.7,(c,w,h)=>{el(c,0,0,w/2,h/2,'#b98247');for(const[a,b]of[[-.2,-.1],[.15,.1],[.25,-.15],[-.05,.2]])el(c,a*w,b*h,w*.015,w*.015,'#7f5428')}],
  potato_peeled:[.7,(c,w,h)=>{el(c,0,0,w/2,h/2,'#ecc967');el(c,-w*.05,-h*.06,w*.4,h*.36,'#ffeeb0')}],
  fries_raw:[.824,sticks('#f2e9b8','#e3d692')],fries_heap:[.723,sticks('#ffcf4a','#f0aa22')],
  fryer:[.907,(c,w,h)=>metal(c,w,h,'#eab12a')],
  warmer:[.6,(c,w,h)=>metal(c,w,h,'#6d747c')],
  basket_back:[1.06,(c,w,h)=>{box(c,-w*.08,-h/2,w*.16,h*.33,w*.05,'#e0322e');c.strokeStyle='#8f9aa6';c.lineWidth=Math.max(2,w*.02);for(let k=0;k<=8;k++){c.beginPath();c.moveTo(-w*.45+w*.9*k/8,-h*.12);c.lineTo(-w*.38+w*.76*k/8,h*.5);c.stroke()}for(let k=0;k<=4;k++){c.beginPath();c.moveTo(-w*.45+w*.017*k,-h*.12+h*.155*k);c.lineTo(w*.45-w*.017*k,-h*.12+h*.155*k);c.stroke()}}],
  fry_box:[1.014,(c,w,h)=>{c.fillStyle='#b81f1c';c.beginPath();c.ellipse(0,-h*.18,w*.42,h*.32,0,Math.PI,0);c.fill();c.fillStyle='#e0322e';c.beginPath();c.moveTo(-w/2,-h*.2);c.quadraticCurveTo(0,h*.1,w/2,-h*.2);c.lineTo(w*.36,h/2);c.lineTo(-w*.36,h/2);c.closePath();c.fill();el(c,0,h*.18,w*.14,w*.14,'#fff')}],
  scoop:[1,(c,w,h)=>{box(c,-w*.08,-h/2,w*.16,h*.5,6,'#e0322e');box(c,-w*.35,0,w*.7,h*.45,10,'#cfd8e0')}],
  shaker_salt:[1.37,(c,w,h)=>{box(c,-w/2,-h*.25,w,h*.75,w*.25,'#fff');box(c,-w*.4,-h/2,w*.8,h*.28,8,'#b9c2cb')}],
  drink_machine:[1.433,(c,w,h)=>{box(c,-w/2,-h/2,w,h,w*.1,'#e0322e');box(c,-w*.4,h*.05,w*.8,h*.35,w*.05,'#c9c9cc');el(c,-w*.206,-h*.169,w*.17,w*.17,'#7a2a16');el(c,w*.2,-h*.169,w*.17,w*.17,'#ff9010')}],
  cup_empty:[1.142,(c,w,h)=>{c.fillStyle='#cfe4ff66';c.beginPath();c.moveTo(-w*.44,-h*.36);c.lineTo(w*.44,-h*.36);c.lineTo(w*.28,h*.48);c.lineTo(-w*.28,h*.48);c.closePath();c.fill();c.strokeStyle='#a9c4ee';c.lineWidth=Math.max(2,w*.03);c.stroke();c.beginPath();c.ellipse(0,-h*.36,w*.48,h*.12,0,0,7);c.stroke()}],
  lid:[1.088,(c,w,h)=>{c.fillStyle='#e6eefccc';c.beginPath();c.ellipse(0,h*.34,w*.4,h*.4,0,Math.PI,0);c.fill();el(c,0,h*.38,w/2,h*.1,'#d5e2f5');c.fillStyle='#e8453c';c.fillRect(-w*.05,-h/2,w*.1,h*.7)}],
  ice:[1.043,(c,w,h)=>{box(c,-w*.45,-h*.45,w*.9,h*.9,w*.16,'#a9dbfaee');box(c,-w*.34,-h*.34,w*.3,h*.22,w*.06,'#ffffffaa')}],
  ice_bucket:[1,(c,w,h)=>{box(c,-w*.42,-h*.2,w*.84,h*.68,w*.12,'#b9c6d2');for(let i=0;i<5;i++)box(c,-w*.38+i*w*.15,-h*.42,w*.17,w*.2,5,'#c4e8ff')}],
  cola:[1.692,drinkArt('#5a2412')],juice:[1.694,drinkArt('#ff9d1e')],
  coin:[1.042,(c,w,h)=>{el(c,0,0,w/2,h/2,'#e59a14');el(c,0,0,w*.4,h*.4,'#ffd34a')}],
  fries:[1.2,(c,w,h)=>{c.save();c.translate(0,-h*.18);sticks('#ffcf4a','#f0aa22')(c,w*.9,h*.6);c.restore();c.save();c.translate(0,h*.12);ART.fry_box[1](c,w*.9,h*.7);c.restore()}],
  // ===== A2 新增素材（鸡块、冰淇淋、热狗、奶昔、托盘） =====
  nug_star_raw:[.91,disc('#f5c0aa','#d99880')],nug_star_batter:[.91,disc('#fff2c8','#e5cf92')],nug_star_crumb:[.91,disc('#f0be6a','#c88e3a')],nug_star_fried:[.91,disc('#e89a2c','#b86d14')],
  nug_dino_raw:[.76,disc('#f5c0aa','#d99880')],nug_dino_batter:[.76,disc('#fff2c8','#e5cf92')],nug_dino_crumb:[.76,disc('#f0be6a','#c88e3a')],nug_dino_fried:[.76,disc('#e89a2c','#b86d14')],
  nug_heart_raw:[.81,disc('#f5c0aa','#d99880')],nug_heart_batter:[.81,disc('#fff2c8','#e5cf92')],nug_heart_crumb:[.81,disc('#f0be6a','#c88e3a')],nug_heart_fried:[.81,disc('#e89a2c','#b86d14')],
  batter_bowl:[.86,(c,w,h)=>{el(c,0,h*.12,w*.48,h*.36,'#5aa0d6');el(c,0,-h*.06,w*.44,h*.28,'#fff3c8')}],
  crumb_tray:[.54,(c,w,h)=>{box(c,-w/2,-h/2,w,h,w*.08,'#cfd8e0');box(c,-w*.44,-h*.4,w*.88,h*.8,w*.05,'#f3c96b')}],
  nugget_box:[.98,(c,w,h)=>{box(c,-w*.45,-h*.2,w*.9,h*.7,w*.08,'#e0322e');box(c,-w*.4,-h*.46,w*.8,h*.3,w*.06,'#c22522')}],
  nugget_box_full:[.98,(c,w,h)=>{box(c,-w*.45,-h*.1,w*.9,h*.6,w*.08,'#e0322e');el(c,0,-h*.18,w*.38,h*.24,'#e89a2c')}],
  dip_tomato:[.85,disc('#e0322e','#fff')],dip_honey:[.85,disc('#f0b830','#fff')],dip_chili:[.85,disc('#e04a2a','#fff')],
  ice_machine:[1.44,(c,w,h)=>{box(c,-w/2,-h/2,w,h,w*.1,'#ff8ab2');box(c,-w*.4,h*.05,w*.8,h*.36,w*.06,'#ffe9f0')}],
  cone_empty:[1.79,(c,w,h)=>{c.fillStyle='#e5a045';c.beginPath();c.moveTo(-w*.46,-h*.46);c.lineTo(w*.46,-h*.46);c.lineTo(0,h*.48);c.closePath();c.fill()}],
  swirl_vanilla:[1.07,disc('#fff6db','#eed9a8')],swirl_strawberry:[1.07,disc('#ffa8c8','#e5729c')],swirl_choco:[1.07,disc('#7a482e','#522b18')],
  top_choco:[1.07,disc('#5a2d18','#3a1a0c')],top_sprinkles:[1.04,(c,w,h)=>{for(let i=0;i<10;i++)el(c,((i*37)%100/100-.5)*w*.7,((i*61)%100/100-.5)*h*.7,w*.08,h*.04,['#ff5a7a','#ffd54a','#57c15a','#5aa0f0'][i%4])}],
  top_cherry:[1.42,(c,w,h)=>el(c,0,h*.1,w*.45,h*.36,'#d82238')],
  icecream_done:[2.25,(c,w,h)=>{c.fillStyle='#e5a045';c.beginPath();c.moveTo(-w*.4,0);c.lineTo(w*.4,0);c.lineTo(0,h*.48);c.closePath();c.fill();el(c,0,-h*.16,w*.42,h*.24,'#fff4d2')}],
  hotdog_bun:[.45,(c,w,h)=>{box(c,-w/2,-h/2,w,h,h*.48,'#e59a42');box(c,-w*.44,-h*.12,w*.88,h*.24,h*.12,'#c87228')}],
  sausage_raw:[.27,(c,w,h)=>box(c,-w/2,-h/2,w,h,h*.48,'#e87a7a')],
  sausage_cooked:[.27,(c,w,h)=>box(c,-w/2,-h/2,w,h,h*.48,'#b84828')],
  wave_ketchup:[.14,(c,w,h)=>box(c,-w/2,-h*.3,w,h*.6,h*.3,'#d8322a')],
  wave_mustard:[.14,(c,w,h)=>box(c,-w/2,-h*.3,w,h*.6,h*.3,'#eab818')],
  hotdog_done:[.45,(c,w,h)=>{box(c,-w/2,-h/2,w,h,h*.48,'#e59a42');box(c,-w*.46,-h*.22,w*.92,h*.36,h*.18,'#b84828')}],
  blender:[1.7,(c,w,h)=>{box(c,-w*.36,-h*.46,w*.72,h*.56,w*.1,'#dfe8f4cc');box(c,-w*.42,h*.12,w*.84,h*.36,w*.12,'#ff7a59')}],
  shake_cup:[1.76,drinkArt('#fff4e6')],shake_strawberry:[1.93,drinkArt('#ff8ab2')],shake_banana:[1.93,drinkArt('#ffe27a')],shake_choco:[1.93,drinkArt('#8b5538')],
  ing_banana:[1.08,(c,w,h)=>el(c,0,0,w*.42,h*.36,'#ffd84a')],ing_choco:[1.12,(c,w,h)=>box(c,-w*.4,-h*.4,w*.8,h*.8,w*.1,'#6a3820')],
  milk:[1.84,(c,w,h)=>{box(c,-w*.42,-h*.32,w*.84,h*.78,w*.08,'#fff');box(c,-w*.42,-h*.05,w*.84,h*.28,4,'#6cb4ee')}],
  tray_red:[.467,(c,w,h)=>{box(c,-w/2,-h/2,w,h,w*.08,'#d8322a');box(c,-w*.44,-h*.38,w*.88,h*.76,w*.05,'#e8453c')}],
  tray_combo:[.522,(c,w,h)=>{box(c,-w/2,-h/2,w,h,w*.08,'#d8322a');el(c,-w*.2,0,w*.18,h*.3,'#e0943c');el(c,w*.2,0,w*.14,h*.32,'#ffcf4a')}],
  kids_box:[1.19,(c,w,h)=>{box(c,-w*.44,-h*.2,w*.88,h*.68,w*.08,'#ff5a4a');box(c,-w*.3,-h*.46,w*.6,h*.3,w*.1,'#ffd54a')}]
};
const PRELOAD=Object.keys(ART);

// 画法工具：img(name) 由 index.html 提供，拿不到图就用矢量。
function makeArt(img){
  // 炸过头的深色版：把图染深一点，缓存起来。
  const tints={};
  function tinted(name,im){if(tints[name])return tints[name];const k=document.createElement('canvas');k.width=im.naturalWidth;k.height=im.naturalHeight;const x=k.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='#8a42104a';x.fillRect(0,0,k.width,k.height);return tints[name]=k}
  // 画一张图：中心在 (x,y)，宽 w；o={rot 旋转, r 强行指定高宽比(压扁), sx/sy 缩放, a 透明度}。
  function pic(c,name,x,y,w,o={}){const im0=img(name),im=im0&&o.tint?tinted(name,im0,o.tint):im0,def=ART[name],ratio=o.r||(im0?im0.naturalHeight/im0.naturalWidth:def[0]),h=w*ratio;
    c.save();c.translate(x,y);if(o.rot)c.rotate(o.rot);if(o.sx!=null||o.sy!=null)c.scale(o.sx==null?1:o.sx,o.sy==null?1:o.sy);if(o.a!=null)c.globalAlpha*=o.a;
    if(im)c.drawImage(im,-w/2,-h/2,w,h);else def[1](c,w,h);c.restore();return h}
  const ratio=name=>{const im=img(name);return im?im.naturalHeight/im.naturalWidth:ART[name][0]};
  // 只画图片的一段（按高度比例 a~b），用来把锅沿、篮子前壁盖回食物上面。
  function slice(c,name,x,y,w,a,b,o={}){const h=w*(o.r||ratio(name));c.save();c.beginPath();c.rect(x-w,y-h/2+h*a,w*2,h*(b-a));c.clip();pic(c,name,x,y,w,o);c.restore()}
  const shadow=(c,x,y,w,h,a=.2)=>{c.save();c.globalAlpha*=a;el(c,x,y,w/2,h/2,'#5a2a10');c.restore()};

  // 发光的小灯：用渐变画光晕（比 shadowBlur 便宜很多）。
  const glow=(c,x,y,r,col)=>{const g=c.createRadialGradient(x,y,r*.5,x,y,r);g.addColorStop(0,col+'cc');g.addColorStop(1,col+'00');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()};

  // ===== 汉堡：从下往上叠。layers 是夹层 id；o.lift(i) 每层额外抬高多少（落下动画），o.sq 整体压扁，o.top 盖不盖面包。返回塔顶高度。 =====
  const LAY={patty:['patty_cooked',.98,.52],cheese:['lay_cheese',1.02,.5],lettuce:['lay_lettuce',1.12,.42],tomato:['lay_tomato',.98,.44],pickle:['lay_pickle',.94,.42],onion:['lay_onion',.96,.42],ketchup:['lay_sauce',.9,.4]};
  const F=globalThis.PizzaMenu.FILLS;
  const towerH=(ids,top)=>.27+ids.reduce((s,id)=>s+F[id].h,0)+(top?.42:.12);
  function tower(c,ids,x,base,w,o={}){const sq=o.sq||0,ky=1-sq,kx=1+sq*.5,lift=o.lift||(()=>0);
    pic(c,'bun_bottom',x,base-w*.26*ky,w,{r:.52,sx:kx,sy:ky});let h=.2;
    ids.forEach((id,i)=>{const[n,wk,r]=LAY[id],t=F[id].h;pic(c,n,x,base-(h+.13+t*.5)*w*ky-lift(i),w*wk,{r,sx:kx,sy:ky});h+=t});
    if(o.top!=null&&o.top!==false)pic(c,'bun_top',x,base-(h+.27)*w*ky-(o.top===true?0:o.top),w*1.02,{sx:kx,sy:ky});
    return h}
  // 把整个汉堡塞进以 (x,y) 为中心、边长 s 的方框。
  function burgerIn(c,ids,x,y,s){const H=towerH(ids,true)+.02,w=Math.min(s*.92,s*.98/H);tower(c,ids,x,y+H*w/2,w,{top:true})}

  // ===== 薯条盒：盒子后壁 → 薯条 → 盒子前壁。fill 0~1 装了多少；p 炸的颜色。 =====
  function friesBox(c,x,y,s,o={}){const w=s*.72,h=w*ratio('fry_box'),fill=o.fill==null?1:o.fill,n=o.fried==='raw'?'fries_raw':'fries_heap',cy=y+s*.12;
    pic(c,'fry_box',x,cy,w);
    if(fill>0){c.save();c.beginPath();c.moveTo(x-w*1.2,cy-h*1.6);c.lineTo(x+w*1.2,cy-h*1.6);c.lineTo(x+w*.47,cy-h*.14);c.quadraticCurveTo(x,cy+h*.12,x-w*.47,cy-h*.14);c.closePath();c.clip();
      for(const[dx,dy,r]of[[-.17,-.02,1.35],[.17,-.02,1.8],[0,-.12,1.57],[-.08,.1,1.2],[.1,.1,1.9]])pic(c,n,x+dx*w,cy-h*(.2+dy+(fill-1)*.42)+0,w*.62,{rot:r,tint:o.fried==='brown'?'brown':null});
      c.restore();
      // 前壁：沿盒口的弧线把盒子下半截盖回来。
      c.save();c.beginPath();c.moveTo(x-w*.6,cy-h*.2);c.lineTo(x-w*.47,cy-h*.14);c.quadraticCurveTo(x,cy+h*.12,x+w*.47,cy-h*.14);c.lineTo(x+w*.6,cy-h*.2);c.lineTo(x+w*.6,cy+h*.6);c.lineTo(x-w*.6,cy+h*.6);c.closePath();c.clip();pic(c,'fry_box',x,cy,w);c.restore()}
    if(o.salt&&fill>0){c.fillStyle='#fff';for(let i=0;i<14;i++)c.fillRect(x+((i*37)%100/100-.5)*w*.7,cy-h*(.2+((i*53)%100)/100*.45),Math.max(1.5,s*.012),Math.max(1.5,s*.012))}
    if(o.dip)dipCup(c,o.dip,x+s*.3,y+s*.34,s*.34)}
  const DIPC={ketchup:['#d8322a','#ff7a62'],cheese:['#f2b318','#ffe58a']};
  // 小酱碟。
  function dipCup(c,id,x,y,w){const[a,b]=DIPC[id];c.fillStyle='#fff';c.beginPath();c.moveTo(x-w/2,y-w*.12);c.lineTo(x+w/2,y-w*.12);c.lineTo(x+w*.36,y+w*.32);c.lineTo(x-w*.36,y+w*.32);c.closePath();c.fill();c.strokeStyle='#e4d3c4';c.lineWidth=Math.max(1.5,w*.04);c.stroke();el(c,x,y-w*.12,w/2,w*.17,'#fff');el(c,x,y-w*.12,w*.42,w*.12,a);el(c,x-w*.1,y-w*.15,w*.16,w*.035,b)}

  // ===== 杯子：后壁 → 饮料 → 冰 → 泡沫 → 杯身高光。x 是中线，base 是杯底，w 是杯口宽。 =====
  const cupH=w=>w*ratio('cup_empty');
  function cup(c,x,base,w,o={}){const h=cupH(w),top=base-h,Y=k=>top+h*k,half=k=>w*(.44-(k-.22)*.235);// k：杯口 .22 → 杯底 .9
    const lv=o.level||0,surf=.9-lv*.62,F2=globalThis.PizzaMenu.FLAVORS;
    pic(c,'cup_empty',x,base-h/2,w,{a:.55});
    if(lv>0){const mix=Object.entries(o.mix||{}),sum=mix.reduce((s,[,v])=>s+v,0)||1,lerp=k=>{const v=[0,0,0];for(const[id,n]of mix){const q=F2[id][k];for(let i=0;i<3;i++)v[i]+=parseInt(q.slice(1+i*2,3+i*2),16)*n/sum}return`rgb(${v.map(Math.round)})`};
      const col=lerp('color'),hi=lerp('hi');
      c.save();c.beginPath();c.moveTo(x-half(surf),Y(surf));c.lineTo(x-half(.9),Y(.9));c.ellipse(x,Y(.9),half(.9),h*.06,0,Math.PI,0,true);c.lineTo(x+half(surf),Y(surf));c.closePath();
      const g=c.createLinearGradient(x-w/2,0,x+w/2,0);g.addColorStop(0,col);g.addColorStop(.3,hi);g.addColorStop(.6,col);g.addColorStop(1,col);c.globalAlpha*=.93;c.fillStyle=g;c.fill();c.clip();
      const t=o.t||0;c.fillStyle='#ffffff';for(let i=0;i<16;i++){const q=(t*(.35+i%4*.12)+i*.173)%1,k=.9-q*(.9-surf);c.globalAlpha=.5*(1-q*.5);c.beginPath();c.arc(x+(((i*41)%100)/100-.5)*half(k)*1.7+Math.sin(t*3+i)*2,Y(k),w*(.008+(i%3)*.005),0,7);c.fill()}
      c.restore()}
    // 冰块：没饮料时堆在杯底，有饮料就浮在上面。
    const n=o.ice||0;for(let i=0;i<n;i++){const kb=.78-(i===2?.15:0),k=Math.min(kb,surf+.06+(i===2?.03:.02)+Math.sin((o.t||0)*2+i)*.006),q=(o.iceT&&o.iceT[i]!=null)?o.iceT[i]:1,dy=q<1?(1-q*q)*-h*.9:0;
      pic(c,'ice',x+[-.13,.14,.01][i%3]*w,Y(k)+dy,w*.25,{rot:[-.2,.25,.05][i%3]+Math.sin((o.t||0)*1.5+i)*.04,a:.92})}
    if(lv>0){const f=F2[o.flavor||'cola'].foam;c.save();c.globalAlpha*=.96;const fh=h*(.02+.05*(o.foam||0));for(let i=0;i<9;i++)el(c,x+(i/8-.5)*2*half(surf)*.86,Y(surf)-fh*.3+Math.sin(i*2.3)*fh*.3,half(surf)*.17,fh+h*.012,f);el(c,x,Y(surf),half(surf),h*.03+fh*.4,f);c.restore()}
    pic(c,'cup_empty',x,base-h/2,w,{a:.75});return h}

  // ===== 鸡块盒：后壁 → 4 块对应形状的金黄鸡块 → 前壁；旁边可选蘸料。 =====
  function nuggetBox(c,x,y,s,o={}){const w=s*.78,h=w*ratio('nugget_box'),sh=o.shape||'star',n='nug_'+sh+'_fried',cy=y+s*.08;
    pic(c,'nugget_box',x,cy,w);
    const pts=[[-.22,-.18,-.3],[.2,-.18,.28],[-.08,-.3,-.1],[.1,-.08,.15]];
    for(const[dx,dy,rot]of pts)pic(c,n,x+dx*w,cy+dy*h,w*.38,{rot,tint:o.fried==='brown'?'brown':null});
    slice(c,'nugget_box',x,cy,w,.44,1);
    if(o.dip)pic(c,'dip_'+o.dip,x+s*.32,y+s*.3,s*.38)}

  // ===== 热狗：面包后半 → 香肠 → 沿切口弧线盖回前半边面包 → 番茄酱 / 黄芥末波浪（按 stack.py 比例）。 =====
  function hotdogArt(c,x,y,w,o={}){const h=w*ratio('hotdog_bun');
    pic(c,'hotdog_bun',x,y,w);
    if(o.sausage!==false)pic(c,o.raw?'sausage_raw':'sausage_cooked',x,y-w*.03,w*.94);
    // 前半边面包沿切口弧线盖回来，让香肠像真的夹在面包里。
    c.save();c.beginPath();c.moveTo(x-w*.55,y+h*.6);
    for(let i=0;i<=16;i++){const u=i/16,px=x-w/2+w*u,py=y-h/2+h*(.44+.078*(1-(2*u-1)**2));c.lineTo(px,py)}
    c.lineTo(x+w*.55,y+h*.6);c.closePath();c.clip();pic(c,'hotdog_bun',x,y,w);c.restore();
    const ss=o.sauces||[];
    const wave=(name,dy,p)=>{if(p<=0)return;c.save();c.beginPath();c.rect(x-w*.45,y-h,w*.9*Math.min(1,p),h*2);c.clip();pic(c,name,x,y-w*dy,w*.82);c.restore()};
    if(ss.includes('ketchup')||o.kP>0)wave('wave_ketchup',.055,o.kP==null?1:o.kP);
    if(ss.includes('mustard')||o.mP>0)wave('wave_mustard',.012,o.mP==null?1:o.mP);
  }

  // ===== 冰淇淋：脆筒 + 旋涡（支持 fill 0..1 挤出进度）+ 巧克力酱/糖粒/樱桃（按 stack.py 比例）。 =====
  function icecreamArt(c,x,y,s,o={}){
    // 整个冰淇淋高约 cw * 3.1，按 s 适配。
    const cw=s*.32,ch=cw*ratio('cone_empty'),top=y+s*.48-ch,base=top+ch*.225,sw=cw*1.12,fl=o.flavor||'vanilla',sh=sw*ratio('swirl_'+fl),fill=o.fill==null?1:o.fill;
    pic(c,'cone_empty',x,top+ch/2,cw);
    if(fill>0){c.save();const vis=sh*Math.min(1,fill);c.beginPath();c.rect(x-sw,base-vis-4,sw*2,vis+8);c.clip();pic(c,'swirl_'+fl,x,base-sh/2+(1-Math.min(1,fill))*sh*.12,sw);c.restore()}
    const tops=o.tops||[];
    if(fill>=.95){
      if(tops.includes('choco'))pic(c,'top_choco',x,base-sh/2,sw);
      if(tops.includes('sprinkles'))pic(c,'top_sprinkles',x,base-sh*.5,sw*.72);
      if(tops.includes('cherry'))pic(c,'top_cherry',x+sw*.04,base-sh*1.02,sw*.27);
    }
  }
  return{pic,slice,ratio,shadow,glow,tower,towerH,burgerIn,friesBox,dipCup,cup,cupH,nuggetBox,hotdogArt,icecreamArt,el,box};
}
return{define,build,PRELOAD,makeArt,ids:()=>defs.map(d=>d[0])};
})();
