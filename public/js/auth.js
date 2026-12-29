const session = 'isabel.visitante'

export function login() {
  sessionStorage.setItem(session,'ativa')
}

export function getCurrentUser() {
  return sessionStorage.getItem(session) === 'ativa'
}

export function logout() {
  sessionStorage.removeItem(session)
}
