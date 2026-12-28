'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const money = amount => amount.toLocaleString('ru-RU') + '\u00a0₽';
const wrap = n => (n + PIZZAS.length) % PIZZAS.length;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const photo = n => n < 2 ? 'assets/'+PIZZAS[n].id+'-hd.webp' : 'assets/pizza/' + PIZZAS[n].id + '.webp';
const snackPhoto = id => 'assets/snack/'+id+'.webp';
const face = (n, side='') => `<span class="face ${side} ${n<2?'hd':''}"><img draggable="false" alt="" src="${photo(n)}"></span>`;
const pie = ({a,b}) => `<span class="pie">${b==null ? face(a) : face(a,'l') + face(b,'r')}</span>`;
const pressed = (element, yes) => element.setAttribute('aria-pressed',String(yes));
function motion(el,frames,duration=380,easing='cubic-bezier(.16,.76,.22,1)'){
  if (reduced.matches || !el.animate) return;
  return el.animate(frames,{duration,easing});
}

// Only product choices and quantities are stored. Contact data stays in the form.
let branch = 0, lines = [], orderDraft = null;
const locationData = () => STORE.branches[branch];
function valid(index){return Number.isInteger(index) && !!PIZZAS[index]}
function validLine(line){
  if(!line || !Number.isInteger(line.qty) || line.qty<1 || line.qty>99)return false;
  if(line.extra){
    const item=byId.get(line.extra);
    return available(item,locationData()) && Number.isInteger(line.variant) && !!item.variants[line.variant];
  }
  return valid(line.a) && (line.b===null||valid(line.b)) && locationData().sizes.includes(line.size);
}
try {
  const saved = JSON.parse(sessionStorage.getItem('chicago-basket-v1'));
  if(saved && Number.isInteger(saved.branch) && STORE.branches[saved.branch]) {
    branch=saved.branch;
    if(Array.isArray(saved.lines)) lines=saved.lines.filter(validLine);
  }
} catch {}
function updateBasket(){
  const count=lines.reduce((acc,l)=>acc+l.qty,0);
  $('#count').hidden=!count;
  $('#count').textContent=count;
  $('#basket').setAttribute('aria-label',count?'Корзина, товаров: '+count:'Корзина');
  try{sessionStorage.setItem('chicago-basket-v1',JSON.stringify({branch,lines}))}catch{}
}

let selected=[0,1], split=false, side=0, size=45;
const active = ()=>selected[side];
const current = ()=>({a:selected[0],b:split?selected[1]:null,size});
function unitPrice(n,diameter) {
  const b=locationData();
  return b[PIZZAS[n].seafood?'seafood':'prices'][b.sizes.indexOf(diameter)];
}
function price({a,b,size,extra,variant}) {
  if(extra)return byId.get(extra).variants[variant].price;
  const first=unitPrice(a,size);
  if(b===null) return first;
  const second=unitPrice(b,size);
  return STORE.halves==='higher'?Math.max(first,second):(first+second)/2;
}
const sum = ()=>lines.reduce((acc,l)=>acc+price(l)*l.qty,0);
function names(line){
  if(!line.extra)return line.b===null?PIZZAS[line.a].name:'½ '+PIZZAS[line.a].name+' + ½ '+PIZZAS[line.b].name;
  const {name,group}=byId.get(line.extra);
  if(group==='shakes')return 'Коктейль «'+name+'»';
  if(group==='lemonade')return 'Лимонад «'+name+'»';
  return name;
}
const detail=line=>line.extra?byId.get(line.extra).variants[line.variant].detail:line.size+' см';
const step = dir => {
  let n=wrap(active()+dir);
  if(split && n===selected[1-side]) n=wrap(n+dir);
  return n;
};
const rail=$('#flavors'), stage=$('#stage'), platter=$('#platter');
rail.innerHTML=PIZZAS.map((p,n)=>`<button class="flavor" data-flavor="${n}" aria-label="${p.name}"><img src="${photo(n)}" loading="${n<5?'eager':'lazy'}" alt=""><span>${p.name}</span></button>`).join('');

function showBranch(){
  const b=locationData();
  $('#city').textContent=b.city;
  $('#street').textContent=b.street;
  $('#branch').setAttribute('aria-label','Выбрать ресторан, '+b.city+', '+b.street);
  $$('[data-menu]').forEach(button=>button.hidden=b.extras==='none');
  $('#sizes').innerHTML=b.sizes.map(d=>`<button data-size="${d}">${d} см</button>`).join('');
}
function showSize(){
  $$('#sizes button').forEach(button=>pressed(button,+button.dataset.size===size));
  const next=money(price(current()));
  if($('#price').textContent!==next)motion($('#price'),[{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],230);
  $('#price').textContent=next;
  stage.dataset.diameter=size;
}
function showDetails(scroll=true){
  const n=active();
  $$('.flavor').forEach((el,i)=>pressed(el,i===n));
  const button=rail.children[n], left=button.getBoundingClientRect().left-rail.getBoundingClientRect().left;
  if(scroll && (left<0 || left+button.offsetWidth>rail.clientWidth)) {
    rail.scrollBy({left:left+(button.offsetWidth-rail.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'});
  }
  $('.prev img').src=photo(step(-1));
  $('.next img').src=photo(step(1));
  $('#position').innerHTML=`<b>${String(n+1).padStart(2,'0')}</b> &nbsp;/&nbsp; ${PIZZAS.length}`;
  $('#title').textContent=PIZZAS[n].name;
  $('.title-line').hidden=split;
  $('#halves').hidden=$('.half-hits').hidden=!split;
  $('#description').textContent=PIZZAS[n].desc;
  $$('[data-side]').forEach(button=>{
    const i=+button.dataset.side;
    pressed(button,side===i);
    const label=button.querySelector('b');
    if(label) label.textContent=PIZZAS[selected[i]].name;
  });
  document.body.classList.toggle('mixing',split);
  pressed($('#one'),!split);pressed($('#two'),split);
  $('#flavors').setAttribute('aria-label',split?(side?'Вкус правой половины':'Вкус левой половины'):'Выбор вкуса');
  showSize();
}
function trackGeometry(){
  const width=platter.offsetWidth;
  const peek=$('.peek.next');
  const edge=peek.offsetWidth ? peek.offsetLeft + peek.offsetWidth/2 - stage.clientWidth/2 : width*.48;
  return {edge,ratio:peek.offsetWidth ? peek.offsetWidth/width : .66};
}
function trackPose(offset,geometry) {
  const {edge,ratio}=geometry;
  const progress=Math.min(1,Math.abs(offset/edge));
  return `translateX(${offset}px) rotate(${offset/edge*52}deg) scale(${1-(1-ratio)*progress})`;
}
function renderPizza(direction=0,offset=0){
  const old=platter.lastElementChild;
  const geometry=trackGeometry();
  const x=direction*geometry.edge;
  stage.querySelector('.incoming')?.remove();
  stage.classList.remove('drag-left','drag-right');
  if(old && direction && !split && !reduced.matches) {
    old.removeAttribute('style');
    const exit=motion(old,[
      {transform:trackPose(offset,geometry)},
      {transform:trackPose(-x,geometry),opacity:0}
    ],390);
    for (const el of $$('.peek')) motion(el,[{opacity:0},{opacity:0,offset:.46},{opacity:1}],410);
    if(exit)exit.onfinish=()=>old.remove();else old.remove();
  } else platter.replaceChildren();
  platter.insertAdjacentHTML('beforeend',pie(current()));
  const added=platter.lastElementChild;
  if(split) {
    const faces=direction?[added.children[side]]:Array.from(added.children);
    faces.forEach(el=>{
      const sign=el.classList.contains('l')?-1:1;
      motion(el,[{transform:`translateX(${sign*(direction?24:8)}%) rotate(${sign*12}deg)`,opacity:.25},
        {transform:'none',opacity:1}],410);
    });
  } else if(direction) {
    motion(added,[{transform:trackPose(x+offset,geometry),opacity:offset?1:.6},
      {transform:'none',opacity:1}],420);
  } else motion(added,[{opacity:.5,transform:'scale(.89) rotate(-12deg)'},{opacity:1,transform:'none'}],500);
  motion($('.summary'),[{transform:'translateY(5px)',opacity:.55},{transform:'none',opacity:1}],260);
  showDetails();
}
function choose(n,dir,delta=0){
  if(n===active())return showDetails();
  const old=active();
  // Tapping the other flavor swaps the halves instead of silently duplicating it.
  if(split && selected[1-side]===n) selected[1-side]=old;
  selected[side]=n;
  orderDraft=null;
  renderPizza(dir || (n>old?1:-1),delta);
}
function setMode(mix){
  if(mix===split)return;
  split=mix;orderDraft=null;
  if(mix) {
    if(selected[1]===selected[0])selected[1]=wrap(selected[0]+1);
    side=1;
  } else {
    if(side===1) selected.reverse();
    side=0;
  }
  renderPizza();
}
function setSide(i){
  if(!split)return;
  side=i;
  showDetails();
  motion(platter.lastElementChild.children[i],[{transform:'scale(.96)'},{transform:'scale(1.025)'},{transform:'none'}],340);
}
rail.onclick=e=>{
  const button=e.target.closest('[data-flavor]');
  if(button) choose(+button.dataset.flavor);
};
$$('[data-step]').forEach(button=>button.onclick=()=>{
  const dir=+button.dataset.step;choose(step(dir),dir);
});
$('#one').onclick=()=>setMode(false);
$('#two').onclick=()=>setMode(true);
$$('[data-side]').forEach(button=>button.onclick=()=>setSide(+button.dataset.side));
$('#sizes').onclick=e=>{
  const button=e.target.closest('[data-size]');
  if(!button)return;
  if(size!==+button.dataset.size)orderDraft=null;
  size=+button.dataset.size;showSize();
};
document.addEventListener('keydown',e=>{
  if($('#sheet').open || !$('#pack').hidden || e.altKey || e.ctrlKey || e.metaKey)return;
  const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
  if(dir){e.preventDefault();choose(step(dir),dir)}
});

// Track a finger horizontally, leaving the browser free to scroll vertically.
let drag=null, ignoreClick=false;
stage.addEventListener('pointerdown',e=>{
  if(e.button!==0 || !e.isPrimary || e.target.closest('.desktop-arrows'))return;
  ignoreClick=false;
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,start:performance.now(),dx:0,geometry:trackGeometry()};
});
stage.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.started && Math.abs(dx)<6)return;
  if(!drag.started && Math.abs(dx)<Math.abs(dy)){drag=null;return}
  if(!drag.started){
    stage.setPointerCapture(e.pointerId);
    drag.started=true;
    if(split)setSide(drag.x<stage.getBoundingClientRect().left+stage.clientWidth/2?0:1);
  }
  drag.dx=dx;ignoreClick=true;
  const el=split?platter.lastElementChild.children[side]:platter.lastElementChild;
  const x=drag.offset=Math.sign(dx)*Math.min(Math.abs(dx)*.84,drag.geometry.edge*.94);
  if(split){el.style.transform=`translateX(${x*.12}px)`;return}
  el.style.transform=trackPose(x,drag.geometry);
  if(reduced.matches || !$('.peek.next').offsetWidth)return;
  const direction=dx<0?1:-1;
  if(direction!==drag.direction) {
    drag.direction=direction;
    stage.querySelector('.incoming')?.remove();
    const preview=drag.preview=document.createElement('span');
    preview.className='pie incoming';
    preview.innerHTML=face(step(direction));
    stage.classList.toggle('drag-left',direction>0);
    stage.classList.toggle('drag-right',direction<0);
    platter.prepend(preview);
  }
  drag.preview.style.transform=trackPose(x+direction*drag.geometry.edge,drag.geometry);
});
function release(e){
  if(!drag || drag.id!==e.pointerId)return;
  const {dx,start,started,offset}=drag;drag=null;
  if(!started)return;
  const el=split?platter.lastElementChild.children[side]:platter.lastElementChild;
  const transform=el.style.transform;el.style.transform='';
  if(e.type==='pointerup' && (Math.abs(dx)>40 || Math.abs(dx)>15 && performance.now()-start<210)) {
    const dir=dx<0?1:-1;
    choose(step(dir),dir,offset);
  }else {
    stage.querySelector('.incoming')?.remove();
    stage.classList.remove('drag-left','drag-right');
    motion(el,[{transform},{transform:'none'}],270);
  }
}
stage.addEventListener('pointerup',release);
stage.addEventListener('pointercancel',release);
stage.addEventListener('click',e=>{if(ignoreClick&&e.detail){e.stopImmediatePropagation();ignoreClick=false}},true);

const sheet=$('#sheet');
let choosingRestaurant=true;
let backToOrder=false;
function openSheet(id,title){
  ['catalog','locations','checkout','extras'].forEach(key=>$('#'+key).hidden=key!==id);
  sheet.classList.toggle('has-extras',id==='extras');
  $('#heading').textContent=title;
  if(!sheet.open){
    sheet.showModal();document.documentElement.classList.add('locked');
  }
  sheet.scrollTop=0;
}
function closeSheet(){
  if(choosingRestaurant)return;
  if(backToOrder){backToOrder=false;return checkout()}
  sheet.close();
}
sheet.addEventListener('close',()=>document.documentElement.classList.remove('locked'));
sheet.addEventListener('cancel',e=>{e.preventDefault();closeSheet()});
sheet.addEventListener('click',e=>{
  if(e.target!==sheet)return;
  const r=sheet.getBoundingClientRect();
  if(e.clientY<r.top || e.clientY>r.bottom || e.clientX<r.left || e.clientX>r.right)closeSheet();
});
$('#close').onclick=closeSheet;
$('#all').onclick=()=>{
  $('#catalog').innerHTML=PIZZAS.map((p,n)=>`<button class="choice" data-pick="${n}" aria-pressed="${active()===n}">
    <img alt="" src="${photo(n)}"><span><b>${p.name}</b><small>${p.desc}</small></span><strong>${money(split ? unitPrice(n,size)/2 : unitPrice(n,size))}</strong></button>`).join('');
  openSheet('catalog',(split?(side?'Правая половина':'Левая половина'):'Все пиццы')+' · '+size+' см');
};
$('#catalog').onclick=e=>{
  const button=e.target.closest('[data-pick]');
  if(button){closeSheet();choose(+button.dataset.pick)}
};
function showLocations(fromOrder=false) {
  backToOrder=fromOrder;
  let city='';
  // Keep the stored branch IDs stable while showing the restaurants in menu order.
  const sorted=STORE.branches.map((b,i)=>({...b,i})).sort((a,b)=>(a.order??a.i)-(b.order??b.i));
  $('#locations').innerHTML=sorted.map(b=>{
    const heading=city!==b.city?`<h3>${b.city}</h3>`:'';
    city=b.city;
    const current=branch===b.i&&(!choosingRestaurant||lines.length>0);
    return `${heading}<button class="choice" data-branch="${b.i}" aria-pressed="${current}">
      ${icon('pin')}<span><b>${b.address}</b><small>${b.hours} &nbsp;·&nbsp; ${b.floor}</small></span>
      ${icon(current?'check':'right')}</button>`;
  }).join('');
  sheet.classList.toggle('welcome',choosingRestaurant);
  $('#close').hidden=choosingRestaurant;
  openSheet('locations','Выберите ресторан');
  if(choosingRestaurant)$('#heading').focus({preventScroll:true});
}
$('#branch').onclick=()=>showLocations();
$('#current').onclick=()=>showLocations(true);
$('#locations').onclick=e=>{
  const button=e.target.closest('[data-branch]');
  if(!button)return;
  const next=+button.dataset.branch;
  const target=STORE.branches[next],sizes=target.sizes, max=sizes.at(-1);
  const missing=lines.filter(l=>l.extra&&!available(byId.get(l.extra),target));
  const resize=lines.some(l=>!l.extra&&!sizes.includes(l.size))||!sizes.includes(size);
  const changes=[];
  if(resize)changes.push('Пицца 70 см будет заменена на '+max+' см.');
  if(missing.length)changes.push('Из заказа будут удалены недоступные позиции — '+missing.map(names).join(', ')+'.');
  if(changes.length&&!confirm(changes.join('\n')+'\nСменить ресторан и пересчитать заказ?'))return;
  if(!sizes.includes(size))size=max;
  lines=lines.filter(l=>!missing.includes(l));
  lines.forEach(l=>{if(!l.extra&&!sizes.includes(l.size))l.size=max});
  choosingRestaurant=false;
  sheet.classList.remove('welcome');
  $('#close').hidden=false;
  branch=next;showBranch();showSize();updateBasket();closeSheet();
};
const chosenVariant=new Map();
let group='cold';
function productImage({art}){
  if(typeof art==='number'){
    const x=(art%4)*100/3,y=Math.floor(art/4)*100/3;
    return `<span class="glass" style="background-position:${x}% ${y}%"></span>`;
  }
  if(['cheese','ketchup'].includes(art))return `<span class="sauce ${art}"></span>`;
  return `<img alt="" src="${snackPhoto(art)}">`;
}
function getProductLine(id,variant){
  return lines.find(l=>l.extra===id&&l.variant===variant);
}
function productRow(item){
  const {id,name,variants}=item;
  const index=chosenVariant.get(id)??0;
  const {detail,price}=variants[index];
  const qty=getProductLine(id,index)?.qty||0;
  let options=detail?`<small>${detail}</small>`:'';
  if(variants.length===2){
    options=`<div class="volumes" role="group" aria-label="Объём, ${name}">${variants.map((v,i)=>
      `<button data-variant="${i}" aria-pressed="${index===i}">${v.detail}</button>`).join('')}</div>`;
  }else if(variants.length>2){
    options=`<select aria-label="Вкус ${name}">${variants.map((v,i)=>
      `<option value="${i}" ${index===i?'selected':''}>${v.detail}</option>`).join('')}</select>`;
  }
  const label=name+' '+detail;
  return `<div class="product-art">${productImage(item)}</div>
    <div class="product-info"><b>${name}</b>${options}</div>
    <div class="product-buy"><strong>${money(price)}</strong>
    ${qty?`<div class="quantity">
      <button data-change="-1" aria-label="Уменьшить количество ${label}">${icon('minus')}</button>
      <span>${qty}</span><button data-change="1" aria-label="Добавить ${label}" ${qty===99?'disabled':''}>${icon('plus')}</button>
    </div>`:`<button class="plus-item" data-change="1" aria-label="Добавить ${label}">${icon('plus')}</button>`}</div>`;
}
function showProductFooter(){
  $('#to-order span').textContent=lines.length?'К заказу':'К пиццам';
  $('#to-order strong').textContent=lines.length?money(sum()):'';
}
function showProducts(key){
  group=key;
  const snack=group==='snacks';
  const products=EXTRAS.filter(item=>available(item,locationData()));
  const groups=Object.keys(GROUPS).filter(k=>k!=='snacks'&&products.some(p=>p.group===k));
  $('#drink-groups').hidden=snack||groups.length<2;
  $('#drink-groups').innerHTML=groups.map(k=>`<button data-group="${k}" aria-pressed="${group===k}">${GROUPS[k]}</button>`).join('');
  $('#products').innerHTML=products.filter(p=>p.group===group).map(p=>`<div class="product" data-product="${p.id}">${productRow(p)}</div>`).join('');
  $('#switch-menu').innerHTML=snack?icon('drink')+'Напитки':icon('snack')+'Снеки';
  showProductFooter();
  openSheet('extras',snack?'Снеки':'Напитки');
  $('#products').scrollTop=0;
  motion($('#products'),[{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'none'}],230);
}
$$('[data-menu]').forEach(button=>button.onclick=()=>{
  backToOrder=!!button.closest('#checkout');
  showProducts(button.dataset.menu);
});
$('#switch-menu').onclick=()=>showProducts(group==='snacks'?'cold':'snacks');
$('#drink-groups').onclick=e=>{
  const button=e.target.closest('[data-group]');
  if(button)showProducts(button.dataset.group);
};
function changeProduct(row,variant,delta=0){
  const id=row.dataset.product;
  chosenVariant.set(id,variant);
  if(delta){
    const l=getProductLine(id,variant);
    if(l) {
      l.qty=Math.min(99,l.qty+delta);
      if(l.qty<1)lines.splice(lines.indexOf(l),1);
    }else if(delta>0)lines.push({extra:id,variant,qty:1});
    updateBasket();showProductFooter();
  }
  row.innerHTML=productRow(byId.get(id));
  if(delta)motion(row.querySelector('.product-art'),[{transform:'scale(.94)'},{transform:'scale(1.09)'},{transform:'none'}],280);
}
$('#products').onclick=e=>{
  const button=e.target.closest('button');
  if(!button)return;
  const row=button.closest('[data-product]');
  const variant=Number(button.dataset.variant??chosenVariant.get(row.dataset.product)??0);
  changeProduct(row,variant,Number(button.dataset.change||0));
  if(e.detail===0)row.querySelector('[aria-pressed=true], [data-change="1"]')?.focus({preventScroll:true});
};
$('#products').onchange=e=>{
  if(e.target.matches('select'))changeProduct(e.target.closest('[data-product]'),+e.target.value);
};
$('#to-order').onclick=()=>{
  backToOrder=false;
  if(lines.length)checkout();
  else closeSheet();
};

function destination(){
  const raw=(locationData().whatsapp || STORE.whatsapp).replace(/\D/g,'');
  return /^[1-9]\d{7,14}$/.test(raw)?raw:'';
}
function renderLines(){
  $('#lines').innerHTML=lines.length?lines.map((l,i)=>`<div class="line" data-line="${i}">
    <div class="thumb ${l.extra?'extra-art':''}">${l.extra?productImage(byId.get(l.extra)):pie(l)}</div>
    <div><b>${names(l)}</b><small>${[detail(l),money(price(l)*l.qty)].filter(Boolean).join(' · ')}</small></div>
    <div class="quantity">
      <button data-qty="-1" aria-label="${l.qty===1?'Удалить':'Уменьшить количество'} ${names(l)}">${icon(l.qty===1?'cross':'minus')}</button>
      <span>${l.qty}</span><button data-qty="1" aria-label="Увеличить количество ${names(l)}" ${l.qty===99?'disabled':''}>${icon('plus')}</button>
    </div></div>`).join(''):'<p class="empty">Корзина пока пуста</p>';
  $('#more span').textContent=locationData().extras==='none'?'Добавить пиццу':'Пицца';
  $('#form').hidden=!lines.length;
  $('.total strong').textContent=money(sum());
  $('#heading').textContent=lines.length?'Твой заказ':'Корзина';
  updateBasket();updateMessage();
}
function checkout(){
  const b=locationData();
  $('#current span').textContent=b.city+', '+b.street;
  $('#route').textContent=destination()?'WhatsApp ресторана · '+phoneNumber(destination()):'В WhatsApp выбери чат ресторана.';
  renderLines();openSheet('checkout',$('#heading').textContent);
}
$('#basket').onclick=checkout;
$('#lines').onclick=e=>{
  const button=e.target.closest('[data-qty]');
  if(!button)return;
  const i=+button.closest('[data-line]').dataset.line;
  const line=lines[i];
  line.qty=Math.min(99,line.qty+(+button.dataset.qty));
  if(!line.qty) {
    if(orderDraft===line)orderDraft=null;
    lines.splice(i,1);
  }
  renderLines();
};
$('#more').onclick=()=>{orderDraft=null;closeSheet()};
$('#order').onclick=async()=>{
  if(orderDraft && lines.includes(orderDraft))return checkout();
  const pizza=current();
  const matches=l=>!l.extra && l.size===size && (l.a===pizza.a && l.b===pizza.b || l.a===pizza.b && l.b===pizza.a);
  let line=lines.find(matches);
  if(line && line.qty<99)line.qty++;
  else if(!line){line={...pizza,qty:1};lines.push(line)}
  orderDraft=line;updateBasket();
  if(!reduced.matches){
    $('#order').disabled=true;
    $('#pack .boxed').innerHTML=pie(pizza);
    $('.app').inert=true;
    const pack=$('#pack');
    pack.hidden=false;
    await Promise.allSettled(pack.getAnimations({subtree:true}).map(animation=>animation.finished));
    pack.hidden=true;
    $('.app').inert=false;
    $('#order').disabled=false;
  }
  checkout();
};
function phoneNumber(value) {
  let digits=value.replace(/\D/g,'');
  if(digits.length===11 && digits[0]==='8') digits='7'+digits.slice(1);
  if(digits.length===10 && !value.startsWith('+')) digits='7'+digits;
  if(!/^7\d{10}$/.test(digits))return '';
  return '+7 '+digits.slice(1,4)+' '+digits.slice(4,7)+'-'+digits.slice(7,9)+'-'+digits.slice(9);
}
function orderMessage({address,phone,customer}){
  const {city,street}=locationData();
  const addressLine=address.toLowerCase().includes(city.toLowerCase())?address:city+', '+address;
  const items=lines.map((l,i)=>{
    const what=(l.extra?'':'Пицца ')+names(l);
    return (i+1)+'. '+[what,detail(l),l.qty+' шт.'].filter(Boolean).join(', ');
  });
  return [
    'Филиал — '+city+', '+street,'',...items,'',
    'Адрес доставки — '+addressLine,
    'Телефон — '+phone,'Имя — '+customer
  ].join('\n');
}
function whatsappLink(data){
  return 'https://wa.me/'+destination()+'?text='+encodeURIComponent(orderMessage(data));
}
const form=$('#form');
function updateMessage(){
  const {address,phone,customer}=form.elements;
  $('#message-text').textContent=orderMessage({
    address:address.value.trim()||'[укажите адрес]',
    phone:phoneNumber(phone.value.trim())||'[укажите телефон]',
    customer:customer.value.trim()||'[укажите имя]'
  });
}
$('#message').addEventListener('toggle',()=>{
  const preview=$('#message');
  preview.querySelector('summary span').textContent=preview.open?'Скрыть сообщение':'Посмотреть сообщение';
  if(preview.open){
    updateMessage();
    const top=preview.getBoundingClientRect().top-sheet.getBoundingClientRect().top-$('.sheet-head').offsetHeight;
    sheet.scrollBy({top,behavior:reduced.matches?'instant':'smooth'});
  }
});
form.addEventListener('input',e=>{
  updateMessage();
  e.target.removeAttribute('aria-invalid');$('#error').textContent='';
});
form.onsubmit=e=>{
  e.preventDefault();
  if(!lines.length)return;
  const {address,phone,customer}=form.elements;
  function invalid(field,message){
    field.setAttribute('aria-invalid','true');
    field.setAttribute('aria-describedby','error');
    $('#error').textContent=message;
    field.focus();
  }
  if(address.value.trim().length<4)return invalid(address,'Укажи улицу и номер дома.');
  const number=phoneNumber(phone.value.trim());
  if(!number || /[^\d+\s().-]/.test(phone.value))return invalid(phone,'Проверь номер. Пример: +7 999 123-45-67.');
  if(!/\p{L}/u.test(customer.value))return invalid(customer,'Укажи имя для доставки.');
  const link=whatsappLink({address:address.value.trim(),phone:number,customer:customer.value.trim()});
  if(window.frameElement?.id==='mobile-preview'){
    window.parent.location.assign(link);
  }else window.location.assign(link);
};
showBranch();updateBasket();renderPizza();showLocations();
