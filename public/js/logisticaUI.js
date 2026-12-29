import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomConfirm, showCustomAlert } from './ui.js';
import { getLogisticaPedidos, sinalizarDespache, marcarComoEntregue, cancelarLogisticaPedido, getLogisticaPedidoById, LOGISTICA_STATUS } from './logistica.js';

async function initializeLogistica() {
    const user = await checkAuth();
    if (!user) return;

    await setupSharedUI(user);

    const tableBody = document.getElementById('logistica-table-body');
    const searchNf = document.getElementById('search-nf');
    const filterStatus = document.getElementById('filter-status');
    const btnClear = document.getElementById('btn-filter-clear');

    const modalDespacho = document.getElementById('modal-despacho');
    const btnCancelDespacho = document.getElementById('btn-cancel-despacho');
    const btnConfirmDespacho = document.getElementById('btn-confirm-despacho');
    const inputRastreio = document.getElementById('input-rastreio');
    const modalNfText = document.getElementById('modal-nf');
    let pedidoSelecionadoParaDespacho = null;

    const modalDetalhes = document.getElementById('modal-detalhes');
    const detalhesBody = document.getElementById('detalhes-body');
    const btnFecharDetalhes = document.getElementById('btn-fechar-detalhes');

    let pedidosCache = [];

    async function loadPedidos() {
        if (!tableBody) return;
        tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Carregando pedidos...</td></tr>';
        
        pedidosCache = await getLogisticaPedidos();
        applyFilters();
    }

    function renderTable(pedidos) {
        if (!tableBody) return;
        tableBody.innerHTML = '';

        if (pedidos.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Nenhum pedido encontrado.</td></tr>';
            return;
        }

        pedidos.forEach(pedido => {
            let statusClass = 'in-stock';
            if (pedido.status === LOGISTICA_STATUS.AGUARDANDO_COTACAO || pedido.status === LOGISTICA_STATUS.AGUARDANDO_PAGAMENTO) statusClass = 'low-stock';
            else if (pedido.status === LOGISTICA_STATUS.CANCELADO) statusClass = 'out-of-stock';
            else if (pedido.status === LOGISTICA_STATUS.ENTREGUE) statusClass = 'in-stock';
            else statusClass = 'in-stock';

            const tr = document.createElement('tr');
            
            let botoes = '';
            
            // Botões Gerais
            botoes += `<button class="btn-icon text-primary btn-editar" data-id="${pedido.id}" title="Editar Pedido"><i class="fas fa-edit"></i></button>`;
            botoes += `<button class="btn-icon text-secondary btn-detalhes" data-id="${pedido.id}" title="Ver Detalhes"><i class="fas fa-eye"></i></button>`;
            
            if (pedido.status !== LOGISTICA_STATUS.CANCELADO && pedido.status !== LOGISTICA_STATUS.ENTREGUE) {
                botoes += `<button class="btn-icon text-danger btn-cancelar" data-id="${pedido.id}" title="Cancelar Pedido"><i class="fas fa-ban"></i></button>`;
            }

            if (pedido.status === LOGISTICA_STATUS.DESPACHADO) {
                botoes += `<button class="btn-icon text-dark btn-etiqueta" data-id="${pedido.id}" title="Imprimir Etiqueta"><i class="fas fa-print"></i></button>`;
            }

            if (pedido.status === LOGISTICA_STATUS.AGUARDANDO_PAGAMENTO) {
                botoes += `<button class="btn-icon text-warning btn-pagar" data-id="${pedido.id}" title="Simular Pagamento (Financeiro)"><i class="fas fa-dollar-sign"></i></button>`;
            } else if (pedido.status === LOGISTICA_STATUS.COTADO) {
                botoes += `<button class="btn-icon text-success btn-despachar" data-id="${pedido.id}" data-nf="${pedido.nf}" title="Sinalizar Despache"><i class="fas fa-truck-loading"></i></button>`;
            } else if (pedido.status === LOGISTICA_STATUS.DESPACHADO) {
                botoes += `
                    <button class="btn-icon text-info btn-rastrear" data-rastreio="${pedido.codigo_rastreio}" title="Rastrear Pedido"><i class="fas fa-map-marker-alt"></i></button>
                    <button class="btn-icon text-success btn-entregar" data-id="${pedido.id}" title="Marcar como Entregue"><i class="fas fa-check-double"></i></button>
                `;
            } else if (pedido.status === LOGISTICA_STATUS.ENTREGUE) {
                botoes += `<span style="color:#58af9b; margin-left:10px;"><i class="fas fa-check"></i></span>`;
            }

            tr.innerHTML = `
                <td><strong>${pedido.nf}</strong></td>
                <td>${pedido.cliente}</td>
                <td><span class="status ${statusClass}">${pedido.status}</span></td>
                <td>${pedido.meio_despache || '-'}</td>
                <td>${pedido.codigo_rastreio || '-'}</td>
                <td><div style="display:flex; gap:5px; align-items:center;">${botoes}</div></td>
            `;
            tableBody.appendChild(tr);
        });
    }

    function applyFilters() {
        const nf = searchNf ? searchNf.value.trim().toLowerCase() : '';
        const status = filterStatus ? filterStatus.value : '';

        const filtered = pedidosCache.filter(p => {
            const matchNf = p.nf.toLowerCase().includes(nf);
            const matchStatus = status === '' || p.status === status;
            return matchNf && matchStatus;
        });

        renderTable(filtered);
    }

    if (searchNf) searchNf.addEventListener('input', applyFilters);
    if (filterStatus) filterStatus.addEventListener('change', applyFilters);
    if (btnClear) {
        btnClear.addEventListener('click', () => {
            if (searchNf) searchNf.value = '';
            if (filterStatus) filterStatus.value = '';
            applyFilters();
        });
    }

    if (tableBody) {
        tableBody.addEventListener('click', (e) => {
            const btnDespachar = e.target.closest('.btn-despachar');
            const btnEntregar = e.target.closest('.btn-entregar');
            const btnRastrear = e.target.closest('.btn-rastrear');
            const btnPagar = e.target.closest('.btn-pagar');
            const btnEditar = e.target.closest('.btn-editar');
            const btnDetalhes = e.target.closest('.btn-detalhes');
            const btnCancelar = e.target.closest('.btn-cancelar');
            const btnEtiqueta = e.target.closest('.btn-etiqueta');

            if (btnEditar) {
                const id = btnEditar.dataset.id;
                window.location.href = `/logistica-cadastro?id=${id}`;
            }

            if (btnDetalhes) {
                const id = btnDetalhes.dataset.id;
                getLogisticaPedidoById(id).then(pedido => {
                    if (pedido) {
                        detalhesBody.innerHTML = `
                            <p><strong>NF:</strong> ${pedido.nf || '-'}</p>
                            <p><strong>Cliente:</strong> ${pedido.cliente || '-'}</p>
                            <p><strong>CPF/CNPJ:</strong> ${pedido.cpf_cnpj || '-'}</p>
                            <p><strong>Endereço:</strong> ${pedido.endereco || '-'}</p>
                            <hr style="border:1px solid #333; margin:10px 0;">
                            <p><strong>Peso:</strong> ${pedido.peso ? pedido.peso + ' kg' : '-'}</p>
                            <p><strong>Medidas:</strong> ${pedido.medidas || '-'}</p>
                            <p><strong>Volumes:</strong> ${pedido.volumes || '-'}</p>
                            <p><strong>Meio de Despache:</strong> ${pedido.meio_despache || '-'}</p>
                            <p><strong>Custo Frete:</strong> R$ ${pedido.custo_frete ? parseFloat(pedido.custo_frete).toFixed(2).replace('.', ',') : '0,00'}</p>
                            <hr style="border:1px solid #333; margin:10px 0;">
                            <p><strong>Status:</strong> <span class="status in-stock">${pedido.status || '-'}</span></p>
                            <p><strong>Rastreio:</strong> ${pedido.codigo_rastreio || 'Não gerado'}</p>
                            <p><strong>Data de Criação:</strong> ${pedido.criado_em ? new Date(pedido.criado_em).toLocaleString() : '-'}</p>
                        `;
                        modalDetalhes.classList.add('show');
                    } else {
                        showCustomAlert('Erro', 'Pedido não encontrado.');
                    }
                }).catch(error => console.error('Erro ao obter detalhes:', error));
            }

            if (btnCancelar) {
                const id = btnCancelar.dataset.id;
                showCustomConfirm('Cancelar Pedido', 'Deseja realmente cancelar este pedido de logística?').then(async (confirm) => {
                    if (confirm) {
                        const result = await cancelarLogisticaPedido(id);
                        if (result.success) {
                            await loadPedidos();
                        } else {
                            showCustomAlert('Erro', result.error);
                        }
                    }
                }).catch(error => console.error('Erro ao cancelar:', error));
            }

            if (btnEtiqueta) {
                const id = btnEtiqueta.dataset.id;
                getLogisticaPedidoById(id).then(pedido => {
                    if (pedido) {
                        const printWindow = window.open('', '_blank');
                        printWindow.document.write(`
                            <html><head><title>Etiqueta de Envio</title>
                            <style>
                                body { font-family: Arial, sans-serif; padding: 20px; text-align: center; }
                                .etiqueta { border: 2px dashed #000; padding: 20px; width: 400px; margin: 0 auto; text-align: left; }
                                h2 { text-align: center; margin-top: 0; }
                                .barcode { font-family: 'Courier New', Courier, monospace; font-size: 24px; text-align: center; margin: 20px 0; letter-spacing: 5px; }
                            </style>
                            </head><body>
                                <div class="etiqueta">
                                    <h2>ETIQUETA DE ENVIO</h2>
                                    <p><strong>DESTINATÁRIO:</strong> <br>${pedido.cliente}</p>
                                    <p><strong>ENDEREÇO:</strong> <br>${pedido.endereco}</p>
                                    <p><strong>SERVIÇO:</strong> ${pedido.meio_despache}</p>
                                    <p><strong>PESO:</strong> ${pedido.peso} kg | <strong>VOLUMES:</strong> ${pedido.volumes}</p>
                                    <div class="barcode">||${pedido.codigo_rastreio || '00000000'}||</div>
                                    <p style="text-align:center;"><strong>RASTREIO:</strong> ${pedido.codigo_rastreio}</p>
                                </div>
                                <script>window.print(); setTimeout(() => window.close(), 500);</script>
                            </body></html>
                        `);
                        printWindow.document.close();
                    }
                }).catch(error => console.error('Erro ao gerar etiqueta:', error));
            }

            if (btnDespachar) {
                pedidoSelecionadoParaDespacho = btnDespachar.dataset.id;
                modalNfText.textContent = btnDespachar.dataset.nf;
                inputRastreio.value = '';
                modalDespacho.classList.add('show');
            }

            if (btnEntregar) {
                const id = btnEntregar.dataset.id;
                showCustomConfirm('Marcar Entregue', 'Confirma que a encomenda foi entregue ao cliente?').then(async (confirm) => {
                    if (confirm) {
                        await marcarComoEntregue(id);
                        await loadPedidos();
                    }
                }).catch(error => console.error('Erro ao marcar entrega:', error));
            }

            if (btnRastrear) {
                const rastreio = btnRastrear.dataset.rastreio;
                if (rastreio && rastreio !== 'undefined') {
                    alert('Rastreamento desativado na demonstração.');
                } else {
                    showCustomAlert('Aviso', 'Código de rastreio inválido.');
                }
            }
            
            if (btnPagar) {
                const id = btnPagar.dataset.id;
                showCustomConfirm('Simular Pagamento', 'Como o módulo Financeiro ainda não foi 100% implementado, deseja simular o pagamento do frete e transferir o pedido para Aguardando Despacho?').then(async (confirm) => {
                    if (confirm) {
                        const { doc, updateDoc } = await import("./demo.js");
                        const { db } = await import('./auth.js');
                        await updateDoc(doc(db, 'logistica_pedidos', id), {
                            status: LOGISTICA_STATUS.COTADO
                        });
                        await loadPedidos();
                    }
                }).catch(error => console.error('Erro ao simular pagamento:', error));
            }
        });
    }

    if (btnCancelDespacho) {
        btnCancelDespacho.addEventListener('click', () => {
            modalDespacho.classList.remove('show');
            pedidoSelecionadoParaDespacho = null;
        });
    }

    if (btnFecharDetalhes) {
        btnFecharDetalhes.addEventListener('click', () => {
            modalDetalhes.classList.remove('show');
        });
    }

    if (btnConfirmDespacho) {
        btnConfirmDespacho.addEventListener('click', () => {
            const rastreio = inputRastreio.value.trim();
            if (!rastreio) {
                showCustomAlert('Aviso', 'Informe o código de rastreio.');
                return;
            }

            if (pedidoSelecionadoParaDespacho) {
                btnConfirmDespacho.disabled = true;
                btnConfirmDespacho.textContent = 'Aguarde...';

                sinalizarDespache(pedidoSelecionadoParaDespacho, rastreio).then(async (result) => {
                    if (result.success) {
                        modalDespacho.classList.remove('show');
                        await loadPedidos();
                    } else {
                        showCustomAlert('Erro', result.error);
                    }

                    btnConfirmDespacho.disabled = false;
                    btnConfirmDespacho.textContent = 'Confirmar';
                    pedidoSelecionadoParaDespacho = null;
                }).catch(error => {
                    console.error('Erro ao confirmar despacho:', error);
                    btnConfirmDespacho.disabled = false;
                    btnConfirmDespacho.textContent = 'Confirmar';
                    pedidoSelecionadoParaDespacho = null;
                });
            }
        });
    }

    await loadPedidos();
}

document.addEventListener('DOMContentLoaded', initializeLogistica);