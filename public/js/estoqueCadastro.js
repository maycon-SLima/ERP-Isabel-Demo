import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomConfirm, showCustomAlert } from './ui.js';
import { db } from './auth.js';
import { collection, addDoc, doc, getDoc, updateDoc, query, where, getDocs, orderBy } from "./catalogo.js";

async function initializeCadastroPage() {

    const user = await checkAuth();
    if (!user) return;

    await setupSharedUI(user);

    const formNovoProduto = document.getElementById('form-novo-produto');
    const formGroupQtd = document.getElementById('produto-qtd-group');
    const inputQtd = document.getElementById('produto-qtd');
    const inputSku = document.getElementById('produto-sku');
    const selectFornecedor = document.getElementById('produto-fornecedor');

    async function loadFornecedores() {
        try {
            const q = query(
                collection(db, "fornecedores")
            );
            const querySnapshot = await getDocs(q);

            selectFornecedor.innerHTML = '';
            selectFornecedor.appendChild(new Option('Selecione um fornecedor...', '', true, true));

            const fornecedores = querySnapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .filter(fornecedor => fornecedor.ativo === true)
                .sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));

            fornecedores.forEach(fornecedor => {
                const option = new Option(fornecedor.nome, fornecedor.id);
                selectFornecedor.appendChild(option);
            });

            selectFornecedor.disabled = false;
        } catch (error) {
            console.error("Erro ao carregar fornecedores:", error);
            selectFornecedor.innerHTML = '<option value="">Erro ao carregar fornecedores</option>';
        }
    }

    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    const isEditing = !!productId;

    if (isEditing) {

        if (inputSku) inputSku.readOnly = true;

        document.title = 'Estoque - Editar Produto';
        const headerTitle = document.querySelector('.form-page-header h2');
        const headerDesc = document.querySelector('.form-page-header p');
        const submitBtn = document.querySelector('button[form="form-novo-produto"]');

        if (headerTitle) headerTitle.textContent = 'Editar Produto';
        if (headerDesc) headerDesc.textContent = 'Altere os dados do produto abaixo.';
        if (submitBtn) submitBtn.textContent = 'Atualizar Produto';

        if (formGroupQtd) formGroupQtd.style.display = 'flex';
        if (inputQtd) inputQtd.required = true;

        try {
            const docSnap = await getDoc(doc(db, "products", productId));
            if (docSnap.exists()) {
                const produto = docSnap.data();
                document.getElementById('produto-nome').value = produto.nome || '';
                document.getElementById('produto-sku').value = produto.sku || '';
                document.getElementById('produto-categoria').value = produto.categoria || '';
                document.getElementById('produto-qtd').value = produto.quantidade || 0;
                document.getElementById('produto-preco').value = produto.preco || 0;

                await loadFornecedores();
                if (produto.fornecedorId) {
                    selectFornecedor.value = produto.fornecedorId;
                }
            } else {
                await showCustomAlert('Erro', 'Produto não encontrado.');
                window.location.href = '/estoque';
            }
        } catch (error) {
            console.error("Erro ao buscar produto:", error);
            await showCustomAlert('Erro', 'Falha ao carregar os dados do produto.');
        }
    } else {

        if (formGroupQtd) formGroupQtd.style.display = 'none';
        if (inputQtd) inputQtd.required = false;

        await loadFornecedores();
    }

    if (formNovoProduto) {
        formNovoProduto.inert = false;
        document.querySelector('button[form="form-novo-produto"]').disabled = false;
        formNovoProduto.addEventListener('submit', async (e) => {
            e.preventDefault(); // impede o recarregamento da pagina

            const isConfirmed = await showCustomConfirm(
                isEditing ? 'Atualizar Produto' : 'Salvar Produto',
                isEditing ? 'Você confirma as alterações neste produto?' : 'Você confirma o cadastro deste novo item no estoque?'
            );

            if (isConfirmed) {
                const saveButton = document.querySelector('button[form="form-novo-produto"]');
                saveButton.disabled = true;
                saveButton.textContent = isEditing ? 'Atualizando...' : 'Salvando...';

                try {

                    let skuNormalizado = document.getElementById('produto-sku').value.trim().toUpperCase();
                    if (skuNormalizado && !skuNormalizado.startsWith('#')) {
                        skuNormalizado = '#' + skuNormalizado;
                    }

                    const produto = {
                        nome: document.getElementById('produto-nome').value.trim(),
                        sku: skuNormalizado,
                        categoria: document.getElementById('produto-categoria').value,
                        preco: parseFloat(document.getElementById('produto-preco').value),
                        fornecedorId: document.getElementById('produto-fornecedor').value,
                    };

                    if (isEditing) {

                        produto.quantidade = parseInt(document.getElementById('produto-qtd').value, 10);

                        const q = query(collection(db, "products"), where("sku", "==", produto.sku));
                        const querySnapshot = await getDocs(q);
                        let isDuplicate = false;
                        querySnapshot.forEach((d) => {
                            if (d.id !== productId) isDuplicate = true;
                        });

                        if (isDuplicate) {
                            await showCustomAlert('Atenção', 'Este código SKU já está sendo utilizado por outro produto.');
                            saveButton.disabled = false;
                            saveButton.textContent = 'Atualizar Produto';
                            return; // interrompe o processo
                        }

                        await updateDoc(doc(db, "products", productId), produto);
                    } else {

                        produto.quantidade = 0;

                        const q = query(collection(db, "products"), where("sku", "==", produto.sku));
                        const querySnapshot = await getDocs(q);

                        if (!querySnapshot.empty) {

                            await showCustomAlert('Atenção', 'Este código SKU já está cadastrado em outro produto. Para adicionar mais unidades, edite o produto ou utilize um módulo de entrada.');
                            saveButton.disabled = false;
                            saveButton.textContent = 'Salvar Produto';
                            return; // interrompe o processo e nao salva nem redireciona
                        } else {

                            produto.ativo = true; // define o produto como ativo por padrao
                            produto.criadoEm = new Date();
                            produto.criadoPor = user.uid;
                            await addDoc(collection(db, "products"), produto);
                        }
                    }

                    window.location.href = '/estoque';

                } catch (error) {
                    console.error("Erro ao salvar o produto: ", error);
                    await showCustomAlert('Erro', isEditing ? 'Ocorreu um erro ao atualizar o produto. Tente novamente.' : 'Ocorreu um erro ao salvar o produto. Tente novamente.');
                    saveButton.disabled = false;
                    saveButton.textContent = isEditing ? 'Atualizar Produto' : 'Salvar Produto';
                }
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', initializeCadastroPage);
