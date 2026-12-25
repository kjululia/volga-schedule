const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('calendar.html','utf8'),js=fs.readFileSync('schedule.js','utf8');
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.dataset={}; this.style={setProperty(n,v){this[n]=v}};this.attr={};this.clientWidth=376;this.calls={};}
 append(...nodes){for(const node of nodes)node.tag==='fragment'?this.append(...node.children):this.children.push(node)}
 replaceChildren(...nodes){this.children=[]; this.append(...nodes)}
 setAttribute(name,val){this.attr[name]=val}
 querySelector(s){if(s==='.price')return this.children.find(n=>n.className==='price');assert.match(s,/aria-pressed/);return this.children.find(n=>n.attr['aria-pressed']==='true')}
 getBoundingClientRect(){return {width:64}}
 addEventListener(name,fn){this.calls[name]=fn}
 click(){(this.calls.click||this.onclick)({target:this})}
 close(){this.open=false}
 showModal(){this.open=true}
 scrollIntoView(){}
 focus(){}
 get firstElementChild(){return this.children[0]}
}
function setup(query,source,poster=false){
 const page=poster ? fs.readFileSync("index.html","utf8") : html;
 const ids=Object.fromEntries([...page.matchAll(/id="([\w-]+)"/g)].map(m=>[m[1],new Element(m[1])]));
 ids.swap.append(new Element('span'));
 const document={body:new Element('body'),getElementById(i){assert(ids[i],i);return ids[i]},createElement:t=>new Element(t),createDocumentFragment:()=>new Element('fragment'),querySelectorAll:()=>[ids.picker,ids.about]};
 const ctx={document,URLSearchParams,URL,location:{protocol:'https:',search:query,href:'https://test.invalid/' + query},history:{replaceState(a,b,url){ids.url=url}},getComputedStyle:()=>({columnGap:'7px'}),ResizeObserver:class {observe(){}}};
 vm.runInNewContext((poster?fs.readFileSync('posters.js','utf8')+';':'')+(source||fs.readFileSync('data.js','utf8'))+'\n;'+js,ctx);
 return ids;
}
let u=setup('');
const date=()=>u.days.children.find(c=>c.attr['aria-pressed']==='true').dataset.date;
const initial=date();
assert.equal(u.days.children.length,63);assert.equal(u.events.children.length,13);
u.next.click();assert.notEqual(initial,date());assert.equal(u.events.children.length,9);u.prev.click();assert.equal(initial,date());u.days.children[34].click();const chosen=date();assert.notEqual(initial,chosen);
u.zone.click();assert.equal(chosen,date());assert.equal(u.zone.attr['aria-checked'],'true');assert.equal(u.url.searchParams.get('zone'),'oasis');
u.swap.click();assert.equal(u.zone.attr['aria-checked'],'false');assert.equal(chosen,date());u.now.click();assert.equal(initial,date());
for(const n of u.events.children){n.click();assert.equal(u.about.open,true);assert.ok(u.desc.textContent.length);u.about.close()}
u.events.children[9].click();assert(u.price.textContent.includes('500'));u.about.close();
u.calendar.click();assert(u.picker.open);u.earlier.click();u.later.click();u.calNow.click();assert(!u.picker.open);assert.equal(date(),initial);
u=setup('?date=2026-12-31&zone=oasis');assert.equal(date(),'2026-12-31');u.next.click();assert.equal(date(),'2027-01-01');assert.equal(u.zone.attr['aria-checked'],'true');u.prev.click();assert.equal(date(),'2026-12-31');
u=setup('?date=2028-02-28');u.next.click();assert.equal(date(),'2028-02-29');u.calendar.click();assert.equal(u.grid.children.length,36);u.later.click();u.grid.children[7].click();assert.equal(date(),'2028-03-01');assert.equal(u.events.children[0].className,'empty');
u=setup('?date=2026-11-30','const timetable={demo:false,dates:{"2026-11-30":{aqua:[],oasis:[["10:20","Проверка","Зал","care","Текст",null]]}}};');assert.equal(u.demo.hidden,true);assert.match(u.events.children[0].textContent,/практик нет/);u.zone.click();u.events.children[0].click();assert.equal(u.price.textContent,'Цена уточняется');u.next.click();assert.match(u.events.children[0].textContent,/пока не опубликовано/);
assert.equal((html.match(/href="https:\/\/volgatermy.ru\/visit\/"/g)||[]).length,4);
u=setup('');
assert.equal(u.nearby.children.length,3);
assert.equal(u.layout.dataset.compact,'false');
assert.equal(new Set(u.nearby.children.map(day=>day.children[1].children.map(line=>line.children[1].textContent).join(','))).size,3);
for (let i=0; i<3; i++){
 const preview=u.nearby.children[i];
 const short=preview.children[1].children.map(n=>[n.children[0].textContent,n.children[1].textContent]);
 preview.click();
 assert.equal(u.events.children.length,9);
 for(const [time,title] of short) assert(u.events.children.some(n=>n.children[0].textContent===time&&n.children[1].textContent===title));
 u.now.click();
}
assert.equal(u.nearby.children[0].children[1].children.length,5);
assert.equal(u.nearby.children[0].children[2].textContent,'Ещё 4 практики');
assert.equal(u.nearby.children[1].children[2].textContent,'Ещё 4 практики');
for(const [i,n] of [13,5,4,4].entries()) {
 u.parts.children[i].click();
 assert.equal(u.events.children.length,n);
 assert.equal(u.parts.children[i].attr['aria-pressed'],'true');
}
u.nearby.children[0].click();
assert.equal(u.events.children.length,9);
assert.equal(u.parts.children[0].attr['aria-pressed'],'true');
assert.equal(u.isToday.hidden,true);
u.prev.click();assert.equal(date(),initial);
u.toOasis.click();assert.equal(u.events.children.length,4);assert.equal(u.layout.dataset.compact,'true');
u.toOasis.click();assert.equal(u.events.children.length,4);assert.equal(u.layout.dataset.compact,'true');
u.toAqua.click();assert.equal(u.events.children.length,13);
u.otherMonth.click();assert.equal(date().slice(-2),'01');
assert.equal(u.otherMonth.attr['aria-pressed'],'true');
u.month.click();assert.equal(date(),initial);
assert.equal(u.slots.children.length,12);
u.showTimes.click();assert.equal(u.showTimes.attr['aria-expanded'],'true');
u.slots.children.find(t=>t.textContent==='11:30').click();
assert.equal(u.events.children.length,2);
assert.equal(u.events.children[0].children[0].textContent,'11:30');
assert.equal(u.events.children[1].children[0].textContent,'11:30');
assert.equal(u.showTimes.attr['aria-expanded'],'false');
u.clearSlot.click();assert.equal(u.events.children.length,13);
u.slots.children[2].click();u.next.click();assert(u.clearSlot.hidden);u.now.click();
u.slots.children[3].click();u.zone.click();assert.equal(u.events.children.length,4);u.zone.click();
u.openMenu.click();assert(u.menu.open);u.menu.close();
u.mobileMenu.click();assert(u.menu.open);u.menu.close();
u.capacity.click();assert(u.status.open);
for(const [,file] of html.matchAll(/(?:src|srcset|href)="(assets\/[^"?]*)/g)) assert(fs.existsSync(file),file);
console.log('PASS',initial,'arrows, calendar, today, crossover, leap day, zones, dialogs, prices, missing vs empty schedule, four purchase links, menu, mobile shortcuts, filters, previews, local assets');

// Проверка виджета с тем же SVG, который используется в шапке терм.
async function checkMeter() {
 const occ=fs.readFileSync('occupancy.js','utf8');
 const ids={},listeners={};let heartbeat;
 const document={hidden:false,getElementById(id){return ids[id] ||= new Element(id)},addEventListener(key,fn){listeners[key]=fn},querySelector(){return null}};
 let at=Date.now();
 class Clock extends Date{static now(){return at}}
 const ctx={document,Date:Clock,location:{protocol:'https:',hostname:'example.invalid'},AbortController,
   setInterval(cb){heartbeat=cb},setTimeout,clearTimeout,
   fetch:async()=>({ok:true,text:async()=>'<text x="18" class="scs-header-loaded-svg__percentage">53%</text>'})};
 vm.runInNewContext(occ,ctx);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(ids.percent.textContent,'53%');assert.equal(ids.progress.style.strokeDashoffset,'47');
 function supply(percent){listeners['volga:occupancy']({detail:{percent,measuredAt:new Date(at).toISOString()}})}
 supply(0);assert.equal(ids.percent.textContent,'0%');assert.equal(ids.progress.style.strokeDashoffset,'100');
 supply(100);assert.equal(ids.percent.textContent,'100%');assert.equal(ids.progress.style.strokeDashoffset,'0');
 supply(111);assert.equal(ids.percent.textContent,'100%');
 at+=16*60000;await heartbeat();assert.equal(ids.percent.textContent,'?');
 console.log('PASS occupancy: source, 0%, 53%, 100%, invalid values, expired data');
}
checkMeter().catch(err=>{console.error(err);process.exitCode=1});

for (const zone of ['aqua','oasis']){
 u=setup('?zone='+zone,null,true);
 assert.equal(u.events.children.length,zone==='aqua'?13:4);
 for (let i=0;i<4;i++) {
   let selected=date();
   for(const event of u.events.children) {
     const picture=event.children.at(-1);
     assert(fs.existsSync(picture.src),picture.src);
     event.click();assert.equal(u.practiceImage.src,picture.src);
     assert.ok(u.when.textContent.endsWith(event.children[0].textContent));u.about.close();
   }
   assert.equal(selected,date());u.next.click();
 }
 u.now.click();assert.equal(initial,date());
 const [active,other]=zone==='aqua' ? [u.toAqua,u.toOasis] : [u.toOasis,u.toAqua];
 assert.equal(active.attr['aria-pressed'],'true');
 active.click();assert.equal(active.attr['aria-pressed'],'true');
 other.click();assert.equal(initial,date());assert.equal(other.attr['aria-pressed'],'true');
 other.click();assert.equal(other.attr['aria-pressed'],'true');assert.equal(active.attr['aria-pressed'],'false');
 u.swap.click();assert.equal(initial,date());assert.equal(active.attr['aria-pressed'],'true');
 if (zone==='aqua') {
   u.slots.children[3].click();assert.equal(u.events.children.length,2);
   active.click();assert.equal(u.events.children.length,2);
   u.parts.children[3].click();assert.equal(u.events.children.length,4);
 }
}
console.log('PASS photo schedule: one selected day, both zones, date changes, matching photos, exact time and evening filters');
