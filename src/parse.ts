import Papa from 'papaparse'
import type {Table} from './compare.ts'

export class UnknownDelimiter extends Error {}
const candidates = [';', ',', '\t', '|']

export function parse(source: string, delimiter = ''): Table {
  const result = Papa.parse<string[]>(source.replace(/^\uFEFF/, ''), {
    delimiter,
    skipEmptyLines: true,
    delimitersToGuess: candidates
  })
  if (result.errors.some(e => e.code === 'UndetectableDelimiter')) {
    const multiple = candidates.some(candidate => {
      const probe = Papa.parse<string[]>(source.replace(/^\uFEFF/, ''), {delimiter: candidate, preview: 1, skipEmptyLines: true})
      return (probe.data[0]?.length ?? 0) > 1
    })
    if (multiple) throw new UnknownDelimiter('Не удалось определить разделитель. Выберите его вручную.')
  }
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
