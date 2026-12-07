import Papa from 'papaparse'
import type {Table} from './compare.ts'

export function parse(source: string): Table {
  const result = Papa.parse<string[]>(source.replace(/^\uFEFF/, ''), {
    skipEmptyLines: true,
    delimitersToGuess: [';', ',', '\t', '|']
  })
  const error = result.errors.find(e => e.code !== 'UndetectableDelimiter')
  if (error) throw Error('Ошибка разбора CSV: ' + (error.type === 'Quotes' ? 'некорректные кавычки.' : error.message))

  const [first, ...rows] = result.data
  if (!first) throw Error('Файл пуст. Ожидалась строка заголовков.')
  const headers = first.map(value => value.trim())
  const seen = new Set<string>()
  for (const [i, name] of headers.entries()) {
    if (!name) throw Error('Пустой заголовок в столбце ' + (i + 1) + '.')
    if (seen.has(name)) throw Error('Заголовок «' + name + '» повторяется в столбце ' + (i + 1) + '.')
    seen.add(name)
  }
  for (const [i, row] of rows.entries()) {
    if (row.length !== headers.length) {
      throw Error('Запись ' + (i + 2) + ': полей — ' + row.length + ', ожидалось ' + headers.length + '.')
    }
  }
  return {headers, rows}
}
