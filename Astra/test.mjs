import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {EventEmitter} from 'node:events'
import {numeric,solve,validate} from './solve.mjs'
Object.assign(process.env,{ASTRA_TEST:'1',HOST:'127.0.0.1',SITE:'http://127.0.0.1:4173/',DB:':memory:',OPENAI_API_KEY:'',SHEET_ID:'',MAX_CALLS:'4'})
const {handler}=await import('./server.mjs')
const sample={tasks:[{condition:'За 2 с пройден путь 6 м. Найти среднюю скорость.',given:'s = 6 м\nt = 2 с',find:'v',work:'v = s / t\nv = 6 / 2 = 3 м/с',answer:'v = 3 м/с',calc:[['6/2',3]],drawing:[['arrow',2,5,20,5],['text',10,4,'v']]}]}
const request={grade:9,question:sample.tasks[0].condition,files:[]}
assert.equal(numeric('sqrt(9) + 2^3'),11)
assert.throws(()=>numeric('process.exit()'))
assert.throws(()=>numeric('1/0'))
assert.throws(()=>validate({tasks:[{...sample.tasks[0],calc:[['6/2',4]]}]}))
assert.throws(()=>validate({tasks:[{...sample.tasks[0],drawing:[['circle',0,0,9]]}]}))
let count=0
function mock(fail=false){
 return async(url,opt)=>{
 const check=JSON.parse(opt.body).instructions.includes('проверяющий')
 ++count
 return {ok:true,json:async()=>({output:[{content:[{type:'output_text',text:JSON.stringify(check?{ok:!(fail&&count===3)}:sample)}]}]})}
 }
}
await solve(request,()=>{},new AbortController().signal,()=>{},'',mock(true))
assert.equal(count,8)
let token=''
async function call(path,body={},origin='http://127.0.0.1:4173'){
 const req=Readable.from([Buffer.from(JSON.stringify(body))])
 Object.assign(req,{method:'POST',url:'/api/'+path,headers:{'content-type':'application/json',origin,authorization:'Bearer '+token},socket:{remoteAddress:'local'}})
 const res=new EventEmitter()
 let result=''
 Object.assign(res,{setHeader(){},write(x){result+=x},end(x){result+=x||''}})
 await handler(req,res)
 return JSON.parse(result.trim().split('\n').at(-1))
}
assert.ok((await call('history')).error)
assert.ok((await call('init',{},'https://example.org')).error)
const account={email:'one@example.org',password:'temporary-test-only',name:'Тест'}
token=(await call('register',account)).ticket
assert.equal((await call('init')).user.name,'Тест')
assert.ok((await call('solve',request)).error)
let job=(await call('import',{...request,content:JSON.stringify(sample)})).item
assert.equal(job.tasks[0].answer,'v = 3 м/с')
assert.equal((await call('history')).items.length,1)
await call('logout')
assert.ok((await call('history')).error)
token=(await call('register',{...account,email:'two@example.org'})).ticket
assert.equal((await call('history')).items.length,0)
token=(await call('login',account)).ticket
assert.equal((await call('history')).items[0].id,job.id)
process.env.OPENAI_API_KEY='mock'
count=0;globalThis.fetch=mock()
assert.equal((await call('solve',request)).item.source,'openai')
assert.equal(count,4)
assert.match((await call('solve',request)).error,/бюджет/)
console.log('OK: accounts, isolated history, import, maths, geometry, retries, model mock, budget')
