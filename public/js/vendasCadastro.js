import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomConfirm, showCustomAlert } from './ui.js';
import { db } from './auth.js';
import { collection, doc, query, where, getDocs, writeBatch } from "./demo.js";

async function initializeVendasCadastro() {
    const user = await checkAuth();
    if (!user) return;
    await setupSharedUI(user);

    const formVenda = document.getElementById('form-nova-venda');
    const selectProduto = document.getElementById('venda-produto-select');
    const inputQtd = document.getElementById('venda-produto-qtd');
    const btnAddItem = document.getElementById('btn-add-item');
    const tbodyCarrinho = document.getElementById('carrinho-tbody');
    const spanTotal = document.getElementById('venda-valor-total');
    const btnFinalizar = document.getElementById('btn-finalizar-venda');
    const selectFormaPagamento = document.getElementById('venda-forma-pagamento');
    const inputClienteNome = document.getElementById('venda-cliente-nome');
    const inputClienteDoc = document.getElementById('venda-cliente-doc');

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

    let produtosDisponiveis = []; // Cache dos produtos
    let carrinho = []; // Array de itens da venda

    // Carregar produtos que tenham estoque > 0
    async function loadProdutos() {
        try {
            const q = query(collection(db, "products"), where("quantidade", ">", 0));
            const querySnapshot = await getDocs(q);
            
            selectProduto.innerHTML = '<option value="" disabled selected>Selecione um produto...</option>';
            produtosDisponiveis = [];
            
            querySnapshot.forEach((docSnap) => {
                const p = docSnap.data();
                if(p.ativo !== false) {
                    produtosDisponiveis.push({ id: docSnap.id, ...p });
                }
            });

            produtosDisponiveis.sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
            
            produtosDisponiveis.forEach(p => {
                const option = new Option(`${p.nome} - R$ ${parseFloat(p.preco || 0).toFixed(2)} (Estoque: ${p.quantidade})`, p.id);
                selectProduto.appendChild(option);
            });

        } catch (error) {
            console.error("Erro ao carregar produtos:", error);
            selectProduto.innerHTML = '<option value="" disabled>Erro ao carregar produtos</option>';
        }
    }

    function atualizarCarrinho() {
        if (carrinho.length === 0) {
            tbodyCarrinho.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #666;">Nenhum item adicionado.</td></tr>';
            btnFinalizar.disabled = true;
            spanTotal.textContent = 'R$ 0,00';
            return;
        }

        tbodyCarrinho.innerHTML = '';
        let valorTotal = 0;

        carrinho.forEach((item, index) => {
            const subtotal = item.qtd * item.preco;
            valorTotal += subtotal;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.nome}</td>
                <td>${item.qtd}</td>
                <td>R$ ${item.preco.toFixed(2)}</td>
                <td>R$ ${subtotal.toFixed(2)}</td>
                <td>
                    <button type="button" class="btn-remove-item" data-index="${index}" style="background: none; border: none; color: #d32f2f; cursor: pointer;">
                        <i class="fas fa-trash"></i> Remover
                    </button>
                </td>
            `;
            tbodyCarrinho.appendChild(tr);
        });

        // Eventos de remover
        document.querySelectorAll('.btn-remove-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.currentTarget.getAttribute('data-index'));
                carrinho.splice(idx, 1);
                atualizarCarrinho();
            });
        });

        spanTotal.textContent = `R$ ${valorTotal.toFixed(2)}`;
        btnFinalizar.disabled = false;
    }

    btnAddItem.addEventListener('click', () => {
        const produtoId = selectProduto.value;
        const qtd = parseInt(inputQtd.value, 10);

        if (!produtoId) {
            showCustomAlert('Atenção', 'Selecione um produto.');
            return;
        }

        if (isNaN(qtd) || qtd <= 0) {
            showCustomAlert('Atenção', 'Informe uma quantidade válida.');
            return;
        }

        const produtoData = produtosDisponiveis.find(p => p.id === produtoId);
        
        // Verifica estoque na memória
        const qtdNoCarrinho = carrinho.filter(i => i.produtoId === produtoId).reduce((sum, i) => sum + i.qtd, 0);
        if (qtd + qtdNoCarrinho > produtoData.quantidade) {
            showCustomAlert('Estoque Insuficiente', `O produto possui apenas ${produtoData.quantidade} unidades em estoque. Você já adicionou ${qtdNoCarrinho} no carrinho.`);
            return;
        }

        // Verifica se já está no carrinho para agrupar
        const itemExistenteIndex = carrinho.findIndex(i => i.produtoId === produtoId);
        if (itemExistenteIndex >= 0) {
            carrinho[itemExistenteIndex].qtd += qtd;
        } else {
            carrinho.push({
                produtoId: produtoId,
                nome: produtoData.nome,
                preco: parseFloat(produtoData.preco || 0),
                qtd: qtd
            });
        }

        atualizarCarrinho();
        selectProduto.value = '';
        inputQtd.value = '1';
    });

    formVenda.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (carrinho.length === 0) {
            await showCustomAlert('Atenção', 'Adicione pelo menos um produto à venda.');
            return;
        }

        const isConfirmed = await showCustomConfirm(
            'Finalizar Venda',
            'Confirma o fechamento desta venda? O estoque será atualizado e um registro financeiro será gerado.'
        );

        if (isConfirmed) {
            btnFinalizar.disabled = true;
            btnFinalizar.textContent = 'Processando...';

            try {
                const batch = writeBatch(db);
                
                // 1. Calcular o total e preparar dados da Venda
                const totalVenda = carrinho.reduce((acc, item) => acc + (item.preco * item.qtd), 0);
                const vendaRef = doc(collection(db, "vendas")); // Gera um novo ID
                
                const vendaData = {
                    clienteNome: inputClienteNome.value.trim(),
                    clienteDoc: inputClienteDoc.value.replace(/\D/g, '').trim() || null,
                    itens: carrinho,
                    valorTotal: totalVenda,
                    formaPagamento: selectFormaPagamento.value,
                    status: 'CONCLUIDO',
                    data: new Date(),
                    vendedorId: user.uid
                };
                batch.set(vendaRef, vendaData);

                // 2. Descontar Estoque e gerar fila na logística (se aplicável)
                carrinho.forEach(item => {
                    const produtoRef = doc(db, "products", item.produtoId);
                    const prod = produtosDisponiveis.find(p => p.id === item.produtoId);
                    const novaQtd = prod.quantidade - item.qtd;
                    
                    batch.update(produtoRef, { quantidade: novaQtd });
                });

                // 3. Lançamento Financeiro
                const transacaoRef = doc(collection(db, "transacoes"));
                const transacaoData = {
                    tipo: 'Receita',
                    descricao: `Venda - Cliente: ${vendaData.clienteNome} (ID: ${vendaRef.id})`,
                    valor: totalVenda,
                    data: new Date(),
                    categoria: 'Vendas',
                    status: 'recebido',
                    formaPagamento: vendaData.formaPagamento,
                    criadoPor: user.uid
                };
                batch.set(transacaoRef, transacaoData);

                // Efetiva todas as operações de uma vez
                await batch.commit();

                // Redireciona
                window.location.href = '/vendas';

            } catch (error) {
                console.error("Erro ao finalizar venda: ", error);
                await showCustomAlert('Erro', 'Falha ao processar a venda. Verifique a conexão e tente novamente.');
                btnFinalizar.disabled = false;
                btnFinalizar.textContent = 'Finalizar Venda';
            }
        }
    });

    // Iniciar
    await loadProdutos();
}

document.addEventListener('DOMContentLoaded', initializeVendasCadastro);
