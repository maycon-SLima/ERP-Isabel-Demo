import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomConfirm, showCustomAlert } from './ui.js';
import { db } from './auth.js';
import { collection, getDocs, query, orderBy, doc, updateDoc, where, getDoc } from "./catalogo.js";

async function initializeEstoquePage() {

    const user = await checkAuth();
    if (!user) return;

    await setupSharedUI(user);

    const tableBody = document.getElementById('estoque-table-body');
    const searchInput = document.getElementById('search-input');
    const btnFilterToggle = document.getElementById('btn-filter-toggle');
    const advancedFilters = document.getElementById('advanced-filters');
    const filterCategory = document.getElementById('filter-category');
    const filterStatus = document.getElementById('filter-status');

    const modalHistorico = document.getElementById('modal-historico');
    const historicoTableBody = document.getElementById('historico-table-body');
    const btnFecharHistorico = document.getElementById('btn-fechar-historico');
    const historicoTitle = document.getElementById('historico-title');

    if (btnFecharHistorico) {
        btnFecharHistorico.addEventListener('click', () => {
            modalHistorico.classList.remove('show');
        });
    }

    let productsCache = []; // cache para armazenar os produtos e evitar buscas repetidas
    let fornecedoresCache = {}; // cache de fornecedores para exibição

    async function getFornecedorNome(fornecedorId) {
        if (!fornecedorId) return '-';

        if (fornecedoresCache[fornecedorId]) {
            return fornecedoresCache[fornecedorId];
        }

        try {
            const docSnap = await getDoc(doc(db, "fornecedores", fornecedorId));
            if (docSnap.exists()) {
                const nome = docSnap.data().nome || '-';
                fornecedoresCache[fornecedorId] = nome;
                return nome;
            }
        } catch (error) {
            console.error("Erro ao buscar fornecedor:", error);
        }

        return '-';
    }

    async function renderProducts(products) {
        if (!tableBody) return;
        tableBody.innerHTML = ''; // limpa a tabela

        if (products.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center;">Nenhum produto encontrado.</td></tr>';
            return;
        }

        for (const produto of products) {
            let statusClass = 'in-stock';
            let statusText = 'Em Estoque';

            if (produto.quantidade <= 0) {
                statusClass = 'out-of-stock';
                statusText = 'Sem Estoque';
            } else if (produto.quantidade <= 10) {
                statusClass = 'low-stock';
                statusText = 'Baixo Estoque';
            }

            const precoFormatado = (produto.preco || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            const fornecedorNome = await getFornecedorNome(produto.fornecedorId);

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${produto.sku || '-'}</td>
                <td></td>
                <td>${produto.categoria || '-'}</td>
                <td>${fornecedorNome}</td>
                <td>${produto.quantidade || 0}</td>
                <td>${precoFormatado}</td>
                <td><span class="status ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn-icon" data-id="${produto.id}" title="Editar"><i class="fas fa-edit"></i></button>
                    <button class="btn-icon text-info btn-historico" data-id="${produto.id}"  title="Histórico"><i class="fas fa-history"></i></button>
                    <button class="btn-icon text-danger btn-excluir" data-id="${produto.id}" title="Excluir"><i class="fas fa-trash"></i></button>
                </td>
            `;
            tr.cells[1].textContent = produto.nome
            tr.querySelector('.btn-historico').dataset.nome = produto.nome
            for (const btn of tr.querySelectorAll('button')) btn.setAttribute('aria-label',btn.title+' '+produto.nome)
            tableBody.appendChild(tr);
        }
    }

    async function openHistoricoModal(productId, produtoNome) {
        historicoTitle.textContent = `Histórico: ${produtoNome}`;
        historicoTableBody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Carregando histórico...</td></tr>';
        modalHistorico.classList.add('show');

        try {
            const q = query(
                collection(db, "estoque_historico"),
                where("produtoId", "==", productId),
                orderBy("data", "desc")
            );
            const querySnapshot = await getDocs(q);

            historicoTableBody.innerHTML = '';

            if (querySnapshot.empty) {
                historicoTableBody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Nenhuma movimentação registrada.</td></tr>';
                return;
            }

            querySnapshot.forEach(docSnap => {
                const hist = docSnap.data();
                const dataFormatada = hist.data ? new Date(hist.data.seconds * 1000).toLocaleString('pt-BR') : '-';
                let tipoClass = hist.tipo === 'ENTRADA' ? 'status-badge status-ativo' : 'status-badge status-inativo';

                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${dataFormatada}</td>
                    <td><span class="${tipoClass}">${hist.tipo}</span></td>
                    <td>${hist.quantidade}</td>
                    <td>${hist.motivo || '-'}</td>
                    <td>${hist.quantidadeAnterior !== undefined ? hist.quantidadeAnterior : '-'}</td>
                    <td>${hist.quantidadeNova !== undefined ? hist.quantidadeNova : '-'}</td>
                `;
                historicoTableBody.appendChild(tr);
            });
        } catch (error) {
            console.error("Erro ao buscar histórico:", error);
            historicoTableBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: red;">Erro ao carregar o histórico.</td></tr>';
        }
    }

    async function loadProdutos() {
        if (!tableBody) return;
        tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center;">Carregando produtos...</td></tr>';

        try {
            const q = query(
                collection(db, "products")
            );
            const querySnapshot = await getDocs(q);

            productsCache = querySnapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .filter(produto => produto.ativo === true)
                .sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));

            await applyFilters();

        } catch (error) {
            console.error("Erro ao buscar produtos:", error);
            tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: #ff6b6b;">Erro ao carregar os produtos.</td></tr>';
        }
    }

    async function applyFilters() {
        const searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : '';
        const category = filterCategory ? filterCategory.value : '';
        const status = filterStatus ? filterStatus.value : '';

        const isFiltered = searchTerm !== '' || category !== '' || status !== '';
        if (btnFilterToggle) {
            if (isFiltered) {
                btnFilterToggle.innerHTML = '<i class="fas fa-times"></i> Limpar';
            } else {
                btnFilterToggle.innerHTML = '<i class="fas fa-filter"></i> Filtrar';
            }
        }

        const filteredProducts = productsCache.filter(produto => {
            const nome = produto.nome || '';
            const sku = produto.sku || '';
            const matchSearch = nome.toLowerCase().includes(searchTerm) || sku.toLowerCase().includes(searchTerm);

            const matchCategory = category === "" || produto.categoria === category;

            let matchStatus = true;
            if (status === "in-stock") matchStatus = produto.quantidade > 10;
            else if (status === "low-stock") matchStatus = produto.quantidade > 0 && produto.quantidade <= 10;
            else if (status === "out-of-stock") matchStatus = produto.quantidade <= 0;

            return matchSearch && matchCategory && matchStatus;
        });

        await renderProducts(filteredProducts);
    }

    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (filterCategory) filterCategory.addEventListener('change', applyFilters);
    if (filterStatus) filterStatus.addEventListener('change', applyFilters);

    if (btnFilterToggle && advancedFilters) {
        btnFilterToggle.addEventListener('click', () => {

            const isFiltered = (searchInput && searchInput.value.trim() !== '') ||
                               (filterCategory && filterCategory.value !== '') ||
                               (filterStatus && filterStatus.value !== '');

            if (isFiltered) {

                if (searchInput) searchInput.value = '';
                if (filterCategory) filterCategory.value = '';
                if (filterStatus) filterStatus.value = '';
                applyFilters(); // roda a funcao para recarregar a tabela inteira e voltar o botao ao normal
            } else {

                advancedFilters.style.display = advancedFilters.style.display === 'none' ? 'flex' : 'none';
            }
        });
    }

    if (tableBody) {
        tableBody.addEventListener('click', (e) => {
            const targetButton = e.target.closest('button.btn-icon');
            if (!targetButton) return;

            const productId = targetButton.dataset.id;
            if (!productId) return;

            if (targetButton.classList.contains('btn-historico')) {
                const produtoNome = targetButton.dataset.nome;
                openHistoricoModal(productId, produtoNome).catch(error => {
                    console.error("Erro ao abrir histórico:", error);
                });
                return;
            }

            if (targetButton.classList.contains('text-danger')) {
                showCustomConfirm(
                    'Excluir Produto',
                    'Tem certeza que deseja excluir este produto? Esta ação não pode ser desfeita.'
                ).then(async (isConfirmed) => {
                    if (isConfirmed) {
                        try {

                            await updateDoc(doc(db, "products", productId), {
                                ativo: false,
                                excluidoEm: new Date(),
                                excluidoPor: user.uid
                            });

                            loadProdutos(); // recarrega a lista de produtos
                        } catch (error) {
                            console.error("Erro ao excluir produto:", error);
                            await showCustomAlert('Erro', 'Ocorreu um erro ao excluir o produto. Tente novamente.');
                        }
                    }
                }).catch(error => {
                    console.error("Erro ao confirmar exclusão:", error);
                });
            } else {

                window.location.href = `/estoque-cadastro?id=${productId}`;
            }
        });
    }

    await loadProdutos();
    searchInput.disabled = false;
}

document.addEventListener('DOMContentLoaded', initializeEstoquePage);
