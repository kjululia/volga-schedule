'use strict';
// Значение с официальной главной страницы. Обновляется из DOM сайта или из
// открытой главной, только если источник разрешает чтение с текущего домена.
(() => {
  const get = id=>document.getElementById(id);
  const indicator=get('capacity');
  const hour=3600000;
  let reading=null;
  const format=(at, date=false)=>new Intl.DateTimeFormat('ru-RU',{
    timeZone:'Europe/Samara', hour:'2-digit',minute:'2-digit',
    ...(date?{day:'numeric',month:'long'}:{})
  }).format(at);

  function render() {
    const age=reading?Date.now()-reading.at:Infinity;
    const valid=reading && age>=-60000 && age < (reading.sample?hour:0.25*hour);
    const value=valid?reading.percent+'%':'?';
    const stamp=valid?(reading.sample?'Замер в ':'на ')+format(reading.at):'Уточнить';
    get('percent').textContent=value;
    get('readingTime').textContent=stamp;
    indicator.setAttribute('aria-label',valid?'Загруженность '+value+' '+stamp+' по Самаре':'Уточнить загруженность');
    get('progress').style.strokeDashoffset=String(valid?100-reading.percent:100);
    get('progress').style.opacity=valid&&reading.percent!==0?'1':'0';
    get('statusValue').textContent=valid ? (reading.percent===100?'Комплекс заполнен на 100%':'Занято '+value+' мест') : 'Сейчас нет свежих данных';
    get('statusTime').textContent=valid ? (reading.sample?'Последний замер на сайте терм, ':'Данные сайта терм, ')+format(reading.at,true)+' по Самаре. Текущая загрузка может отличаться.' : 'Проверьте показатель на главной странице терм или свяжитесь с администратором.';
  }
  function update(raw,at=Date.now(),sample=false) {
    const match=String(raw).trim().match(/^(100|[1-9]?\d)(?:[.,](\d+))?\s*%?$/);
    if (!match) return false;
    const n=Number(match[1]+'.'+(match[2]||0));
    if(n>100 || !Number.isFinite(at)) return false;
    reading={percent:Math.round(n),at,sample};
    render();
    return true;
  }
  // Интеграция для штатного виджета сайта без доступа к персональным данным.
  document.addEventListener('volga:occupancy',e=>{
    if(e.detail && update(e.detail.percent,Date.parse(e.detail.measuredAt))) integrated=true;
  });
  let integrated=false, loading=false, lastTry=0;
  async function refresh() {
    render();
    if(integrated || loading || document.hidden || !/^https?:$/.test(location.protocol) || Date.now()-lastTry<120000) return;
    loading=true;
    lastTry=Date.now();
    const controller=new AbortController();
    const stop=setTimeout(()=>controller.abort(),6000);
    try {
      const current=document.querySelector('.scs-header-loaded-svg__percentage');
      if(current && update(current.textContent)) return;
      const response=await fetch('https://volgatermy.ru/',{credentials:'omit',cache:'no-store',signal:controller.signal,referrerPolicy:'no-referrer'});
      if(!response.ok) return;
      const html=await response.text();
      const raw=html.match(/<text\b[^>]*\bscs-header-loaded-svg__percentage\b[^>]*>\s*([0-9.,]+\s*%)\s*<\/text>/i)?.[1];
      if(raw && !integrated) update(raw);
    } catch { /* При недоступности источника остаётся датированный замер или ссылка. */ }
    finally {clearTimeout(stop);loading=false;render()}
  }
  // Датированный снимок нужен только демоверсии на GitHub Pages.
  if(location.hostname==='kjululia.github.io' && typeof timetable!=='undefined' && timetable.demo) {
    update(21,Date.parse('2026-12-25T13:33:00Z'),true);
  }
  refresh();
  setInterval(refresh,180000);
  document.addEventListener('visibilitychange',refresh);
  indicator.addEventListener('click',refresh);
})();
