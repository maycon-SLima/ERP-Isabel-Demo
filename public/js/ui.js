import { getUserData, logout } from './auth.js';

export async function setupSharedUI(user) {
    // exibe o conteudo apenas apos confirmar autenticacao protecao visual
    const appContainer = document.getElementById('app-container');
    if (appContainer) appContainer.style.display = 'flex';

    // busca os dados no firestore e define referencias
    const userData = await getUserData(user.uid);
    let displayName = user.email.split('@')[0];
    let storeName = "nomeLoja";

    if (userData) {
        if (userData.nomeReal) displayName = userData.nomeReal;
        if (userData.nomeLoja) storeName = userData.nomeLoja;
        if (userData.cargo) sessionStorage.setItem('userRole', userData.cargo);
    }

    // atualiza dom nomes e e mail
    const userNameEl = document.getElementById('userName');
    if (userNameEl) userNameEl.textContent = displayName;

    const userEmailEl = document.getElementById('userEmail');
    if (userEmailEl) userEmailEl.textContent = user.email;

    const storeNameElement = document.querySelector('.sidebar-store-name');
    if (storeNameElement) storeNameElement.textContent = storeName;

    const userGreetingEl = document.getElementById('userGreeting');
    if (userGreetingEl) userGreetingEl.textContent = displayName.split(' ')[0];

    // atualiza breadcrumb
    const breadcrumbEl = document.getElementById('breadcrumb');
    if (breadcrumbEl) {
        breadcrumbEl.textContent = document.title;
    }

    // logica das iniciais ou foto do avatar
    const nameParts = displayName.trim().split(/\s+/);
    let initials = nameParts[0][0].toUpperCase();
    if (nameParts.length > 1) {
        initials += nameParts[nameParts.length - 1][0].toUpperCase();
    } else if (nameParts[0].length > 1) {
        initials += nameParts[0][1].toUpperCase();
    }
    
    // Tenta pegar do localStorage primeiro
    const localSavedPic = localStorage.getItem(`profile_pic_${user.uid}`);
    
    document.querySelectorAll('.user-avatar').forEach(avatar => {
        if (localSavedPic && localSavedPic.startsWith('data:image')) {
            avatar.style.setProperty('background-image', `url("${localSavedPic}")`, 'important');
            avatar.style.setProperty('background-size', 'cover', 'important');
            avatar.style.setProperty('background-position', 'center', 'important');
            avatar.style.setProperty('background-color', 'transparent', 'important');
            avatar.textContent = "";
        } else if (user.photoURL) {
            avatar.style.setProperty('background-image', `url("${user.photoURL}")`, 'important');
            avatar.style.setProperty('background-size', 'cover', 'important');
            avatar.style.setProperty('background-position', 'center', 'important');
            avatar.style.setProperty('background-color', 'transparent', 'important');
            avatar.textContent = "";
        } else {
            avatar.textContent = initials;
            avatar.style.setProperty('background-image', 'none', 'important');
            avatar.style.setProperty('background-color', 'var(--accent)', 'important');
        }
    });

    // configuracao da sidebar e submenus
    const sidebar = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebarToggle');
    
    // recupera o estado da sidebar do localstorage
    if (sidebar) {
        // desativa a animacao temporariamente para nao piscar
        sidebar.style.transition = 'none';
        
        const savedState = localStorage.getItem('sidebarState');
        if (savedState === 'open') {
            sidebar.classList.remove('sidebar-collapsed');
        } else if (savedState === 'collapsed') {
            sidebar.classList.add('sidebar-collapsed');
        }
        
        // forca o navegador a registrar a mudanca sem animar e devolve a animacao
        void sidebar.offsetHeight;
        sidebar.style.transition = '';
    }

    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('sidebar-collapsed');
            
            // salva o estado atual no localstorage
            if (sidebar.classList.contains('sidebar-collapsed')) {
                localStorage.setItem('sidebarState', 'collapsed');
            } else {
                localStorage.setItem('sidebarState', 'open');
            }
        });
    }

    document.querySelectorAll('.has-submenu > a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            link.parentElement.classList.toggle('open');
        });
    });

    // 6. Lógica do Dropdown do Usuário
    const userInfoToggle = document.getElementById('userInfoToggle');
    const userDropdown = document.getElementById('userDropdown');
    if (userInfoToggle && userDropdown) {
        userInfoToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            userDropdown.classList.toggle('show');
            userInfoToggle.classList.toggle('active');
        });
        document.addEventListener('click', (e) => {
            if (!userInfoToggle.contains(e.target)) {
                userDropdown.classList.remove('show');
                userInfoToggle.classList.remove('active');
            }
        });
    }

    // logica de logout global
    document.querySelectorAll('#logoutBtn, #dropdownLogoutBtn, .logout-link').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            logout().then(() => {
                window.location.replace('/login/');
            }).catch(error => {
                console.error('Erro ao fazer logout:', error);
            });
        });
    });
}

// funcoes de modal reutilizaveis
export function showCustomConfirm(title, message) {
    // assumes que o html do modal esta presente na pagina
    const modalOverlay = document.getElementById('custom-modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');
    const modalConfirmBtn = document.getElementById('modal-confirm-btn');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');

    if (!modalOverlay || !modalTitle || !modalMessage || !modalConfirmBtn || !modalCancelBtn) {
        console.error("Elementos do modal de confirmação não encontrados no DOM.");
        return Promise.resolve(false); // falha silenciosamente
    }

    return new Promise((resolve) => {
        modalTitle.textContent = title;
        modalMessage.textContent = message;

        modalConfirmBtn.style.display = 'inline-block';
        modalCancelBtn.style.display = 'inline-block';
        modalConfirmBtn.textContent = 'Confirmar';

        modalOverlay.classList.add('show');

        const confirmHandler = () => {
            cleanup();
            resolve(true);
        };

        const cancelHandler = () => {
            cleanup();
            resolve(false);
        };

        const cleanup = () => {
            modalOverlay.classList.remove('show');
            modalConfirmBtn.removeEventListener('click', confirmHandler);
            modalCancelBtn.removeEventListener('click', cancelHandler);
        };

        modalConfirmBtn.addEventListener('click', confirmHandler);
        modalCancelBtn.addEventListener('click', cancelHandler);
    });
}

export function showCustomAlert(title, message) {
    // assumes que o html do modal esta presente na pagina
    const modalOverlay = document.getElementById('custom-modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');
    const modalConfirmBtn = document.getElementById('modal-confirm-btn');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');

    if (!modalOverlay || !modalTitle || !modalMessage || !modalConfirmBtn || !modalCancelBtn) {
        console.error("Elementos do modal de alerta não encontrados no DOM.");
        return Promise.resolve(); // retorna uma promessa resolvida para nao quebrar a cadeia de await
    }

    return new Promise((resolve) => {
        modalTitle.textContent = title;
        modalMessage.textContent = message;

        modalConfirmBtn.style.display = 'inline-block';
        modalCancelBtn.style.display = 'none';
        modalConfirmBtn.textContent = 'OK';

        modalOverlay.classList.add('show');

        const okHandler = () => {
            modalOverlay.classList.remove('show');
            modalConfirmBtn.removeEventListener('click', okHandler);
            resolve(); // resolve a promessa quando o usuario clica em ok
        };

        modalConfirmBtn.addEventListener('click', okHandler);
    });
}