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
