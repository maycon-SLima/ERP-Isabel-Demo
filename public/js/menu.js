import { checkAuth } from './protected.js'
import { logout } from './auth.js'
import { setupSharedUI, showCustomConfirm, showCustomAlert } from './ui.js'
import { key } from './loja.js'

const $ = id => document.getElementById(id)
const sidebar = $('sidebar')
const toggle = $('sidebarToggle')
const mobile = matchMedia('(max-width: 760px)')
const profile = $('userInfoToggle')
const dropdown = $('userDropdown')

function expand(open) {
    sidebar.classList.toggle('sidebar-collapsed', !open)
    toggle.setAttribute('aria-expanded', String(open))
    toggle.title = open ? 'Recolher menu' : 'Expandir menu'
    toggle.setAttribute('aria-label', toggle.title)
}

function restoreWidth() {
    expand(!mobile.matches && localStorage.getItem('sidebarState') === 'open')
}

function showMenu(open) {
    dropdown.classList.toggle('show', open)
    profile.classList.toggle('active', open)
    profile.setAttribute('aria-expanded', String(open))
}

function start(user) {
    setupSharedUI(user)
    restoreWidth()
    requestAnimationFrame(() => sidebar.dataset.ready = "true")
    mobile.addEventListener('change', restoreWidth)
    toggle.onclick = () => {
        const open = sidebar.classList.contains('sidebar-collapsed')
        expand(open)
        if (!mobile.matches) localStorage.setItem('sidebarState', open ? 'open' : 'collapsed')
    }
    for (const a of sidebar.querySelectorAll('a')) {
        a.title = a.textContent.trim()
        a.setAttribute('aria-label', a.title)
        if (a.classList.contains('active')) a.setAttribute('aria-current', 'page')
    }
    profile.onclick = e => showMenu(!dropdown.contains(e.target) && !dropdown.classList.contains('show'))
    profile.onkeydown = e => {
        if (e.target === profile && ['Enter',' '].includes(e.key)) {
            e.preventDefault()
            profile.click()
        }
    }
    document.addEventListener('click', e => {
        if (!profile.contains(e.target)) showMenu(false)
        if (mobile.matches && !sidebar.contains(e.target)) expand(false)
    })
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return
        if (dropdown.classList.contains('show')) {
            showMenu(false)
            profile.focus()
        } else if ($('custom-modal-overlay').classList.contains('show')) {
            const cancel = $('modal-cancel-btn')
            if (cancel.offsetWidth) cancel.click()
            else $('modal-confirm-btn').click()
        } else if (mobile.matches) {
            expand(false)
            toggle.focus()
        }
    })
    $('themeToggleBtn').onclick = window.toggleTheme
    $('dropdownLogoutBtn').onclick = async e => {
        e.preventDefault()
        await logout()
        location.replace('/login/')
    }
    $('resetDemo').onclick = async e => {
        e.preventDefault()
        if (!await showCustomConfirm('Restaurar demo', 'Restaurar o estoque, remover as marcações e voltar ao avatar inicial neste navegador?')) return
        for (const name of [key, 'isabel.catalogo', 'profile_pic_visitante']) localStorage.removeItem(name)
        location.replace('/dashboard/')
    }
    if ($('limparBusca')) $('limparBusca').onclick = () => {
        $('searchInput').value = ''
        $('statusFilter').value = 'ativo'
        $('searchInput').dispatchEvent(new Event('input'))
    }
    if ($('form-configuracoes')) $('form-configuracoes').onsubmit = e => {
        e.preventDefault()
        showCustomAlert('Demonstração', 'A configuração da loja é ilustrativa. Nenhum dado foi enviado.')
    }
}

checkAuth().then(user => { if (user) start(user) })
window.addEventListener('pageshow', e => { if (e.persisted) location.reload() })
