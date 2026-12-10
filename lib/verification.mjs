const round = n => Number(n.toPrecision(10));

function arithmeticChecks(text) {
  const checks=[];
  const pattern=/(-?\d+(?:[.,]\d+)?)\s*([×·*+−–\-/÷])\s*(-?\d+(?:[.,]\d+)?)\s*=\s*(-?\d+(?:[.,]\d+)?)/g;
  for(const match of text.matchAll(pattern)){
    const a=Number(match[1].replace(',','.')), b=Number(match[3].replace(',','.')), given=Number(match[4].replace(',','.'));
    const expected=match[2]==='×'||match[2]==='·'||match[2]==='*'?a*b:match[2]==='+'?a+b:match[2]==='−'||match[2]==='–'?a-b:match[2]==='÷'?a/b:a/b;
    const passed=Number.isFinite(expected)&&Math.abs(expected-given)<=Math.max(1e-8,Math.abs(expected)*1e-6);
    checks.push({name:'Арифметика',passed,details:passed?`${match[0]} — верно`:`${match[0]} — должно быть ${round(expected)}`});
  }
  return checks;
}

export function checkSolution(result) {
  const checks=[];
  const steps=Array.isArray(result?.steps)?result.steps:[];
  const clarification=Boolean(result?.needsClarification);
  checks.push({name:'Структура',passed:steps.length>=2&&steps.every(s=>s.title&&s.text)&&(clarification||Boolean(result?.answer)),details:clarification?'Данных недостаточно — решение запрашивает уточнение.':'Проверены обязательные разделы и итоговый ответ.'});
  if(!clarification){
    const known=Array.isArray(result?.known)?result.known:[];
    const validValues=known.every(x=>x.symbol&&x.value!==undefined&&Number.isFinite(Number(String(x.value).replace(',','.'))));
    checks.push({name:'Исходные величины',passed:validValues,details:validValues?'Распознанные значения имеют числовой формат.':'Некоторые числовые величины распознаны неоднозначно.'});
    const math=arithmeticChecks(steps.map(s=>s.text).join('\n'));
    checks.push(...math);
    if(math.length===0)checks.push({name:'Числовые равенства',passed:null,details:'В решении нет простой операции, которую можно независимо перепроверить локально.'});
  }
  const failures=checks.some(c=>c.passed===false);
  const unknown=checks.some(c=>c.passed===null);
  return {checks,status:failures?'revise':unknown?'needs-review':'checked-locally',summary:failures?'Локальная проверка нашла несоответствие.':unknown?'Часть проверки требует независимой проверки модели.':'Структура и доступные вычисления проверены.'};
}

export function normalizeReview(review) {
  const valid=['verified','revise','uncertain'].includes(review?.status)?review.status:'uncertain';
  return {status:valid,issues:Array.isArray(review?.issues)?review.issues.filter(x=>typeof x==='string').slice(0,8):[],summary:typeof review?.summary==='string'?review.summary:'Проверяющий не вернул итог.'};
}
