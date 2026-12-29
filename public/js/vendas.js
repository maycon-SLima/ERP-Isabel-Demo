import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomConfirm, showCustomAlert } from './ui.js';
import { db } from './auth.js';
import { collection, query, orderBy, getDocs, doc, updateDoc, getDoc, writeBatch, where, addDoc } from "./demo.js";

async function initializeVendasPage() {
    console.log("Inicializando módulo de Vendas...");
    const user = await checkAuth();
    if (!user) return;
    await setupSharedUI(user);

    const tbody = document.getElementById('vendas-table-body');
    const searchInput = document.getElementById('search-input');
    
    const modalDetalhes = document.getElementById('modal-detalhes');
    const detalhesBody = document.getElementById('detalhes-body');
    const btnFecharDetalhes = document.getElementById('btn-fechar-detalhes');
    
    if (btnFecharDetalhes) {
        btnFecharDetalhes.addEventListener('click', () => {
            modalDetalhes.classList.remove('show');
        });
    }

    let allVendas = [];

    function updateKPIs(vendas) {
        const concluidas = vendas.filter(v => v.status === 'CONCLUIDO');
        const faturamento = concluidas.reduce((sum, v) => sum + (v.valorTotal || 0), 0);
        const ticketMedio = concluidas.length ? faturamento / concluidas.length : 0;

        const elFaturamento = document.getElementById('kpi-faturamento');
        const elVendas = document.getElementById('kpi-vendas');
        const elTicket = document.getElementById('kpi-ticket');

        if (elFaturamento) elFaturamento.textContent = `R$ ${faturamento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
        if (elVendas) elVendas.textContent = concluidas.length;
        if (elTicket) elTicket.textContent = `R$ ${ticketMedio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
    }

    async function loadVendas() {
        try {
            const q = query(collection(db, "vendas"), orderBy("data", "desc"));
            const querySnapshot = await getDocs(q);
            
            allVendas = [];
            querySnapshot.forEach((docSnap) => {
                allVendas.push({ id: docSnap.id, ...docSnap.data() });
            });

            renderTable(allVendas);
            updateKPIs(allVendas);
        } catch (error) {
            console.error("Erro ao carregar vendas:", error);
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:red;">Erro ao carregar os dados.</td></tr>';
        }
    }

    function renderTable(vendas) {
        tbody.innerHTML = '';
        if (vendas.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Nenhuma venda encontrada.</td></tr>';
            return;
        }

        vendas.forEach(venda => {
            const tr = document.createElement('tr');
            
            let statusClass = '';
            if (venda.status === 'CONCLUIDO') statusClass = 'status-badge status-ativo';
            else if (venda.status === 'CANCELADO') statusClass = 'status-badge status-inativo';
            else statusClass = 'status-badge';

            const dataFormatada = venda.data ? new Date(venda.data.seconds * 1000).toLocaleDateString('pt-BR') : '-';
            const itensResumo = venda.itens ? venda.itens.map(i => `${i.qtd}x ${i.nome}`).join(', ') : '';
            const valorTotalFormatado = typeof venda.valorTotal === 'number' ? `R$ ${venda.valorTotal.toFixed(2)}` : 'R$ 0,00';

            tr.innerHTML = `
                <td>${dataFormatada}</td>
                <td>${venda.clienteNome || 'Consumidor Final'}</td>
                <td style="max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${itensResumo}">${itensResumo}</td>
                <td>${valorTotalFormatado}</td>
                <td><span class="${statusClass}">${venda.status}</span></td>
                <td>
                    <div style="display:flex; gap:5px; align-items:center;">
                        <button class="btn-icon text-secondary btn-detalhes" data-id="${venda.id}" title="Ver Detalhes"><i class="fas fa-eye"></i></button>
                        ${venda.status === 'CONCLUIDO' ? `<button class="btn-icon text-danger btn-cancelar" data-id="${venda.id}" title="Cancelar Venda"><i class="fas fa-ban"></i></button>` : ''}
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Adicionar eventos de ações
        document.querySelectorAll('.btn-cancelar').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                cancelarVenda(id, user).catch(error => {
                    console.error('Erro ao cancelar venda:', error);
                });
            });
        });

        document.querySelectorAll('.btn-detalhes').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                const venda = allVendas.find(v => v.id === id);
                if (venda) {
                    const dataFormatada = venda.data ? new Date(venda.data.seconds * 1000).toLocaleString('pt-BR') : '-';
                    let documentoFormatado = venda.clienteDoc || '-';
                    // Formata o documento para exibição se for um CPF de 11 dígitos numéricos
                    if (documentoFormatado && /^\d{11}$/.test(documentoFormatado)) {
                        documentoFormatado = documentoFormatado.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
                    }
                    const itensHTML = venda.itens ? venda.itens.map(i => `<li>${i.qtd}x ${i.nome} - R$ ${i.preco.toFixed(2)}</li>`).join('') : '';
                    detalhesBody.innerHTML = `
                        <p><strong>Data:</strong> ${dataFormatada}</p>
                        <p><strong>Cliente:</strong> ${venda.clienteNome || 'Consumidor Final'}</p>
                        <p><strong>Documento:</strong> ${documentoFormatado}</p>
                        <p><strong>Status:</strong> <span class="${venda.status === 'CONCLUIDO' ? 'status in-stock' : 'status out-of-stock'}">${venda.status}</span></p>
                        <hr style="border:1px solid #333; margin:10px 0;">
                        <p><strong>Itens:</strong></p>
                        <ul>${itensHTML}</ul>
                        <hr style="border:1px solid #333; margin:10px 0;">
                        <p><strong>Desconto:</strong> R$ ${(venda.desconto || 0).toFixed(2)}</p>
                        <p><strong>Valor Total:</strong> R$ ${(venda.valorTotal || 0).toFixed(2)}</p>
                        <p><strong>Forma de Pagamento:</strong> ${venda.formaPagamento || '-'}</p>
                    `;
                    modalDetalhes.classList.add('show');
                }
            });
        });
    }

    async function cancelarVenda(id, user) {
        const isConfirmed = await showCustomConfirm(
            'Cancelar Venda',
            'Tem certeza que deseja cancelar esta venda? O estoque será devolvido e a transação financeira correspondente será estornada (se encontrada).'
        );

        if (!isConfirmed) return;

        try {
            const vendaDoc = await getDoc(doc(db, "vendas", id));
            if (!vendaDoc.exists()) throw new Error("Venda não encontrada");
            
            const vendaData = vendaDoc.data();
            const batch = writeBatch(db);

            // 1. Atualizar status da venda
            batch.update(doc(db, "vendas", id), { status: 'CANCELADO', canceladaEm: new Date() });

            // 2. Devolver produtos ao estoque
            if (vendaData.itens && vendaData.itens.length > 0) {
                for (const item of vendaData.itens) {
                    const prodRef = doc(db, "products", item.produtoId);
                    const prodSnap = await getDoc(prodRef);
                    if (prodSnap.exists()) {
                        const currentQtd = prodSnap.data().quantidade || 0;
                        const novaQtd = currentQtd + item.qtd;
                        batch.update(prodRef, { quantidade: novaQtd });
                        
                        const historyRef = doc(collection(db, "estoque_historico"));
                        batch.set(historyRef, {
                            produtoId: item.produtoId,
                            tipo: 'ENTRADA',
                            quantidade: item.qtd,
                            quantidadeAnterior: currentQtd,
                            quantidadeNova: novaQtd,
                            motivo: 'Cancelamento de Venda',
                            referenciaId: id,
                            data: new Date(),
                            usuarioId: user ? user.uid : 'desconhecido'
                        });
                    }
                }
            }

            // 3. Tentar achar e cancelar a transação no financeiro
            // Como usamos "Venda - Cliente: Nome (ID: <vendaId>)" na descrição, podemos buscar assim:
            const transacoesRef = collection(db, "transacoes");
            const q = query(transacoesRef, where("categoria", "==", "Vendas"));
            const tSnapshot = await getDocs(q);
            
            tSnapshot.forEach(tDoc => {
                const tData = tDoc.data();
                if (tData.descricao && tData.descricao.includes(id)) {
                    batch.update(doc(db, "transacoes", tDoc.id), { status: 'cancelado' });
                }
            });

            await batch.commit();
            await showCustomAlert('Sucesso', 'Venda cancelada com sucesso. Estoque e financeiro foram atualizados.');
            loadVendas(); // recarrega a tabela

        } catch (error) {
            console.error("Erro ao cancelar venda:", error);
            await showCustomAlert('Erro', 'Ocorreu um erro ao cancelar a venda.');
        }
    }

    // Filtro simples
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const filtradas = allVendas.filter(v => 
                (v.clienteNome && v.clienteNome.toLowerCase().includes(term)) ||
                (v.clienteDoc && v.clienteDoc.includes(term))
            );
            renderTable(filtradas);
        });
    }

    // --- NOVA FUNCIONALIDADE: SIMULADOR DE CHECKOUT (PDV) ---
    const btnSimularVenda = document.getElementById('btn-simular-venda');
    const modalCheckout = document.getElementById('modal-checkout');
    const fecharCheckout = document.getElementById('btn-fechar-checkout');
    const selectPagamento = document.getElementById('checkout-pagamento');
    const divDinheiro = document.getElementById('checkout-dinheiro');
    const divPix = document.getElementById('checkout-pix');
    const divCartao = document.getElementById('checkout-cartao');
    const inputRecebido = document.getElementById('checkout-recebido');
    const spanTroco = document.getElementById('checkout-troco');
    const btnConfirmarCheckout = document.getElementById('btn-confirmar-checkout');
    const inputClienteDoc = document.getElementById('checkout-cliente-doc');

    // Aplica máscara de CPF ao campo de documento
    if (inputClienteDoc) {
        inputClienteDoc.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length > 11) {
                value = value.substring(0, 11);
            }
    
            let maskedValue = value;
            if (value.length > 9) {
                maskedValue = value.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
            } else if (value.length > 6) {
                maskedValue = value.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
            } else if (value.length > 3) {
                maskedValue = value.replace(/(\d{3})(\d{1,3})/, '$1.$2');
            }
            e.target.value = maskedValue;
        });
    }

    // Valor fixo apenas para simulação. Num PDV real, viria do Carrinho de Compras.
    let valorVendaSimulada = 250.75; 

    if (btnSimularVenda) {
        btnSimularVenda.addEventListener('click', () => {
            if (!modalCheckout) {
                console.error("ERRO: O elemento com id 'modal-checkout' não foi encontrado no seu HTML.");
                showCustomAlert('Erro de Tela', 'Falta colar o código HTML do Modal de Checkout.');
                return;
            }
            document.getElementById('checkout-valor-total').textContent = `R$ ${valorVendaSimulada.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
            selectPagamento.value = '';
            divDinheiro.style.display = 'none';
            divPix.style.display = 'none';
            divCartao.style.display = 'none';
            inputRecebido.value = '';
            spanTroco.textContent = 'R$ 0,00';
            modalCheckout.classList.add('show');
        });
    }

    if (fecharCheckout) fecharCheckout.addEventListener('click', () => modalCheckout.classList.remove('show'));

    if (selectPagamento) {
        selectPagamento.addEventListener('change', (e) => {
            const forma = e.target.value;
            divDinheiro.style.display = forma === 'Dinheiro' ? 'block' : 'none';
            divPix.style.display = forma === 'PIX' ? 'block' : 'none';
            divCartao.style.display = forma === 'Cartao' ? 'block' : 'none';

            if (forma === 'PIX') {
                // Usa uma API pública para gerar um QR Code de verdade como simulação visual
                const qrImage = document.getElementById('checkout-qr-code');
                qrImage.src = `/assets/demo.svg`;
            } else if (forma === 'Cartao') {
                document.getElementById('checkout-status-cartao').textContent = 'Aguardando inserção/aproximação do cartão...';
            }
        });
    }

    if (inputRecebido) {
        inputRecebido.addEventListener('input', (e) => {
            const recebido = parseFloat(e.target.value) || 0;
            const troco = recebido - valorVendaSimulada;
            
            if (troco >= 0) {
                spanTroco.textContent = `R$ ${troco.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
                spanTroco.style.color = '#27ae60'; // Verde
            } else {
                spanTroco.textContent = 'Valor insuficiente';
                spanTroco.style.color = '#e74c3c'; // Vermelho
            }
        });
    }

    if (btnConfirmarCheckout) {
        btnConfirmarCheckout.addEventListener('click', async () => {
            const forma = selectPagamento.value;
            if (!forma) {
                showCustomAlert('Aviso', 'Selecione uma forma de pagamento.');
                return;
            }

            if (forma === 'Dinheiro') {
                const recebido = parseFloat(inputRecebido.value) || 0;
                if (recebido < valorVendaSimulada) {
                    showCustomAlert('Erro', 'O valor recebido é menor que o total da venda.');
                    return;
                }
            } else if (forma === 'Cartao') {
                document.getElementById('checkout-status-cartao').textContent = 'Processando com a operadora...';
                await new Promise(r => setTimeout(r, 1500)); // Simula delay de rede
                document.getElementById('checkout-status-cartao').textContent = 'Pagamento Aprovado! ✅';
                await new Promise(r => setTimeout(r, 800));
            }

            try {
                btnConfirmarCheckout.disabled = true;
                btnConfirmarCheckout.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Registrando Venda...';

                const clienteNome = document.getElementById('checkout-cliente-nome')?.value.trim() || 'Cliente Balcão (Simulação)';
                const clienteDoc = document.getElementById('checkout-cliente-doc')?.value.replace(/\D/g, '') || '';

                // Cria a venda no banco para mostrar que a simulação funcionou de verdade
                await addDoc(collection(db, "vendas"), {
                    data: new Date(),
                    clienteNome: clienteNome,
                    clienteDoc: clienteDoc,
                    itens: [{ nome: 'Cesta de Produtos (Simulação PDV)', qtd: 1, preco: valorVendaSimulada, produtoId: 'simulado' }],
                    valorTotal: valorVendaSimulada,
                    desconto: 0,
                    formaPagamento: forma,
                    status: 'CONCLUIDO'
                });

                modalCheckout.classList.remove('show');
                showCustomAlert('Sucesso', 'Venda finalizada com sucesso!');
                loadVendas(); // Recarrega a tabela e os novos KPIs
            } catch (err) {
                console.error("Erro ao simular venda:", err);
                showCustomAlert('Erro', 'Falha ao registrar a venda.');
            } finally {
                btnConfirmarCheckout.disabled = false;
                btnConfirmarCheckout.textContent = 'Confirmar Pagamento';
            }
        });
    }

    await loadVendas();
}

document.addEventListener('DOMContentLoaded', initializeVendasPage);