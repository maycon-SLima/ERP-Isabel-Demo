import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, saveProduct, punch, worked, validate } from '../public/js/loja.js'

test('código único, quantidade inteira e preço em centavos', () => {
  const data = initial()
  const product = {...data.products[0]}
  assert.throws(() => saveProduct(data, {...product, code: product.code.toLowerCase()}))
  for (const qty of [-1, 1.5, NaN, '3']) {
    assert.throws(() => saveProduct(data, {...product, qty}, product.code))
  }
  assert.throws(() => saveProduct(data, {...product, price: 0}, product.code))
  saveProduct(data, {...product, qty: 0}, product.code)
  assert.equal(data.products[0].qty, 0)
  assert.notEqual(initial().products[0].qty, 0)
})

test('jornada desconta intervalo e bloqueia marcações fora de ordem', () => {
  const data = initial()
  for (const hour of [8,12,13,17]) punch(data,new Date(2026,4,1,hour))
  assert.equal(worked(data.days[0]), 8*3600000)
  assert.throws(() => punch(data,new Date(2026,4,1,18)))
  assert.throws(() => punch(data,new Date(2026,3,30,18)))
  punch(data,new Date(2026,4,2,8))
  assert.equal(data.days.length,2)
  validate(JSON.parse(JSON.stringify(data)))
  data.days[0].push(-1)
  assert.throws(() => validate(data))
})
