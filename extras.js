// The same variant key is used by the picker, basket and delivery message.
const GROUPS = {cold:'Холодные',lemonade:'Лимонады',shakes:'Коктейли',coffee:'Кофе',snacks:'Снеки'};
const EXTRAS = [];
function product(group,id,name,art,choices,only) {
  const variants=typeof choices==='number' ? [['',choices]] : choices;
  EXTRAS.push({group,id,name,art,only,variants:variants.map(([detail,price])=>({detail,price}))});
}
product('snacks','fries','Картофель фри','fries',[['150 г',200]]);
product('snacks','strips','Стрипсы','strips',[['150 г',300]]);
product('snacks','wedges','Картофель по-деревенски','wedges',[['150 г',200]]);
product('snacks','cheese','Сырный соус','cheese',70);
product('snacks','ketchup','Кетчуп','ketchup',70);
product('cold','cola','Кола Добрый',0,[['1 л',170]]);
product('cold','water','Вода',1,[['0,5 л',100]],'full');
product('cold','can','Кола',0,[['ж/б',130]],'petra');
product('cold','kinza','Kinza',2,['Кола','Апельсин','Лайм-мята','Черника','Гранат','Лимон'].map(t=>[t,130]));
product('cold','compote','Домашний компот',3,[['0,5 л',170],['1 л',250]]);
product('cold','viko','Вико',7,250);
product('cold','royal','Royal',2,110,'petra');
for(const [id,name,art] of [
  ['strawberry','Мохито клубничный',4],['lime','Мохито классик',5],['lagoon','Голубая лагуна',6],
  ['citrus','Цитрус',7],['mango','Манго-маракуйя',7]
])product('lemonade',id,name,art,[['300 мл',200],['1 л',350]]);
for(const [id,name,art,price] of [
  ['banana','Банановый',15,250],['oreo','Орео',14,250],['africa','Африка',14,250],
  ['pelican','Пеликан',12,250],['berry','Клубничный',13,250],['chocolate','Шоколадный',14,200],['milk','Молочный',12,200]
])product('shakes',id,name,art,price);
product('coffee','raf-urbech','Раф Урбеч',8,300);
product('coffee','iced','Айс кофе',11,300);
product('coffee','iced-latte','Айс латте',10,230);
product('coffee','bumble','Бамбл',11,280);
product('coffee','cappuccino','Капучино',8,[['200 мл',180],['300 мл',300]]);
product('coffee','raf','Раф классик',8,300);
product('coffee','latte','Латте',8,230);
product('coffee','espresso','Эспрессо',9,130);
product('coffee','americano','Американо',9,180);
product('coffee','filter','Фильтр',9,180);
product('coffee','flat','Флэт уайт',8,200);

const byId=new Map(EXTRAS.map(item=>[item.id,item]));
function available(item,store){
  if(!item||store.extras==='none')return false;
  if(item.only)return item.only===store.extras;
  return store.extras==='full'||['cold','snacks'].includes(item.group);
}
