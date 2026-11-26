const colors = [
  ['Ночной графит','#101119','Основа и глубокие тени.'],
  ['Серо-фиолетовый','#353142','Панели и второй план.'],
  ['Электрический фиолетовый','#A35CFF','Контур и главный акцент.'],
  ['Лиловая дымка','#BD91B8','Мягкий свет за объектом.'],
  ['Ледяной белый','#E8F3FF','Текст и яркие искры.'],
  ['Сигнальный красный','#C83D48','Акцент в потоке знаков.']
];
const motifs = [
  ['Светящийся контур','Проведи тонкую линию по одному краю формы. Сохрани тёмную середину, чтобы свет читался яснее.',[]],
  ['Вертикальные знаки','Собери несколько дорожек разной длины справа от имени. Выдели холодным белым отдельные знаки.',['+','/','×']],
  ['Россыпь искр','Сгруппируй точки вокруг лилового пятна. Оставь между группами тёмные участки.',['✦','·']]
];
const layers = [
  ['Основа','Оставь слева свободное поле для имени.'],
  ['Свет','Справа появляется объёмная форма. Холодный блик отделяет её от тёмного поля.'],
  ['Искры','Несколько искр вокруг формы поддерживают направление света. Проверь, читается ли имя в миниатюре.']
];
const byId = id => document.getElementById(id);
byId('colors').innerHTML = colors.map(([name,hex,note]) => `<article class="color"><div class="swatch" style="background:${hex}"></div><div class="info"><span class="name">${name}</span><button class="code" data-copy="${hex}" aria-label="Скопировать ${hex}">${hex}<i class="copyicon" aria-hidden="true"></i></button><p>${note}</p></div></article>`).join('');
byId('cards').innerHTML = motifs.map(([name,note,marks],i) => `<article class="motif"><div class="demo"><canvas id="demo${i}" aria-hidden="true"></canvas></div><h3>${name}</h3><p>${note}</p><div class="symbols">${marks.map(s=>`<button class="symbol" data-copy="${s}" aria-label="Скопировать знак ${s}">${s}</button>`).join('')}</div></article>`).join('');
let noticeTimer;
document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-copy]');
  if(!button)return;
  try {
    if(navigator.clipboard)await navigator.clipboard.writeText(button.dataset.copy);
    else {const field=document.createElement('textarea');field.value=button.dataset.copy;document.body.append(field);field.select();const ok=document.execCommand('copy');field.remove();button.focus();if(!ok)throw Error();}
    byId('status').textContent='Скопировано: '+button.dataset.copy;
  } catch {byId('status').textContent='Выдели и скопируй значение вручную';}
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>byId('status').textContent='',2200);
});
const recipes = {
  rim: {
    title: 'Подсветить силуэт',
    alt: 'Портрет с фиолетовой подсветкой волос и плеча на тёмном фоне',
    steps: [
      'Выдели человека маской и подложи фон #101119. Увеличь изображение и уточни край маски у волос и серьги.',
      'Позади правого плеча положи мягкое пятно #BD91B8. Снизь непрозрачность слоя примерно до 20%, чтобы силуэт остался чётким.',
      'На отдельном слое проведи кистью #A35CFF по освещённым прядям и краю плеча. Размой копию линии для ореола. Оставь середину лица в естественном свете.',
      'Поставь несколько мелких точек #E8F3FF на фоне. Уменьши портрет до размера аватара и проверь, что взгляд первым делом попадает на глаза.'
    ]
  },
  stream: {
    title: 'Вписать цифровой поток',
    alt: 'Контрастный монохромный портрет с тремя красно-белыми дорожками знаков справа',
    steps: [
      'Отдели фигуру маской и замени белую подложку графитом #101119. Переведи портрет в чёрно-белый режим.',
      'Слегка затемни средние тона кривой. Проследи, чтобы волосы отделялись от фона, а в глазах сохранились блики.',
      'Набери знаки + / × шрифтом IBM Plex Mono. Разложи их в три вертикальные дорожки разной длины в свободном поле справа.',
      'Окрась крайние дорожки в #C83D48, среднюю — в #E8F3FF. Сдвинь группу ближе к краю, если она касается лица.'
    ]
  }
};
function selectLook(key) {
  const recipe = recipes[key];
  byId('graded').classList.toggle('digital', key === 'stream');
  byId('result').alt = recipe.alt;
  byId('recipe-title').textContent = recipe.title;
  byId('recipe-steps').replaceChildren(...recipe.steps.map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  document.querySelectorAll('[data-look]').forEach(button =>
    button.setAttribute('aria-pressed', String(button.dataset.look === key)));
}
document.querySelector('.variants').addEventListener('click', event => {
  if (event.target.dataset.look) selectLook(event.target.dataset.look);
});
selectLook('rim');

function surface(id) {
  const canvas = byId(id), w = canvas.clientWidth, h = canvas.clientHeight;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(w * scale), height = Math.round(h * scale);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return {ctx, w, h};
}

// Sample a tube around a closed space curve. A new visit varies its radius, phase and twist.
const phase = Math.random() * 2 * Math.PI;
const radius = .40 + Math.random() * .14;
function curve(t) {
  const ring = 1 + radius * Math.cos(3 * t + phase);
  return [ring * Math.cos(2 * t), ring * Math.sin(2 * t), .68 * Math.sin(3 * t + phase)];
}
const cloud = [];
for (let i = 0; i < 270; i++) {
  const t = 2 * Math.PI * i / 270;
  const p = curve(t), q = curve(t + .001);
  let [dx, dy, dz] = q.map((v, j) => v - p[j]);
  const length = Math.hypot(dx, dy, dz);
  dx /= length; dy /= length; dz /= length;
  const side = Math.hypot(dx, dy), nx = -dy / side, ny = dx / side;
  for (let j = 0; j < 34; j++) {
    const a = 2 * Math.PI * j / 34 + .09 * Math.sin(t + phase);
    const cs = Math.cos(a) * .245, sn = Math.sin(a) * .245;
    const x = p[0] + nx * cs - dz * ny * sn;
    const y = p[1] + ny * cs + dz * nx * sn;
    const z = p[2] + side * sn;
    // Each particle keeps its own resting place and joins the knot in curve order.
    const dustX = (Math.random() - .5) * 5.4;
    const dustY = (Math.random() - .5) * 3.7;
    const dustZ = (Math.random() - .5) * 5.4;
    const delay = .32 * i / 270 + .08 * Math.random();
    cloud.push([x, .68*y - .73*z, .73*y + .68*z, .5 + .5*Math.cos(a - .8), dustX, dustY, dustZ, delay]);
  }
}
const shades = Array.from({length:32}, (_, i) =>
  'rgba('+(117 + 4*i)+','+(56 + 5*i)+',255,'+(.23 + i*.019)+')');
function smoothStep(value) {
  const t = Math.max(0, Math.min(1, value));
  return t*t*(3-2*t);
}
function drawKnot(ctx, x, y, scale, time = 5) {
  // Morph in object space so the dust and knot share one continuous rotation.
  const phaseTime = time % 14;
  const angle = (time - 5) * (2 * Math.PI / 14);
  const c = Math.cos(angle), s = Math.sin(angle);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-.31);
  ctx.globalCompositeOperation = 'lighter';
  for (const [px, py, pz, light, dustX, dustY, dustZ, delay] of cloud) {
    const assembly = smoothStep((phaseTime/5-delay)/.6);
    const release = smoothStep(((phaseTime-9)/5-delay)/.6);
    const formed = assembly*(1-release);
    const bend = 2*formed*(1-formed);
    const dx = dustX + (px - dustX)*formed - dustY*bend;
    const dy = dustY + (py - dustY)*formed + dustX*bend;
    const dz = dustZ + (pz - dustZ)*formed;
    const depth = Math.min(1, Math.max(0, (-dx*s + dz*c + 1.7)/3.4));
    ctx.fillStyle = shades[Math.floor(31 * depth * (.32 + .68*light))];
    const size = scale * (.009 + .009*depth) * (.42 + .58*formed);
    ctx.fillRect((dx*c + dz*s)*scale, dy*scale, size, size);
  }
  ctx.restore();
}
const stars = Array.from({length:230}, () => ({
  x: Math.random(), y: Math.random(), phase: Math.random()*Math.PI*2,
  speed: .45 + Math.random()*.65, brightness: .22 + Math.random()*.55
}));
function specks(ctx, w, h, count, time) {
  ctx.save();
  ctx.fillStyle = '#e0c6ff';
  for (let i = 0; i < count; i++) {
    const star = stars[i], x = star.x*w, y = star.y*h;
    ctx.globalAlpha = star.brightness*(.64 + .36*Math.sin(time*star.speed + star.phase));
    ctx.fillRect(x, y, 1.3, 1.3);
    if (i % 29 === 0) {
      ctx.fillRect(x-2.2, y, 5.4, 1);
      ctx.fillRect(x, y-2.2, 1, 5.4);
    }
  }
  ctx.restore();
}
function renderHero(time) {
  const {ctx,w,h} = surface('cover');
  specks(ctx,w,h,230,time);
  drawKnot(ctx,w*.52,h*.47,Math.min(w*.25,h*.27),time);
}
function renderDemo(i, time = 0) {
  const {ctx,w,h} = surface('demo'+i);
  ctx.save();
  if (i === 0) {
    ctx.strokeStyle='#b991ff';ctx.lineWidth=2;ctx.shadowColor='#974bff';ctx.shadowBlur=12;
    for(let j=0;j<3;j++){ctx.beginPath();ctx.ellipse(w*.78,h*.50,36+j*10,70,-.62,0,Math.PI*2);ctx.stroke();}
  } else if (i === 1) {
    ctx.font='13px "IBM Plex Mono"';
    for(let col=0;col<9;col++)for(let row=0;row<11;row++){
      ctx.fillStyle=(row+col*2)%7===0?'#e8f3ff':'#c83d48';
      ctx.fillText('×/01+'[(row*3+col)%5],w*.48+col*19,row*17-(col%3)*7);
    }
  } else {
    const g=ctx.createRadialGradient(w*.75,h*.5,0,w*.75,h*.5,w*.4);
    g.addColorStop(0,'#a377a1');g.addColorStop(1,'#131218');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);specks(ctx,w,h,180,time);
  }
  ctx.restore();
}
let layer = 2;
function renderStudy(time) {
  const {ctx,w,h}=surface('detail');
  if(layer>=1)drawKnot(ctx,w*.71,h*.48,Math.min(w*.14,h*.32));
  if(layer===2)specks(ctx,w,h,160,time);
}
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let playing = !motionPreference.matches, time = playing ? 0 : 5, previous = null, frame = 0;
const visible = new Set();
function paint(timestamp) {
  frame = 0;
  if (previous !== null && timestamp - previous < 1000/30 - 1) {schedule();return;}
  if (previous !== null) time += Math.min(timestamp - previous,100)/1000;
  previous = timestamp;
  if (visible.has('cover')) renderHero(time);
  if (visible.has('demo2')) renderDemo(2,time);
  if (visible.has('detail') && layer===2) renderStudy(time);
  schedule();
}
function schedule() {
  const active = visible.has('cover') || visible.has('demo2') || (visible.has('detail') && layer===2);
  if (playing && !document.hidden && active) {
    if (!frame) frame=requestAnimationFrame(paint);
  } else {
    cancelAnimationFrame(frame); frame=0;previous=null;
  }
}
function setMotion(value) {
  playing=value;
  byId('motion').textContent=playing?'Пауза':'Включить движение';
  byId('motion').setAttribute('aria-label',playing?'Приостановить анимацию артбука':'Включить анимацию артбука');
  schedule();
}
byId('motion').addEventListener('click',()=>setMotion(!playing));
motionPreference.addEventListener('change',e=>setMotion(!e.matches));
document.addEventListener('visibilitychange',schedule);
const visibility = new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.isIntersecting) visible.add(entry.target.id);
    else visible.delete(entry.target.id);
  }
  schedule();
});
['cover','demo2','detail'].forEach(id=>visibility.observe(byId(id)));
byId('steps').innerHTML=layers.map(([name],i)=>`<button class="step" data-layer="${i}">${name}</button>`).join('');
function selectLayer(i) {
  layer=i;
  byId('caption').textContent=layers[i][1];
  document.querySelectorAll('[data-layer]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  renderStudy(time);
  schedule();
}
byId('steps').addEventListener('click',e=>{
  if(e.target.dataset.layer!==undefined) selectLayer(Number(e.target.dataset.layer));
});
function renderAll() {
  renderHero(time);
  motifs.forEach((_,i)=>renderDemo(i,time));
  renderStudy(time);
}
new ResizeObserver(renderAll).observe(document.querySelector('main'));
document.fonts.ready.then(renderAll);
selectLayer(2);
setMotion(playing);
renderAll();
