'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width:760px)');
const icons = {
  sound:'M3 9h4l5-4v14l-5-4H3z M16 8.5a5 5 0 0 1 0 7 M19 5a9.5 9.5 0 0 1 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5',
  play:'<path fill="currentColor" d="M5 4Q5 1 8 3L21 11Q23 12 21 13L8 21Q5 23 5 20Z" stroke="none"/>',
  pause:'<path d="M7 4v16M17 4v16" stroke-width="5"/>',
  full:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  shrink:'M10 4v6H4m10-6v6h6m-6 10v-6h6m-10 6v-6H4',
  prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',arrow:'M3 12h17m-7-7 7 7-7 7',
  code:'M7 6.5 1.5 12 7 17.5m10-11 5.5 5.5-5.5 5.5M14.4 3l-5 18',
  cloud:'<path fill="currentColor" stroke="none" d="M6 20a5.6 5.6 0 0 1-.7-11.2A7.4 7.4 0 0 1 19.6 10 5 5 0 0 1 19 20z"/>',
  server:'M4 3.5h16q1.5 0 1.5 1.5v4q0 1.5-1.5 1.5H4Q2.5 10.5 2.5 9V5Q2.5 3.5 4 3.5zM4 13.5h16q1.5 0 1.5 1.5v4q0 1.5-1.5 1.5H4q-1.5 0-1.5-1.5v-4q0-1.5 1.5-1.5zM6 7h.4M6 17h.4M15 7h3m-3 10h3',
  lock:'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2zM12 14v3',
  reload:'M19.5 9A8 8 0 1 0 20 15M20 4v6h-6',
  globe:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/>',
  shield:'M12 2q4 3 9 3 0 13-9 17Q3 18 3 5q5 0 9-3zm-4 10 3 3 5-6',
  branch:'<circle cx="6" cy="5" r="2.6"/><circle cx="6" cy="19" r="2.6"/><circle cx="18" cy="6" r="2.6"/><path d="M6 8v8m12-7q0 6-5 6t-5 2"/>',
  disk:'<ellipse cx="12" cy="6" rx="9" ry="4"/><path d="M3 6v12a9 4 0 0 0 18 0V6M3 12a9 4 0 0 0 18 0"/>',
  alert:'M10.5 4Q12 1 13.5 4L22 19Q23 21 20 21H4Q1 21 2 19ZM12 10v4m0 3v.1',
  close:'M6 6l12 12M6 18 18 6',
  browser:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M2 9h20M6 6.5h.2M9 6.5h.2"/>',
  check:'M4 12l5 5L20 6'
};
function icon(name) {
  const shape = icons[name];
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+
    (shape.startsWith('<') ? shape : '<path d="'+shape+'"/>')+'</svg>';
}
all('[data-icon]').forEach(i => i.innerHTML = icon(i.dataset.icon));

// Заливка повторяет линию графика в макете приложения.
const trend=$('#trend');
trend.insertAdjacentHTML('beforebegin','<path class="area" d="'+trend.getAttribute('d')+'V122H7Z" fill="url(#area)"/>');

const connector='<svg class="wires" viewBox="0 0 100 16" aria-hidden="true"><path d="M0 8H98"/></svg>';
all('.cut>div:not(:last-child), #nodes button:not(:last-child)').forEach((el,i) => {
  el.insertAdjacentHTML(i<3?'beforeend':'afterend',connector);
});
function positionLines(){
  all('#nodes .wires').forEach((svg,n)=>{
    const b=svg.previousElementSibling;
    svg.style.left=(19.25+20.5*n)+'%';
    svg.style.top=mobile.matches ? (b.offsetTop+b.offsetHeight+svg.nextElementSibling.offsetTop)/2+'px' : '';
  });
}
positionLines();
window.addEventListener('resize',positionLines);
all('.wires').forEach(svg => {
  svg.setAttribute('aria-hidden','true');
  for(const path of svg.querySelectorAll('path')){
    path.setAttribute('pathLength','100');
    const pulse=path.cloneNode();
    pulse.classList.add('packet');
    path.classList.add('trace');
    svg.append(pulse);
    if(svg.matches('.orbit,.network svg')) continue;
    svg.insertAdjacentHTML('beforeend','<path class="tip" d="M91 2l7 6-7 6"/>');
  }
});

// Состояние пружины сохраняется при каждой смене цели.
class Spring {
  constructor(value,render,response=.36) {
    this.x=this.target=value; this.v=0; this.render=render;
    this.w=2*Math.PI/response; this.frame=0; this.render(value);
  }
  stop(){ cancelAnimationFrame(this.frame); this.frame=0 }
  set(x){ this.stop(); this.target=this.x=x; this.v=0; this.render(x) }
  to(target,damping=1,v=this.v){
    if(reduced.matches) return this.set(target);
    this.target=target; this.damping=damping; this.v=v;
    if(!this.frame) { this.last=performance.now(); this.tick(this.last) }
  }
  tick=(time)=>{
    let remaining=clamp((time-this.last)/1000,0,.065);
    this.last=time;
    while(remaining>0){
      const dt=Math.min(remaining,1/240);
      this.v+=((this.target-this.x)*this.w*this.w-2*this.damping*this.w*this.v)*dt;
      this.x+=this.v*dt;
      remaining-=dt;
    }
    if(Math.abs(this.target-this.x)<.0004 && Math.abs(this.v)<.005) return this.set(this.target);
    this.render(this.x); this.frame=requestAnimationFrame(this.tick);
  }
}
const pulses=new WeakMap();
function highlight(el){
  if(!pulses.has(el)) pulses.set(el,new Spring(1,x=>{
    el.style.opacity=.66+.34*x; el.style.scale=.972+.028*x;
  }));
  const s=pulses.get(el);
  s.to(1,1,-29);
}

// Все звуки создаются локально. До первого жеста аудиоконтекста нет.
let audio,master,bed,air, sound=true,ambient=false;
function unlock(){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC) return;
  if(!audio){
    audio=new AC({latencyHint:'interactive'});
    master=audio.createGain(); master.connect(audio.destination);
    bed=audio.createGain(); bed.gain.value=0; bed.connect(master);
    air=audio.createBuffer(1,Math.floor(audio.sampleRate*.32),audio.sampleRate);
    const data=air.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    for(const f of [73.42,110,146.97]){
      const o=audio.createOscillator(); o.frequency.value=f; o.connect(bed); o.start();
    }
  }
  if(audio.state==='suspended') audio.resume().catch(()=>{});
}
function cue(type='select',n=0){
  if(!audio||!sound) return;
  const t=audio.currentTime;
  function note(f,volume,length,attack=.006,fall=1){
    const o=audio.createOscillator(), g=audio.createGain();
    o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(f*fall,t+length);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(volume,t+attack);
    g.gain.exponentialRampToValueAtTime(.00001,t+length);
    o.connect(g); g.connect(master); o.start(t); o.stop(t+length);
  }
  if(type==='page'){
    note(390,.085,.065,.002,.32);
    const noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain();
    noise.buffer=air; filter.type='bandpass';filter.Q.value=.72;
    filter.frequency.setValueAtTime(550,t);filter.frequency.exponentialRampToValueAtTime(2400,t+.28);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.031,t+.065);
    g.gain.exponentialRampToValueAtTime(.0001,t+.31);
    noise.connect(filter);filter.connect(g);g.connect(master);noise.start(t);
    if(n===9) [293.66,369.99,440,587.33].forEach(f=>note(f,.037,1.9,.05));
  } else {
    const f=[440,493.88,554.37,659.25,739.99][n%5];
    note(f,.055,.34);note(f*2,.011,.18);
  }
}
window.addEventListener('pointerdown',unlock,true);
window.addEventListener('keydown',unlock,true);
function toggleSound(){
  sound=!sound;
  $('#sound').setAttribute('aria-pressed',sound);
  $('#sound i').innerHTML=icon(sound?'sound':'muted');
  if(master) master.gain.setTargetAtTime(sound?1:0,audio.currentTime,.009);
  cue();
}
$('#sound').onclick=toggleSound;
const toggle=new Spring(0,x=>$('#ambient b').style.setProperty('--switch',x*86+'%'));
$('#ambient').onclick=()=>{
  ambient=!ambient;
  $('#ambient').setAttribute('aria-checked',ambient);
  toggle.to(+ambient);
  if(bed) bed.gain.setTargetAtTime(ambient?.012:0,audio.currentTime,.18);
  cue('select',ambient?2:0);
};

const cases=[
  ['globe','GitHub Pages','Достаточно готовых файлов. Всё работает в браузере.',[
    'HTML задаёт структуру страницы, CSS отвечает за оформление.',
    'JavaScript в браузере может провести тест или посчитать результат.',
    'Для визитки и открытых уроков этого хватит.',
    'Учебный сайт из открытого репозитория можно разместить бесплатно.']],
  ['server','Свой сервер (VPS)','GitHub Pages не запускает серверный код. Для кабинета выберем VPS.',[
    'Сервер проверяет, кто вошёл и какие данные ему доступны.',
    'Через API кабинет запрашивает статистику из базы данных.',
    'Пользователь загружает файлы. Сервер проверяет их и сохраняет.',
    'Фоновая задача готовит отчёт, даже если ты закрыл вкладку.']]
];
const steps=[
  ['Открываем кабинет','Браузер находит адрес сайта через DNS и открывает страницу по HTTPS. После входа кабинет запрашивает статистику за неделю.','https://myapp.site\nGET /api/stats?days=7'],
  ['Кто отвечает за домен?','У регистратора укажи оба NS-сервера из Cloudflare. Сам запрос к приложению через регистратора не идёт.','NS  →  первый из Cloudflare\nNS  →  второй из Cloudflare'],
  ['Куда вести запрос?','A-запись связывает имя с учебным IP. Включи оранжевое облако (прокси), чтобы браузер подключался к Cloudflare.','A   @   203.0.113.42\nПрокси включён · Orange Cloud'],
  ['Кто принимает HTTPS?','В Caddyfile укажи домен и внутренний порт приложения. Проверь сертификат на VPS и выбери строгую проверку в Cloudflare.','myapp.site {\n  reverse_proxy localhost:4175\n}'],
  ['Откуда цифры на графике?','На порту 4175 работает server.mjs. Он проверяет права пользователя, читает данные из базы и возвращает число посетителей.','GET /api/stats?days=7\nHTTP/1.1 200 OK\n{ "visitors": 1284 }']
];
const choices=[
  ['globe','GitHub Pages','+ Cloudflare · 0 ₽/мес.','Для открытого учебного сайта хватит бесплатных тарифов. Свой домен оплачивается отдельно. Если своего домена нет, начни с адреса GitHub Pages без Cloudflare.'],
  ['server','Свой VPS','+ Caddy, домен и Cloudflare','Запусти server.mjs на порту 4175. Сервер проверит вход и запросит статистику из базы. Фоновые задачи смогут работать по расписанию.'],
  ['disk','VPS и хранилище','+ Caddy, домен, Cloudflare и R2','Оставь API на VPS. Загружай тяжёлые файлы в Cloudflare R2 или другое объектное хранилище. Настрой права доступа и подключи CDN для общедоступных файлов.']
];
function group(id,index,render,card){
  const root=$(id),buttons=Array.from(root.querySelectorAll('button'));
  const thumb=root.matches('.segments') && new Spring(index,x=>root.firstElementChild.style.transform='translateX('+x*100+'%)');
  function select(n,initial=false){
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===n));
    if(thumb) thumb.to(n);
    render(n);
    if(!initial){ highlight($(card)); cue('select',n); resetTimer() }
  }
  buttons.forEach((b,n)=>b.onclick=()=>select(n));
  select(index,true);
  return select;
}
// Оставляем место под самый высокий вариант, чтобы кнопки не уезжали из-под пальца.
function reserveHeight(panel, fill, count) {
  const box=$(panel), parent=box.parentElement;
  let previousWidth=0;
  function size(){
    if(!box.offsetWidth || previousWidth===box.offsetWidth) return;
    previousWidth=box.offsetWidth;
    const clone=box.cloneNode(true);
    clone.setAttribute('aria-hidden','true');
    Object.assign(clone.style,{visibility:'hidden',position:'absolute',minHeight:'0',width:box.offsetWidth+'px',top:0,left:0});
    parent.append(clone);
    let tallest=0;
    for(let i=0;i<count;i++){
      fill(i,clone);
      tallest=Math.max(tallest,clone.offsetHeight);
    }
    clone.remove();
    box.style.minHeight=tallest+'px';
  }
  new ResizeObserver(size).observe(box);
  size();
}
function comparison(n,box){
  const [symbol,title,text,items]=cases[n];
  box.querySelector('.verdict i').innerHTML=icon(symbol);
  box.querySelector('h3').textContent=title;
  box.querySelector('p').textContent=text;
  box.querySelector('ul').innerHTML=items.map(x=>'<li><i>'+icon('check')+'</i>'+x+'</li>').join('');
}
function detail(n,box){
  const [title,text,code]=steps[n];
  box.querySelector('h3').textContent=title;
  box.querySelector('p').textContent=text;
  box.querySelector('pre').textContent=code;
}
function scenario(n,box){
  const [symbol,title,label,text]=choices[n];
  box.querySelector('i').innerHTML=icon(symbol);
  box.querySelector('h3').textContent=title;
  box.querySelector('b').textContent=label;
  box.querySelector('p').textContent=text;
}
reserveHeight('.comparison',comparison,cases.length);
reserveHeight('.detail',detail,steps.length);
reserveHeight('.answer',scenario,choices.length);
const setCase=group('#cases',0,n=>{
  comparison(n,$('.comparison'));
},'.comparison');
const setRoute=group('#routes',1,n=>{
  $('.route').classList.toggle('broken',n===0);
  $('.route strong').textContent=n?'HTTP 200 · Сайт открылся':'Прямой адрес не открылся';
},'.network');
const setStep=group('#nodes',0,n=>{
  detail(n,$('.detail'));
  all('#nodes .packet').forEach((el,i)=>{
    const a=el.getAnimations()[0];
    if(a) {
      a.currentTime=(4-(i-n+4)%4)*175;
      a.playbackRate=1.3;
    }
  });
},'.detail');
const setScenario=group('#scenarios',0,n=>{
  scenario(n,$('.answer'));
},'.answer');

const slides=all('section'), last=slides.length-1;
let index=0, drag=null, auto=false, since=0, timer=0;
const interval=12000;
function resetTimer(){
  since=performance.now(); $('#auto em').style.transform='scaleX(0)';
}
function autoplay(now){
  const progress=clamp((now-since)/interval,0,1);
  $('#auto em').style.transform='scaleX('+progress+')';
  if(progress>=1 && !drag && !document.hidden) go(index+1);
  if(auto) timer=requestAnimationFrame(autoplay);
}
function setAuto(enabled){
  cancelAnimationFrame(timer); auto=enabled; resetTimer();
  $('#auto').setAttribute('aria-pressed',auto);
  $('#auto i').innerHTML=icon(auto?'pause':'play');
  $('#auto span').textContent=auto?'Пауза':'Автопоказ';
  if(auto) timer=requestAnimationFrame(autoplay);
}
$('#auto').onclick=()=>{
  if(index===last) go(0); else cue();
  setAuto(!auto);
};
document.addEventListener('visibilitychange',resetTimer);
function paint(x){
  if(x<0 || x>last) {
    const edge=clamp(x,0,last);
    if(!drag) x=edge+rubberband(x-edge,.45,1);
  }
  const nearest=clamp(Math.round(x),0,last);
  document.body.classList.toggle('dark',slides[nearest].classList.contains('dark'));
  slides.forEach((slide,n)=>{
    const d=n-x, amount=Math.min(1,Math.abs(d));
    const visible=Math.abs(d)<1 || n===nearest;
    slide.style.visibility=visible?'visible':'hidden';
    if(!visible) return;
    if(n===0) slide.style.setProperty('--travel', amount);
    slide.style.transform='translate3d('+(100*d)+'%,0,0)';
    slide.style.opacity=1-.29*Math.sin(amount*Math.PI);
    const page=slide.firstElementChild;
    page.style.transform='scale('+(1-.045*amount)+')';
    page.style.opacity=1-amount*.57;
  });
}
const track=new Spring(0,paint,.39);
const dots=slides.map((slide,n)=>{
  const title=slide.querySelector('h1,h2').innerText.replace(/\s+/g,' ');
  slide.setAttribute('aria-label',(n+1)+' из 10. '+title);
  const b=document.createElement('button');
  b.title=(n+1)+'. '+title; b.setAttribute('aria-label',b.title);
  b.onclick=()=>go(n); $('#dots').append(b); return b;
});
function go(n,velocity){
  const dest=clamp(n,0,last), changed=index!==dest;
  if(drag) endCapture();
  index=dest; resetTimer();
  if(index===last) setAuto(false);
  if(changed) cue('page',index);
  slides.forEach((slide,i)=>{
    slide.inert=i!==index;
    slide.classList.toggle('active',i===index);
    dots[i].setAttribute('aria-current',i===index);
  });
  if(changed) slides[index].scrollTop=0;
  $('output strong').textContent=String(index+1).padStart(2,'0');
  $('#prev').disabled=index===0; $('#next').disabled=index===last;
  if(Math.abs(index-track.x)>1.1 && velocity===undefined){
    track.set(index); highlight(slides[index].firstElementChild);
  } else track.to(index,velocity? .8:1,velocity);
}
go(0);
const entrance=new Spring(reduced.matches?0:1,x=>{
  $('.hero').style.setProperty('--intro',x);
},.4);
requestAnimationFrame(()=>entrance.to(0));
$('#next').onclick=$('#start').onclick=()=>go(index+1);
$('#prev').onclick=()=>go(index-1);
const checks=all('#checklist button');
function updateCount(){
  const n=checks.filter(b=>b.getAttribute('aria-pressed')==='true').length;
  $('#count').textContent=n===5?'Все пять шагов отмечены.':n?'Отмечено '+n+' из 5 шагов.':'Отмечай шаги по мере готовности.';
}
function mark(b,i,done){
  b.setAttribute('aria-pressed',done);
  b.querySelector('i').innerHTML=done?icon('check'):i+1;
}
checks.forEach((b,i)=>{
  mark(b,i,false);
  b.onclick=()=>{
    mark(b,i,b.getAttribute('aria-pressed')!=='true');
    updateCount(); highlight(b.querySelector('i')); cue('select',i);
  };
});
$('#restart').onclick=()=>{
  checks.forEach((b,i)=>mark(b,i,false)); updateCount();
  setCase(0,true);setRoute(1,true);setStep(0,true);setScenario(0,true);go(0);
};
async function fullscreen(){
  try{
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    cue();
  } catch {
    $('#full').title='Полный экран недоступен в этом браузере';
    $('#full').setAttribute('aria-label',$('#full').title);
  }
}
$('#full').onclick=fullscreen;
document.addEventListener('fullscreenchange',()=>{
  const large=!!document.fullscreenElement;
  $('#full i').innerHTML=icon(large?'shrink':'full');
  $('#full').title=large?'Выйти из полного экрана (F)':'Полный экран (F)';
  $('#full').setAttribute('aria-label',$('#full').title);
});
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey) return;
  if(e.code==='Space' && e.target.matches('button:focus-visible') && !e.target.closest('nav')) return;
  switch(e.code){
    case 'ArrowLeft': go(index-1); break;
    case 'Space': case 'ArrowRight': go(index+1); break;
    case 'KeyM': if(!e.repeat) toggleSound(); break;
    case 'KeyF': if(!e.repeat) fullscreen(); break;
    default:return;
  }
  e.preventDefault();
});

function project(v,d=.998){ return (v/1000)*d/(1-d) }
function rubberband(x,width,c=.55){ return x*width*c/(width+c*Math.abs(x)) }
const stage=$('main');
function endCapture(){
  const id=drag.id; drag=null;
  if(stage.hasPointerCapture(id)) stage.releasePointerCapture(id);
}
stage.addEventListener('pointerdown',e=>{
  if(!e.isPrimary || e.button!==0 || e.target.closest('button,pre,code')) return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,history:[],moving:false};
  drag.history.push([e.timeStamp,e.clientX]);
});
stage.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId) return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moving){
    if(Math.max(Math.abs(dx),Math.abs(dy))<9) return;
    if(Math.abs(dy)>Math.abs(dx)) return endCapture();
    stage.setPointerCapture(e.pointerId);
    drag.moving=true; drag.from=track.x; track.stop();
  }
  const w=stage.clientWidth,raw=drag.from*w-dx,bound=clamp(raw,0,last*w);
  drag.position=(bound+rubberband(raw-bound,w))/w;
  if(!reduced.matches) track.set(drag.position);
  drag.history.push([e.timeStamp,e.clientX]);
  while(drag.history.length>2 && drag.history[0][0]<e.timeStamp-95) drag.history.shift();
});
function release(e){
  if(!drag || drag.id!==e.pointerId) return;
  const {moving,history,from,position}=drag;
  endCapture();
  if(!moving) return;
  if(e.type!=='pointerup') return go(index,0);
  const [time,start]=history[0];
  const v=e.timeStamp-history.at(-1)[0]>80?0:(start-e.clientX)*1000/Math.max(12,e.timeStamp-time);
  const projected=position+project(v,.998)/stage.clientWidth;
  const base=Math.round(from);
  go(clamp(Math.round(projected),base-1,base+1),v/stage.clientWidth);
}
window.addEventListener('pointerup',release);
window.addEventListener('pointercancel',release);
stage.addEventListener('lostpointercapture',e=>{ if(e.target===stage) release(e) });
