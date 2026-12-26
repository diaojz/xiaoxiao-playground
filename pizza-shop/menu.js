// 菜单规则（纯逻辑，不碰 DOM，测试直接加载）：每种能点的东西在这里登记一次，
// 订单怎么出、上菜怎么对、给多少钱都从登记表里查，加新品不用改别处的判断。
// 登记项 kind：{name 中文名, unit 量词, role:'main'主食|'side'配餐, gen(rng,save,env) 出一份要求（出不了返回 null）,
//   match(want,item)=>{ok 肯不肯收,score 0~3 越像越高,perfect}, pay(want,item,hearts)=>{coins,base,tip,stars}, cards(item)=>用到的图鉴卡}
globalThis.PizzaMenu=(()=>{'use strict';
const KINDS={};
const addKind=(id,def)=>{KINDS[id]={id,unit:'份',...def};return KINDS[id]};
const kindIds=()=>Object.keys(KINDS);
const pick=(rng,list)=>list[Math.floor(rng()*list.length)%list.length];
const shuffle=(rng,list)=>{const a=[...list];for(let i=a.length-1;i>0;i--){const k=Math.floor(rng()*(i+1))%(i+1);[a[i],a[k]]=[a[k],a[i]]}return a};

// ===== 订单：一位客人一张小票 parts=[{kind,…要求,got:false}]，两样以上就是套餐 =====
// 一张小票点几样：第 1、2 天只点 1 样，第 3~5 天偶尔 2 样，第 6 天起会有三样的大套餐。
function partsFor(rng,day){const r=rng();return day<=2?1:day<=5?(r<.55?1:2):r<.35?1:r<.7?2:3}
// 单点轮流来：把所有种类洗牌放进袋子，抽完再装，保证一天里每个站都用得上；还没卖过的新品排前面。
const soldOf=(save,kind)=>(save.soldBy&&save.soldBy[kind])||0;
function makeBag(rng,save){const a=shuffle(rng,kindIds());return[...a.filter(k=>!soldOf(save,k)),...a.filter(k=>soldOf(save,k))]}
function genTicket(rng,save,env={}){
  const n=partsFor(rng,save.day),bag=env.bag||[];if(!bag.length)bag.push(...makeBag(rng,save));
  let kinds;
  if(n===1)kinds=[bag.shift()];
  else{const by=role=>shuffle(rng,kindIds().filter(k=>KINDS[k].role===role));kinds=[by('main')[0],...by('side').slice(0,n-1)]}
  const parts=[];
  for(const k of kinds){let id=k,want=KINDS[id].gen(rng,save,env);
    // 出不了（比如披萨配料全断货）就换成别的，不让客人空着手。
    if(!want){id=kindIds().find(x=>!kinds.includes(x)&&!parts.some(p=>p.kind===x)&&x!==k)||'burger';want=KINDS[id].gen(rng,save,env)}
    if(want)parts.push({...want,kind:id,got:false})}
  return{parts};
}
const partsLeft=order=>order.parts.filter(p=>!p.got);
const orderDone=order=>order.parts.every(p=>p.got);
// 这份东西最适合小票里的哪一样：{part,score}；都不收返回 null。
function bestPart(order,item){let best=null;for(const p of partsLeft(order)){if(p.kind!==item.kind)continue;const m=KINDS[p.kind].match(p,item);if(m.ok&&(!best||m.score>best.score))best={part:p,score:m.score,perfect:m.perfect}}return best}

// ===== 汉堡：从下往上叠的夹层（面包不算在内）。h 是叠一层升高多少（以汉堡宽为 1）。 =====
const FILLS={
  patty:{name:'牛肉饼',en:'patty',h:.15,color:'#8a4a26'},
  cheese:{name:'芝士',en:'cheese',h:.05,color:'#ffc23c'},
  lettuce:{name:'生菜',en:'lettuce',h:.075,color:'#6cc53e'},
  tomato:{name:'番茄',en:'tomato',h:.07,color:'#ea4a38'},
  pickle:{name:'酸黄瓜',en:'pickle',h:.06,color:'#7fae35'},
  onion:{name:'洋葱',en:'onion',h:.06,color:'#c79ad6'},
  ketchup:{name:'番茄酱',en:'ketchup',h:.035,color:'#d8322a'}
};
const FILL_IDS=Object.keys(FILLS),MAX_LAYERS=12;
// 订单：一定有肉饼；第 1、2 天只再加 1 样，之后慢慢变高，第 6 天起可能是双层肉饼。
function genBurger(rng,save){const d=save.day,extra=d<=2?1:d<=5?1+Math.floor(rng()*2):2+Math.floor(rng()*3);
  const layers=shuffle(rng,FILL_IDS.filter(id=>id!=='patty')).slice(0,extra);
  layers.splice(d<=2||rng()<.6?0:1,0,'patty');if(d>=6&&rng()<.35)layers.push('patty');return{layers}}
const tally=list=>list.reduce((m,id)=>(m[id]=(m[id]||0)+1,m),{});
// 只要是汉堡客人都肯收；夹的料齐了多 1 星，顺序也一模一样再多 1 星。
function matchBurger(want,item){const a=want.layers||[],b=item.layers||[],c=tally(b),need=tally(a);
  const all=Object.keys(need).every(id=>(c[id]||0)>=need[id]),same=a.length===b.length&&a.every((id,i)=>id===b[i]);
  return{ok:true,all,same,perfect:same,score:1+(all?1:0)+(same?1:0)}}
function payBurger(want,item){const m=matchBurger(want,item),c=tally(item.layers||[]),need=tally(want.layers||[]);
  const base=5+Object.keys(need).reduce((s,id)=>s+Math.min(need[id],c[id]||0),0),tip=(m.all?1:0)+(m.same?1:0);return{coins:base+tip,base,tip,stars:m.score}}
// 叠料时下一层该放什么：已经叠的和订单一样时给出下一样；叠完给 'top'；叠得不一样就看还缺什么。
function nextFill(want,layers){const a=want.layers;if(layers.length<a.length&&layers.every((id,i)=>id===a[i]))return a[layers.length];
  const c=tally(layers);for(const id of a){if(c[id]>0)c[id]--;else return id}return'top'}

// ===== 饮料：口味 + 杯子大小。接错口味也肯喝，只是少一颗星。 =====
const FLAVORS={cola:{name:'可乐',en:'cola',color:'#5a2412',hi:'#a4512a',foam:'#f3dcbc'},juice:{name:'橙汁',en:'orange juice',color:'#ff9d1e',hi:'#ffd05a',foam:'#fff0c4'}};
const FLAVOR_IDS=Object.keys(FLAVORS),SIZES={s:{name:'小杯'},l:{name:'大杯'}},ICE_NEED=3;
const genDrink=(rng,save)=>({flavor:pick(rng,FLAVOR_IDS),size:save.day>=3?pick(rng,['s','l']):null});
function matchDrink(want,item){const f=want.flavor===item.flavor,z=!want.size||want.size===item.size;return{ok:true,flavorOk:f,sizeOk:z,perfect:f&&z,score:1+(f?1:0)+(f&&z?1:0)}}
function payDrink(want,item){const m=matchDrink(want,item),tip=(m.flavorOk?1:0)+(m.sizeOk?1:0),base=item.size==='l'?4:3;return{coins:base+tip,base,tip,stars:m.score}}
// 接饮料：按住时每秒接多少（杯子装满是 1）；满了自动停。两种混着接，算接得多的那种。
const POUR_RATE=.42;
function pour(cup,flavor,dt){const add=Math.min(1-cup.level,POUR_RATE*dt/(cup.size==='l'?1.15:1));cup.level=Math.min(1,cup.level+add);cup.mix[flavor]=(cup.mix[flavor]||0)+add;if(cup.level>.9999)cup.level=1;return cup.level>=1}
const mainFlavor=mix=>FLAVOR_IDS.reduce((a,b)=>(mix[b]||0)>(mix[a]||0)?b:a);

// ===== 鸡块：形状（星星/恐龙/爱心）+ 蘸酱（番茄酱/蜂蜜芥末/甜辣酱）。 =====
const NUG_SHAPES={star:{name:'星星',en:'star'},dino:{name:'恐龙',en:'dino'},heart:{name:'爱心',en:'heart'}};
const NUG_SHAPE_IDS=Object.keys(NUG_SHAPES),NUG_COUNT=4;
const NUG_DIPS={tomato:{name:'番茄酱',en:'ketchup',card:'ketchup',color:'#d8322a'},honey:{name:'蜂蜜芥末',en:'honey mustard',card:'honey',color:'#f0b830'},chili:{name:'甜辣酱',en:'sweet chili',card:'chili',color:'#e04a2a'}};
const NUG_DIP_IDS=Object.keys(NUG_DIPS);
const genNugget=(rng,save)=>({shape:pick(rng,NUG_SHAPE_IDS),dip:save.day>=2?pick(rng,NUG_DIP_IDS):null});
function matchNugget(want,item){const s=want.shape===item.shape,d=!want.dip||want.dip===item.dip;return{ok:true,shapeOk:s,dipOk:d,perfect:s&&d,score:1+(s?1:0)+(d?1:0)}}
function payNugget(want,item){const m=matchNugget(want,item),g=item.fried==='golden'?1:0,tip=(m.shapeOk?1:0)+(want.dip&&m.dipOk?1:0)+g;return{coins:5+tip,base:5,tip,stars:Math.min(3,1+(m.shapeOk?1:0)+(g||m.dipOk?1:0))}}

// ===== 热狗：烤香肠夹面包 + 番茄酱/黄芥末波浪。 =====
const HD_SAUCES={ketchup:{name:'番茄酱',en:'ketchup',color:'#d8322a'},mustard:{name:'黄芥末',en:'mustard',color:'#eab818'}};
const HD_SAUCE_IDS=Object.keys(HD_SAUCES);
const genHotdog=(rng,save)=>({sauces:save.day>=3&&rng()<.5?[...HD_SAUCE_IDS]:[pick(rng,HD_SAUCE_IDS)]});
function matchHotdog(want,item){const need=want.sauces||[],have=item.sauces||[],all=need.every(id=>have.includes(id)),exact=all&&have.length===need.length;return{ok:true,all,exact,perfect:exact,score:1+(all?1:0)+(exact?1:0)}}
function payHotdog(want,item){const m=matchHotdog(want,item),base=5+(want.sauces?want.sauces.length:0),tip=(m.all?1:0)+(m.exact?1:0);return{coins:base+tip,base,tip,stars:m.score}}

// ===== 冰淇淋：三种口味旋涡 + 三种小配料。 =====
const ICE_FLAVORS={vanilla:{name:'香草',en:'vanilla',color:'#fff2cc',hi:'#fffdf4',card:'vanilla'},strawberry:{name:'草莓',en:'strawberry',color:'#ff9ec0',hi:'#ffd2e4',card:'strawberry'},choco:{name:'巧克力',en:'chocolate',color:'#7a482e',hi:'#a96e4c',card:'choco'}};
const ICE_FLAVOR_IDS=Object.keys(ICE_FLAVORS);
const ICE_TOPS={choco:{name:'巧克力酱',en:'chocolate',color:'#5a2d18',card:'choco'},sprinkles:{name:'彩色糖粒',en:'sprinkles',color:'#ff7a9a',card:'icecream'},cherry:{name:'红樱桃',en:'cherry',color:'#d82238',card:'cherry'}};
const ICE_TOP_IDS=Object.keys(ICE_TOPS);
const genIcecream=(rng,save)=>({flavor:pick(rng,ICE_FLAVOR_IDS),tops:save.day<=2?[pick(rng,ICE_TOP_IDS)]:shuffle(rng,ICE_TOP_IDS).slice(0,1+(rng()<.5?1:0))});
function matchIcecream(want,item){const f=want.flavor===item.flavor,need=want.tops||[],have=item.tops||[],t=need.every(id=>have.includes(id));return{ok:true,flavOk:f,topOk:t,perfect:f&&t,score:1+(f?1:0)+(f&&t?1:0)}}
function payIcecream(want,item){const m=matchIcecream(want,item),base=4+(want.tops?want.tops.length:0),tip=(m.flavOk?1:0)+(m.topOk?1:0);return{coins:base+tip,base,tip,stars:m.score}}

// ===== 奶昔：草莓 / 香蕉 / 巧克力 + 牛奶搅拌。 =====
const SHAKE_FLAVORS={strawberry:{name:'草莓',en:'strawberry',color:'#ff8ab2',hi:'#ffc8dc',card:'strawberry'},banana:{name:'香蕉',en:'banana',color:'#ffe27a',hi:'#fff5c4',card:'banana'},choco:{name:'巧克力',en:'chocolate',color:'#8b5538',hi:'#b87d5b',card:'choco'}};
const SHAKE_FLAVOR_IDS=Object.keys(SHAKE_FLAVORS);
const genShake=rng=>({flavor:pick(rng,SHAKE_FLAVOR_IDS)});
function matchShake(want,item){const f=want.flavor===item.flavor;return{ok:true,flavOk:f,perfect:f,score:f?3:1}}
function payShake(want,item){const m=matchShake(want,item),tip=m.flavOk?2:0;return{coins:4+tip,base:4,tip,stars:m.score}}

addKind('burger',{name:'汉堡',unit:'个',role:'main',gen:genBurger,match:matchBurger,pay:payBurger,cards:it=>['bun',...new Set(it.layers)]});
addKind('drink',{name:'饮料',unit:'杯',role:'side',gen:genDrink,match:matchDrink,pay:payDrink,cards:it=>[it.flavor,'ice']});
addKind('nugget',{name:'鸡块',unit:'盒',role:'side',gen:genNugget,match:matchNugget,pay:payNugget,cards:it=>['chicken',...(it.dip&&NUG_DIPS[it.dip]?[NUG_DIPS[it.dip].card]:[])]});
addKind('hotdog',{name:'热狗',unit:'个',role:'main',gen:genHotdog,match:matchHotdog,pay:payHotdog,cards:it=>['sausage','bun',...new Set(it.sauces||[])]});
addKind('icecream',{name:'冰淇淋',unit:'个',role:'side',gen:genIcecream,match:matchIcecream,pay:payIcecream,cards:it=>['icecream',(ICE_FLAVORS[it.flavor]||ICE_FLAVORS.vanilla).card,...new Set((it.tops||[]).map(t=>ICE_TOPS[t]&&ICE_TOPS[t].card).filter(Boolean))]});
addKind('shake',{name:'奶昔',unit:'杯',role:'side',gen:genShake,match:matchShake,pay:payShake,cards:it=>['milk',(SHAKE_FLAVORS[it.flavor]||SHAKE_FLAVORS.strawberry).card]});

return{KINDS,addKind,kindIds,pick,shuffle,partsFor,makeBag,genTicket,partsLeft,orderDone,bestPart,soldOf,
  FILLS,FILL_IDS,MAX_LAYERS,genBurger,matchBurger,payBurger,nextFill,FLAVORS,FLAVOR_IDS,SIZES,ICE_NEED,genDrink,matchDrink,payDrink,pour,POUR_RATE,mainFlavor,
  NUG_SHAPES,NUG_SHAPE_IDS,NUG_COUNT,NUG_DIPS,NUG_DIP_IDS,genNugget,matchNugget,payNugget,
  HD_SAUCES,HD_SAUCE_IDS,genHotdog,matchHotdog,payHotdog,
  ICE_FLAVORS,ICE_FLAVOR_IDS,ICE_TOPS,ICE_TOP_IDS,genIcecream,matchIcecream,payIcecream,
  SHAKE_FLAVORS,SHAKE_FLAVOR_IDS,genShake,matchShake,payShake};
})();
