import { getUserData, logout } from './auth.js';

export async function setupSharedUI(user) {
    if (document.body.dataset.ready) return;
    document.body.dataset.ready = "true";

    const appContainer = document.getElementById('app-container');
    if (appContainer) appContainer.style.display = 'flex';

    const userData = await getUserData(user.uid);
    let displayName = user.email.split('@')[0];
    let storeName = "nomeLoja";

    if (userData) {
        if (userData.nomeReal) displayName = userData.nomeReal;
        if (userData.nomeLoja) storeName = userData.nomeLoja;
        if (userData.cargo) sessionStorage.setItem('userRole', userData.cargo);
    }

    const userNameEl = document.getElementById('userName');
    if (userNameEl) userNameEl.textContent = displayName;

    const userEmailEl = document.getElementById('userEmail');
    if (userEmailEl) userEmailEl.textContent = user.email;

    const storeNameElement = document.querySelector('.sidebar-store-name');
    if (storeNameElement) storeNameElement.textContent = storeName;

    const userGreetingEl = document.getElementById('userGreeting');
    if (userGreetingEl) userGreetingEl.textContent = displayName.split(' ')[0];

    const breadcrumbEl = document.getElementById('breadcrumb');
    if (breadcrumbEl) {
        breadcrumbEl.textContent = document.title;
    }

    const nameParts = displayName.trim().split(/\s+/);
    let initials = nameParts[0][0].toUpperCase();
    if (nameParts.length > 1) {
        initials += nameParts[nameParts.length - 1][0].toUpperCase();
    } else if (nameParts[0].length > 1) {
        initials += nameParts[0][1].toUpperCase();
    }

    const localSavedPic = localStorage.getItem(`profile_pic_${user.uid}`);

    document.querySelectorAll('.user-avatar').forEach(avatar => {
        if (localSavedPic && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(localSavedPic)) {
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

}

export function showCustomConfirm(title, message) {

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
        modalConfirmBtn.focus();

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
        modalConfirmBtn.focus();

        const okHandler = () => {
            modalOverlay.classList.remove('show');
            modalConfirmBtn.removeEventListener('click', okHandler);
            resolve(); // resolve a promessa quando o usuario clica em ok
        };

        modalConfirmBtn.addEventListener('click', okHandler);
    });
}
