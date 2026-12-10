import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { checkSolution, normalizeReview } from './lib/verification.mjs';
import { parseEnvText } from './lib/env.mjs';
const nodes = new Map();
const node = () => ({ value:'', hidden:false, style:{}, classList:{add(){},remove(){},toggle(){},contains(){return false}}, addEventListener(){}, querySelector(){return node()}, querySelectorAll(){return []}, insertAdjacentHTML(){}, remove(){}, focus(){}, onclick:null, innerHTML:'', textContent:'', setAttribute(){}, click(){} });
const document = { querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)}, querySelectorAll(){return []}, documentElement:{lang:'ru'}, body:{dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}}} };
const context={document,window:{scrollTo(){}},URL:{createObjectURL(){return ''}},FileReader:class{},localStorage:{getItem(){return '[]'},setItem(){}},fetch:async()=>({json:async()=>({configured:false})}),navigator:{clipboard:{writeText:async()=>{}}},console,setTimeout,clearTimeout,Math,Date,JSON,String,Number,Array,RegExp};
vm.runInNewContext(readFileSync(new URL('./app.js',import.meta.url),'utf8')+'\nglobalThis.solveDemo=demoSolve;globalThis.testRender=renderResult;',context);
const solve=context.solveDemo;
const checks=[
 ['Newton', 'Тело массой 5 кг движется с ускорением 2 м/с². Найдите силу.', d=>assert.equal(d.answer,'F = 10 Н')],
 ['free fall', 'Тело падает с высоты 20 м. Найдите время падения и скорость.', d=>assert.match(d.answer,/t ≈ 2\.02 с/)],
 ['inclined plane', 'Тело массой 2 кг скользит по наклонной плоскости под углом 30 градусов. Найдите ускорение.', d=>assert.match(d.answer,/a ≈ 4\.90 м\/с²/)],
 ['pressure', 'Площадь основания 0.02 м², сила давления 10 Н. Найдите давление.', d=>assert.equal(d.answer,'p = 500 Па')],
 ['thermodynamics', 'Нагрели тело массой 2 кг; c=4200 Дж/(кг·°C), ΔT=5 °C. Найдите количество теплоты.', d=>assert.equal(d.answer,'Q = 42000 Дж')],
 ['electricity', 'Напряжение 12 В, сопротивление 4 Ом. Найдите силу тока.', d=>assert.equal(d.answer,'I = 3 А')],
 ['missing values', 'Найдите силу, если тело движется.', d=>assert.equal(d.needsClarification,true)],
 ['unknown problem', 'Объясните устройство лазера.', d=>assert.equal(d.needsClarification,true)]
];
for(const [name,input,check] of checks){const result=solve(input);check(result);console.log(`PASS ${name}`)}
const verified=checkSolution({needsClarification:false,known:[{symbol:'m',value:'5'}],steps:[{title:'Дано',text:'m = 5 кг'},{title:'Решение',text:'5 × 2 = 10 Н'}],answer:'10 Н'});
assert.equal(verified.status,'checked-locally');console.log('PASS arithmetic verifier accepts correct multiplication');
const flagged=checkSolution({needsClarification:false,known:[{symbol:'m',value:'5'}],steps:[{title:'Дано',text:'m = 5 кг'},{title:'Решение',text:'5 × 2 = 11 Н'}],answer:'11 Н'});
assert.equal(flagged.status,'revise');console.log('PASS arithmetic verifier flags incorrect multiplication');
assert.equal(normalizeReview({status:'unsafe',issues:[]}).status,'uncertain');console.log('PASS reviewer status is constrained to known values');
const config=parseEnvText('# local config\nOPENAI_API_KEY="local-test-key"\nAI_MODEL=gpt-4o-mini # model\nINVALID LINE');
assert.deepEqual(config,{OPENAI_API_KEY:'local-test-key',AI_MODEL:'gpt-4o-mini'});console.log('PASS local environment configuration parser');
context.testRender(solve('Тело массой 5 кг движется с ускорением 2 м/с². Найдите силу.'));
assert.match(document.querySelector('#resultView').innerHTML,/Дано|Known values/);console.log('PASS result view renders without a browser runtime error');
