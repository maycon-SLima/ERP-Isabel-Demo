import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomConfirm, showCustomAlert } from './ui.js';
import { db } from './auth.js';
import { collection, addDoc, doc, getDoc, updateDoc, query, where, getDocs, orderBy } from "./demo.js";

async function initializeCadastroFornecedorPage() {
    // verifica se o usuario esta logado
    const user = await checkAuth();
    if (!user) return;

    // inicializa a interface padrao compartilhada menu topbar logout
    await setupSharedUI(user);

    // logica especifica da pagina de cadastro
    const formNovoFornecedor = document.getElementById('form-novo-fornecedor');
    const inputCnpj = document.getElementById('fornecedor-cnpj');

    // verifica se e modo de edicao se tem id na url
    const urlParams = new URLSearchParams(window.location.search);
    const fornecedorId = urlParams.get('id');
    const isEditing = !!fornecedorId;

    if (isEditing) {
        // em modo de edicao o cnpj nao pode ser alterado para manter a integridade dos dados
        if (inputCnpj) inputCnpj.readOnly = true;

        // atualiza textos da interface para editar
        document.title = 'Fornecedores - Editar Fornecedor';
        const headerTitle = document.querySelector('.form-page-header h2');
        const headerDesc = document.querySelector('.form-page-header p');
        const submitBtn = document.querySelector('button[form="form-novo-fornecedor"]');
        
        if (headerTitle) headerTitle.textContent = 'Editar Fornecedor';
        if (headerDesc) headerDesc.textContent = 'Altere os dados do fornecedor abaixo.';
        if (submitBtn) submitBtn.textContent = 'Atualizar Fornecedor';

        // busca os dados do fornecedor no firestore
        try {
            const docSnap = await getDoc(doc(db, "fornecedores", fornecedorId));
            if (docSnap.exists()) {
                const fornecedor = docSnap.data();
                document.getElementById('fornecedor-nome').value = fornecedor.nome || '';
                document.getElementById('fornecedor-cnpj').value = fornecedor.cnpj || '';
                document.getElementById('fornecedor-telefone').value = fornecedor.telefone || '';
                document.getElementById('fornecedor-email').value = fornecedor.email || '';
                document.getElementById('fornecedor-endereco').value = fornecedor.endereco || '';
            } else {
                await showCustomAlert('Erro', 'Fornecedor não encontrado.');
                window.location.href = '/fornecedores';
            }
        } catch (error) {
            console.error("Erro ao buscar fornecedor:", error);
            await showCustomAlert('Erro', 'Falha ao carregar os dados do fornecedor.');
        }
    }

    if (formNovoFornecedor) {
        formNovoFornecedor.addEventListener('submit', async (e) => {
            e.preventDefault(); // impede o recarregamento da pagina

            const isConfirmed = await showCustomConfirm(
                isEditing ? 'Atualizar Fornecedor' : 'Salvar Fornecedor',
                isEditing ? 'Você confirma as alterações neste fornecedor?' : 'Você confirma o cadastro deste novo fornecedor?'
            );

            if (isConfirmed) {
                const saveButton = document.querySelector('button[form="form-novo-fornecedor"]');
                saveButton.disabled = true;
                saveButton.textContent = isEditing ? 'Atualizando...' : 'Salvando...';

                try {
                    // normaliza o cnpj
                    let cnpjNormalizado = document.getElementById('fornecedor-cnpj').value.trim();
                    
                    const fornecedor = {
                        nome: document.getElementById('fornecedor-nome').value,
                        cnpj: cnpjNormalizado,
                        telefone: document.getElementById('fornecedor-telefone').value,
                        email: document.getElementById('fornecedor-email').value,
                        endereco: document.getElementById('fornecedor-endereco').value,
                        ativo: true,
                    };

                    if (isEditing) {
                        // verifica se o cnpj ja existe em outro fornecedor evita duplicidade na edicao
                        const q = query(collection(db, "fornecedores"), where("cnpj", "==", fornecedor.cnpj));
                        const querySnapshot = await getDocs(q);
                        let isDuplicate = false;
                        querySnapshot.forEach((d) => {
                            if (d.id !== fornecedorId) isDuplicate = true;
                        });

                        if (isDuplicate) {
                            await showCustomAlert('Erro', 'Este CNPJ já está cadastrado no sistema para outro fornecedor.');
                            saveButton.disabled = false;
                            saveButton.textContent = 'Atualizar Fornecedor';
                            return;
                        }

                        // atualiza no firestore
                        await updateDoc(doc(db, "fornecedores", fornecedorId), {
                            ...fornecedor,
                            atualizadoEm: new Date(),
                            atualizadoPor: user.uid
                        });

                        window.location.href = '/fornecedores';
                    } else {
                        // verifica se ja existe um fornecedor com este cnpj
                        const q = query(collection(db, "fornecedores"), where("cnpj", "==", fornecedor.cnpj));
                        const querySnapshot = await getDocs(q);
                        
                        if (!querySnapshot.empty) {
                            await showCustomAlert('Erro', 'Este CNPJ já está cadastrado no sistema.');
                            saveButton.disabled = false;
                            saveButton.textContent = 'Salvar Fornecedor';
                            return;
                        }

                        // cria novo documento
                        await addDoc(collection(db, "fornecedores"), {
                            ...fornecedor,
                            ativo: true,
                            criadoEm: new Date(),
                            criadoPor: user.uid
                        });

                        window.location.href = '/fornecedores';
                    }
                } catch (error) {
                    console.error("Erro ao salvar fornecedor:", error);
                    await showCustomAlert('Erro', 'Ocorreu um erro ao salvar o fornecedor. Tente novamente.');
                    saveButton.disabled = false;
                    saveButton.textContent = isEditing ? 'Atualizar Fornecedor' : 'Salvar Fornecedor';
                }
            }
        });
    }
}

function setupMasks() {
    const cnpjInput = document.getElementById('fornecedor-cnpj');
    if (cnpjInput) {
        cnpjInput.addEventListener('input', (e) => {
            let v = e.target.value.replace(/\D/g, "");
            v = v.replace(/^(\d{2})(\d)/, "$1.$2");
            v = v.replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3");
            v = v.replace(/\.(\d{3})(\d)/, ".$1/$2");
            v = v.replace(/(\d{4})(\d)/, "$1-$2");
            e.target.value = v.substring(0, 18);
        });
    }

    const telefoneInput = document.getElementById('fornecedor-telefone');
    if (telefoneInput) {
        telefoneInput.addEventListener('input', (e) => {
            let v = e.target.value.replace(/\D/g, "");
            v = v.replace(/^(\d{2})(\d)/g, "($1) $2");
            v = v.replace(/(\d)(\d{4})$/, "$1-$2");
            e.target.value = v.substring(0, 15);
        });
    }
}

document.addEventListener('DOMContentLoaded', initializeCadastroFornecedorPage);
