// Theme Toggle Manager
class ThemeManager {
  constructor() {
    this.STORAGE_KEY = 'themePreference';
    this.THEME_DARK = 'dark';
    this.THEME_LIGHT = 'light';
    this.init();
  }

  init() {
    // Detecta tema salvo ou preferência do sistema
    const savedTheme = localStorage.getItem(this.STORAGE_KEY);
    let theme = savedTheme;

    if (!theme) {
      // Se não há preferência salva, detecta do sistema
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      theme = prefersDark ? this.THEME_DARK : this.THEME_LIGHT;
    }

    // Aplica o tema imediatamente na tag html
    const html = document.documentElement;
    html.setAttribute('data-theme', theme);

    // Ouve mudanças de preferência do sistema
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!localStorage.getItem(this.STORAGE_KEY)) {
        this.setTheme(e.matches ? this.THEME_DARK : this.THEME_LIGHT);
      }
    });
  }

  setTheme(theme) {
    const html = document.documentElement;
    html.setAttribute('data-theme', theme);
    localStorage.setItem(this.STORAGE_KEY, theme);

    // Atualiza o ícone do botão se já existir no DOM
    this.updateToggleButton(theme);
  }

  toggleTheme() {
    const html = document.documentElement;
    const currentTheme = html.getAttribute('data-theme');
    const newTheme = currentTheme === this.THEME_DARK ? this.THEME_LIGHT : this.THEME_DARK;
    this.setTheme(newTheme);
  }

  updateToggleButton(theme) {
    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
      const icon = btn.querySelector('i');
      if (icon) {
        if (theme === this.THEME_DARK) {
          icon.classList.remove('fa-sun');
          icon.classList.add('fa-moon');
          btn.title = 'Modo Claro';
        } else {
          icon.classList.remove('fa-moon');
          icon.classList.add('fa-sun');
          btn.title = 'Modo Escuro';
        }
      }
    }
  }

  getCurrentTheme() {
    return document.documentElement.getAttribute('data-theme') || this.THEME_LIGHT;
  }
}

// Inicializa o gerenciador IMEDIATAMENTE para evitar piscar tela (FOUC)
window.themeManager = new ThemeManager();

// Atualiza o botão apenas quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
  window.themeManager.updateToggleButton(window.themeManager.getCurrentTheme());
});

// Expõe função global para o botão HTML
window.toggleTheme = function() {
  if (window.themeManager) {
    window.themeManager.toggleTheme();
  }
};
