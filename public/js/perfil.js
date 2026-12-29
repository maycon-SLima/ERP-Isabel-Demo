import { auth } from "./auth.js";
import { onAuthStateChanged, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from "./demo.js";
import { checkAuth } from './protected.js';
import { setupSharedUI } from './ui.js';

document.addEventListener("DOMContentLoaded", async () => {
    const user = await checkAuth();
    if (!user) return;
    
    await setupSharedUI(user);

    const profilePreview = document.getElementById("profile-preview");
    const profilePicInput = document.getElementById("profile-pic-input");
    const formProfilePic = document.getElementById("form-profile-pic");
    
    const formPassword = document.getElementById("form-password");
    const oldPasswordInput = document.getElementById("old-password");
    const newPasswordInput = document.getElementById("new-password");
    const confirmNewPasswordInput = document.getElementById("confirm-new-password");

    const modalOverlay = document.getElementById("custom-modal-overlay");
    const modalTitle = document.getElementById("modal-title");
    const modalMessage = document.getElementById("modal-message");
    const modalConfirmBtn = document.getElementById("modal-confirm-btn");
    const modalCancelBtn = document.getElementById("modal-cancel-btn");
    
    // Esconder o botão cancelar, pois só usaremos para OK/Erro
    if (modalCancelBtn) {
        modalCancelBtn.style.display = 'none';
    }

    function showModal(title, message, isError = false) {
        modalTitle.textContent = title;
        modalMessage.textContent = message;
        modalOverlay.style.display = 'flex';
        modalConfirmBtn.onclick = () => {
            modalOverlay.style.display = 'none';
        };
    }

    let currentUser = null;
    let base64Image = null; // Guardará a imagem convertida para Base64

    onAuthStateChanged(auth, (user) => {
        if (user) {
            currentUser = user;
            
            // Tenta pegar a imagem salva no localStorage usando o ID do usuario
            const localSavedPic = localStorage.getItem(`profile_pic_${user.uid}`);
            
            // Configurar imagem inicial
            if (localSavedPic) {
                profilePreview.src = localSavedPic;
            } else if (user.photoURL) {
                profilePreview.src = user.photoURL;
            } else {
                profilePreview.src = `/assets/demo.svg`;
            }
        } else {
            window.location.href = "/login";
        }
    });

    // Preview da imagem e conversão para Base64
    profilePicInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) {
            // Verificar tamanho (limitar a ~500kb para não estourar o localStorage)
            if (file.size > 500 * 1024) {
                 showModal("Aviso", "A imagem é muito grande. Por favor, escolha uma imagem com menos de 500KB.");
                 profilePicInput.value = "";
                 return;
            }
            const reader = new FileReader();
            reader.onload = (e) => {
                base64Image = e.target.result;
                profilePreview.src = base64Image;
            };
            reader.readAsDataURL(file);
        }
    });

    // Submeter nova foto
    formProfilePic.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        if (!base64Image) {
            showModal("Aviso", "Por favor, selecione uma nova imagem (menor que 500KB).");
            return;
        }

        if (!currentUser) return;

        try {
            const submitBtn = formProfilePic.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = "Salvando...";
            submitBtn.disabled = true;

            // Salva a base64 string diretamente no Local Storage do navegador
            try {
                localStorage.setItem(`profile_pic_${currentUser.uid}`, base64Image);
            } catch (storageError) {
                 console.error("Local storage error:", storageError);
                 showModal("Erro", "Sua imagem excedeu a quota do navegador. Tente uma imagem mais leve.");
                 submitBtn.textContent = originalText;
                 submitBtn.disabled = false;
                 return;
            }

            // Atualiza o avatar no topo, se o elemento existir
            const topbarAvatar = document.querySelector(".user-avatar");
            if (topbarAvatar) {
                topbarAvatar.style.setProperty('background-image', `url("${base64Image}")`, 'important');
                topbarAvatar.style.setProperty('background-size', 'cover', 'important');
                topbarAvatar.style.setProperty('background-position', 'center', 'important');
                topbarAvatar.style.setProperty('background-color', 'transparent', 'important');
                topbarAvatar.textContent = "";
            }

            showModal("Sucesso", "Foto de perfil salva no seu navegador com sucesso!");
            
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
            
        } catch (error) {
            console.error("Erro ao atualizar foto:", error);
            showModal("Erro", "Ocorreu um erro ao salvar a imagem.");
            
            const submitBtn = formProfilePic.querySelector('button[type="submit"]');
            submitBtn.textContent = "Salvar Foto";
            submitBtn.disabled = false;
        }
    });

    // Submeter nova senha
    formPassword.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        if (!currentUser) return;

        const oldPassword = oldPasswordInput.value;
        const newPassword = newPasswordInput.value;
        const confirmNewPassword = confirmNewPasswordInput.value;

        if (newPassword !== confirmNewPassword) {
            showModal("Aviso", "A nova senha e a confirmação não coincidem.");
            return;
        }

        if (newPassword.length < 6) {
            showModal("Aviso", "A nova senha deve ter pelo menos 6 caracteres.");
            return;
        }

        try {
            const submitBtn = formPassword.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = "Atualizando...";
            submitBtn.disabled = true;

            // Reautenticar
            const credential = EmailAuthProvider.credential(currentUser.email, oldPassword);
            await reauthenticateWithCredential(currentUser, credential);

            // Atualizar senha
            await updatePassword(currentUser, newPassword);

            showModal("Sucesso", "Sua senha foi atualizada com sucesso.");
            formPassword.reset();
            
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        } catch (error) {
            console.error("Erro ao atualizar senha:", error);
            let errorMessage = "Erro ao atualizar senha. Verifique se a senha antiga está correta.";
            
            if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
                errorMessage = "A senha antiga fornecida está incorreta.";
            } else if (error.code === 'auth/too-many-requests') {
                errorMessage = "Muitas tentativas falhas. Tente novamente mais tarde.";
            }

            showModal("Erro", errorMessage, true);
            
            const submitBtn = formPassword.querySelector('button[type="submit"]');
            submitBtn.textContent = "Atualizar Senha";
            submitBtn.disabled = false;
        }
    });
});
