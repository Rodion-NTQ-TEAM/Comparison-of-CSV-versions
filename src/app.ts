import {parse} from './parse.ts'
import {compare} from './compare.ts'
const get=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T
const key=get<HTMLSelectElement>('key'), price=get<HTMLSelectElement>('price')
const demo=['Артикул;Товар;Цена, ₽\nBR-010;Кофе Бразилия;1250\nET-012;Кофе Эфиопия;1480\nCL-004;Колумбия;1360\nDR-001;Дрип-пакеты;650','Артикул;Товар;Цена, ₽\nCL-004;Колумбия Уила;1360\nBR-010;Кофе Бразилия;1390\nKN-006;Кофе Кения;1620\nET-012;Кофе Эфиопия;1480']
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
  rebuild()
}
function rebuild(){
  const table=get<HTMLTableElement>('grid'), tabs=get('filters'), note=get('note')
  table.replaceChildren();tabs.replaceChildren();note.textContent=''
  if(!price.value && filter==='Подорожали') filter='Все'
  try{
    const rows=compare(tables[0],tables[1],key.value,price.value)
    const headers=[...new Set([...tables[1].headers,...tables[0].headers])]
    const messages=headers.filter(h=>tables.some(t=>!t.headers.includes(h))).map(h=>(tables[0].headers.includes(h)?'Удалён столбец ':'Добавлен столбец ')+h)
    const invalid=rows.filter(r=>r.invalidPrice).length
    if(invalid) messages.push('Записей с нераспознанной ценой: '+invalid+'.')
    if(!price.value) messages.push('Для фильтра «Подорожали» выберите столбец цены.')
    const groups=new Map<string,typeof rows>(labels.map(f=>[f,[]]))
    groups.set('Все',rows)
    for(const row of rows){
      groups.get(row.status)?.push(row)
      if(row.up) groups.get('Подорожали')!.push(row)
    }
    const tr=table.createTHead().insertRow()
    for(const h of ['Статус',...headers]){const th=document.createElement('th');th.textContent=h;tr.append(th)}
    const body=table.createTBody()
    const buttons=labels.map(f=>{
      const btn=document.createElement('button')
      btn.disabled=f==='Подорожали' && !price.value
      btn.textContent=btn.disabled ? f : f+'  '+groups.get(f)!.length
      if(btn.disabled) btn.title='Выберите столбец цены'
      btn.onclick=()=>{if(filter!==f){filter=f;showFilter()}}
      tabs.append(btn)
      return btn
    })
    function showFilter(){
      const visible=groups.get(filter)!
      buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(labels[i]===filter)))
      note.textContent=[...messages,...(visible.length?[]:['По этому фильтру строк нет.'])].join(' · ')
      renderRows(body,visible)
    }
    showFilter()
  }catch(e){note.textContent=(e as Error).message}
}
function renderRows(body:HTMLTableSectionElement, visible:ReturnType<typeof compare>){
  const fragment=document.createDocumentFragment()
    for(const row of visible){
      const line=document.createElement('tr'), tag=document.createElement('span')
      tag.textContent=row.status;tag.className='tag s'+labels.indexOf(row.status);line.insertCell().append(tag)
      for(const c of row.cells){
        const td=line.insertCell()
        if(c.changed){const del=document.createElement('del');del.textContent=c.from||'∅';td.append(del,' → ',c.to||'∅')}
        else td.textContent=c.to??c.from??'—'
      }
      fragment.append(line)
    }
  body.replaceChildren(fragment)
}
for(const i of [0,1]){
  const input=get<HTMLInputElement>('file'+i)
  let latest=0
  input.onchange=async()=>{
    const file=input.files?.[0];if(!file)return
    const request=++latest
    input.value=''
    try{const text=await file.text();if(request!==latest)return
      const parsed=parse(text);tables[i]=parsed;names[i]=file.name;get('error'+i).textContent='';filter='Все';refresh()}
    catch(e){if(request!==latest)return;get('error'+i).textContent=file.name+' · '+(e as Error).message+' Предыдущая версия сохранена.'}
  }
}
key.onchange=price.onchange=rebuild
refresh()
