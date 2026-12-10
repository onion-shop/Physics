import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const nodes = new Map();
const node = () => ({ value:'', hidden:false, style:{}, classList:{add(){},remove(){},toggle(){}}, addEventListener(){}, querySelector(){return node()}, querySelectorAll(){return []}, onclick:null, innerHTML:'', textContent:'', setAttribute(){}, click(){} });
const document = { querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)}, querySelectorAll(){return []}, documentElement:{lang:'ru'}, body:{dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}}} };
const context={document,window:{scrollTo(){}},URL:{createObjectURL(){return ''}},FileReader:class{},localStorage:{getItem(){return '[]'},setItem(){}},fetch:async()=>({json:async()=>({configured:false})}),navigator:{clipboard:{writeText:async()=>{}}},console,setTimeout,clearTimeout,Math,Date,JSON,String,Number,Array,RegExp};
vm.runInNewContext(readFileSync(new URL('./app.js',import.meta.url),'utf8')+'\nglobalThis.solveDemo=demoSolve;',context);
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
