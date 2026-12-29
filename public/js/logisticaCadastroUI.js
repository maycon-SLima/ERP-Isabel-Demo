import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomConfirm, showCustomAlert } from './ui.js';
import { createLogisticaPedido, addCotacaoToPedido, getLogisticaPedidoById, updateLogisticaPedido } from './logistica.js';

async function initializeLogisticaCadastro() {
    const user = await checkAuth();
    if (!user) return;

    await setupSharedUI(user);

    const form = document.getElementById('form-logistica');

    // Máscara de CPF/CNPJ
    const docInput = document.getElementById('pedido-doc');
    if (docInput) {
        docInput.setAttribute('maxlength', '18');
        docInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, ''); // Remove tudo o que não é dígito

            if (value.length <= 11) {
                // Máscara CPF: 000.000.000-00
                value = value.replace(/(\d{3})(\d)/, '$1.$2');
                value = value.replace(/(\d{3})(\d)/, '$1.$2');
                value = value.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
            } else {
                // Máscara CNPJ: DEMO
                value = value.substring(0, 14); // Limita a 14 números
                value = value.replace(/^(\d{2})(\d)/, '$1.$2');
                value = value.replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3');
                value = value.replace(/\.(\d{3})(\d)/, '.$1/$2');
                value = value.replace(/(\d{4})(\d{1,2})$/, '$1-$2');
            }
            e.target.value = value;
        });
    }

    // Máscara de Peso (kg) - Ex: 10,50
    const pesoInput = document.getElementById('pedido-peso');
    if (pesoInput) {
        pesoInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (value === '') {
                e.target.value = '';
                return;
            }
            value = (parseInt(value) / 100).toFixed(2) + '';
            value = value.replace('.', ',');
            e.target.value = value;
        });
    }

    // Máscara de Medidas - Inteligente com suporte a espaços
    const medidasInput = document.getElementById('pedido-medidas');
    if (medidasInput) {
        medidasInput.setAttribute('maxlength', '14'); // ex: 1000x1000x1000
        medidasInput.addEventListener('input', (e) => {
            // Permite números, 'x' e espaços
            let value = e.target.value.replace(/[^0-9xX\s]/g, '').toLowerCase();
            // Substitui espaços por 'x' automaticamente
            value = value.replace(/\s+/g, 'x');
            // Remove 'x' duplicados
            value = value.replace(/x+/g, 'x');
            // Impede iniciar com 'x'
            value = value.replace(/^x/, '');
            
            // Limita a no máximo 3 dimensões (dois 'x')
            let parts = value.split('x');
            if (parts.length > 3) {
                value = parts.slice(0, 3).join('x');
            }
            
            e.target.value = value;
        });
    }

    // Máscara de Custo do Frete (Dinheiro) - Ex: 1.500,00
    const custoInput = document.getElementById('cotacao-custo');
    if (custoInput) {
        custoInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (value === '') {
                e.target.value = '';
                return;
            }
            value = (parseInt(value) / 100).toFixed(2) + '';
            value = value.replace('.', ',');
            value = value.replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1.');
            e.target.value = value;
        });
    }

    // Edit Mode Check
    const urlParams = new URLSearchParams(window.location.search);
    const editId = urlParams.get('id');
    const submitBtn = form ? form.querySelector('button[type="submit"]') : null;

    if (editId) {
        const pageTitle = document.querySelector('.form-page-header h2');
        if (pageTitle) pageTitle.textContent = 'Editar Pedido de Logística';
        if (submitBtn) submitBtn.textContent = 'Salvar Alterações';

        const pedido = await getLogisticaPedidoById(editId);
        if (pedido) {
            document.getElementById('pedido-nf').value = pedido.nf || '';
            document.getElementById('pedido-doc').value = pedido.cpf_cnpj || '';
            document.getElementById('pedido-cliente').value = pedido.cliente || '';
            document.getElementById('pedido-endereco').value = pedido.endereco || '';
            
            if (pedido.peso) {
                let pesoStr = pedido.peso.toFixed(2).replace('.', ',');
                document.getElementById('pedido-peso').value = pesoStr;
            }
            
            document.getElementById('pedido-medidas').value = pedido.medidas || '';
            document.getElementById('pedido-volumes').value = pedido.volumes || '';
            
            document.getElementById('cotacao-meio').value = pedido.meio_despache || '';
            if (pedido.custo_frete !== undefined) {
                let custoStr = pedido.custo_frete.toFixed(2).replace('.', ',');
                custoStr = custoStr.replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1.');
                document.getElementById('cotacao-custo').value = custoStr;
            }
        } else {
            showCustomAlert('Erro', 'Pedido não encontrado.');
        }
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const isEdit = !!editId;
            const confirm = await showCustomConfirm(isEdit ? 'Salvar Alterações' : 'Cadastrar Pedido', isEdit ? 'Confirma as alterações deste pedido?' : 'Confirma o cadastro e cotação deste pedido?');
            if (!confirm) return;

            submitBtn.disabled = true;
            submitBtn.textContent = 'Salvando...';

            // Parse peso
            let pesoStr = document.getElementById('pedido-peso').value.replace(/\./g, '').replace(',', '.');
            let pesoParsed = parseFloat(pesoStr) || 0;

            // Parse custo frete
            let custoStr = document.getElementById('cotacao-custo').value.replace(/\./g, '').replace(',', '.');
            let custoParsed = parseFloat(custoStr) || 0;

            const pedidoData = {
                nf: document.getElementById('pedido-nf').value.trim(),
                cpf_cnpj: document.getElementById('pedido-doc').value.trim(),
                cliente: document.getElementById('pedido-cliente').value.trim(),
                endereco: document.getElementById('pedido-endereco').value.trim(),
                peso: pesoParsed,
                medidas: document.getElementById('pedido-medidas').value.trim(),
                volumes: parseInt(document.getElementById('pedido-volumes').value, 10),
                meio_despache: document.getElementById('cotacao-meio').value,
                custo_frete: custoParsed
            };

            if (isEdit) {
                const result = await updateLogisticaPedido(editId, pedidoData);
                if (result.success) {
                    window.location.href = '/logistica';
                } else {
                    await showCustomAlert('Erro', 'Falha ao atualizar pedido: ' + result.error);
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Salvar Alterações';
                }
            } else {
                const cotacaoData = {
                    meio_despache: document.getElementById('cotacao-meio').value,
                    custo_frete: custoParsed
                };

                const resultPedido = await createLogisticaPedido(pedidoData);

                if (resultPedido.success) {
                    const resultCotacao = await addCotacaoToPedido(resultPedido.id, cotacaoData);
                    
                    if (resultCotacao.success) {
                        window.location.href = '/logistica';
                    } else {
                        await showCustomAlert('Erro', 'Pedido salvo, mas falha ao adicionar cotação: ' + resultCotacao.error);
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Salvar e Cotar';
                    }
                } else {
                    await showCustomAlert('Erro', resultPedido.message || resultPedido.error);
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Salvar e Cotar';
                }
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', initializeLogisticaCadastro);