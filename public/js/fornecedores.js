import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomConfirm, showCustomAlert } from './ui.js';
import { db } from './auth.js';
import { collection, getDocs, query, orderBy, doc, updateDoc, where } from "./demo.js";

async function initializeFornecedoresPage() {
    // Verifica se o usuário está logado
    const user = await checkAuth();
    if (!user) return;

    // inicializa a interface padrao compartilhada menu topbar logout
    await setupSharedUI(user);

    // logica especifica da pagina de fornecedores
    const tableBody = document.getElementById('fornecedores-table-body');
    const searchInput = document.getElementById('search-input');
    const btnFilterToggle = document.getElementById('btn-filter-toggle');
    const advancedFilters = document.getElementById('advanced-filters');
    const filterStatus = document.getElementById('filter-status');
    let fornecedoresCache = []; // cache para armazenar os fornecedores e evitar buscas repetidas

    // funcao para renderizar os fornecedores na tabela
    function renderFornecedores(fornecedores) {
        if (!tableBody) return;
        tableBody.innerHTML = ''; // limpa a tabela

        if (fornecedores.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Nenhum fornecedor encontrado.</td></tr>';
            return;
        }

        fornecedores.forEach((fornecedor) => {
            let statusClass = 'in-stock';
            let statusText = 'Ativo';

            if (fornecedor.ativo !== true) {
                statusClass = 'out-of-stock';
                statusText = 'Inativo';
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${fornecedor.nome || '-'}</td>
                <td>${fornecedor.cnpj || '-'}</td>
                <td>${fornecedor.telefone || '-'}</td>
                <td>${fornecedor.email || '-'}</td>
                <td><span class="status ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn-icon" data-id="${fornecedor.id}" title="Editar"><i class="fas fa-edit"></i></button>
                    <button class="btn-icon text-danger" data-id="${fornecedor.id}" title="Excluir"><i class="fas fa-trash"></i></button>
                </td>
            `;
            tableBody.appendChild(tr);
        });
    }

    async function loadFornecedores() {
        if (!tableBody) return;
        tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Carregando fornecedores...</td></tr>';

        try {
            const q = query(
                collection(db, "fornecedores")
            );
            const querySnapshot = await getDocs(q);

            // mapeia os resultados para o cache incluindo o id do documento, filtrando apenas ativos e ordenando por nome
            fornecedoresCache = querySnapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .filter(fornecedor => fornecedor.ativo === true)
                .sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
            
            renderFornecedores(fornecedoresCache); // renderiza todos os fornecedores na primeira carga

        } catch (error) {
            console.error("Erro ao buscar fornecedores:", error);
            tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #ff6b6b;">Erro ao carregar os fornecedores.</td></tr>';
        }
    }

    // funcao unificada que aplica todos os filtros ativos
    function applyFilters() {
        const searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : '';
        const status = filterStatus ? filterStatus.value : '';

        // atualiza o botao para limpar se houver algum filtro ativo
        const isFiltered = searchTerm !== '' || status !== '';
        if (btnFilterToggle) {
            if (isFiltered) {
                btnFilterToggle.innerHTML = '<i class="fas fa-times"></i> Limpar';
            } else {
                btnFilterToggle.innerHTML = '<i class="fas fa-filter"></i> Filtrar';
            }
        }

        const filteredFornecedores = fornecedoresCache.filter(fornecedor => {
            const nome = fornecedor.nome || '';
            const cnpj = fornecedor.cnpj || '';
            const email = fornecedor.email || '';
            const matchSearch = nome.toLowerCase().includes(searchTerm) || 
                              cnpj.toLowerCase().includes(searchTerm) ||
                              email.toLowerCase().includes(searchTerm);
            
            let matchStatus = true;
            if (status === "ativo") matchStatus = fornecedor.ativo === true;
            else if (status === "inativo") matchStatus = fornecedor.ativo !== true;

            return matchSearch && matchStatus;
        });

        renderFornecedores(filteredFornecedores);
    }

    // escuta as mudancas em todos os campos de filtro
    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (filterStatus) filterStatus.addEventListener('change', applyFilters);

    // alterna a exibicao do painel de filtros avancados
    if (btnFilterToggle && advancedFilters) {
        btnFilterToggle.addEventListener('click', () => {
            // verifica se estamos no modo limpar ou filtrar
            const isFiltered = (searchInput && searchInput.value.trim() !== '') || 
                               (filterStatus && filterStatus.value !== '');

            if (isFiltered) {
                // se tem filtro o botao age como limpar
                if (searchInput) searchInput.value = '';
                if (filterStatus) filterStatus.value = '';
                applyFilters(); // roda a funcao para recarregar a tabela inteira e voltar o botao ao normal
            } else {
                // se nao tem filtro o botao age como abrir fechar menu
                advancedFilters.style.display = advancedFilters.style.display === 'none' ? 'flex' : 'none';
            }
        });
    }

    // logica para os botoes de acao na tabela editar excluir
    if (tableBody) {
        tableBody.addEventListener('click', (e) => {
            const targetButton = e.target.closest('button.btn-icon');
            if (!targetButton) return;

            const fornecedorId = targetButton.dataset.id;
            if (!fornecedorId) return;

            // acao de excluir
            if (targetButton.classList.contains('text-danger')) {
                showCustomConfirm(
                    'Excluir Fornecedor',
                    'Tem certeza que deseja excluir este fornecedor? Esta ação não pode ser desfeita.'
                ).then(async (isConfirmed) => {
                    if (isConfirmed) {
                        try {
                            // em vez de deletar atualiza o status para inativo soft delete
                            await updateDoc(doc(db, "fornecedores", fornecedorId), {
                                ativo: false,
                                excluidoEm: new Date(),
                                excluidoPor: user.uid
                            });
                            // o alerta de sucesso foi removido para uma experiencia mais fluida
                            loadFornecedores(); // recarrega a lista de fornecedores
                        } catch (error) {
                            console.error("Erro ao excluir fornecedor:", error);
                            await showCustomAlert('Erro', 'Ocorreu um erro ao excluir o fornecedor. Tente novamente.');
                        }
                    }
                }).catch(error => {
                    console.error("Erro ao confirmar exclusão:", error);
                });
            } else {
                // acao de editar redireciona passando o id
                window.location.href = `/fornecedores-cadastro?id=${fornecedorId}`;
            }
        });
    }

    await loadFornecedores();
}

document.addEventListener('DOMContentLoaded', initializeFornecedoresPage);
