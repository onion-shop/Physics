import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {generateKeyPairSync,sign} from 'node:crypto'
import {localConnections,readCompletion} from './personal.mjs'
const db=new DatabaseSync(':memory:')
db.exec("CREATE TABLE sessions(key TEXT,uid TEXT,expires INT); INSERT INTO sessions VALUES('session1','one',5000000000000)")
const service=localConnections(db,'http://127.0.0.1:4173/')
const flow=service.begin('chatgpt',{id:'one'},'session1')
const query=new URL(flow.url).searchParams
assert.equal(query.get('client_id'),'dynamic_agent_client')
assert.equal(query.get('redirect_uri'),'http://127.0.0.1:4173/auth/callback')
const callback=new URLSearchParams({state:query.get('state'),code:'test',client_id:'app1'})
await assert.rejects(service.finish(callback,'wrong'))
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048})
const encode=s=>Buffer.from(JSON.stringify(s)).toString('base64url')
const header=encode({alg:'RS256',kid:'1'})
const claim=encode({sub:'one',iss:'https://auth.openai.com',aud:'app1',nonce:query.get('nonce'),exp:Date.now()/1000+60})
const record=header+'.'+claim
const jwt=record+'.'+sign('RSA-SHA256',Buffer.from(record),privateKey).toString('base64url')
globalThis.fetch=async (url,opt)=>{
 if(url.endsWith('/oauth/token'))return Response.json({id_token:jwt,scope:'chatgpt.tokens.use.direct',access_token:'mock',expires_in:60})
 if(url.endsWith('jwks.json'))return Response.json({keys:[{...publicKey.export({format:'jwk'}),kid:'1'}]})
 if(url.endsWith('/models'))return Response.json({models:[{slug:'model-test',visibility:'list'}]})
 assert.equal(url,'https://api.openai.com/v1/responses')
 const body=JSON.parse(opt.body)
 assert.equal(body.stream,true);assert.equal(body.store,false);assert.equal(body.model,'model-test')
 return new Response('data: {"type":"response.output_text.delta","delta":"ok"}\n\ndata: {"type":"response.completed"}\n\n')
}
await service.finish(callback,flow.cookie)
assert.equal(service.request('session2'),null)
const make=service.request('session1')
const result=await make('https://api.openai.com/v1/responses',{body:'{}'})
assert.equal((await result.json()).output[0].content[0].text,'ok')
await assert.rejects(readCompletion(new Response('data: {"type":"response.failed"}').body))
service.disconnect('session1')
assert.equal(service.request('session1'),null)
console.log('OK: test issuer, local callback, separate sessions, stream, disconnect')
