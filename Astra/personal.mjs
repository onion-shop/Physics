import {randomBytes,randomUUID,createHash,verify,createPublicKey} from 'node:crypto'
import {readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'

const openai='https://auth.openai.com',resource='https://api.openai.com/v1'
const drive='https://www.googleapis.com/auth/drive.file'
const sheets='https://sheets.googleapis.com/v4/spreadsheets'
const googleFile=new URL('./google-desktop.json',import.meta.url)
const protectedConfig=process.platform==='win32'&&process.env.LOCALAPPDATA?join(process.env.LOCALAPPDATA,'AstraPhysics','client.bin'):null
const configured=()=>existsSync(googleFile)||!!(protectedConfig&&existsSync(protectedConfig))
const random=()=>randomBytes(32).toString('base64url')
function requireThat(value,msg){if(!value)throw Error(msg)}
async function json(url,options={}){
 const r=await fetch(url,{signal:AbortSignal.timeout(25000),...options})
 if(!r.ok)throw Error('Не удалось подключиться к '+new URL(url).hostname+' ('+r.status+'). Проверь разрешения и повтори вход.')
 return r.json()
}
export async function readCompletion(body){
 const reader=body.pipeThrough(new TextDecoderStream()).getReader()
 let pending='',text=''
 while(true){
  const {done,value}=await reader.read()
  pending+=done?'\n':value
  const lines=pending.split('\n');pending=lines.pop()
  for(const line of lines){
   if(!line.startsWith('data:'))continue
   const raw=line.slice(5).trim()
   if(!raw||raw==='[DONE]')continue
   const event=JSON.parse(raw)
   if(event.type==='response.output_text.delta')text+=event.delta
   if(event.type==='response.completed'){
    await reader.cancel()
    return event.response?.output?.length?event.response:{output:[{content:[{type:'output_text',text}]}]}
   }
   if(['error','response.failed','response.incomplete'].includes(event.type))throw Error('ChatGPT не завершил запрос. Уменьши объём задачи или проверь лимит.')
  }
  if(done)throw Error('Соединение прервано до завершения ответа ChatGPT.')
 }
}
function googleClient(){
 let data
 if(existsSync(googleFile))data=readFileSync(googleFile,'utf8')
 else if(configured()){
  data=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',`Add-Type -AssemblyName System.Security; $file=Join-Path $env:LOCALAPPDATA 'AstraPhysics\\client.bin'; [Text.Encoding]::UTF8.GetString([Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($file),$null,'CurrentUser'))`],{windowsHide:true,encoding:'utf8',stdio:['ignore','pipe','ignore']})
 }else throw Error('Сначала выполни настройку клиента Google')
 const c=JSON.parse(data).installed
 requireThat(c?.client_id?.endsWith('.apps.googleusercontent.com')&&c.client_secret,'Нужен JSON OAuth-клиента Google типа Desktop app.')
 return {client_id:c.client_id,client_secret:c.client_secret}
}
async function createTable(uid,name,bearer){
 const rows={
  Users:[['ID','Имя','Доступ','Тариф','Баллы в месяц','Доступ до (ISO)'],[uid,name,'on','Личный','∞','']],
  Templates:[['Название','Правила','Макет']],
  Codes:[['Код','Тариф','Срок в днях','Статус']],
  Reports:[['Дата','ID','Решение','Сообщение']]
 }
 const data={properties:{title:'Quenty · управление доступом'},sheets:Object.entries(rows).map(([title,values])=>({
  properties:{title,gridProperties:{frozenRowCount:1}},
  data:[{rowData:values.map((row,i)=>({values:row.map(stringValue=>({userEnteredValue:{stringValue},userEnteredFormat:i?{}:{textFormat:{bold:true},backgroundColor:{red:.86,green:.9,blue:.98}}}))})),columnMetadata:values[0].map(()=>({pixelSize:195}))}]
 }))}
 const r=await json(sheets,{method:'POST',headers:{Authorization:'Bearer '+bearer,'Content-Type':'application/json'},body:JSON.stringify(data)})
 return r.spreadsheetId
}
export function localConnections(db,base){
 db.exec('CREATE TABLE IF NOT EXISTS links(k TEXT PRIMARY KEY, value TEXT NOT NULL)')
 const get=k=>db.prepare('SELECT value FROM links WHERE k=?').get(k)?.value
 const set=(k,v)=>db.prepare('INSERT OR REPLACE INTO links VALUES(?,?)').run(k,v)
 if(!get('host'))set('host','urn:uuid:'+randomUUID())
 const pending=new Map(),profiles=new Map()
 let google=null
 const active=s=>{const p=profiles.get(s);if(p&&p.expires>Date.now())return p;profiles.delete(s)}
 setInterval(()=>{for(const [k,v] of pending)if(v.until<Date.now())pending.delete(k);for(const k of profiles.keys())active(k)},60000).unref()
 function begin(type,user,session){
  const google=type==='sheets'
  requireThat(google||type==='chatgpt','Неизвестный сервис')
  if(google)requireThat(!process.env.SHEET_ID&&(!get('owner')||get('owner')===user.id),'Таблица уже привязана')
  const state=random(),nonce=random(),verifier=random(),cookie=random(),redirect_uri=base+'auth/callback'
  const params={state,response_type:'code',redirect_uri,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'}
  const client=get('client:'+user.id)
  if(google)Object.assign(params,{client_id:googleClient().client_id,scope:drive,access_type:'offline',prompt:'consent'})
  else Object.assign(params,{nonce,client_id:client||'dynamic_agent_client',...(!client?{agent_name_hint:'Quenty'}:{}),ext_agent_host_id:get('host'),resource,scope:'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct'})
  pending.set(state,{google,uid:user.id,name:user.name,session,client,nonce,verifier,redirect_uri,cookie,until:Date.now()+600000})
  return {cookie,url:(google?'https://accounts.google.com/o/oauth2/v2/auth':openai+'/api/accounts/authorize')+'?'+new URLSearchParams(params)}
 }
 async function finish(params,cookie){
  const state=params.get('state'),p=pending.get(state)
  requireThat(p&&p.until>Date.now()&&cookie===p.cookie,'Вход устарел. Повтори попытку из профиля.')
  pending.delete(state)
  requireThat(db.prepare('SELECT uid FROM sessions WHERE key=? AND expires>?').get(p.session,Date.now())?.uid===p.uid,'Сеанс завершён')
  const code=params.get('code')
  requireThat(code,'Вход не подтверждён.')
  const grant={grant_type:'authorization_code',code,code_verifier:p.verifier,redirect_uri:p.redirect_uri}
  if(p.google){
   requireThat(!get('owner')||get('owner')===p.uid,'Управление доступно владельцу')
   const client=googleClient()
   const t=await json('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({...grant,...client})})
   requireThat(t.scope?.split(' ').includes(drive)&&t.access_token,'Не разрешена работа с таблицей')
   let id=get('table')
   if(id)await json(sheets+'/'+id+'?fields=spreadsheetId',{headers:{Authorization:'Bearer '+t.access_token}})
   else id=await createTable(p.uid,p.name,t.access_token)
   requireThat(id,'Не удалось создать таблицу')
   set('owner',p.uid);set('table',id)
   google={...t,expires:Date.now()+t.expires_in*1000}
   return
  }
  const id=params.get('client_id')||p.client
  requireThat(id&&id!=='dynamic_agent_client'&&(!p.client||id===p.client),'Идентификатор приложения не выдан.')
  const t=await json(openai+'/api/accounts/oauth/token',{method:'POST',body:new URLSearchParams({...grant,client_id:id,resource})})
  const [h,b,s]=String(t.id_token).split('.')
  const decode=x=>JSON.parse(Buffer.from(x,'base64url'))
  const header=decode(h),claims=decode(b)
  const {keys}=await json(openai+'/.well-known/jwks.json')
  const jwk=keys.find(k=>k.kid===header.kid&&k.kty==='RSA')
  requireThat(jwk&&header.alg==='RS256'&&verify('RSA-SHA256',Buffer.from(h+'.'+b),createPublicKey({key:jwk,format:'jwk'}),Buffer.from(s,'base64url')),'Недействительная подпись OpenAI')
  requireThat(claims.iss===openai&&[claims.aud].flat().includes(id)&&(!claims.azp||claims.azp===id)&&claims.exp>Date.now()/1000&&claims.nonce===p.nonce&&claims.sub&&(!p.client||get('subject:'+p.uid)===claims.sub),'Неверный профиль ChatGPT')
  set('client:'+p.uid,id);set('subject:'+p.uid,claims.sub)
  requireThat(t.scope?.split(' ').includes('chatgpt.tokens.use.direct')&&t.access_token,'Не получено разрешение на использование плана ChatGPT.')
  const catalog=await json(resource+'/models',{headers:{Authorization:'Bearer '+t.access_token}})
  const models=(catalog.models||[]).filter(m=>m.visibility==='list').map(m=>m.slug).filter(Boolean)
  requireThat(models.length,'Для этого аккаунта нет доступных моделей')
  profiles.set(p.session,{models,access:t.access_token,expires:Date.now()+t.expires_in*1000})
 }
 return {begin,finish,disconnect:s=>profiles.delete(s),
  info:(user,s)=>({models:active(s)?.models||[],local:true,manage:!!user&&(!get('owner')||get('owner')===user.id)&&!process.env.SHEET_ID,googleReady:configured(),sheet:user&&get('owner')===user.id?get('table'):null,synced:!!google}),
  table:()=>get('table'),
  async googleToken(){
   requireThat(google,'Владелец должен повторно подключить Google в профиле')
   if(google.expires<Date.now()+30000){
    requireThat(google.refresh_token,'Повторно подключи Google')
    const t=await json('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({...googleClient(),grant_type:'refresh_token',refresh_token:google.refresh_token})})
    google={...google,...t,expires:Date.now()+t.expires_in*1000}
   }
   return google.access_token
  },
  request(s,model,fast){
   const profile=active(s)
   if(!profile)return null
   const selected=profile.models.includes(model)?model:fast&&profile.models.find(x=>/mini|fast/i.test(x))||profile.models[0]
   return async(url,opt)=>{
    requireThat(active(s)===profile&&url===resource+'/responses','Сеанс ChatGPT завершён. Подключи его заново.')
    const {instructions,input}=JSON.parse(opt.body)
    const r=await fetch(resource+'/responses',{method:'POST',headers:{Authorization:'Bearer '+profile.access,'Content-Type':'application/json',Accept:'text/event-stream'},signal:opt.signal,body:JSON.stringify({model:selected,store:false,stream:true,instructions,input})})
    if(r.status===401)profiles.delete(s)
    if(r.status===429)throw Error('Лимит ChatGPT. Проверь расход в настройках плана.')
    if(!r.ok)throw Error('ChatGPT отклонил запрос ('+r.status+'). Проверь модель и типы вложений.')
    const result=await readCompletion(r.body)
    return {ok:true,json:async()=>result}
   }
  }
 }
}
