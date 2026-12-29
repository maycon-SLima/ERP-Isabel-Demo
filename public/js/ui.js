import { checkAuth } from './protected.js'
import { logout } from './auth.js'
import { key, read } from './loja.js'

export const $ = id => document.getElementById(id)
export function notify(text) {
  $('notice').textContent = text
}
export function element(tag, text, style = '') {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = style
  return node
}

const menu = $('menu')
const drawer = $('drawer')
$('open').onclick = () => {
  drawer.append(menu)
  drawer.showModal()
  $('open').setAttribute('aria-expanded','true')
}
$('close').onclick = () => drawer.close()
drawer.onclose = () => {
  $('workspace').before(menu)
  $('open').setAttribute('aria-expanded','false')
}
$('theme').onclick = () => {
  const root = document.documentElement
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.setItem('isabel.theme',root.dataset.theme) }
  catch { notify('O tema vale só nesta página.') }
}
$('logout').onclick = async () => {
  await logout()
  location.replace('/login/')
}
$('reset').onclick = () => $('confirm').showModal()
$('cancel').onclick = () => $('confirm').close()
$('restore').onclick = () => {
  $('confirm').close()
  try {
    localStorage.removeItem(key)
    location.replace('/dashboard/?restaurado')
  } catch { notify('O navegador bloqueou a restauração.') }
}
window.addEventListener('pageshow', e => { if (e.persisted) location.reload() })

export let data
try {
  if (await checkAuth()) {
    data = read()
    $('page').hidden = false
    notify(location.search === '?restaurado' ? 'Dados de exemplo restaurados.' : '')
  }
} catch {
  notify('Não foi possível ler a demo. Confira as permissões do navegador ou use Restaurar demo no topo.')
}
if (data && location.search === '?restaurado') history.replaceState(null,'',location.pathname)
if (!data) {
  for (const button of document.querySelectorAll('main button')) button.disabled = true
}
document.querySelector('header').inert = false
menu.inert = false
