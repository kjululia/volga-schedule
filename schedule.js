'use strict';
(() => {
  const poster=typeof posters!=='undefined';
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
  let monthBase = firstOfMonth(day);
  let period = 0;
  let timeChoice = '';
  let expandedTimes = false;
  function showTimes(open) {
    expandedTimes = open;
    byId('quick').dataset.expanded=String(open);
    byId('showTimes').setAttribute('aria-expanded',String(open));
  }
  function chooseTime(value) {
    timeChoice=value;
    period=0;
    showTimes(false);
    renderEvents();
    if (typeof window==='undefined') return;
    if (poster) {
      byId('showTimes').focus({preventScroll:true});
      if(byId('program').getBoundingClientRect().top<0) byId('dateBar').scrollIntoView({block:'start'});
    } else if(window.matchMedia('(max-width:999px)').matches) {
      byId('showTimes').focus({preventScroll:true});
      byId('days').scrollIntoView({block:'start'});
    } else {
      const current=byId('slots').querySelector('[aria-pressed=true]');
      (current || filters[0]).focus({preventScroll:true});
      if(byId('program').getBoundingClientRect().top<0) byId('program').scrollIntoView({block:'start'});
    }
  }
  function paintTimes(list) {
    const times=[...new Set((list||[]).map(row=>row[0]))];
    if(!poster) byId('quickZone').textContent=names[zone];
    byId('timesDate').textContent=dayText(day);
    byId('timeLabel').textContent=timeChoice?'Время начала · '+timeChoice:'Выбрать время';
    byId('showTimes').hidden=!times.length;
    if(poster) byId('timeLabel').textContent=timeChoice||'Время';
    else byId('noTimes').hidden=!!times.length;
    byId('resetTime').hidden=byId('clearSlot').hidden=!timeChoice;
    byId('clearSlot').textContent=timeChoice ? 'Начало в '+timeChoice+'   ×' : '';
    const box=byId('slots');
    box.replaceChildren();
    for(const time of times) {
      const n=list.filter(row=>row[0]===time).length;
      const button=el('button','slot-time',time);
      button.type='button';
      button.setAttribute('aria-label',time+', '+plural(n));
      button.setAttribute('aria-pressed',String(time===timeChoice));
      button.setAttribute('aria-controls','events');
      button.onclick=()=>chooseTime(time===timeChoice?'':time);
      box.append(button);
    }
  }
  byId('showTimes').onclick=()=>showTimes(!expandedTimes);
  byId('clearSlot').onclick=byId('resetTime').onclick=()=>chooseTime('');
  const periods = ['Весь день','Утро','День','Вечер'];
  function periodOf([time]) {
    const hour = Number(time.split(':')[0]);
    return hour < 12 ? 1 : hour < 17 ? 2 : 3;
  }
  const filters = periods.map((label, index)=>{
    const button = el('button','filter',label);
    button.type = 'button';
    button.setAttribute('aria-controls','events');
    button.onclick=()=>{
      period = index;
      timeChoice='';
      showTimes(false);
      renderEvents();
    };
    byId('parts').append(button);
    return button;
  });
  byId('demo').hidden = !timetable.demo;
  function rows(date=day) {
    const stored = timetable.dates[iso(date)]?.[zone];
    if (Array.isArray(stored)) return stored;
    if (!timetable.demo) return null;
    // Три состояния демо: полный день, короткая программа и дата без публикации.
    const delta = Math.round((date-today())/dayMs);
    if (Math.abs(delta)>14) return null;
    if(zone==='aqua' && timetable.nextDays?.[delta-1]) return timetable.nextDays[delta-1];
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
    if(poster) posters.preview(data,byId('practiceImage'));
    trigger.focus({preventScroll:true});
    byId('about').showModal();
  }
  function renderNearby(previewSize) {
    // Карточки дают обзор всего дня, включая вечер. По нажатию открывается полный день.
    const wrap = byId('nearby');
    wrap.replaceChildren();
    for(let i=1; i<=3; i++){
      const date=day+dayMs*i;
      const all=rows(date);
      const button=el('button','preview');
      button.type='button';
      button.setAttribute('aria-controls','program');
      button.setAttribute('aria-label','Открыть '+dayText(date)+(all?.length?', '+plural(all.length):''));
      const heading=el('span','preview-head');
      heading.append(el('strong','',new Date(date).getUTCDate()),
        el('span','',fmt(date,{weekday:'short'})+' · '+fmt(date,{month:'short'}).replace('.','')));
      button.append(heading);
      const slots=el('span','preview-list');
      const limit=Math.min(previewSize, all?.length || 0);
      if (!limit) slots.append(el('span','unscheduled', all?'Нет практик':'Пока нет расписания'));
      for(let j=0; j<limit; j++) {
        const pos=Math.round(j*(all.length-1)/Math.max(1,limit-1));
        const [time,title,,,,cost]=all[pos];
        const line=el('span','slot');
        const clock=el('time','',time);
        clock.dateTime=time;
        line.append(clock,el('span','',title));
        if (cost!==0) line.append(el('b','',priceText(cost)));
        slots.append(line);
      }
      const left = (all?.length||0)-limit;
      button.append(slots, el('span','more',left?'Ещё '+plural(left):'Подробнее'));
      button.onclick=()=>{
        selectDate(date);
        byId('selected').focus({preventScroll:true});
        byId('controls').scrollIntoView({block:'nearest'});
      };
      wrap.append(button);
    }
  }
  function renderEvents() {
    const all = rows();
    const list = timeChoice ? all?.filter(row=>row[0]===timeChoice) :
      period ? all?.filter(data=>periodOf(data)===period) : all;
    paintTimes(all);
    const size = list?.length || 0;
    byId('layout').dataset.compact=String(size<=7);
    byId('layout').dataset.filtered=String(!!timeChoice || period!==0);
    if(!poster) renderNearby(size>11 ? 5 : size<=7 ? 2 : 3);
    if(!poster) byId('isToday').hidden=day!==today();
    filters.forEach((button,index)=>{
      button.setAttribute('aria-pressed',String(!timeChoice && index===period));
    });
    byId('parts').hidden=!all?.length;
    byId('count').hidden=!all?.length;
    byId('selected').textContent = dayText(day);
    if(poster) byId('events').dataset.size=String(size);
    byId('zoneName').textContent = names[zone];
    byId('count').textContent = list ? plural(list.length) : '';
    const box = byId('events');
    box.replaceChildren();
    if (all?.length && !list?.length) {
      const empty=el('div','empty','В это время практик нет. ');
      const reset=el('button','reset','Посмотреть весь день');
      reset.onclick=()=>{filters[0].click();filters[0].focus()};
      empty.append(reset);
      box.append(empty);
      return;
    }
    if (!list?.length) {
      const empty = el('p','empty',list ? 'На этот день практик нет. Выберите другую дату.' :
        'Расписание на эту дату пока не опубликовано. Уточните программу на ресепшене по телефону ');
      if (!list) empty.append(phone(),'.');
      box.append(empty);
      return;
    }
    let order = 0;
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
      if(poster) posters.decorate(btn,data,order++,timetable.demo);
      btn.addEventListener('click',()=>openPractice(data,btn));
      box.append(btn);
    }
  }
  const rail = byId('days');
  function centerDay() {
    const item = rail.querySelector('[aria-pressed="true"]');
    if (!item) return;
    const w = item.getBoundingClientRect().width + parseFloat(getComputedStyle(rail).columnGap);
    rail.scrollLeft = 31*w - (rail.clientWidth - item.getBoundingClientRect().width)/2;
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
    button.dataset.listed=String(!!rows(d)?.length);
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
    const current = firstOfMonth(day);
    if(current!==monthBase && current!==firstOfMonth(monthBase,1)) {
      monthBase = current < monthBase ? current : firstOfMonth(current,-1);
    }
    if(poster) byId('monthLabel').textContent=monthText(day)+' '+new Date(day).getUTCFullYear();
    else ['month','otherMonth'].forEach((id, i)=>{
      const start = firstOfMonth(monthBase,i);
      const button = byId(id);
      button.textContent = monthText(start);
      button.setAttribute('aria-label',monthText(start)+' '+new Date(start).getUTCFullYear());
      button.setAttribute('aria-pressed', String(current===start));
      button.onclick=()=>{
        if (current===start) return centerDay();
        selectDate(firstOfMonth(today())===start ? today() : start);
      };
    });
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
    timeChoice='';
    showTimes(false);
    period=0;
    renderRail();
    renderEvents();
    if (focus) rail.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    persist();
  }
  function updateZone() {
    const oasis = zone==='oasis';
    document.body.dataset.zone=zone;
    if(!poster) byId('zone').setAttribute('aria-checked',String(oasis));
    byId('toAqua').setAttribute('aria-pressed',String(!oasis));
    byId('toOasis').setAttribute('aria-pressed',String(oasis));
    byId('swap').firstElementChild.textContent = 'Посмотреть расписание пространства '+(oasis?'«Аква»':'«Оазис»');
    period=0;
    timeChoice='';
    showTimes(false);
    renderRail();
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
  for(const id of ['openMenu','mobileMenu']) byId(id).onclick=()=>byId('menu').showModal();
  byId('capacity').onclick=()=>byId('status').showModal();
  for(const [id, target] of [['toOasis','oasis'],['toAqua','aqua']]) {
    byId(id).onclick=()=>{
      if(zone!==target) switchZone();
      if(!poster) byId('controls').scrollIntoView({block:'start'});
    };
  }
  if(!poster) byId('zone').onclick=switchZone;
  if(poster && typeof window!=='undefined'){
    const quick=byId('quick');
    document.addEventListener('pointerdown',e=>{
      if(expandedTimes && !quick.contains(e.target))showTimes(false);
    });
    document.addEventListener('keydown',e=>{
      if(expandedTimes && e.key==='Escape'){
        showTimes(false);
        byId('showTimes').focus();
      }
    });
  }
  byId('swap').onclick=()=>{
    switchZone();
    const activeTab = zone==='aqua' ? 'toAqua' : 'toOasis';
    byId(poster ? activeTab : 'zone').focus({preventScroll:true});
    byId('controls').scrollIntoView({block:'start'});
  };
  byId('prev').onclick=()=>selectDate(day-dayMs);
  byId('next').onclick=()=>selectDate(day+dayMs);
  byId('now').onclick=()=>{monthBase=firstOfMonth(today());selectDate(today())};
  byId('calendar').onclick=()=>{
    const pad=typeof window!=='undefined' && window.volgaPad;
    const dialog=byId('picker');
    dialog.dataset.pad=String(!!pad);
    byId('padMount').hidden=!pad;
    byId('nativeCalendar').hidden=!!pad;
    calMonth=firstOfMonth(day);
    paintMonth();
    dialog.showModal();
    if (pad) {
      pad.open({day:iso(day),today:iso(today()),zone:names[zone],select:key=>{
        dialog.close();
        selectDate(Date.parse(key+'T00:00:00Z'));
      }});
    }
  };
  byId('picker').addEventListener('close',()=>{
    if(typeof window!=='undefined') window.volgaPad?.close();
  });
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
  updateZone();
})();
