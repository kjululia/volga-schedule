'use strict';
// В общей программе ключ фотографии можно передать седьмым полем события.
const posters = (() => {
  const covers = {
    'Аквагимнастика':'aqua', 'Акварастяжка':'water',
    'Кашемировые ручки':'hands', 'Маска Афродиты':'facial',
    'Самомассаж мячиками':'balls', 'Самомассаж гуаша':'rest',
    'Пузыри / пена-шоу':'kids','Детский волейбол':'kids',
    'Ударный самомассаж':'body','Ароматерапия':'aroma',
    'Очищающий ритуал':'ritual','Горячая разминка':'steam',
    'Медитация':'meditation','Дорожка Кнейпа':'kneipp',
    'Парение в сауне':'leaf','Дыхательная практика':'breath',
    'Гимнастика':'body','Йога':'breath','Фейсфитнес':'facial','Восточная сказка':'hammam'
  };
  function picture([time,title,place,kind,,,key]) {
    if (key && /^[a-zA-Z0-9_-]+$/.test(key)) return key;
    if (title==='Коллективное парение') {
      if(place==='Хаммам')return 'hammam';
      if(place.includes('луга'))return 'steam';
      return time>='17:00'?'sauna':'salt';
    }
    return covers[title] || ({water:'aquaRoom',care:'hands',body:'body',spa:'steam'})[kind] || 'oasis';
  }
  function preview(data,img) {
    const key=picture(data);
    img.dataset.photo=key;
    img.src='assets/poster/'+key+'.webp';
  }
  function decorate(btn,data,order,demo) {
    const photo=document.createElement('img');
    photo.alt='';
    photo.loading=order<4?'eager':'lazy';
    photo.decoding='async';
    preview(data,photo);
    btn.append(photo);
    btn.style.setProperty('--delay',Math.min(5,order)*34+'ms');
    if(demo && data[5]>0) {
      const price=btn.querySelector('.price');
      price.textContent+=' · пример';
    }
  }
  return {decorate,preview,picture};
})();
