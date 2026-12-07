import assert from 'node:assert/strict'
import test from 'node:test'
import {compare} from './src/compare.ts'
test('Ключ, перестановка строк и столбцов, статусы и рост цены',()=>{
 const old={headers:['id','price'],rows:[['01','1 200,00'],['1','10'],['2','4'],['3','5']]}
 const next={headers:['price','id'],rows:[['11','1'],['1200','01'],['5','3'],['9','4']]}
 const rows=compare(old,next,'id','price')
 assert.deepEqual(rows.map(r=>[r.id,r.status,r.up]),[['1','Изменены',true],['01','Изменены',false],['3','Без изменений',false],['4','Добавлены',false],['2','Удалены',false]])
 for(const bad of ['','01'])assert.throws(()=>compare({...old,rows:[...old.rows,[bad,'5']]},next,'id','price'))
})

import {parse} from './src/parse.ts'
test('Диагностика заголовков и длины логической записи', () => {
  assert.throws(() => parse(''), /Файл пуст/)
  assert.throws(() => parse('ID;;Цена\n1;кофе;50'), /Пустой заголовок в столбце 2/)
  assert.throws(() => parse('ID;Цена; Цена '), /Заголовок «Цена» повторяется в столбце 3/)
  assert.throws(() => parse('ID;Товар\n1;"кофе\nмолотый"\n2;чай;50'), /Запись 3: полей — 3, ожидалось 2/)
})
test('Нераспознанная цена считается один раз на ключ, пустая пропускается', () => {
  const old=parse('id;price\n1;нет\n2;\n3;5\n4;нет')
  const next=parse('id;price\n1;скоро\n2;12\n3;10\n5;н/д')
  const rows=compare(old,next,'id','price')
  assert.deepEqual(rows.filter(r=>r.invalidPrice).map(r=>r.id), ['1','5','4'])
  assert.deepEqual(rows.filter(r=>r.up).map(r=>r.id), ['3'])
  assert.ok(compare(old,next,'id','').every(r=>!r.up && !r.invalidPrice))
})
