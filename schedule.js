'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const names = {aqua: 'Аква 0+', oasis: 'Оазис 18+'};
  const phone = () => {
    const link = el('a','','+7 927 299-09-98');
    link.href = 'tel:+79272990998';
    return link;
  };
  // Дату в Самаре считаем отдельно от часового пояса устройства гостя.
  const dayMs = 86400000;
  const today = () => Date.parse(new Intl.DateTimeFormat('sv-SE',{
    timeZone:'Europe/Samara',year:'numeric',month:'2-digit',day:'2-digit'
  }).format(new Date()) + 'T00:00:00Z');
  const iso = d => new Date(d).toISOString().slice(0,10);
  const fmt = (d,options) => new Date(d).toLocaleDateString('ru-RU',{timeZone:'UTC',...options});
  const dayText = d => fmt(d,{day:'numeric',month:'long'}) + ', ' + fmt(d,{weekday:'long'});
  const monthText = d => {
    const month = fmt(d,{month:'long'});
    return month[0].toUpperCase()+month.slice(1);
  };
  const firstOfMonth = (d, offset=0) => {
    const t = new Date(d);
    return Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+offset,1);
  };
  const priceText = n => !Number.isFinite(n) ? 'Цена уточняется' :
    n > 0 ? '+ ' + n.toLocaleString('ru-RU') + ' ₽' : 'Входит в посещение';
  const plural = n => n+' '+ (n%100>=11 && n%100<=14 ? 'практик' :
    n%10===1 ? 'практика' : [2,3,4].includes(n%10) ? 'практики' : 'практик');
  const params = new URLSearchParams(location.search);
  const input = params.get('date');
  const incoming = input && /^(19|20|21)\d\d-\d\d-\d\d$/.test(input) ? Date.parse(input+'T00:00:00Z') : NaN;
  let day = Number.isFinite(incoming) && iso(incoming)===input ? incoming : today();
  let zone = params.get('zone')==='oasis' ? 'oasis' : 'aqua';
  let calMonth;
  byId('demo').hidden = !timetable.demo;
  function rows() {
    const stored = timetable.dates[iso(day)]?.[zone];
    if (Array.isArray(stored)) return stored;
    if (!timetable.demo) return null;
    // Три состояния демо: полный день, короткая программа и дата без публикации.
    const delta = Math.round((day-today())/dayMs);
    if (Math.abs(delta)>14) return null;
    const source = timetable.examples[zone];
    return delta % 2===0 ? source : source.filter((_, i)=>i%3!==1);
  }
  function openPractice(data, trigger) {
    const [time,title,place,,description,cost] = data;
    byId('when').textContent = dayText(day)+' · '+time;
    byId('name').textContent = title;
    byId('where').textContent = names[zone]+' · '+place;
    byId('desc').textContent = description || 'Подробности можно узнать на ресепшене.';
    byId('price').textContent = priceText(cost) + (timetable.demo ? ' (пример)' : '');
    const service = zone==='oasis' ? 'Аква + Оазис (18+)' : 'Аква (0+)';
    byId('terms').replaceChildren(
      timetable.demo ? 'Тестовое расписание. Перед покупкой уточните время и цену. ' : '',
      'В форме покупки выберите зону '+service+' и дату посещения. Билет не бронирует место на практике. Для записи позвоните по номеру ', phone(), '.');
    trigger.focus({preventScroll:true});
    byId('about').showModal();
  }
  function renderEvents() {
    const list = rows();
    byId('selected').textContent = dayText(day);
    byId('zoneName').textContent = names[zone];
    byId('count').textContent = list?.length ? plural(list.length) : '';
    const box = byId('events');
    box.replaceChildren();
    if (!list?.length) {
      const empty = el('p','empty',list ? 'На этот день практик нет. Выберите другую дату.' :
        'Расписание на эту дату пока не опубликовано. Уточните программу на ресепшене по телефону ');
      if (!list) empty.append(phone(),'.');
      box.append(empty);
      return;
    }
    for (const data of list) {
      const [time,title,place,kind,,cost] = data;
      const btn = el('button','event');
      btn.type = 'button';
      btn.dataset.kind = kind;
      btn.setAttribute('aria-haspopup','dialog');
      const badge = el('time','',time);
      badge.dateTime = time;
      const plus = el('span','plus');
      plus.setAttribute('aria-hidden','true');
      btn.append(badge,el('span','title',title),el('span','place',place),
        el('span','price',cost===0 ? '' : priceText(cost)),plus);
      btn.addEventListener('click',()=>openPractice(data,btn));
      box.append(btn);
    }
  }
  const rail = byId('days');
  function centerDay() {
    const item = rail.querySelector('[aria-pressed="true"]');
    if (!item) return;
    const w = item.getBoundingClientRect().width + parseFloat(getComputedStyle(rail).columnGap);
    const count = Math.floor((rail.clientWidth+1)/w);
    const offset = Math.max(0, Math.floor((count - 1)/2));
    rail.scrollLeft = (31 - offset)*w;
  }
  function dayButton(d, grid) {
    const dt = new Date(d);
    const active = day===d;
    const isToday = today()===d;
    const button = el('button',(grid?'':'day')+(isToday?' today':''));
    button.type = 'button';
    button.setAttribute('aria-label',dayText(d)+' '+dt.getUTCFullYear()+(isToday?', сегодня':''));
    button.setAttribute('aria-pressed',String(active));
    button.dataset.date=iso(d);
    if (isToday) button.setAttribute('aria-current','date');
    if (grid) button.textContent = dt.getUTCDate();
    else {
      const weekday = fmt(d,{weekday:'short'});
      const month = fmt(d,{month:'short'}).replace('.','');
      button.append(el('strong','',dt.getUTCDate()), el('small','',dt.getUTCDate()===1 ? month : weekday));
      button.tabIndex = active ? 0 : -1;
    }
    button.addEventListener('click',()=>{
      if (grid) byId('picker').close();
      selectDate(d,!grid);
    });
    return button;
  }
  function renderRail() {
    byId('month').textContent = monthText(day)+' '+new Date(day).getUTCFullYear();
    const fragment = document.createDocumentFragment();
    for(let i=-31;i<=31;i++) fragment.append(dayButton(day+i*dayMs,false));
    rail.replaceChildren(fragment);
    centerDay();
  }
  function persist() {
    if (!/^https?:$/.test(location.protocol)) return;
    const url = new URL(location.href);
    url.searchParams.set('zone',zone);
    url.searchParams.set('date',iso(day));
    try { history.replaceState(null,'',url); } catch { /* Изолированное превью. */ }
  }
  function selectDate(d,focus=false) {
    day=d;
    renderRail();
    renderEvents();
    if (focus) rail.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    persist();
  }
  function updateZone() {
    const oasis = zone==='oasis';
    document.body.dataset.zone=zone;
    byId('zone').setAttribute('aria-checked',String(oasis));
    byId('swap').firstElementChild.textContent = 'Посмотреть расписание пространства '+(oasis?'Аква':'Оазис');
    renderEvents();
  }
  function switchZone() {
    zone=zone==='aqua' ? 'oasis' : 'aqua';
    updateZone();
    centerDay();
    persist();
  }
  function paintMonth() {
    byId('pickerTitle').textContent=monthText(calMonth)+' '+new Date(calMonth).getUTCFullYear();
    const grid=byId('grid');
    grid.replaceChildren();
    for (const name of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']) grid.append(el('span','',name));
    for (let d=calMonth;d<firstOfMonth(calMonth,1);d+=dayMs) {
      const btn=dayButton(d,true);
      if (d===calMonth) btn.style.gridColumnStart=(new Date(d).getUTCDay()+6)%7+1;
      grid.append(btn);
    }
  }
  byId('zone').onclick=switchZone;
  byId('swap').onclick=()=>{
    switchZone();
    byId('zone').focus({preventScroll:true});
    byId('controls').scrollIntoView({block:'start'});
  };
  byId('prev').onclick=()=>selectDate(day-dayMs);
  byId('next').onclick=()=>selectDate(day+dayMs);
  byId('now').onclick=()=>selectDate(today());
  byId('calendar').onclick=()=>{
    calMonth=firstOfMonth(day);
    paintMonth();
    byId('picker').showModal();
  };
  byId('earlier').onclick=()=>{calMonth=firstOfMonth(calMonth,-1);paintMonth()};
  byId('later').onclick=()=>{calMonth=firstOfMonth(calMonth,1);paintMonth()};
  byId('calNow').onclick=()=>{byId('picker').close();selectDate(today())};
  rail.addEventListener('keydown',e=>{
    if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
    e.preventDefault();
    selectDate(day+(e.key==='ArrowRight'?1:-1)*dayMs,true);
  });
  for (const dlg of document.querySelectorAll('dialog')) {
    dlg.addEventListener('click',e=>{
      const r=dlg.getBoundingClientRect();
      if (e.target===dlg && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dlg.close();
    });
  }
  new ResizeObserver(centerDay).observe(rail);
  renderRail();
  updateZone();
})();
