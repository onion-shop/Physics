'use strict'
const $=id=>document.getElementById(id), modal=document.querySelector('dialog'), panel=$('panel'), q=$('question')
const paths={
mail:'M2 5h20v14H2zM2 5l10 8L22 5',
star:'M12 0C13 10 14 11 24 12C14 13 13 14 12 24C11 14 10 13 0 12C10 11 11 10 12 0',
cap:'M2 9l10-5 10 5-10 5-10-5M6 11v6q6 4 12 0v-6m4-2v7',
file:'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2zM3 17l6-6 9 9m-4-4 3-3 4 4M16 8a1 1 0 1 0 .1 0',
check:'M5 12l5 5L20 6',stop:'M6 6h12v12H6z',
camera:'M3 7h4l2-3h6l2 3h4q1 0 1 1v11H2V8Q2 7 3 7 M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
plus:'M4 12h16M12 4v16',close:'M5 5l14 14M5 19L19 5',arrow:'M12 20V4m-7 7 7-7 7 7',
mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 1 0 14 0v-1M12 19v3',
keyboard:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
clock:'M3 5v5h5M3 10a9 9 0 1 1 1 7M12 7v5l3 2',
settings:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
atom:'M12 12h.1 M4 4C9-1 25 15 20 20S-1 9 4 4M20 4C25 9 9 25 4 20S15-1 20 4',
spark:'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3M19 2v6m-3-3h6',
formula:'M3 20q4 2 5-4l2-10q1-5 5-3M5 10h9m0 4 6 6m-6 0 6-6',
swap:'M3 8h18l-5-5M21 16H3l5 5',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17h.1'}
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>'
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
document.querySelectorAll('[data-icon]').forEach(b=>{b.innerHTML=icon(b.dataset.icon)+b.innerHTML;if(b.title)b.setAttribute('aria-label',b.title)})
const choices={grade:['7','8','9','10','11'],topic:['Авто','Механика','Давление','Тепловые явления','Электричество','Магнетизм','Оптика','Колебания и волны','Атомная физика'],mode:['Авто','Быстро','Точно']}
const prefs={enter:true,keep:true,showMoon:true,grade:'9',topic:'Авто',seconds:'',mode:'Авто',theme:'Тёмная',paper:'Светлая',motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,contrast:true,erase:true,book:'',template:'Две колонки',...(()=>{try{return JSON.parse(localStorage.astraPrefs||'{}')}catch{return {}}})()}
const system=matchMedia('(prefers-color-scheme: light)')
function update(){
 try{localStorage.astraPrefs=JSON.stringify(prefs)}catch{}
 document.documentElement.classList.toggle('light',prefs.theme==='Светлая'||prefs.theme==='Системная'&&system.matches)
 document.querySelector('.hero .moon').hidden=!prefs.showMoon
 document.querySelector('meta[name=theme-color]').content=document.documentElement.classList.contains('light')?'#e3ecfe':'#06060b'
 document.documentElement.classList.toggle('still',!prefs.motion);window.motion()
 for(let id in choices){let b=$(id);b.innerHTML=icon(b.dataset.icon)+esc(id==='grade'?prefs.grade+' класс':id==='mode'?prefs.mode:id==='topic'&&prefs.topic==='Авто'?'Все темы':prefs[id])}
 document.querySelectorAll('.sheet').forEach(el=>el.classList.toggle('dark',prefs.paper==='Тёмная'))
}
system.onchange=update;update()
let stream,voice,timer,files=[],user=null,plan={},setup={},item,items=[],manual,currentScreen='home',controller,waiting=false
const actions={}
function stopCamera(){stream?.getTracks().forEach(t=>t.stop());stream=null}
function close(){waiting=false;stopCamera();modal.close();$('notice').hidden=true}
function dialog(title,html){
 if(voice)endVoice(false)
 stopCamera();modal.querySelector('h2').textContent=title;panel.innerHTML=html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
modal.addEventListener('cancel',()=>{stopCamera();waiting=false})
modal.onclick=e=>{if(e.target!==modal)return;const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){waiting=false;close()}}
function notice(t){
 const b=$('notice');(modal.open?modal:document.body).append(b);b.textContent=t;b.hidden=false;clearTimeout(timer);timer=setTimeout(()=>b.hidden=true,5500)
}
function screen(name){
 currentScreen=name
 for(let id of ['home','job','result'])$(id).hidden=name!==id
 scrollTo(0,0)
}
const btn=(a,t,cl='')=>'<button type="button" class="'+cl+'" data-act="'+a+'">'+esc(t)+'</button>'
const select=(key,label,list)=>'<label>'+label+'<select data-pref="'+key+'">'+list.map(x=>'<option '+(prefs[key]===x?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>'
const toggle=(key,label)=>'<label class="row">'+label+'<input type="checkbox" data-pref="'+key+'" '+(prefs[key]?'checked':'')+'></label>'
document.addEventListener('input',e=>{
 let b=e.target,k=b.dataset.pref
 if(k){prefs[k]=b.type==='checkbox'?b.checked:b.value;update()}
})
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]')
 if(!b)return
 const action=b.dataset.act
 if(action==='register')return signIn('Регистрация')
 if(!user&&!['close','privacy','changeMail','install','refreshPwa'].includes(action))return signIn()
 const event=({history:'История',clearYes:'Очистка истории',settings:'Настройки',save:'Сохранение',copy:'Копирование',share:'Поделиться',print:'Печать'})[action]
 if(event)track(event)
 if(action==='close'){waiting=false;return close()}
 if(action==='mode')return actions.mode()
 if(action in choices)return dialog({grade:'Класс',topic:'Тема задачи',mode:'Режим решения'}[action],choices[action].map((x,i)=>btn('pick'+action+i,(x===prefs[action]?'✓  ':'')+x+(action==='grade'?' класс':''),x===prefs[action]?'active':'')).join('')+(''))
 try{await actions[action]?.(b)}catch(err){notice(err.message)}
})
for(const key in choices)choices[key].forEach((value,i)=>actions['pick'+key+i]=()=>{prefs[key]=value;update();close()})
$('brand').onclick=()=>{if(user&&currentScreen!=='job'){screen('home');resize()}}
const listButton=(key,title,symbol)=>'<button data-act="'+key+'">'+icon(symbol)+esc(title)+'</button>'
actions.library=()=>dialog('Справочник','<div class="list">'+listButton('formulas','Формулы','formula')+listButton('units','Конвертер единиц','swap')+listButton('faq','Помощь','help')+'</div>')
actions.mode=()=>{
 const descriptions=['По сложности условия с объяснением выбора','Один проход, проверка упрощена','Независимый пересчёт и сверка ответов']
 const speeds=choices.mode.map((x,i)=>'<button data-act="speed'+i+'" class="speed '+(prefs.mode===x?'active':'')+'" aria-pressed="'+(prefs.mode===x)+'"><b>'+x+'</b><small>'+descriptions[i]+'</small></button>').join('')
 const times=[['','По режиму'],[30,'30 секунд'],[60,'1 минута'],[120,'2 минуты'],[180,'3 минуты']].map(([n,label])=>'<option value="'+n+'" '+(String(n)===String(prefs.seconds)?'selected':'')+'>'+label+'</option>').join('')
 dialog('Скорость решения',speeds+'<label>Сколько ждать ответ<select data-pref="seconds">'+times+'</select></label><p>Ответ появится, как только будет готов. Лимит сервера может быть короче. При остановке ожидания начатый запрос может быть учтён.</p>'+btn('close','Готово','primary'))
}
choices.mode.forEach((v,i)=>actions['speed'+i]=()=>{prefs.mode=v;track('Смена режима');update();actions.mode()})
let category=0
function settings(){
 const tabs='<div class="tabs">'+['Вид','Задачи','Ввод'].map((s,i)=>btn('tab'+i,s,category===i?'active':'')).join('')+'</div>'
 const groups=[
 select('theme','Тема интерфейса',['Тёмная','Светлая','Системная'])+select('paper','Фон решения',['Светлая','Тёмная'])+toggle('showMoon','Луна на главной')+toggle('motion','Плавные анимации')+btn('replay','Посмотреть приветствие'),
 toggle('localSolver','Ollama на этом компьютере')+select('grade','Класс',choices.grade)+select('topic','Тема',choices.topic)+select('template','Оформление',['Две колонки','Последовательно',...(plan.templates||[])])+
 '<label>Учебник<input data-pref="book" maxlength="160" placeholder="Автор, класс, издание" value="'+esc(prefs.book)+'"></label>'+btn('method',manual?'Убрать методичку · '+manual.name:'Прикрепить методичку PDF'),
 toggle('enter','Отправлять по Enter с компьютера')+toggle('contrast','Увеличивать контраст снимков')+toggle('erase','Убирать фото после решения')+(staticSite?toggle('keep','Сохранять историю на устройстве'):'')+'<p>Для новой строки нажми Shift + Enter. Диктовка использует распознавание речи браузера.</p>']
 dialog('Настройки',tabs+groups[category]+btn('install','Установить приложение')+btn('close','Готово','primary'))
}
actions.settings=()=>{if(!modal.open)category=0;settings()}
for(let i=0;i<3;i++)actions['tab'+i]=()=>{category=i;settings()}
actions.replay=()=>{close();welcome(null,true)}
actions.method=()=>{if(manual){manual=null;actions.settings()}else $('manual').click()}
const formulas={
'Механика':['Скорость · v = s / t','Ускорение · a = (v − v₀) / t','Путь · s = v₀t + at²/2','Сила · F = ma','Тяжесть · F = mg','Работа · A = Fs cos α','Энергия · Eₖ = mv²/2','Импульс · p = mv'],
'Давление':['Плотность · ρ = m / V','Давление · p = F / S','Гидростатика · p = ρgh','Архимедова сила · F = ρgV'],
'Тепловые явления':['Нагревание · Q = cmΔT','Плавление · Q = λm','Парообразование · Q = Lm','Идеальный газ · pV = νRT'],
'Электричество':['Ток · I = q / t','Закон Ома · I = U / R','Мощность · P = UI','Джоуль — Ленц · Q = I²Rt'],
'Магнетизм':['Сила Ампера · F = BIl sin α','Магнитный поток · Φ = BS cos α'],
'Оптика':['Тонкая линза · 1/F = 1/d + 1/f','Преломление · n₁ sin α = n₂ sin β'],
'Колебания и волны':['Период · T = 1 / ν','Скорость волны · v = λν'],
'Атомная физика':['Фотон · E = hν','Энергия покоя · E₀ = mc²']}
const details=obj=>Object.entries(obj).map(([k,v])=>'<details><summary>'+k+'</summary><p>'+v.join('<br>')+'</p></details>').join('')
actions.formulas=()=>dialog('Формулы',details(formulas))
actions.faq=()=>dialog('Помощь',details({
 'Как добавить задачу?':['Нажми плюс, чтобы загрузить фото или PDF, сделать снимок или открыть ещё одну задачу. Вложения можно вставить из буфера обмена.'],
 'Что меняет режим?':['Выбери скорость рядом с микрофоном. Лимит времени задаёт максимум ожидания. Уже отправленный запрос может быть учтён даже при отмене.'],
 'Где хранится история?':['В этом браузере для текущего аккаунта до 7 дней. Очистить её можно через раздел истории.'],
 'Как включить диктовку?':['Разреши доступ к микрофону. Поддержка промежуточного текста зависит от браузера.']}))
const units={Длина:{м:1,км:1000,см:.01,мм:.001},Масса:{кг:1,г:.001,т:1000,мг:1e-6},Время:{с:1,мин:60,ч:3600,мс:.001},Скорость:{'м/с':1,'км/ч':1/3.6,'см/с':.01},Площадь:{'м²':1,'см²':1e-4,'мм²':1e-6},Объём:{'м³':1,л:.001,мл:1e-6},Сила:{Н:1,кН:1000,мН:.001},Давление:{Па:1,кПа:1000,МПа:1e6,атм:101325},Энергия:{Дж:1,кДж:1000,'кВт·ч':3.6e6},Температура:{'°C':1,'К':1},Ток:{А:1,мА:.001,мкА:1e-6}}
actions.units=()=>{
 const opts=o=>Object.keys(o).map(s=>'<option>'+s+'</option>').join('')
 dialog('Конвертер','<select id="quantity" aria-label="Величина">'+opts(units)+'</select><label>Значение<input id="value" inputmode="decimal" value="1"></label><div class="row"><select id="from" aria-label="Из"></select><button id="swap" aria-label="Поменять единицы местами">'+icon('swap')+'</button><select id="to" aria-label="В"></select></div><h2 id="total"></h2>')
 const a=$('from'),b=$('to'),quantity=$('quantity')
 function convert(){
 let u=units[quantity.value],n=Number($('value').value.replace(',','.'))
 let y=n*u[a.value]/u[b.value]+(a.value==='°C'?273.15:0)-(b.value==='°C'?273.15:0)
 $('total').textContent=Number.isFinite(y)&&$('value').value.trim()?Number(y.toPrecision(11)).toLocaleString('ru',{maximumSignificantDigits:11})+' '+b.value:'Введите число'
 }
 quantity.onchange=()=>{a.innerHTML=b.innerHTML=opts(units[quantity.value]);b.selectedIndex=1;convert()}
 quantity.onchange();a.onchange=b.onchange=$('value').oninput=convert;$('swap').onclick=()=>{[a.value,b.value]=[b.value,a.value];convert()}
}
function resize(){q.style.height='auto';q.style.height=Math.min(200,q.scrollHeight+1)+'px'}
addEventListener('resize',()=>{if(currentScreen==='home')resize()})
document.fonts?.ready.then(()=>{if(currentScreen==='home')resize()})
q.oninput=resize;q.onkeydown=e=>{if(e.key==='Enter'&&prefs.enter&&!e.shiftKey&&innerWidth>650&&!e.isComposing){e.preventDefault();$('go').click()}}
actions.symbols=()=>{$('keys').hidden=!$('keys').hidden;q.focus()}
for(const c of 'α β γ λ μ ν ρ τ π ω φ Δ Σ Ω ε η θ √ ∞ ≈ ± × ÷ ² ³ ₀ ₁ ₂ ° →'.split(' ')){
 const b=document.createElement('button');b.textContent=c;b.onclick=()=>{q.setRangeText(c,q.selectionStart,q.selectionEnd,'end');q.focus();resize()};$('keys').append(b)
}
function endVoice(cancel){
 const active=voice
 if(!active)return
 voice=null;clearTimeout(active.timeout);clearInterval(active.clock)
 try{active.speech.abort()}catch{}
 if(cancel)q.value=active.before
 q.readOnly=false;$('dictation').hidden=true
 const mic=$('mic');mic.innerHTML=icon('mic');mic.setAttribute('aria-pressed','false')
 mic.title='Голосовой ввод';mic.setAttribute('aria-label',mic.title);resize()
}
actions.undoVoice=()=>endVoice(true)
actions.finishVoice=()=>{
 if(!voice)return
 const active=voice
 $('listening').textContent='Завершаю…'
 clearTimeout(active.timeout)
 active.timeout=setTimeout(()=>{if(voice===active)endVoice(false)},1200)
 try{active.speech.stop()}catch{endVoice(false)}
}
actions.voice=b=>{
 if(voice)return actions.finishVoice()
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!Speech)return notice('Здесь диктовка недоступна. Используй голосовой ввод клавиатуры или открой сайт в Chrome или Safari.')
 const speech=new Speech()
 speech.lang='ru-RU';speech.interimResults=true;speech.continuous=true;speech.maxAlternatives=1
 const before=q.value,l=q.selectionStart,r=q.selectionEnd
 const head=before.slice(0,l),tail=before.slice(r)
 const active=voice={speech,before}
 const box=$('dictation'),label=$('listening'),clock=box.querySelector('time')
 q.readOnly=true;box.hidden=false;box.classList.remove('talking')
 label.textContent='Подключаю микрофон…';clock.textContent='0:00'
 b.setAttribute('aria-pressed','true');b.innerHTML=icon('stop');b.title='Остановить диктовку';b.setAttribute('aria-label',b.title)
 active.timeout=setTimeout(()=>{if(active===voice)label.textContent='Разреши доступ к микрофону'},3500)
 function live(){
  if(voice!==active||active.clock)return
  clearTimeout(active.timeout);label.textContent='Слушаю…'
  const start=Date.now()
  active.clock=setInterval(()=>{let s=Math.floor((Date.now()-start)/1000);clock.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')},500)
 }
 speech.onstart=speech.onaudiostart=live
 speech.onsoundstart=speech.onspeechstart=()=>{if(voice!==active)return;live();box.classList.add('talking');label.textContent='Распознаю речь…'}
 speech.onspeechend=speech.onsoundend=()=>{if(voice!==active)return;box.classList.remove('talking');label.textContent='Слушаю…'}
 speech.onresult=e=>{
  if(voice!==active)return
  live()
  const words=Array.from(e.results,x=>x[0].transcript.trim()).filter(Boolean).join(' ')
  if(!words)return
  const prefix=head&& !/\s$/.test(head)?' ':'',suffix=tail&&!/^[\s.,!?]/.test(tail)?' ':''
  const segment=(prefix+words+suffix).slice(0,Math.max(0,q.maxLength-head.length-tail.length))
  q.value=head+segment+tail;q.setSelectionRange(head.length+segment.length,head.length+segment.length)
  resize();if(!tail)q.scrollTop=q.scrollHeight
  const interim=Array.from(e.results).some(x=>!x.isFinal)
  box.classList.toggle('talking',interim);label.textContent=interim?'Распознаю речь…':'Слушаю…'
  if(q.value.length>=q.maxLength){endVoice(false);notice('Достигнут предел в 9000 символов')}
 }
 speech.onerror=e=>{
  if(voice!==active)return
  endVoice(false)
  const messages={'not-allowed':'Разреши доступ к микрофону в настройках сайта.','audio-capture':'Микрофон не найден или занят.','network':'Браузер не смог подключиться к распознаванию речи. Проверь интернет.','no-speech':'Не удалось услышать речь. Попробуй ещё раз.','service-not-allowed':'Распознавание речи недоступно в этом браузере.'}
  if(e.error!=='aborted')notice(messages[e.error]||'Диктовка прервалась. Попробуй ещё раз.')
 }
 speech.onend=()=>{if(active===voice)endVoice(false)}
 try{speech.start()}catch{endVoice(false);notice('Не удалось включить диктовку. Проверь доступ к микрофону.')}
}
window.addEventListener('pagehide',()=>{endVoice(false);stopCamera()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)endVoice(false)})
const read=file=>new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Не удалось прочитать файл'));r.readAsDataURL(file)})
async function jpeg(file,size=1900){
 const img=await createImageBitmap(file),c=document.createElement('canvas'),s=Math.min(1,size/Math.max(img.width,img.height))
 c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));let x=c.getContext('2d')
 x.fillStyle='white';x.fillRect(0,0,c.width,c.height)
 if(size>200&&prefs.contrast)x.filter='contrast(119%)'
 x.drawImage(img,0,0,c.width,c.height);img.close()
 return c.toDataURL('image/jpeg',.88)
}
function thumbs(){
 $('previews').innerHTML=files.map((f,i)=>{
  const photo=f.data.startsWith('data:image')
  const thumb=photo?'<button data-act="preview" data-i="'+i+'" title="Открыть фото"><img alt="Фото '+(i+1)+'" src="'+f.data+'"></button>':'<small>PDF<br>'+esc(f.name.slice(0,12))+'</small>'
  return '<div>'+thumb+'<button data-act="remove" data-i="'+i+'" title="Убрать '+esc(f.name)+'">'+icon('close')+'</button></div>'
 }).join('')
}
actions.preview=b=>{
 const i=+b.dataset.i,photo=files[i]
 dialog('Фото '+(i+1),'<img id="photo" alt="Условие задачи" src="'+photo.data+'"><div class="row">'+btn('rotate','Повернуть')+btn('deletePhoto','Убрать фото')+'</div>'+btn('close','Готово','primary'))
 actions.rotate=()=>{
  const img=$('photo')
  if(!img.complete)return
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  c.width=img.naturalHeight;c.height=img.naturalWidth
  ctx.translate(c.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(img,0,0)
  photo.data=c.toDataURL('image/jpeg',.92);img.src=photo.data;thumbs()
 }
 actions.deletePhoto=()=>{actions.remove(b);close()}
}
actions.remove=b=>{files.splice(+b.dataset.i,1);thumbs()}
async function add(list,isManual=false){
 const dest=files
 for(const f of list)try{
 if(!isManual&&dest.length>=20)throw Error('Максимум 20 вложений')
 if(f.size>20000000)throw Error('Файл больше 20 МБ')
 const pdf=f.type==='application/pdf'
 if(!pdf&&(isManual||!f.type.startsWith('image/')))throw Error('Выберите фото или PDF')
 const file={name:f.name,data:pdf?await read(f):await jpeg(f),manual:isManual}
 if(file.data.length>=27000000)throw Error('Размер файла после преобразования превышает лимит')
  if(dest.reduce((a,f)=>a+f.data.length,0)+file.data.length+(isManual?0:manual?.data.length||0)>31000000)throw Error('Суммарный размер вложений превышает 23 МБ')
 if(isManual){manual=file;category=1;settings()}else if(dest.length<20){dest.push(file);thumbs();renderDrafts()}
 }catch(e){notice(e.message)}
}
for(const name of ['capture','upload','manual'])$(name).onchange=e=>{add([...e.target.files],name==='manual');e.target.value=''}
actions.upload=()=>$('upload').click()
document.onpaste=e=>{if(user&&$('intro').hidden&&!modal.open&&currentScreen==='home'&&e.clipboardData.files.length){e.preventDefault();add([...e.clipboardData.files])}}
document.ondragover=e=>{e.preventDefault();document.body.classList.add('drag')}
document.ondragleave=()=>document.body.classList.remove('drag')
document.ondrop=e=>{e.preventDefault();document.ondragleave();if(user&&$('intro').hidden&&!modal.open&&currentScreen==='home')add([...e.dataTransfer.files])}
actions.camera=async()=>{
 if(!navigator.mediaDevices?.getUserMedia)return $('capture').click()
 dialog('Камера','<video playsinline muted autoplay></video>'+btn('snap','Снять','primary')+btn('browse','Выбрать файл'))
 const v=panel.querySelector('video')
 try{
 const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920}}})
 if(!modal.open||!v.isConnected)return media.getTracks().forEach(t=>t.stop())
 stream=media;v.srcObject=media
 }catch{if(v.isConnected)dialog('Камера недоступна','<p>Разреши доступ к камере или добавь фотографию с устройства.</p>'+btn('browse','Выбрать файл','primary'))}
}
actions.browse=()=>{close();$('upload').click()}
actions.snap=()=>{
 const v=panel.querySelector('video'),c=document.createElement('canvas')
 if(!v.videoWidth)return notice('Камера ещё запускается')
 c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0)
 const dest=files;c.toBlob(blob=>{if(dest===files&&blob)add([new File([blob],'Фото.jpg',{type:'image/jpeg'})]);else notice('Снимок не добавлен. Повтори съёмку.')},'image/jpeg',.95);close()
}
const endpoint=window.QUENTY_URL
const staticSite=true
const gate=$('gate')
const auth=$('auth'),entry=$('entry')
let authSerial=0,pendingEmail='',countdown
function lockUI(){
 document.body.classList.add('locked')
 q.readOnly=true
 $('account').textContent='Войти'
 $('account').title='Войти'
 $('account').setAttribute('aria-label','Войти')
 $('keys').hidden=true
}
function unlocked(person){
 auth.close();q.readOnly=false
 ++authSerial;clearInterval(countdown)
 user=person
 gate.hidden=true;gate.replaceChildren()
 document.body.classList.remove('locked')
 $('home').inert=false
 $('account').textContent=person.email.substring(0,1).toUpperCase()
 $('account').title='Профиль'
 $('account').setAttribute('aria-label','Профиль')
 screen('home');resize()
}
function clearIdentity(remote=false){
 originalTask=null
 if(!remote)setTicket('')
 user=null;endVoice(false);stopCamera();close()
 files=[];manual=item=null;items=[];q.value='';drafts=[{text:'',files}];current=0
 $('result').replaceChildren();$('job').replaceChildren();thumbs();renderDrafts()
 screen('home');lockUI()
}
async function cloud(action,data={},signal,token=getTicket()){
 if(!endpoint)throw Error('Сервер регистрации ещё не подключён.')
 let response
 try{
  const request=await fetch(endpoint,{method:'POST',redirect:'follow',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...data,action,ticket:token}),signal:signal||AbortSignal.timeout(45000)})
  if(!request.ok)throw Error()
  response=await request.json()
 }catch(err){
  if(signal?.aborted)throw err
  throw Error('Нет связи с Quenty. Проверь интернет и повтори попытку.')
 }
 if(response.error){
  const expired=['Требуется вход.','Доступ закрыт администратором.'].includes(response.error)
  if(user&&expired&&action!=='event'){clearIdentity();signIn()}
  throw Object.assign(Error(response.error),{expired})
 }
 return response
}
let googleLoaded,preparing,refreshAt=0,signing=false
const googleArea=$('gsi'),retry=$('retryGoogle'),gMessage=$('googleMessage')
function libraryGoogle(){
 if(window.google?.accounts?.id)return Promise.resolve()
 if(!googleLoaded)googleLoaded=new Promise((resolve,reject)=>{
  const lib=document.createElement('script')
  lib.src='https://accounts.google.com/gsi/client?hl=ru'
  const timeout=setTimeout(()=>reject(Error('Google не отвечает.')),14000)
  lib.onload=()=>{clearTimeout(timeout);resolve()}
  lib.onerror=()=>{clearTimeout(timeout);reject(Error('Google недоступен.'))}
  document.head.append(lib)
 }).catch(e=>{googleLoaded=null;throw e})
 return googleLoaded
}
async function prepareGoogle(){
 if(preparing||Date.now()<refreshAt)return
 preparing=true
 retry.disabled=true;retry.textContent='Подключаем Google…'
 retry.hidden=false;googleArea.replaceChildren()
 try{
  const [data]=await Promise.all([cloud('start',{},AbortSignal.timeout(16000)),libraryGoogle()])
  if(!data.client)throw Error('Google недоступен.')
  google.accounts.id.initialize({client_id:data.client,nonce:data.nonce,auto_select:false,callback:async ({credential})=>{
   if(user||signing||!auth.open||entry.hidden)return
   const serial=authSerial
   signing=true;refreshAt=0;gMessage.textContent='Проверяю вход…'
   try{await finishLogin('google',{credential},serial)}
   catch(e){if(serial===authSerial)gMessage.textContent=e.message}
   finally{signing=false;if(!user)prepareGoogle()}
  }})
  const width=Math.min(320,innerWidth-72)
  $('methods').style.width=width+'px'
  google.accounts.id.renderButton(googleArea,{theme:'outline',size:'large',text:'signin_with',shape:'pill',width,locale:'ru'})
  const frame=googleArea.querySelector('iframe')
  if(!frame)throw Error('Нет связи с Google.')
  await new Promise((ok,bad)=>{
   const id=setTimeout(()=>bad(Error('Google не отвечает.')),12000)
   frame.addEventListener('load',()=>{clearTimeout(id);ok()},{once:true})
  })
  retry.hidden=true
  refreshAt=Date.now()+480000
 }catch{
  googleArea.replaceChildren();retry.disabled=false;retry.textContent='Подключить Google заново'
 }finally{preparing=false}
}
retry.onclick=prepareGoogle
setInterval(()=>{if(!user&&!document.hidden&&auth.open&&!entry.hidden&&refreshAt&&Date.now()>=refreshAt)prepareGoogle()},20000)
function clearLogin(){
 ++authSerial;clearInterval(countdown);gMessage.textContent=''
 gate.replaceChildren();gate.hidden=true;entry.hidden=false
}
$('dismiss').onclick=()=>auth.close()
auth.onclose=()=>{clearLogin();pendingEmail=''}
function signIn(intent='Вход'){
 if(restoring)return notice('Проверяем вход…')
 authIntent=intent
 $('swapIntent').textContent=intent==='Регистрация'?'Уже есть аккаунт? Войти':'Зарегистрироваться'
 $('gateTitle').textContent=intent==='Регистрация'?'Регистрация в Quenty':'Вход в Quenty'
 $('entry').querySelector('p').textContent=intent==='Регистрация'?'Подтверди почту, чтобы создать профиль':'Войди, чтобы решать задачи по физике'
 if(user||!$('intro').hidden)return
 clearLogin()
 if(!auth.open)auth.showModal()
 $('dismiss').focus({preventScroll:true})
 prepareGoogle()
}
$('swapIntent').onclick=()=>signIn(authIntent==='Регистрация'?'Вход':'Регистрация')
q.onclick=()=>{if(!user)signIn()}
q.addEventListener('keydown',e=>{if(!user&&e.key!=='Tab'&&e.key!=='Escape'){e.preventDefault();signIn()}})
$('useMail').onclick=()=>{
 const serial=++authSerial
 entry.hidden=true;gate.hidden=false
 gate.innerHTML='<h2>Вход по почте</h2><p>Пришлём шестизначный код</p><form id="enterMail"><input name="email" type="email" required autocomplete="email" placeholder="Электронная почта" aria-label="Электронная почта" maxlength="180" value="'+esc(pendingEmail)+'"><button class="primary">Получить код</button></form><p id="gateMessage" role="status"></p>'+btn('changeMail','Другой способ входа')
 const form=$('enterMail'),message=$('gateMessage')
 form.elements.email.focus()
 form.onsubmit=async e=>{
  e.preventDefault()
  const b=form.querySelector('button');if(b.disabled)return
  b.disabled=true;message.textContent='Отправляю письмо…'
  pendingEmail=form.elements.email.value.trim()
  try{await cloud('send',{email:pendingEmail});if(serial===authSerial)codeScreen()}
  catch(err){message.textContent=err.message;b.disabled=false}
 }
}
async function finishLogin(action,data,serial){
 const r=await cloud(action,{...data,...deviceData(),intent:authIntent})
 if(serial!==authSerial||!auth.open){cloud('logout',{},null,r.ticket).catch(()=>{});return}
 setTicket(r.ticket);net()
 pendingEmail='';unlocked(r.user)
}
function codeScreen(){
 const serial=++authSerial
 gate.innerHTML='<h2>Проверь почту</h2><p>Отправили код на '+esc(pendingEmail)+'</p><form><input id="loginCode" type="text" inputmode="numeric" autocomplete="one-time-code" placeholder="000000" maxlength="6" pattern="[0-9]{6}" aria-label="Шестизначный код" required><button class="primary">Войти</button></form><p id="gateMessage" role="status">Код действует 10 минут.</p><div class="row">'+btn('changeMail','Другая почта')+'<button id="resend" disabled>Ещё раз через 60 с</button></div>'
 const form=gate.querySelector('form'),code=$('loginCode'),msg=$('gateMessage'),resend=$('resend')
 code.focus()
 const start=Date.now()
 clearInterval(countdown);countdown=setInterval(()=>{
  const s=60-Math.floor((Date.now()-start)/1000)
  if(s<1){clearInterval(countdown);resend.disabled=false}
  resend.textContent=s>0?'Ещё раз через '+s+' с':'Отправить ещё раз'
 },1000)
 resend.onclick=async()=>{resend.disabled=true;try{await cloud('send',{email:pendingEmail});if(serial===authSerial)codeScreen()}catch(e){msg.textContent=e.message;resend.disabled=false}}
 form.onsubmit=async e=>{
  e.preventDefault()
  const b=form.querySelector('button');if(b.disabled)return
  b.disabled=true;msg.textContent='Проверяю код…'
  try{await finishLogin('confirm',{email:pendingEmail,code:code.value},serial)}catch(e){msg.textContent=e.message;b.disabled=false;code.select()}
 }
}
actions.changeMail=()=>{if($('loginCode')){clearInterval(countdown);$('useMail').click()}else signIn()}
actions.privacy=()=>dialog('Данные аккаунта','<p>Для входа Quenty сохраняет в закрытой Google Таблице адрес почты, идентификатор Quenty, способ и даты входа, доступ и счётчики запросов. Владелец сервиса видит эти записи, устройства и журнал операций без условий и ответов. Сеанс продлевается на 90 дней при использовании.</p><p>Задачи, фотографии и методички при отправке передаются через Google Apps Script в OpenAI. Не добавляй личные данные. Текст решений хранится в этом браузере до 7 дней, если история включена. Диктовку обрабатывает служба браузера.</p><p><a style="color:var(--tint)" href="privacy.html" target="_blank" rel="noopener">Политика конфиденциальности</a></p>'+btn('close','Понятно','primary'))
actions.account=()=>{
 if(!user)return signIn()
 dialog('Профиль','<div class="empty"><img class="pet" src="mark.svg?v=q2" alt=""><h3>'+esc(user.email)+'</h3><p>Запросы за сегодня · '+esc(user.used)+' из '+esc(user.limit)+'</p></div>'+btn('history','История')+btn('settings','Настройки')+btn('install','Установить приложение')+btn('privacy','Данные аккаунта')+btn('logoutAll','Выйти на всех устройствах')+btn('logout','Выйти'))
}
let restoring=false,authIntent='Вход',memoryTicket=''
function getTicket(){
 try{return localStorage.getItem('quentySession')||sessionStorage.getItem('quentySession')||memoryTicket}catch{return memoryTicket}
}
function setTicket(t){
 memoryTicket=t
 try{
  sessionStorage.removeItem('quentySession')
  if(t)localStorage.setItem('quentySession',t)
  else localStorage.removeItem('quentySession')
 }catch{if(t)notice('Браузер запретил запоминание входа на устройстве.')}
}
function randomId(n=16){return Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('')}
function deviceData(){return {device:['iPhone','iPad','Android','Windows','macOS','Linux'].find(x=>navigator.userAgent.includes(x==='macOS'?'Macintosh':x))||'Браузер',entropy:randomId(32)}}
function track(event){if(user)cloud('event',{event}).catch(()=>{})}
async function leave(all){
 if(controller)actions.cancel()
 if(all){
  await cloud('logoutAll')
  clearIdentity();signIn()
 }else{
  const done=cloud('logout')
  clearIdentity();signIn()
  try{await done}catch{notice('Выход на устройстве выполнен. Сервер не подтвердил завершение сеанса.')}
 }
}
actions.logout=()=>leave(false)
actions.logoutAll=()=>dialog('Выйти на всех устройствах?',btn('confirmLogout','Выйти везде','primary')+btn('close','Отмена'))
actions.confirmLogout=()=>leave(true)
function net(text=''){
 $('net').hidden=!text;$('netText').textContent=text
}
async function startCloud(){
 if(restoring)return
 const ticket=getTicket()
 if(ticket){
  restoring=true;document.body.classList.add('checking')
  const seq=authSerial
  try{
   const r=await cloud('me',deviceData())
   if(seq!==authSerial||ticket!==getTicket())return
   if(r.ticket)setTicket(r.ticket)
   net();return unlocked(r.user)
  }catch(e){
   if(seq!==authSerial||ticket!==getTicket())return
   if(!e.expired){net('Не удалось проверить вход. Сеанс сохранён.');return}
   clearIdentity()
  }finally{restoring=false;document.body.classList.remove('checking')}
 }
 prepareGoogle()
 if($('intro').hidden&&!user)signIn()
}
$('reconnect').onclick=()=>{net();if(!user)startCloud();else if(!navigator.onLine)net('Нет подключения к интернету.')}
addEventListener('offline',()=>net('Нет подключения. Условие останется на экране.'))
addEventListener('online',()=>{net();if(!user&&getTicket())startCloud()})
addEventListener('storage',e=>{
 if(e.key!=='quentySession'&&e.key!==null)return
 ++authSerial;memoryTicket=''
 if(user||!e.newValue)clearIdentity(true)
 if(getTicket())startCloud();else signIn()
})

function historyKey(){return 'quenty.history.'+user.id}
function readLocal(){
 let list=[]
 try{list=JSON.parse(localStorage.getItem(historyKey())||'[]').filter(x=>x.ts>Date.now()-604800000);localStorage.setItem(historyKey(),JSON.stringify(list))}catch{}
 return list
}
actions.history=()=>{if(controller)return notice('Дождись решения или отмени запрос');items=readLocal();historyList()}
actions.clear=()=>dialog('Очистить историю?','<p>Сохранённые решения этого аккаунта в браузере будут удалены.</p>'+btn('clearYes','Удалить решения','primary')+btn('history','Отмена'))
actions.clearYes=()=>{localStorage.removeItem(historyKey());actions.history()}
let originalTask,activeJob,localJob=false
function storeItem(data){
 const rows=readLocal().filter(x=>x.ts!==data.ts)
 localStorage.setItem(historyKey(),JSON.stringify([data,...rows]))
}
function timeBudget(){
 return Number(prefs.seconds)||({Быстро:30,Авто:90,Точно:180}[prefs.mode]||90)
}
function orbit(){
 return '<div class="orbit nebula" aria-hidden="true"><span class="orbit-ring"></span><span class="orbit-ring"></span><span class="orbit-ring"></span><img src="mark.svg" class="pet" alt=""><b class="orbit-star">✦</b></div>'
}
async function solveLocally(input,signal){
 let response
 try{
  response=await fetch('http://127.0.0.1:24731/solve',{
   method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',
   redirect:'error',referrerPolicy:'no-referrer',signal,
   body:JSON.stringify({input,ticket:getTicket()})
  })
 }catch(error){
  if(signal.aborted)throw error
  throw Error('Нет связи с локальной Ollama. Запусти Quenty-Ollama и разреши доступ к локальной сети для сайта.')
 }
 const result=await response.json()
 if(!response.ok||result.error)throw Error(result.error||'Локальный сервер отклонил запрос.')
 return result
}
actions.solve=async()=>{
 if(controller||!user)return
 if(!q.value.trim()&&!files.length){q.focus();return notice('Добавь условие или фото')}
 if(!navigator.onLine)return net('Нет подключения. Условие сохранено в редакторе.')
 navigator.vibrate?.(12)
 const seconds=Math.min(prefs.mode==='Быстро'?30:prefs.mode==='Авто'?90:180,timeBudget())
 const input={question:q.value.trim(),grade:prefs.grade,mode:prefs.mode,seconds,book:prefs.book,template:prefs.template,topic:prefs.topic,files:manual?[...files,manual]:files.slice(),jobId:randomId()}
 const task=controller=new AbortController(),owner=user
 activeJob=input.jobId
 localJob=!!prefs.localSolver
 screen('job')
 $('job').innerHTML=orbit()+'<h2 id="stage">Разбираю условие</h2><p id="decision"></p><small aria-live="off" id="duration"></small>'+btn('cancel','Остановить')
 let start=Date.now(),limit=seconds,poll,expired=false,deadline,budgetSet=false
 function arm(ms){clearTimeout(deadline);deadline=setTimeout(()=>{expired=true;actions.cancel()},ms)}
 function tick(){if($('duration'))$('duration').textContent=Math.max(0,Math.floor((Date.now()-start)/1000))+' с · на решение до '+limit+' с'}
 async function check(){
  if(task.signal.aborted||controller!==task)return
  try{
   const r=await cloud('progress',{jobId:input.jobId},AbortSignal.timeout(11000))
   if(controller!==task||task.signal.aborted)return
   if(r.stage){
    $('stage').textContent=r.stage
    $('decision').textContent=r.mode+' · '+r.reason+(r.mode==='Быстро'?' · проверка упрощена':'')
    limit=r.seconds
    if(!budgetSet){budgetSet=true;arm(Math.max(1,r.seconds-r.elapsed)*1000+12000)}
   }
  }catch{}
  if(controller===task&&!task.signal.aborted)poll=setTimeout(check,2400)
 }
 $('decision').textContent=localJob?'Ollama · решаю на этом компьютере':input.mode+' · отправляю задание'
 tick();const clock=setInterval(tick,1000)
 arm((seconds+25000)*1000);if(!localJob)poll=setTimeout(check,1400)
 try{
  const r=localJob?await solveLocally(input,task.signal):await cloud('solve',input,task.signal)
  if(user!==owner||task.signal.aborted)return
  user.used=r.used
  originalTask={ts:r.item.ts,...input,files:prefs.erase?[]:input.files.filter(f=>!f.manual),hadFiles:!!files.length}
  if(prefs.erase){files=[];thumbs();saveDraft()}
  show(r.item)
  if(prefs.keep)try{storeItem(r.item)}catch{notice('Не удалось сохранить решение в истории')}
 }catch(e){
  if(user===owner){
   screen('home');resize()
   const msg=expired?'Истекло время ожидания. Проверь подключение.':task.signal.aborted?'Остановка запрошена. Уже начатый вызов модели может завершиться.':e.message
   if(!task.signal.aborted)cloud('me',deviceData()).then(r=>{if(user===owner)user.used=r.user.used}).catch(()=>{})
   dialog(navigator.onLine?'Решение не получено':'Нет подключения','<p>'+esc(msg)+'</p>'+btn('close','К условию','primary')+btn('retryTask','Попробовать снова'))
  }
 }finally{clearInterval(clock);clearTimeout(poll);clearTimeout(deadline);controller=null;activeJob=null;localJob=false;$('job').replaceChildren()}
}
actions.retryTask=()=>{close();return actions.solve()}
actions.cancel=()=>{
 if(!controller||controller.signal.aborted)return
 if(localJob){controller.abort();return}
 const pending=cloud('cancel',{jobId:activeJob})
 controller.abort()
 pending.then(r=>{if(!r.ok)notice('Задание уже завершено. Проверь счётчик в профиле.')}).catch(()=>notice('Сервер не подтвердил остановку.'))
}
function math(value){
 const text=String(value||'')
 return text.split(/(\$[^$\n]{1,1250}\$)/g).map((chunk,i)=>{
  if(i%2&&window.katex)try{return katex.renderToString(chunk.slice(1,-1),{trust:false,throwOnError:true,maxSize:10,maxExpand:350})}catch{}
  return esc(chunk)
 }).join('')
}
function section(name,value){return value?'<div class="part"><b>'+name+'</b>'+math(value)+'</div>':''}
function paper(t,i){
 const detailed=t.si&&t.calculation
 return '<article class="sheet '+(item.template==='compact'?'compact':'classic')+'"><section>'+section('Дано',t.given)+section('Найти',t.find)+section('Перевод в СИ',t.si)+'</section><section><strong>Решение'+(item.tasks.length>1?' № '+(i+1):'')+'</strong>'+diagram(t.drawing,i)+(detailed?section('Формулы',t.formulas)+section('Подстановка',t.substitution)+section('Расчёт',t.calculation):math(t.work))+(t.disputed?'<p class="dispute">Ответы не совпали. Результат предварительный.</p>':'')+'<div class="answer">'+section('Ответ',t.answer)+'</div>'+section('Проверка',t.verification)+section('Другой способ',t.alternative)+section('Сверка ответов',t.comparison)+section('Уверенность',t.confidence?t.confidence+' · '+t.why:'')+'</section></article>'
}
function currentText(){
 const i=Array.from($('result').querySelectorAll('article')).findIndex(a=>!a.hidden)
 const t=item.tasks[Math.max(0,i)]
 return [t.condition,t.given,t.find,t.si,t.work,t.answer,t.verification,t.comparison,t.why].filter(Boolean).join('\n\n')
}
actions.copy=async()=>{await navigator.clipboard.writeText(currentText());notice('Решение скопировано')}
actions.share=async()=>{if(!navigator.share)return actions.copy();try{await navigator.share({text:currentText(),title:'Quenty'})}catch(e){if(e.name!=='AbortError')notice('Не удалось поделиться решением')}}
actions.save=()=>{storeItem(item);notice('Решение сохранено на этом устройстве')}

function diagram(rows,id){
 if(!rows.length)return ''
 const marker='head'+id
 return '<svg class="diagram" data-act="zoom" data-i="'+id+'" role="img" aria-label="Чертёж задачи" viewBox="0 0 480 280" stroke="currentColor" fill="none" stroke-width="1.6"><defs><marker id="'+marker+'" orient="auto" markerWidth="7" markerHeight="7" refX="6" refY="3"><path d="M0 0L6 3L0 6Z" fill="currentColor" stroke="none"/></marker></defs>'+rows.map(([t,x,y,a,b])=>{
 x*=20;y*=20
 if(t==='text')return '<text x="'+x+'" y="'+y+'" font-size="17" stroke="none" fill="currentColor">'+esc(a)+'</text>'
 if(t==='circle')return '<circle cx="'+x+'" cy="'+y+'" r="'+a*20+'"/>'
 if(t==='rect')return '<rect x="'+x+'" y="'+y+'" width="'+a*20+'" height="'+b*20+'"/>'
 return '<line x1="'+x+'" y1="'+y+'" x2="'+a*20+'" y2="'+b*20+'" '+(t==='arrow'?'marker-end="url(#'+marker+')"':'')+'/>'
 }).join('')+'</svg>'
}
actions.zoom=b=>{if(!matchMedia('(pointer:coarse)').matches&&!modal.open)dialog('Чертёж',diagram(item.tasks[b.dataset.i].drawing,'large'))}
function show(data){
 item=data;screen('result')
 $('result').innerHTML='<div class="tools">'+btn('new','Новая задача')+btn('print','Печать / PDF')+'</div><p class="tools">Готово · '+esc(data.mode)+' · '+esc(data.reason||(data.grade+' класс'))+(data.checks===0?' · проверка упрощена':' · проверок '+esc(data.checks))+'</p>'+data.tasks.map(paper).join('')+'<div class="tools resultTools">'+btn('copy','Копировать')+btn('share','Поделиться')+btn('save','Сохранить в историю')+btn('again','Решить заново точнее','primary')+'</div>'
 update()
 if(data.tasks.length>1){
  const bar=document.createElement('div');bar.className='tabs'
  const pages=Array.from($('result').querySelectorAll('article'))
  pages.forEach((page,i)=>{
   const tab=document.createElement('button');tab.textContent='Задача '+(i+1)
   tab.onclick=()=>{pages.forEach((p,j)=>{p.hidden=i!==j;bar.children[j].classList.toggle('active',i===j)});tab.scrollIntoView({block:'nearest',inline:'nearest'})}
   bar.append(tab)
  })
  pages[0].before(bar);bar.firstChild.click()
 }
}
actions.print=()=>print()
actions.new=()=>{screen('home');if(q.value||files.length)actions.addDraft();resize();q.focus()}
actions.again=()=>{
 const source=originalTask?.ts===item.ts?originalTask:null
 screen('home');if((q.value||files.length)&&!actions.addDraft())return
 q.value=source?.question&&(!source.hadFiles||source.files.length)?source.question:item.tasks.map(t=>t.condition).join('\n')
 prefs.grade=String(item.grade);prefs.topic=item.topic;prefs.mode='Точно';prefs.seconds=''
 if(source?.files.length){files=source.files.slice();thumbs()}
 saveDraft();update();resize();q.focus()
 notice(source?.hadFiles&&!source.files.length?'Фото удалено согласно настройке. Проверь распознанное условие.':'Выбран точный режим. Проверь условие перед повторным запуском.')
}
function historyList(){
 const empty='<div class="empty"><img class="pet" src="mark.svg?v=q2" alt=""><h3>Решений пока нет</h3><p>'+(staticSite&&!prefs.keep?'Сохранение отключено в настройках ввода.':'Здесь появятся задачи, которые ты решишь за последние семь дней.')+'</p></div>'+btn('close','Понятно')
 dialog('История',items.length?'<input id="filter" type="search" placeholder="Поиск по условию" aria-label="Поиск по условию"><div id="entries"></div><small>'+(staticSite?'На этом устройстве':'В аккаунте')+' · за 7 дней</small>'+(staticSite?btn('clear','Очистить историю','danger'):''):empty)
 if(!items.length)return
 const filter=$('filter')
 filter.oninput=()=>{
 $('entries').innerHTML=items.map((r,i)=>{
  const t=r.tasks.find(task=>task.condition.toLowerCase().includes(filter.value.toLowerCase().trim()))
  return t?'<button class="entry" data-act="open" data-i="'+i+'"><span>'+new Date(r.ts).toLocaleString('ru',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+' · '+esc(r.grade)+' класс'+(r.tasks.length>1?' · ×'+r.tasks.length:'')+'</span><b>'+esc(t.condition.slice(0,100))+'</b></button>':''
 }).join('')||'<p>Ничего не найдено</p>'
 }
 filter.oninput()
}
actions.open=b=>{close();show(items[b.dataset.i])}
let drafts=[{text:'',files}],current=0
function renderDrafts(){
 const bar=$('drafts');bar.hidden=drafts.length===1
 bar.innerHTML=drafts.map((d,i)=>'<div class="'+(i===current?'active':'')+'"><button data-act="switchDraft" data-i="'+i+'" aria-pressed="'+(i===current)+'">Задача '+(i+1)+'</button><button data-act="dropDraft" data-i="'+i+'" aria-label="Закрыть задачу '+(i+1)+'">'+icon('close')+'</button></div>').join('')+'<button data-act="addDraft" aria-label="Ещё задача">'+icon('plus')+'</button>'
 if(!bar.hidden)bar.querySelector('.active')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function saveDraft(){endVoice(false);drafts[current]={text:q.value,files}}
function loadDraft(i){
 current=i;files=drafts[i].files;q.value=drafts[i].text;thumbs();resize();renderDrafts()
}
actions.switchDraft=b=>{saveDraft();loadDraft(+b.dataset.i)}
actions.addDraft=()=>{
 if(drafts.length>=12){notice('Открыто 12 задач. Закрой одну, чтобы добавить новую.');return false}
 saveDraft();drafts.push({text:'',files:[]});loadDraft(drafts.length-1);q.focus();return true
}
actions.dropDraft=b=>{
 saveDraft();let i=+b.dataset.i
 const remove=()=>{drafts.splice(i,1);loadDraft(Math.min(current-Number(i<current),drafts.length-1))}
 if(!drafts[i].text&&!drafts[i].files.length)return remove()
 dialog('Закрыть задачу '+(i+1)+'?','<p>Текст и вложения этого черновика будут удалены.</p>'+btn('deleteDraft','Закрыть задачу','primary')+btn('close','Отмена'))
 actions.deleteDraft=()=>{close();remove()}
}
const addButton=document.querySelector('[data-act=attach]')
function attachments(open){
 $('attach').hidden=!open;addButton.setAttribute('aria-expanded',String(open))
 if(open){endVoice(false);$('keys').hidden=true
 const menu=$('attach');menu.style.top=menu.style.bottom=''
 if(menu.getBoundingClientRect().top<6){menu.style.bottom='auto';menu.style.top='calc(100% + 8px)';menu.scrollIntoView({block:'nearest'})}
 }
}
actions.attach=()=>attachments($('attach').hidden)
document.addEventListener('click',e=>{if(!addButton.contains(e.target))attachments(false)},true)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open){attachments(false);$('keys').hidden=true;endVoice(true)}})
const solveCurrent=actions.solve
actions.solve=async()=>{if($('go').disabled)return;endVoice(false);saveDraft();$('go').disabled=true;try{await solveCurrent()}finally{$('go').disabled=false}}

lockUI()
welcome(()=>{
 try{localStorage.setItem('quentyIntro','1')}catch{}
 if(!user&&!restoring&&!getTicket())signIn()
})
startCloud()
if(!navigator.onLine)net('Нет подключения к интернету.')
let installEvent,waitingWorker,updating=false
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e})
addEventListener('appinstalled',()=>{installEvent=null;track('Установка');notice('Quenty установлено')})
actions.install=async()=>{
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return notice('Quenty уже открыто как приложение')
 if(installEvent){const event=installEvent;installEvent=null;await event.prompt();await event.userChoice;return}
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
 dialog('Установить Quenty','<p>'+(ios?'Открой сайт в Safari. Нажми «Поделиться», затем «На экран Домой» и «Добавить».':'В меню браузера выбери «Установить приложение» или «Добавить на главный экран». Если такого пункта нет, открой сайт в Chrome и проверь, не установлено ли приложение.')+'</p>'+btn('close','Понятно','primary'))
}
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('/Physics/sw.js',{scope:'/Physics/',updateViaCache:'none'}).then(reg=>{
  const offer=()=>{if(reg.waiting&&navigator.serviceWorker.controller){waitingWorker=reg.waiting;$('upgrade').hidden=false}}
  offer()
  reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',offer))
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{})})
 }).catch(()=>notice('Офлайн-режим недоступен. Проверь подключение.'))
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(updating)location.reload()})
}
actions.refreshPwa=()=>{
 if(controller||files.length||q.value||drafts.some(x=>x.text||x.files.length))return notice('Заверши решение и сохрани черновики перед обновлением.')
 if(waitingWorker){updating=true;waitingWorker.postMessage('update')}else location.reload()
}

// Preserve scrolling and text selection while blocking mobile pinch zoom.
document.addEventListener('touchmove',event=>{
 if(event.touches.length>1&&event.cancelable)event.preventDefault()
},{passive:false})
document.addEventListener('gesturestart',event=>{
 if(event.cancelable)event.preventDefault()
},{passive:false})
document.addEventListener('dragstart',event=>{
 if(matchMedia('(pointer:coarse)').matches&&event.target.closest('img,canvas,svg'))event.preventDefault()
})
