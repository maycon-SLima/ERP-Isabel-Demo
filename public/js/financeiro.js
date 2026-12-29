import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomAlert } from './ui.js';

async function initializeFinanceiroPage() {
    // verifica se o usuario esta logado
    const user = await checkAuth();
    if (!user) return;

    // inicializa a interface padrao compartilhada
    await setupSharedUI(user);

    // logica para abas (Tabs)
    const tabs = document.querySelectorAll('.tab-btn');
    const contents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Remove active de todas as abas e conteudos
            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));

            // Adiciona active na aba clicada e conteudo correspondente
            tab.classList.add('active');
            const target = tab.getAttribute('data-target');
            document.getElementById(target).classList.add('active');
        });
    });

    // logica temporaria para os botoes de acao
    document.querySelectorAll('.btn-acao').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const acao = e.currentTarget.getAttribute('data-acao');
            const moduleName = e.currentTarget.closest('.action-card').querySelector('h3').innerText;
            const tabName = e.currentTarget.closest('.tab-content').querySelector('.section-title').innerText;
            showCustomAlert('Fluxo: ' + acao, `Módulo: ${tabName} > ${moduleName}\nEsta funcionalidade será conectada ao banco de dados em breve.`);
        });
    });
}

document.addEventListener('DOMContentLoaded', initializeFinanceiroPage);