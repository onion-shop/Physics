import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4173);
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml', '.json':'application/json; charset=utf-8' };
const send = (res, status, body, type='application/json; charset=utf-8') => { res.writeHead(status, {'content-type':type,'cache-control':'no-store'}); res.end(typeof body==='string'?body:JSON.stringify(body)); };

http.createServer(async (req,res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (req.method==='GET' && url.pathname==='/api/status') return send(res,200,{configured:Boolean(process.env.OPENAI_API_KEY),provider:process.env.AI_BASE_URL?'custom':'openai'});
  if (req.method==='POST' && url.pathname==='/api/solve') {
    if (!process.env.OPENAI_API_KEY) return send(res,503,{error:'AI service is not configured. Add OPENAI_API_KEY to the server environment to enable AI solving.'});
    let raw=''; req.on('data',chunk=>{raw+=chunk;if(raw.length>18_000_000)req.destroy();});
    req.on('end',async()=>{
      try {
        const {problem,image,style}=JSON.parse(raw); if(!problem?.trim()&&!image) return send(res,400,{error:'Add a problem statement or a photo.'});
        const system=`You are a careful school-level physics tutor. Solve only from the provided information. Never invent missing values. If ambiguous or incomplete, ask a concise clarification and set needsClarification=true. Return ONLY valid JSON matching: {"recognizedProblem":"...","topic":"...","known":[{"symbol":"m","value":"5","unit":"kg"}],"find":"...","steps":[{"title":"Дано","text":"..."},{"title":"Найти","text":"..."},{"title":"Решение","text":"..."}],"answer":"...","formulas":["F=ma"],"diagram":"none|forces|incline|freefall|pressure|circuit|optics","needsClarification":false,"clarification":"","confidence":"high|medium|low"}. Use Russian by default unless user asks otherwise. Use SI units and explain conversions. Check arithmetic and dimensional consistency. Write formulas in plain readable notation; no markdown fences.`;
        const formatHint=style==='detailed'?'Give a more detailed school-level explanation with intermediate calculations.':style==='concise'?'Keep the explanation concise while showing the essential formula and calculation.':'Use a balanced school-style solution.';
        const content=[{type:'text',text:`Solve this physics problem. If there is a photo, transcribe it first. ${formatHint}\n\n${problem||'Read and solve the problem shown in the attached image.'}`}];
        if(image?.data&&image?.type) content.push({type:'image_url',image_url:{url:`data:${image.type};base64,${image.data}`}});
        const endpoint=(process.env.AI_BASE_URL||'https://api.openai.com/v1').replace(/\/$/,'')+'/chat/completions';
        const upstream=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json','authorization':`Bearer ${process.env.OPENAI_API_KEY}`},body:JSON.stringify({model:process.env.AI_MODEL||'gpt-4o-mini',temperature:0.1,response_format:{type:'json_object'},messages:[{role:'system',content:system},{role:'user',content}]})});
        const payload=await upstream.json(); if(!upstream.ok) return send(res,502,{error:payload.error?.message||`AI provider returned ${upstream.status}.`});
        const result=JSON.parse(payload.choices?.[0]?.message?.content||'{}');
        if(!Array.isArray(result.steps)||!result.answer) return send(res,502,{error:'The AI response was incomplete. Please try again.'});
        return send(res,200,{...result,mode:'AI'});
      } catch(e) { return send(res,500,{error:e.message||'Could not process the request.'}); }
    }); return;
  }
  if (req.method!=='GET' && req.method!=='HEAD') return send(res,405,{error:'Method not allowed'});
  const target=url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname);
  const file=path.resolve(root,'.'+target);
  if(!file.startsWith(root+path.sep)) return send(res,403,{error:'Forbidden'});
  try { const data=await readFile(file); res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'}); if(req.method==='HEAD')return res.end(); res.end(data); }
  catch { send(res,404,'Not found','text/plain; charset=utf-8'); }
}).listen(port,()=>console.log(`Physics is ready at http://localhost:${port}`));
