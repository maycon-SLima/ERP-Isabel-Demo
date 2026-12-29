import { login } from './auth.js'

document.querySelector('#enter').onclick = async () => {
  try {
    await login()
    location.assign('/dashboard/')
  } catch {
    document.querySelector('[role=status]').textContent = 'Permita o armazenamento da sessão neste navegador.'
  }
}
document.querySelector('#enter').disabled = false
