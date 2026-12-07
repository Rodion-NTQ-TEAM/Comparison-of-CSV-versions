import {showReport} from './report.ts'
import {parse, UnknownDelimiter} from './parse.ts'
import {compare} from './compare.ts'
const get=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T
const key=get<HTMLSelectElement>('key'), price=get<HTMLSelectElement>('price')
const demo=['Артикул;Товар;Цена, ₽\nBR-010;Кофе Бразилия;1250\nET-012;Кофе Эфиопия;1480\nCL-004;Колумбия;1360\nDR-001;Дрип-пакеты;650','Артикул;Товар;Цена, ₽\nCL-004;Колумбия Уила;1360\nBR-010;Кофе Бразилия;1390\nKN-006;Кофе Кения;1620\nET-012;Кофе Эфиопия;1480']
let demoActive=true
const tables=demo.map(text=>parse(text)), names=['ноябрь.csv (пример)','декабрь.csv (пример)']
const labels=['Все','Изменены','Добавлены','Удалены','Подорожали']
let filter='Все'
function refresh(){
  const common=tables[0].headers.filter(h=>tables[1].headers.includes(h))
  const previousKey=key.value, previousPrice=price.value
  if(names.every(Boolean)){
  key.replaceChildren(...common.map(h=>new Option(h,h)))
  key.value=common.includes(previousKey)?previousKey:common.find(h=>/^(артикул|sku|id)$/i.test(h))??common[0]??''
  price.replaceChildren(new Option('Не выбран',''),...common.map(h=>new Option(h,h)))
  price.value=common.includes(previousPrice)?previousPrice:common.find(h=>/цен|price/i.test(h))??''
  }
  key.disabled=price.disabled=names.includes('')
  names.forEach((v,i)=>{get('name'+i).textContent=v || 'Файл не выбран';get('meta'+i).textContent=!v ? "" : tables[i].rows.length+' записей · '+tables[i].headers.length+' столбца'})
  rebuild()
}
function rebuild(){
  const table=get<HTMLTableElement>('grid'), tabs=get('filters'), note=get('note')
  const reportControls=get('report-controls')
  reportControls.replaceChildren()
  table.replaceChildren();tabs.replaceChildren();note.textContent=''
  if(names.includes('')){
    note.textContent=names.every(name=>!name) ? 'Загрузите файлы для сравнения.' : 'Загрузите второй файл для сравнения.'
    return
  }
  if(!price.value && filter==='Подорожали') filter='Все'
  try{
    const rows=compare(tables[0],tables[1],key.value,price.value)
    const headers=[...new Set([...tables[1].headers,...tables[0].headers])]
    const messages=headers.filter(h=>tables.some(t=>!t.headers.includes(h))).map(h=>(tables[0].headers.includes(h)?'Удалён столбец ':'Добавлен столбец ')+h)
    const invalidRows=rows.filter(r=>r.invalidPrice)
    const invalid=invalidRows.length
    if(!invalid && filter==='Ошибки цены') filter='Все'
    if(invalid) messages.push('Записей с нераспознанной ценой: '+invalid+'.')
    if(!price.value) messages.push('Для фильтра «Подорожали» выберите столбец цены.')
    const groups=new Map<string,typeof rows>(labels.map(f=>[f,[]]))
    groups.set('Все',rows)
    groups.set('Ошибки цены',invalidRows)
    for(const row of rows){
      groups.get(row.status)?.push(row)
      if(row.up) groups.get('Подорожали')!.push(row)
    }
    const header=table.createTHead()
    const tr=header.insertRow()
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
    const showInvalid=document.createElement('button')
    showInvalid.textContent='Показать строки'
    showInvalid.onclick=()=>{filter='Ошибки цены';showFilter()}
    function showFilter(){
      const visible=groups.get(filter)!
      buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(labels[i]===filter)))
      note.textContent=[...messages,...(visible.length?[]:['По этому фильтру строк нет.'])].join(' · ')
      if(invalid){
        showInvalid.setAttribute('aria-pressed',String(filter==='Ошибки цены'))
        note.append(' ',showInvalid)
      }
      reportControls.replaceChildren()
      if(filter==='Подорожали' && visible.length){
        showReport(table,reportControls,visible,key.value,price.value)
      }else{
        table.replaceChildren(header,body)
        renderRows(body,visible)
      }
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
    const errorBox=get('error'+i)
    errorBox.replaceChildren()
    if(demoActive){
      demoActive=false
      for(const side of [0,1]){
        tables[side]={headers:[],rows:[]}
        names[side]=''
      }
    }
    tables[i]={headers:[],rows:[]}
    names[i]=''
    refresh()
    try{
      const text=await file.text()
      if(request!==latest)return
      function apply(delimiter=''){
        tables[i]=parse(text,delimiter)
        names[i]=file!.name
        errorBox.replaceChildren()
        filter='Все'
        refresh()
      }
      try{apply()}
      catch(error){
        if(!(error instanceof UnknownDelimiter))throw error
        errorBox.textContent=file.name+' · '+error.message
        const select=document.createElement('select')
        select.setAttribute('aria-label','Разделитель для '+file.name)
        select.add(new Option('Выберите разделитель',''))
        for(const [label,value] of [['Точка с запятой',';'],['Запятая',','],['Табуляция','\t'],['Вертикальная черта','|']]){
          select.add(new Option(label,value))
        }
        const detail=document.createElement('span')
        select.onchange=()=>{
          if(request!==latest)return
          detail.textContent=''
          if(!select.value)return
          try{apply(select.value)}catch(e){detail.textContent=(e as Error).message}
        }
        errorBox.append(' ',select,' ',detail)
      }
    }catch(error){if(request===latest)errorBox.textContent=file.name+' · '+(error as Error).message}
  }
}
key.onchange=price.onchange=rebuild
refresh()
