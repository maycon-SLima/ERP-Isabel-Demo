import { login } from './auth.js';
document.getElementById('loginForm').addEventListener('submit', async event => {
  event.preventDefault();
  await login();
  location.assign('/dashboard/');
});
