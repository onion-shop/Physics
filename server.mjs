import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { solvePrompt, reviewPrompt, correctionPrompt } from './lib/prompts.mjs';
import { checkSolution, normalizeReview } from './lib/verification.mjs';
import { loadEnvFile } from './lib/env.mjs';

const root=path.dirname(fileURLToPath(import.meta.url));
await loadEnvFile(path.join(root,'.env'));
const port=Number(process.env.PORT||4173);
const maxBody=18*1024*1024;
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.json':'application/json; charset=utf-8'};
const staticFiles=new Set(['index.html','styles.css','app.js']);
const send=(res,status,body,type='application/json; charset=utf-8')=>{res.writeHead(status,{'content-type':type,'cache-control':'no-store','x-content-type-options':'nosniff'});res.end(typeof body==='string'?body:JSON.stringify(body));};

function readBody(req){return new Promise((resolve,reject)=>{let raw='',size=0;req.on('data',chunk=>{size+=chunk.length;if(size>maxBody){reject(Object.assign(new Error('Файл слишком большой. Максимум — 12 МБ.'),{status:413}));req.destroy();return}raw+=chunk.toString('utf8')});req.on('end',()=>{try{resolve(JSON.parse(raw))}catch{reject(Object.assign(new Error('Не удалось прочитать запрос.'),{status:400}))}});req.on('error',reject)})}

function validateInput(input){
  if(!input||typeof input!=='object')throw Object.assign(new Error('Добавьте условие задачи.'),{status:400});
  const problem=typeof input.problem==='string'?input.problem.trim():'';
  if(problem.length>8000)throw Object.assign(new Error('Текст задачи слишком длинный. Максимум — 8000 символов.'),{status:413});
  let image=null;
  if(input.image){
    const allowed=['image/jpeg','image/png','image/webp'];
    if(!allowed.includes(input.image.type)||typeof input.image.data!=='string'||input.image.data.length>17_000_000||!/^[a-zA-Z0-9+/]+={0,2}$/.test(input.image.data))throw Object.assign(new Error('Используйте корректное фото JPG, PNG или WEBP размером до 12 МБ.'),{status:400});
    image=input.image;
  }
  if(!problem&&!image)throw Object.assign(new Error('Добавьте текст задачи или фотографию.'),{status:400});
  return {problem,image,style:['detailed','concise','school'].includes(input.style)?input.style:'school'};
}

async function providerJson(messages){
  const endpoint=(process.env.AI_BASE_URL||'https://api.openai.com/v1').replace(/\/$/,'')+'/chat/completions';
  const response=await fetch(endpoint,{method:'POST',signal:AbortSignal.timeout(90_000),headers:{'content-type':'application/json','authorization':`Bearer ${process.env.OPENAI_API_KEY}`},body:JSON.stringify({model:process.env.AI_MODEL||'gpt-4o-mini',temperature:0.1,response_format:{type:'json_object'},messages})});
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw Object.assign(new Error(payload.error?.message||`AI-провайдер вернул статус ${response.status}.`),{status:502});
  const content=payload.choices?.[0]?.message?.content;
  if(typeof content!=='string')throw Object.assign(new Error('Модель не вернула решение в ожидаемом формате.'),{status:502});
  try{return JSON.parse(content)}catch{throw Object.assign(new Error('Модель вернула некорректный JSON. Попробуйте ещё раз.'),{status:502})}
}

function userContent(problem,image,style){
  const hint=style==='detailed'?'Дай особенно подробное школьное объяснение и распиши промежуточные расчёты.':style==='concise'?'Дай короткое решение, сохрани обязательные формулу, подстановку, единицы и ответ.':'Оформи полное школьное решение.';
  const items=[{type:'text',text:`${hint}\n\nУсловие задачи:\n${problem||'Распознай условие по фото и реши его.'}`}];
  if(image)items.push({type:'image_url',image_url:{url:`data:${image.type};base64,${image.data}`}});
  return items;
}

async function solve(input){
  const {problem,image,style}=validateInput(input);
  const content=userContent(problem,image,style);
  const draft=await providerJson([{role:'system',content:solvePrompt},{role:'user',content}]);
  if(!Array.isArray(draft.steps)||(!draft.answer&&!draft.needsClarification))throw Object.assign(new Error('Решение неполное. Попробуйте переформулировать задачу.'),{status:502});
  const firstLocal=checkSolution(draft);
  if(draft.needsClarification)return {...draft,mode:'AI',verification:{status:'clarification',rounds:1,summary:draft.clarification||'Нужны уточнения.',checks:firstLocal.checks}};

  const verifyCandidate=JSON.stringify({problem:draft.recognizedProblem||problem,known:draft.known,find:draft.find,steps:draft.steps,answer:draft.answer,formulas:draft.formulas,diagram:draft.diagram});
  let review=normalizeReview(await providerJson([{role:'system',content:reviewPrompt},{role:'user',content:`Исходное условие:\n${problem||'[изображение задачи]'}\n\nПроверь независимо это решение:\n${verifyCandidate}`}]))
  let final=draft,rounds=2;
  if(review.status==='revise'||firstLocal.status==='revise'){
    const findings=[...review.issues,...firstLocal.checks.filter(c=>c.passed===false).map(c=>c.details)];
    const corrected=await providerJson([{role:'system',content:`${solvePrompt}\n\n${correctionPrompt}`},{role:'user',content:`Исходное условие:\n${problem||'[изображение задачи]'}\n\nПредыдущее решение:\n${verifyCandidate}\n\nЗамечания независимой проверки:\n${findings.join('\n')}`}]);
    if(Array.isArray(corrected.steps)&&corrected.answer){
      final=corrected;rounds=3;
      const finalCandidate=JSON.stringify({problem:final.recognizedProblem||problem,known:final.known,find:final.find,steps:final.steps,answer:final.answer,formulas:final.formulas,diagram:final.diagram});
      review=normalizeReview(await providerJson([{role:'system',content:reviewPrompt},{role:'user',content:`Повторная независимая проверка после исправления. Исходное условие:\n${problem||'[изображение задачи]'}\n\nРешение:\n${finalCandidate}`}]))
    }
  }
  const local=checkSolution(final);
  const issues=[...review.issues,...local.checks.filter(c=>c.passed===false).map(c=>c.details)];
  const status=review.status==='verified'&&local.status!=='revise'?'verified':review.status==='revise'||local.status==='revise'?'needs-attention':'reviewed-with-caveats';
  return {...final,mode:'AI',verification:{status,rounds,summary:review.summary,issues,checks:local.checks,localStatus:local.status}};
}

http.createServer(async(req,res)=>{
  const url=new URL(req.url,`http://${req.headers.host||'localhost'}`);
  if(req.method==='GET'&&url.pathname==='/api/status')return send(res,200,{configured:Boolean(process.env.OPENAI_API_KEY),provider:process.env.AI_BASE_URL?'custom':'openai',verificationPasses:3});
  if(req.method==='POST'&&url.pathname==='/api/solve'){
    if(!process.env.OPENAI_API_KEY)return send(res,503,{error:'ИИ-сервис не настроен. Добавьте OPENAI_API_KEY в окружение сервера. Демо-режим остаётся доступен для поддерживаемых типовых задач.'});
    try{return send(res,200,await solve(await readBody(req)))}catch(error){return send(res,error.status||500,{error:error.message||'Не удалось обработать задачу.'})}
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return send(res,405,{error:'Метод не поддерживается.'});
  let pathname;try{pathname=decodeURIComponent(url.pathname)}catch{return send(res,400,{error:'Некорректный URL.'})}
  const target=pathname==='/'?'/index.html':pathname;
  const file=path.resolve(root,'.'+target);
  if(!file.startsWith(root+path.sep))return send(res,403,{error:'Доступ запрещён.'});
  if(!staticFiles.has(path.relative(root,file).replaceAll('\\','/')))return send(res,404,'Не найдено','text/plain; charset=utf-8');
  try{const data=await readFile(file);res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','x-content-type-options':'nosniff'});if(req.method==='HEAD')return res.end();res.end(data)}catch{send(res,404,'Не найдено','text/plain; charset=utf-8')}
}).listen(port,()=>console.log(`PhysicsSolver ready on http://localhost:${port}`));
