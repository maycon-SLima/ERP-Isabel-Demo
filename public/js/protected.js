import { getCurrentUser } from './auth.js'

export function checkAuth() {
  if (getCurrentUser()) return true
  location.replace('/login/')
  return false
}
