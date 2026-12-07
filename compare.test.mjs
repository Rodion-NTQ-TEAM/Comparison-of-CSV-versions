import assert from 'node:assert/strict'
import test from 'node:test'
import {compare} from './src/compare.ts'
test('Ключ, перестановка строк и столбцов, статусы и рост цены',()=>{
 const old={headers:['id','price'],rows:[['01','1 200,00'],['1','10'],['2','4'],['3','5']]}
 const next={headers:['price','id'],rows:[['11','1'],['1200','01'],['5','3'],['9','4']]}
 const rows=compare(old,next,'id','price')
 assert.deepEqual(rows.map(r=>[r.id,r.status,r.up]),[['1','Изменены',true],['01','Без изменений',false],['3','Без изменений',false],['4','Добавлены',false],['2','Удалены',false]])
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

test('Неоднозначный разделитель, ручной выбор и один столбец', () => {
  const csv='id;price\n1;10\n2'
  assert.throws(()=>parse(csv), /Не удалось определить разделитель/)
  assert.throws(()=>parse(csv,';'), /Запись 3: полей — 1, ожидалось 2/)
  assert.deepEqual(parse('id\n1\n2').rows,[['1'],['2']])
  assert.deepEqual(parse('"id;code"\n1').headers,['id;code'])
})
test('Группы разрядов проверяются до удаления пробелов', () => {
  for(const [value,valid] of [['1234,50',true],['1 234,50',true],['1\u202f234,50',true],['12 34',false]]){
    const [row]=compare(parse('id;price\n1;100',';'),parse('id;price\n1;'+value,';'),'id','price')
    assert.equal(row.invalidPrice,!valid,value)
    assert.equal(row.up,valid,value)
  }
})

import {reportCsv} from './src/report.ts'
test('Отчёт по выбранным позициям, нулевая база и CSV', ()=>{
  const old=parse('id;Товар;Цена\n1;"A;B";1250\n2;Чай;0\n3;Кофе;500',';')
  const next=parse('id;Товар;Цена\n1;"A;B";1390\n2;Чай;12\n3;Кофе;501',';')
  const rows=compare(old,next,'id','Цена')
  assert.equal(rows[0].rise,140)
  assert.ok(Math.abs(rows[0].percent-11.2)<1e-10)
  assert.equal(rows[1].percent,null)
  const exported=parse(reportCsv([rows[1],rows[0]],'id','Цена'),';')
  assert.deepEqual(exported.rows,[['2','Чай','0','12','12',''],['1','A;B','1250','1390','140','11,2']])
})

test('Числовое сравнение применяется только к распознанной цене', ()=>{
  const old=parse('id;price;code\n001;1 200,00;01\n1;нет;01',';')
  const next=parse('id;price;code\n1;ожидается;01\n001;1200;1',';')
  const rows=compare(old,next,'id','price')
  assert.deepEqual(rows.map(r=>[r.id,r.cells.filter(c=>c.changed).map(c=>c.name)]),
    [['1',['price']],['001',['code']]])
  assert.equal(compare(old,next,'id','')[1].cells.find(c=>c.name==='price').changed,true)
})
