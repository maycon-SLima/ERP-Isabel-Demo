import { read } from './loja.js'
import { persist, punch, worked } from './loja.js'
import { today, stages } from './jornada.js'

const $ = id => document.getElementById(id)
const notify = message => $('notice').textContent = message
function element(tag, text, style = '') {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = style
  return node
}
let data
try {
  data = read()
} catch {
  notify('Não foi possível ler o ponto. Confira o armazenamento ou restaure a demo no menu do perfil.')
  $('register').hidden = true
}

const actions = ['Registrar entrada','Iniciar intervalo','Voltar do intervalo','Registrar saída','Dia concluído']
const time = t => new Date(t).toLocaleTimeString('pt-BR')
const duration = ms => new Date(ms).toISOString().slice(11,19)

function render() {
  const day = today(data)
  $('stage').textContent = stages[day.length]
  $('register').textContent = actions[day.length]
  $('register').disabled = day.length === 4
  $('date').textContent = new Date().toLocaleDateString('pt-BR',{dateStyle:'full'})
  for (let i=0;i<4;i++) $('t'+i).textContent = day[i] ? time(day[i]) : '—'
  $('history').replaceChildren()
  if (!data.days.length) $('history').append(element('p','Registre a primeira entrada para começar.'))
  for (const marks of data.days) {
    const row = element('div','','row')
    const info = element('div',new Date(marks[0]).toLocaleDateString('pt-BR'))
    info.append(element('small',marks.map(time).join(' · ')))
    row.append(info,element('strong',marks.length===4 ? duration(worked(marks)) : marks === day ? 'Em andamento' : 'Incompleta'))
    $('history').append(row)
  }
}

if (data) {
  let date = new Date().toDateString()
  function tick() {
    if (date !== new Date().toDateString()) {
      date = new Date().toDateString()
      render()
    }
    $('time').textContent = time(Date.now())
    $('total').textContent = duration(worked(today(data)))
  }
  $('register').onclick = () => {
    const next = structuredClone(data)
    try {
      punch(next,new Date())
      persist(next)
      data.days = next.days
      render()
      tick()
      notify('Marcação salva neste navegador.')
      $('register').disabled = true
      setTimeout(render,1200)
    } catch (error) { notify(error.message) }
  }
  render()
  tick()
  setInterval(tick,1000)
}
