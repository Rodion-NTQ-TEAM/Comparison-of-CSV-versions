export type Table = {headers:string[], rows:string[][]}
function index(table:Table, key:string, file:string) {
  const pos = table.headers.indexOf(key)
  if (pos < 0) throw Error('Выберите общий ключевой столбец.')
  const map = new Map<string,string[]>()
  for (const [i,row] of table.rows.entries()) {
    const id = row[pos].trim()
    if (!id || map.has(id)) throw Error(file + ' · запись ' + (i+2) + (id ? ': повтор ключа «'+id+'».' : ': пустой ключ.'))
    map.set(id,row)
  }
  return map
}
function price(value:string|undefined) {
  const raw = value?.trim().replace(/\s*₽$/, '')
  if (!raw || !/^[+-]?(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d+)?$/.test(raw)) return NaN
  return Number(raw.replace(/[ \u00a0\u202f]/g, '').replace(',', '.'))
}
export function compare(old:Table, next:Table, key:string, amount:string) {
  const a=index(old,key,'Исходный файл'), b=index(next,key,'Новый файл')
  const columns = [...new Set([...next.headers,...old.headers])].map(name=>({name,left:old.headers.indexOf(name),right:next.headers.indexOf(name)}))
  return [...new Set([...b.keys(),...a.keys()])].map(id=>{
    const before=a.get(id), after=b.get(id)
    const cells=columns.map(({name,left,right})=>{
      const from=before?.[left], to=after?.[right]
      return {name,from,to,changed:from!==undefined && to!==undefined && from!==to}
    })
    const cost=cells.find(c=>c.name===amount)
    const previous = price(cost?.from), current = price(cost?.to)
    if (cost && cost.name !== key && Number.isFinite(previous) && Number.isFinite(current)) {
      cost.changed = previous !== current
    }
    const status=!before?'Добавлены':!after?'Удалены':cells.some(c=>c.changed)?'Изменены':'Без изменений'
    const invalidPrice = Boolean((cost?.from?.trim() && !Number.isFinite(previous)) ||
      (cost?.to?.trim() && !Number.isFinite(current)))
    const up = !invalidPrice && current > previous
    const rise = up ? current - previous : null
    const percent = rise !== null && previous !== 0 ? rise / Math.abs(previous) * 100 : null
    return {id,status,cells,invalidPrice,up,rise,percent}
  })
}
