import { $, data, element, notify } from './ui.js'
import { money } from './loja.js'

const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')

function render() {
  const query = normalize($('search').value.trim())
  const category = $('category').value
  const stock = $('stock').value
  const list = data.products.filter(p =>
    normalize(p.name+' '+p.code).includes(query) &&
    (!category || p.category === category) &&
    ({all:true, low:p.qty<=5, zero:p.qty===0, ok:p.qty>5})[stock])
  $('items').replaceChildren()
  $('count').textContent = list.length
    ? `${list.length} de ${data.products.length} produtos · ${list.reduce((sum,p) => sum+p.qty,0)} unidades`
    : 'Nenhum produto encontrado. Experimente limpar os filtros.'
  for (const p of list) {
    const line = element('div','','product')
    const name = element('strong',p.name)
    name.append(element('small',p.category+' · '+p.code))
    const edit = element('a','Editar →')
    edit.href = '/estoque-cadastro/?codigo='+encodeURIComponent(p.code)
    edit.setAttribute('aria-label','Editar '+p.name)
    line.append(name,element('span',money(p.price)),
      element('span',p.qty ? p.qty+' un.' : 'Esgotado',p.qty<=5?'pill warning':'pill'),edit)
    $('items').append(line)
  }
}

if (data) {
  if (location.search === '?baixo') $('stock').value = 'low'
  if (location.search === '?salvo') {
    notify('Produto salvo neste navegador.')
    history.replaceState(null,'',location.pathname)
  }
  for (const id of ['search','category','stock']) $(id).oninput = render
  $('clear').onclick = () => {
    $('search').value = $('category').value = ''
    $('stock').value = 'all'
    render()
  }
  render()
}
