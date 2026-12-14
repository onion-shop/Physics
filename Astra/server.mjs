import http from 'node:http'
import {spawn} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,existsSync} from 'node:fs'
import {randomBytes,scrypt,createHash,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {solve,validate,prompt} from './solve.mjs'
if(process.env.ASTRA_TEST!=='1'&&existsSync('.env'))process.loadEnvFile('.env')
import {localConnections} from './personal.mjs'
const {ids,identity,admin,report,attachLocal}=await import('./integrations.mjs')
const E=process.env
let port=Number(E.PORT||4173),base=E.SITE||'http://127.0.0.1:'+port+'/',origin=new URL(base).origin
if(E.HOST&&E.HOST!=='127.0.0.1'&&(!E.SITE?.startsWith('https://')||!E.SHEET_ID))throw Error('Для внешнего доступа нужны HTTPS SITE и SHEET_ID')
const db=new DatabaseSync(E.DB||fileURLToPath(new URL('astra.db',import.meta.url)))
db.exec(`PRAGMA secure_delete=ON;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,login TEXT UNIQUE,name TEXT,pass TEXT,avatar TEXT);
CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY,uid TEXT,expires INT);
CREATE TABLE IF NOT EXISTS work(id TEXT PRIMARY KEY,uid TEXT,ts INT,data TEXT);
CREATE TABLE IF NOT EXISTS errors(uid TEXT,job TEXT,note TEXT,ts INT);
CREATE TABLE IF NOT EXISTS costs(uid TEXT,month TEXT,points INT,calls INT);
CREATE TABLE IF NOT EXISTS codes(code TEXT PRIMARY KEY,uid TEXT,plan TEXT,expires INT);`)
let local=(!E.HOST||E.HOST==='127.0.0.1')&&base==='http://127.0.0.1:'+port+'/'?localConnections(db,base):null
attachLocal(local)
const stmt=q=>db.prepare(q),day=86400000,hash=x=>createHash('sha256').update(x).digest('hex'),random=()=>randomBytes(32).toString('hex')
const rates=new Map(),busy=new Set()
function cleanup(){
 stmt('DELETE FROM sessions WHERE expires<?').run(Date.now())
 for(const t of ['work','errors'])stmt('DELETE FROM '+t+' WHERE ts<?').run(Date.now()-day*7)
 for(let [ip,r] of rates)if(r.until<Date.now())rates.delete(ip)
}
cleanup();setInterval(cleanup,60000).unref()
function check(ok,msg){if(!ok)throw Error(msg)}
function clean(s,n=100){return String(s||'').trim().slice(0,n)}
const types={'portal.mp4':'video/mp4','moon.jpg':'image/jpeg','latin.woff2':'font/woff2','cyrillic.woff2':'font/woff2','Inter-LICENSE.txt':'text/plain','index.html':'text/html','style.css':'text/css','mark.svg':'image/svg+xml','app.js':'text/javascript','space.js':'text/javascript','config.js':'text/javascript'}
export async function handler(req,res){
 const send=x=>res.end(JSON.stringify(x))
 const path=req.url.split('?')[0]
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Frame-Options','DENY')
 if(local&&E.ASTRA_TEST!=='1'&&req.headers.host!==new URL(base).host){res.statusCode=403;return res.end()}
 if(local&&req.method==='GET'&&path==='/auth/callback'){
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type','text/html; charset=utf-8')
  const cookie=req.headers.cookie?.match(/(?:^|; *)astra_flow=([\w-]+)/)?.[1]
  try{
   await local.finish(new URL(req.url,base).searchParams,cookie)
   res.setHeader('Set-Cookie','astra_flow=; Max-Age=0; Path=/auth; HttpOnly; SameSite=Lax')
   return res.end('<title>Quenty</title><p>Подключено. Вернись в Quenty.</p><script>window.opener?.postMessage("astra-linked",location.origin);window.close()</script>')
  }catch(e){
   res.statusCode=400
   res.setHeader('Content-Type','text/plain; charset=utf-8')
   return res.end(e.message.startsWith('Unexpected')?'Ошибка авторизации':e.message)
  }
 }
 if(req.method==='GET'){
  const file=path==='/'?'index.html':path.slice(1)
  if(!Object.hasOwn(types,file)){res.statusCode=404;return res.end()}
  res.setHeader('Content-Type',types[file]+(types[file].startsWith('text/')?'; charset=utf-8':''))
  const bytes=readFileSync(new URL('./public/'+file,import.meta.url))
  if(file==='portal.mp4'){
   res.setHeader('Accept-Ranges','bytes')
   const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
   if(range){
    const from=Number(range[1]),to=Math.min(Number(range[2]||bytes.length-1),bytes.length-1)
    if(from>to){res.statusCode=416;return res.end()}
    res.statusCode=206
    res.setHeader('Content-Range','bytes '+from+'-'+to+'/'+bytes.length)
    return res.end(bytes.subarray(from,to+1))
   }
  }
  return res.end(bytes)
 }
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Access-Control-Allow-Origin',origin)
 res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization')
 res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
 if(req.method==='OPTIONS')return res.end()
 res.setHeader('Content-Type','application/json; charset=utf-8')
 const event=obj=>res.write(JSON.stringify(obj)+'\n')
 try{
 check(req.method==='POST'&&req.headers.origin===origin&&req.headers['content-type']==='application/json','Недопустимый источник')
 const token=hash(req.headers.authorization||''),now=Date.now()
 const user=stmt('SELECT users.* FROM users JOIN sessions ON uid=id WHERE key=? AND expires>?').get(token,now)
 const info=local?.info(user,token)
 if(path==='/api/init')return send({ids,...info,ai:!!E.OPENAI_API_KEY||!!info?.models.length,user:user?{id:user.id,name:user.name,avatar:user.avatar}:null})
 const auth=['/api/register','/api/login','/api/oauth'].includes(path)
 check(user||auth,'Войдите в аккаунт')
 const limit=path==='/api/solve'?32000000:500000
 let length=0,buf=[]
 for await(const part of req){length+=part.length;check(length<=limit,'Слишком большой запрос');buf.push(part)}
 const d=JSON.parse(Buffer.concat(buf).toString())
 if(auth){
  const ip=req.socket.remoteAddress
  if(!rates.has(ip)||rates.get(ip).until<now)rates.set(ip,{count:0,until:now+60000})
  check(++rates.get(ip).count<=12,'Подождите минуту и попробуйте снова')
  const oauth=path==='/api/oauth', profile=oauth?await identity(d,base):null
  const email=clean(d.email,200).toLowerCase(),login=oauth?profile.login:'email:'+email
  if(!oauth)check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&typeof d.password==='string'&&d.password.length>=10&&d.password.length<=200,'Проверьте почту и пароль (10–200 символов)')
  let row=stmt('SELECT * FROM users WHERE login=?').get(login)
  const salt=row?.pass?.split('.')[0]||random()
  const key=oauth?'':(await promisify(scrypt)(d.password,salt,64)).toString('hex')
  if(path==='/api/register'||(oauth&&!row)){
   check(!row,'Почта уже занята')
   const id=random().slice(0,20)
   stmt('INSERT INTO users VALUES(?,?,?,?,?)').run(id,login,clean(profile?.name||d.name,40)||'Ученик',oauth?null:salt+'.'+key,'')
   row={id}
  }else if(!oauth)check(row&&timingSafeEqual(Buffer.from(key),Buffer.from(row.pass.split('.')[1])),'Проверьте почту и пароль')
  const ticket=random()
  stmt('INSERT INTO sessions VALUES(?,?,?)').run(hash('Bearer '+ticket),row.id,now+7*day)
  return send({ticket})
 }
 const uid=user.id
 if(path==='/api/logout'){local?.disconnect(token);stmt('DELETE FROM sessions WHERE key=?').run(token);return send({})}
 if(local&&path==='/api/connect'){
  const flow=local.begin(d.type,user,token)
  res.setHeader('Set-Cookie','astra_flow='+flow.cookie+'; Max-Age=600; Path=/auth; HttpOnly; SameSite=Lax')
  return send({url:flow.url})
 }
 if(local&&path==='/api/disconnect'){local.disconnect(token);return send({})}
 if(path==='/api/profile'){
  const avatar=clean(d.avatar,150000)
  check(!avatar||/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(avatar),'Формат аватара')
  stmt('UPDATE users SET name=?,avatar=? WHERE id=?').run(clean(d.name,40)||user.name,avatar,uid)
  return send({})
 }
 if(path==='/api/history')return send({items:stmt('SELECT id,ts,data FROM work WHERE uid=? AND ts>? ORDER BY ts DESC').all(uid,now-7*day).map(r=>({...JSON.parse(r.data),id:r.id,ts:r.ts}))})
 if(path==='/api/report'){
  check(stmt('SELECT id FROM work WHERE uid=? AND id=?').get(uid,d.id),'Решение не найдено')
  const note=clean(d.note,1500)
  check(note,'Опишите ошибку')
  stmt('INSERT INTO errors VALUES(?,?,?,?)').run(uid,d.id,note,now)
  await report(uid,d.id,note);return send({})
 }
 const config=await admin(user)
 if(path==='/api/code'){
  const code=config.codes.find(x=>x[0]===clean(d.code)&&x[3]==='on')
  check(code&&Number(code[2])>0,'Код не найден')
  check(stmt('INSERT OR IGNORE INTO codes VALUES(?,?,?,?)').run(hash(code[0]),uid,code[1],now+Number(code[2])*day).changes,'Код уже использован')
  return send({})
 }
 const bonus=stmt('SELECT plan FROM codes WHERE uid=? AND expires>? ORDER BY expires DESC').get(uid,now)
 const allowed=!config.blocked&&(config.allowed||!!bonus)
 if(path==='/api/plan')return send({allowed,plan:bonus?.plan||config.plan,templates:config.rules.map(r=>r[0])})
 if(path==='/api/prompt'){
  check(allowed,'Нет действующей подписки')
  return send({text:prompt(d,config.rules.find(r=>r[0]===d.template)?.[1])})
 }
 check(path==='/api/solve'||path==='/api/import','Неизвестный запрос')
 check(allowed,'Нет действующей подписки. Обратитесь к владельцу или введите код приглашения.')
 check(!busy.has(uid),'Решение уже выполняется')
 busy.add(uid)
 const controller=new AbortController()
 res.on('close',()=>controller.abort())
 try{
 const month=new Date().toISOString().slice(0,7)
 const template=config.rules.find(row=>row[0]===d.template)
 const grade=Number(d.grade)
 check(Number.isInteger(grade)&&grade>=7&&grade<=11,'Выберите класс')
 let result
 if(path==='/api/import')result=validate(JSON.parse(d.content))
 else{
 const personal=local?.request(token,d.model,d.mode==='Быстро')
 check(personal||E.OPENAI_API_KEY,'Подключи ChatGPT в профиле')
 check(Array.isArray(d.files)&&d.files.length<=21&&d.files.filter(f=>!f.manual).length<=20&&d.files.filter(f=>f.manual).length<=1,'Допустимо 20 вложений и методичка')
 for(const f of d.files)check(typeof f.data==='string'&&/^data:(image\/jpeg|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(f.data),'Недопустимый файл')
 check((clean(d.question,9000)||d.files.some(f=>!f.manual))&&String(d.question||'').length<=9000,'Добавьте условие')
 const cost=d.files.length>2||d.question?.length>600?2:1
 const used=stmt('SELECT coalesce(sum(points),0) AS total FROM costs WHERE month=? AND uid=?').get(month,uid).total
 check(used+cost<=config.limit,'Достигнут лимит подписки')
 let charged=false
 function reserve(){
 const total=stmt('SELECT coalesce(sum(calls),0) AS total FROM costs WHERE month=?').get(month).total
 check(personal||total<Number(E.MAX_CALLS||0),'Месячный бюджет запросов исчерпан или не установлен')
 stmt('INSERT INTO costs VALUES(?,?,?,1)').run(uid,month,charged?0:cost);charged=true
 }
 result=await solve(d,stage=>event({stage}),controller.signal,reserve,template?.[1],personal||fetch)
 }
 const item={id:random().slice(0,24),ts:Date.now(),grade,topic:clean(d.topic),template:template?.[2]==='compact'||d.template==='Последовательно'?'compact':'classic',source:path==='/api/import'?'import':'openai',tasks:result.tasks.map(t=>({condition:t.condition,given:t.given,find:t.find,work:t.work,answer:t.answer,drawing:t.drawing}))}
 stmt('INSERT INTO work VALUES(?,?,?,?)').run(item.id,uid,item.ts,JSON.stringify(item))
 event({item});res.end()
 }finally{busy.delete(uid)}
 }catch(e){if(!res.writableEnded&&!res.destroyed){if(!res.headersSent)res.statusCode=400;send({error:e instanceof SyntaxError?'Проверьте формат JSON':e.message.includes('SQLITE')?'Ошибка сохранения':e.message.slice(0,650)})}}
}
if(E.ASTRA_TEST!=='1'){
 const server=http.createServer(handler)
 server.on('error',e=>{
  if(e.code!=='EADDRINUSE'||!local||E.PORT||E.SITE||port!==4173)throw e
  server.listen(0,'127.0.0.1')
 })
 server.on('listening',()=>{
 if(server.address().port!==port){
  port=server.address().port
  origin='http://127.0.0.1:'+port
  base=origin+'/'
  local=localConnections(db,base)
  attachLocal(local)
 }
 console.log('Quenty · '+base)
 if(E.ASTRA_OPEN==='1'&&process.platform==='win32'&&base==='http://127.0.0.1:'+port+'/'){
  spawn('rundll32.exe',['url.dll,FileProtocolHandler',base],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.log('Откройте '+base))
 }
 })
 server.listen(port,E.HOST||'127.0.0.1')
}
