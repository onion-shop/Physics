import {sign,verify,createPublicKey} from 'node:crypto'
import {readFileSync} from 'node:fs'
const E=process.env
const provider={
 google:{id:E.GOOGLE_ID,secret:E.GOOGLE_SECRET,issuer:'https://accounts.google.com',token:'https://oauth2.googleapis.com/token',keys:'https://www.googleapis.com/oauth2/v3/certs'},
 telegram:{id:E.TELEGRAM_ID,secret:E.TELEGRAM_SECRET,issuer:'https://oauth.telegram.org',token:'https://oauth.telegram.org/token',keys:'https://oauth.telegram.org/.well-known/jwks.json'}
}
export const ids=Object.fromEntries(Object.entries(provider).filter(([,v])=>v.id&&v.secret).map(([k,v])=>[k,v.id]))
async function json(url,options={}){
 const r=await fetch(url,{...options,signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('Сервис интеграции недоступен. Код '+r.status)
 return r.json()
}
export async function identity({service,code,verifier},redirect_uri){
 if(!Object.hasOwn(ids,service))throw Error('Вход не настроен')
 const c=provider[service], body=new URLSearchParams({client_id:c.id,code,code_verifier:verifier,redirect_uri,grant_type:'authorization_code'}),headers={}
 if(service==='google')body.set('client_secret',c.secret)
 else headers.Authorization='Basic '+Buffer.from(c.id+':'+c.secret).toString('base64')
 const {id_token}=await json(c.token,{method:'POST',headers,body})
 const [h,p,s]=id_token.split('.'),parse=x=>JSON.parse(Buffer.from(x,'base64url'))
 const {kid,alg}=parse(h),claim=parse(p),{keys}=await json(c.keys)
 const key=keys.find(k=>k.kid===kid&&k.kty==='RSA')
 if(!key||alg!=='RS256'||!verify('RSA-SHA256',Buffer.from(h+'.'+p),createPublicKey({key,format:'jwk'}),Buffer.from(s,'base64url'))||claim.iss!==c.issuer||String(claim.aud)!==c.id||!(claim.exp>Date.now()/1000)||!claim.sub)throw Error('Вход не подтверждён')
 return {login:service+':'+claim.sub,name:claim.name||'Ученик'}
}
let token,until=0,local
export function attachLocal(service){local=service}
async function sheets(path,values){
 if(local?.table()){
  const access=await local.googleToken()
  return json('https://sheets.googleapis.com/v4/spreadsheets/'+local.table()+'/values/'+path,{method:values?'POST':'GET',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},body:values?JSON.stringify({values:[values]}):undefined})
 }
 const time=Math.floor(Date.now()/1000)
 if(until<time){
  const k=JSON.parse(readFileSync(E.SERVICE_FILE,'utf8'))
  const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
  const base=encode({alg:'RS256',typ:'JWT'})+'.'+encode({iss:k.client_email,scope:'https://www.googleapis.com/auth/spreadsheets',aud:'https://oauth2.googleapis.com/token',iat:time,exp:time+3600})
  const assertion=base+'.'+sign('RSA-SHA256',Buffer.from(base),k.private_key).toString('base64url')
  const r=await json('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})})
  token=r.access_token;until=time+3300
 }
 return json('https://sheets.googleapis.com/v4/spreadsheets/'+E.SHEET_ID+'/values/'+path,{method:values?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:values?JSON.stringify({values:[values]}):undefined})
}
export async function admin(user){
 if(!E.SHEET_ID&&!local?.table())return {allowed:!E.HOST||E.HOST==='127.0.0.1',plan:'Личный',limit:Infinity,rules:[],codes:[]}
 const {valueRanges:[users,templates,codes]}=await sheets('batchGet?ranges=Users!A2:F&ranges=Templates!A2:C&ranges=Codes!A2:D')
 let row=users.values?.find(x=>x[0]===user.id)
 if(!row){await sheets('Users!A:F:append?valueInputOption=RAW',[user.id,user.name,'off','Базовый','','']);row=[]}
 return {blocked:row[2]==='block',allowed:row[2]==='on'&&(!row[5]||Date.parse(row[5])>Date.now()),plan:row[3]||'Базовый',limit:row[4]==='∞'||!row[4]?Infinity:Number(row[4]),rules:templates.values||[],codes:codes.values||[]}
}
export async function report(id,job,text){
 if(E.SHEET_ID||local?.table())await sheets('Reports!A:D:append?valueInputOption=RAW',[new Date().toISOString(),id,job,text])
}
