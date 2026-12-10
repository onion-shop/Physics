import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function parseEnvText(source){
  const values={};
  for(const rawLine of source.split(/\r?\n/)){
    const line=rawLine.trim();
    if(!line||line.startsWith('#'))continue;
    const match=line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if(!match)continue;
    let value=match[2].trim();
    if((value.startsWith('"')&&value.endsWith('"'))||(value.startsWith("'")&&value.endsWith("'")))value=value.slice(1,-1);
    else value=value.replace(/\s+#.*$/,'').trim();
    values[match[1]]=value;
  }
  return values;
}

export async function loadEnvFile(file=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','.env')){
  let source;
  try{source=await readFile(file,'utf8')}catch(error){if(error.code==='ENOENT')return false;throw error}
  for(const [key,value] of Object.entries(parseEnvText(source)))if(process.env[key]===undefined||process.env[key]==='')process.env[key]=value;
  return true;
}
