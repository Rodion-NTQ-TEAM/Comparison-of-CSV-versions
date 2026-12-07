import Papa from 'papaparse'
import {compare,type Table} from './compare.ts'
const get=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T
const key=get<HTMLSelectElement>('key'), price=get<HTMLSelectElement>('price')
const demo=['Артикул;Товар;Цена, ₽\nBR-010;Кофе Бразилия;1250\nET-012;Кофе Эфиопия;1480\nCL-004;Колумбия;1360\nDR-001;Дрип-пакеты;650','Артикул;Товар;Цена, ₽\nCL-004;Колумбия Уила;1360\nBR-010;Кофе Бразилия;1390\nKN-006;Кофе Кения;1620\nET-012;Кофе Эфиопия;1480']
function parse(source:string):Table {
  const result=Papa.parse<string[]>(source.replace(/^\uFEFF/,''),{skipEmptyLines:'greedy',delimitersToGuess:[';',',','\t','|']})
  const [first,...rows]=result.data
  const headers=first?.map(v=>v.trim())
  if(result.errors.some(e=>e.code!=='UndetectableDelimiter') || !headers?.length || headers.includes('') || new Set(headers).size!==headers.length || rows.some(r=>r.length!==headers.length)) throw Error('Проверьте заголовки, разделитель и количество полей в записях.')
  return {headers,rows}
}
const tables=demo.map(parse), names=['ноябрь.csv','декабрь.csv']
const labels=['Все','Изменены','Добавлены','Удалены','Подорожали']
let filter='Все'
function refresh(){
  const common=tables[0].headers.filter(h=>tables[1].headers.includes(h))
  const previousKey=key.value, previousPrice=price.value
  key.replaceChildren(...common.map(h=>new Option(h,h)))
  key.value=common.includes(previousKey)?previousKey:common.find(h=>/^(артикул|sku|id)$/i.test(h))??common[0]??''
  price.replaceChildren(new Option('Не выбран',''),...common.map(h=>new Option(h,h)))
  price.value=common.includes(previousPrice)?previousPrice:common.find(h=>/цен|price/i.test(h))??''
  names.forEach((v,i)=>{get('name'+i).textContent=v;get('meta'+i).textContent=tables[i].rows.length+' записей · '+tables[i].headers.length+' столбца'})
  render()
}
function render(){
  const table=get('grid'), tabs=get('filters'), note=get('note')
  table.replaceChildren();tabs.replaceChildren();note.textContent=''
  try{
    const rows=compare(tables[0],tables[1],key.value,price.value)
    const headers=[...new Set([...tables[1].headers,...tables[0].headers])]
    note.textContent=headers.filter(h=>tables.some(t=>!t.headers.includes(h))).map(h=>(tables[0].headers.includes(h)?'Удалён столбец ':'Добавлен столбец ')+h).join(' · ')
    const matches=(r:typeof rows[number],f:string)=>f==='Все'||r.status===f||(f==='Подорожали'&&r.up)
    for(const f of labels){
      const btn=document.createElement('button')
      btn.textContent=f+'  '+rows.filter(r=>matches(r,f)).length;btn.setAttribute('aria-pressed',String(filter===f))
      btn.onclick=()=>{filter=f;render()};tabs.append(btn)
    }
    const tr=document.createElement('tr')
    for(const h of ['Статус',...headers]){const th=document.createElement('th');th.textContent=h;tr.append(th)}
    table.append(tr)
    const visible=rows.filter(r=>matches(r,filter))
    for(const row of visible){
      const line=document.createElement('tr'), tag=document.createElement('span')
      tag.textContent=row.status;tag.className='tag s'+labels.indexOf(row.status);line.insertCell().append(tag)
      for(const c of row.cells){
        const td=line.insertCell()
        if(c.changed){const del=document.createElement('del');del.textContent=c.from||'∅';td.append(del,' → ',c.to||'∅')}
        else td.textContent=c.to??c.from??'—'
      }
      table.append(line)
    }
    if(!visible.length)note.textContent+=' По этому фильтру строк нет.'
  }catch(e){note.textContent=(e as Error).message}
}
for(const i of [0,1]){
  const input=get<HTMLInputElement>('file'+i)
  input.onchange=async()=>{
    const file=input.files?.[0];if(!file)return
    try{const parsed=parse(await file.text());tables[i]=parsed;names[i]=file.name;get('error'+i).textContent='';filter='Все';refresh()}
    catch(e){get('error'+i).textContent=file.name+' · '+(e as Error).message+' Предыдущая версия сохранена.'}
    input.value=''
  }
}
key.onchange=price.onchange=render
refresh()
