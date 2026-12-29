import { $, data, notify } from './ui.js'
import { saveProduct, persist } from './loja.js'

const code = new URLSearchParams(location.search).get('codigo')
if (data && code) {
  const item = data.products.find(p => p.code === code)
  if (item) {
    document.querySelector('h1').textContent = 'Editar produto'
    document.title = 'Editar produto · Isabel'
    for (const field of ['name','code','category','qty']) $(field).value = item[field]
    $('price').value = (item.price/100).toFixed(2).replace('.',',')
    $('code').readOnly = true
  } else {
    $('product').hidden = true
    notify('Produto não encontrado. Volte ao estoque.')
  }
}

$('product').onsubmit = event => {
  event.preventDefault()
  const next = structuredClone(data)
  try {
    saveProduct(next,{
      name:$('name').value.trim(), code:$('code').value, category:$('category').value,
      qty:Number($('qty').value), price:Math.round(Number($('price').value.replace(',','.'))*100)
    },code)
    persist(next)
    location.replace('/estoque/?salvo')
  } catch (error) {
    $('error').textContent = error.message
  }
}
