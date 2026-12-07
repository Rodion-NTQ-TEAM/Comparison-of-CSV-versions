import Papa from 'papaparse'
import type {compare} from './compare.ts'

type Rows = ReturnType<typeof compare>
const number = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 2})
export function reportCsv(rows: Rows, key: string, price: string) {
  const headers = rows[0]?.cells.map(cell=>cell.name).filter(name=>name!==key && name!==price) ?? []
  const data = rows.map(row=>{
    const cost=row.cells.find(cell=>cell.name===price)!
    const values=row.cells.filter(cell=>cell.name!==key && cell.name!==price).map(cell=>cell.to ?? cell.from ?? '')
    return [row.id,...values,cost.from,cost.to,number.format(row.rise!),row.percent===null?'':number.format(row.percent)]
  })
  return '\uFEFF'+Papa.unparse({fields:[key,...headers,price+' (было)',price+' (стало)','Рост, ₽','Рост, %'],data},
    {delimiter:';',escapeFormulae:true})
}

export function showReport(table: HTMLTableElement, controls: HTMLElement, rows: Rows, key: string, price: string) {
  const selected=new Set(rows.map(row=>row.id))
  const sort=document.createElement('select')
  sort.add(new Option('Рост в рублях ↓','rise'))
  sort.add(new Option('Рост в процентах ↓','percent'))
  const label=document.createElement('label')
  label.append('Сортировка ',sort)
  const download=document.createElement('button')
  controls.append(label,download)
  const box=()=>{const input=document.createElement('input');input.type='checkbox';return input}
  const all=box()
  all.setAttribute('aria-label','Выбрать все строки')
  let ordered=rows.slice()
  function update(){
    all.checked=selected.size===rows.length && rows.length>0
    all.indeterminate=selected.size>0 && selected.size<rows.length
    download.disabled=!selected.size
    download.textContent='Скачать CSV ('+selected.size+')'
  }
  function draw(){
    const metric=sort.value==='percent'?'percent':'rise'
    ordered.sort((a,b)=>(b[metric]??-Infinity)-(a[metric]??-Infinity) || a.id.localeCompare(b.id,'ru'))
    table.replaceChildren()
    const head=table.createTHead().insertRow()
    const first=document.createElement('th')
    first.append(all)
    head.append(first)
    const columns=rows[0]?.cells.map(cell=>cell.name)??[]
    for(const name of [...columns,'Рост цены']){
      const th=document.createElement('th');th.textContent=name;head.append(th)
    }
    const body=table.createTBody()
    for(const row of ordered){
      const tr=body.insertRow(), check=box()
      check.checked=selected.has(row.id)
      check.setAttribute('aria-label','Выбрать '+row.id)
      check.onchange=()=>{if(check.checked)selected.add(row.id);else selected.delete(row.id);update()}
      tr.insertCell().append(check)
      for(const cell of row.cells){
        tr.insertCell().textContent=cell.name===price ? cell.from+' → '+cell.to : cell.to??cell.from??'—'
      }
      tr.insertCell().textContent='+'+number.format(row.rise!)+' ₽'+(row.percent===null?'':' · +'+number.format(row.percent)+'%')
    }
    update()
  }
  sort.onchange=draw
  all.onchange=()=>{selected.clear();if(all.checked)rows.forEach(row=>selected.add(row.id));draw()}
  download.onclick=()=>{
    const csv=reportCsv(ordered.filter(row=>selected.has(row.id)),key,price)
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    const link=document.createElement('a')
    link.href=url;link.download='Подорожавшие товары.csv';link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  draw()
}
