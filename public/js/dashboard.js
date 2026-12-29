import { $, data, element } from './ui.js'
import { today, stages } from './jornada.js'

if (data) {
  const low = data.products.filter(p => p.qty <= 5).sort((a,b) => a.qty - b.qty)
  $('metric2').textContent = data.products.reduce((sum,p) => sum+p.qty,0)
  $('metric3').textContent = low.length
  for (const p of low.slice(0,3)) {
    const link = element('a','','row')
    link.href = '/estoque-cadastro/?codigo='+encodeURIComponent(p.code)
    const info = element('div',p.name)
    info.append(element('small',p.code+' · '+p.category))
    link.append(info,element('span',p.qty ? p.qty+' un.' : 'Esgotado','warning pill'))
    $('low').append(link)
  }
  if (!low.length) $('low').textContent = 'Nenhum produto precisa de reposição.'
  $('shift').textContent = stages[today(data).length]
}
