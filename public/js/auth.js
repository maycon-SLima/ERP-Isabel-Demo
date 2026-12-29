export const app = {}, db = {}, storage = {}, auth = {};
export async function login() {
  sessionStorage.setItem('demonstracao', 'ativa');
  return {success: true, user: await getCurrentUser()};
}
export async function getCurrentUser() {
  return sessionStorage.getItem('demonstracao') === 'ativa'
    ? {uid: 'visitante', photoURL: '/assets/avatar.svg', email: 'visitante@example.invalid', displayName: 'Visitante Demo', reload: async () => {}}
    : null;
}
export async function getUserData() {
  return {nomeReal: 'Visitante Demo', nomeLoja: 'Loja Demo', cargo: 'visitante'};
}
export async function logout() {
  sessionStorage.removeItem('demonstracao');
  sessionStorage.removeItem('userRole');
  return {success: true};
}
