import { getCurrentUser } from "./auth.js";

export async function checkAuth() {
  const user = await getCurrentUser();
  if (!user) {
    window.location.replace('/login/'); // Redireciona para a página de login
    return;
  }
  try {
    await user.reload();
  } catch (e) {
    console.error("Erro ao recarregar usuário:", e);
  }
  return user;
}