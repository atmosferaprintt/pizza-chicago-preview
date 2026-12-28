// Телефоны WhatsApp в международном формате без +. Если оба поля пусты,
// WhatsApp предложит выбрать чат. Для филиала его номер приоритетнее общего.
const STORE = {
  whatsapp: '79280455264',
  halves: 'average', // 'average' = полцены каждого вкуса, 'higher' = более дорогой
  branches: [
    { city: 'Махачкала', street: 'Ярагского, 69', floor:'Цокольный этаж', hours: '11:30 – 06:00', whatsapp: '',
      sizes: [45, 50, 60, 70], prices: [750, 950, 1350, 2000], seafood: [1050, 1250, 1650, 2650] },
    { city: 'Махачкала', street: 'пр. Петра I, 14', address:'Проспект Петра I, 14', floor:'Цокольный этаж', order:-1, extras: 'petra', hours: '11:30 – 23:30', whatsapp: '' },
    { city: 'Махачкала', street: 'Абубакарова, 18а', hours: '11:30 – 23:30', whatsapp: '' },
    { city: 'Махачкала', street: 'Гайдара Гаджиева, 22Б', hours: '11:30 – 23:30', whatsapp: '' },
    { city: 'Кизилюрт', street: 'Полежаева, 16', hours: '11:30 – 23:30', whatsapp: '' },
    { city: 'Хасавюрт', street: 'Щорса, 46', extras: 'none', hours: '11:30 – 23:30', whatsapp: '',
      prices: [700, 900, 1300], seafood: [1000, 1200, 1600] }
  ].map(b => ({extras: 'full', floor:'1 этаж', address:'ул. '+b.street, sizes: [45, 50, 60], prices: [750, 950, 1350], seafood: [1050, 1250, 1650], ...b}))
};
