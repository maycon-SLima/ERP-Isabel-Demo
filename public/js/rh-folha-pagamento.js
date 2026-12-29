import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomAlert } from './ui.js';
import { db } from './auth.js';
import { collection, getDocs, query, orderBy } from "./demo.js";

document.addEventListener('DOMContentLoaded', async () => {
    const user = await checkAuth();
    if (!user) return;

    await setupSharedUI(user);

    const tableBody = document.getElementById('folha-table-body');
    const resumoBruto = document.getElementById('resumo-bruto');
    const resumoEncargos = document.getElementById('resumo-encargos');
    const resumoLiquido = document.getElementById('resumo-liquido');

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
    };

    let folhaData = [];

    async function loadFolha() {
        if (tableBody) tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center;">Carregando folha de pagamento...</td></tr>';
        
        try {
            const q = query(collection(db, 'funcionarios'), orderBy('nome'));
            const querySnapshot = await getDocs(q);
            
            folhaData = [];
            
            querySnapshot.forEach((docSnap) => {
                const data = docSnap.data();
                if (data.status !== 'inativo') {
                    const salarioBase = parseFloat(data.salario) || 0;
                    const descontos = salarioBase * 0.11; // Simulação de INSS/IRRF
                    const proventos = 0; // Pode ser alterado no futuro
                    
                    folhaData.push({ 
                        id: docSnap.id, 
                        ...data,
                        salarioBase,
                        proventos,
                        descontos,
                        statusFolha: 'processado' 
                    });
                }
            });

            renderTable(folhaData);
        } catch (error) {
            console.error("Erro ao carregar dados da folha:", error);
            if (tableBody) tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: red;">Erro ao carregar dados.</td></tr>';
        }
    }

    function calculateNet(item) {
        return (item.salarioBase + item.proventos) - item.descontos;
    }

    function updateSummary(data) {
        let totalBruto = 0;
        let totalEncargos = 0;
        let totalLiquido = 0;

        data.forEach(item => {
            totalBruto += (item.salarioBase + item.proventos);
            totalEncargos += item.descontos;
            totalLiquido += calculateNet(item);
        });

        if (resumoBruto) resumoBruto.textContent = formatCurrency(totalBruto);
        if (resumoEncargos) resumoEncargos.textContent = formatCurrency(totalEncargos);
        if (resumoLiquido) resumoLiquido.textContent = formatCurrency(totalLiquido);
    }

    function renderTable(data) {
        if (!tableBody) return;
        
        tableBody.innerHTML = '';
        
        if (data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center;">Nenhum registro encontrado.</td></tr>';
            updateSummary(data);
            return;
        }

        data.forEach(item => {
            const tr = document.createElement('tr');
            
            let statusBadge = '';
            switch (item.statusFolha) {
                case 'pago':
                    statusBadge = '<span class="status-badge" style="background-color: #e8f5e9; color: #2e7d32; padding: 4px 8px; border-radius: 4px; font-size: 0.85em;">Pago</span>';
                    break;
                case 'processado':
                    statusBadge = '<span class="status-badge" style="background-color: #e3f2fd; color: #1565c0; padding: 4px 8px; border-radius: 4px; font-size: 0.85em;">Processado</span>';
                    break;
                case 'pendente':
                    statusBadge = '<span class="status-badge" style="background-color: #fff3e0; color: #ef6c00; padding: 4px 8px; border-radius: 4px; font-size: 0.85em;">Pendente</span>';
                    break;
            }

            const liquido = calculateNet(item);

            tr.innerHTML = `
                <td><strong>${item.nome || 'Sem Nome'}</strong></td>
                <td>${item.cargo || '-'}</td>
                <td>${formatCurrency(item.salarioBase)}</td>
                <td style="color: #2e7d32;">${formatCurrency(item.proventos)}</td>
                <td style="color: #c62828;">${formatCurrency(item.descontos)}</td>
                <td><strong>${formatCurrency(liquido)}</strong></td>
                <td>${statusBadge}</td>
                <td>
                    <button class="btn-action btn-holerite" data-id="${item.id}" title="Ver Holerite" style="background: none; border: none; color: #1976d2; cursor: pointer; padding: 4px;"><i class="fas fa-file-invoice-dollar"></i></button>
                </td>
            `;
            tableBody.appendChild(tr);
        });

        updateSummary(data);

        // Adicionar eventos para gerar holerite
        document.querySelectorAll('.btn-holerite').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                gerarHolerite(id);
            });
        });
    }

    function gerarHolerite(id) {
        const func = folhaData.find(f => f.id === id);
        if (!func) return;

        const liquido = calculateNet(func);
        const dataAtual = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).toUpperCase();

        const holeriteHtml = `
            <!DOCTYPE html>
            <html lang="pt-BR">
            <head>
                <meta charset="UTF-8">
                <title>Holerite - ${func.nome}</title>
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #333; }
                    .holerite-box { border: 1px solid #2c3e50; padding: 20px; max-width: 800px; margin: 0 auto; border-radius: 8px; }
                    .header { text-align: center; border-bottom: 2px solid #2c3e50; padding-bottom: 10px; margin-bottom: 20px; }
                    .header h2 { margin: 0; color: #2c3e50; }
                    .info { display: flex; justify-content: space-between; margin-bottom: 20px; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                    th { background-color: #f8f9fa; color: #2c3e50; }
                    .totals { display: flex; justify-content: flex-end; margin-top: 20px; }
                    .totals table { width: 50%; border: 2px solid #2c3e50; }
                    .totals th { background-color: #2c3e50; color: #fff; }
                    .print-btn { display: block; margin: 20px auto; padding: 10px 20px; background: #3498db; color: #fff; border: none; border-radius: 5px; cursor: pointer; font-size: 16px; }
                    .print-btn:hover { background: #2980b9; }
                    @media print { .print-btn { display: none; } }
                </style>
            </head>
            <body>
                <div class="holerite-box">
                    <div class="header">
                        <h2>RECIBO DE PAGAMENTO DE SALÁRIO</h2>
                        <p><strong>Empresa:</strong> ERP Demo LTDA | <strong>CNPJ:</strong> DEMO</p>
                        <p><strong>Competência:</strong> ${dataAtual}</p>
                    </div>
                    <div class="info">
                        <div>
                            <strong>Funcionário:</strong> ${func.nome}<br>
                            <strong>Cargo:</strong> ${func.cargo || '-'}
                        </div>
                        <div style="text-align: right;">
                            <strong>Matrícula:</strong> ${func.matricula || '-'}<br>
                            <strong>Admissão:</strong> ${func.dataAdmissao ? new Date(func.dataAdmissao).toLocaleDateString('pt-BR') : '-'}
                        </div>
                    </div>
                    <table>
                        <thead>
                            <tr><th>Descrição</th><th>Referência</th><th>Vencimentos</th><th>Descontos</th></tr>
                        </thead>
                        <tbody>
                            <tr><td>Salário Base</td><td>30 dias</td><td>R$ ${func.salarioBase.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td><td></td></tr>
                            <tr><td>INSS / IRRF (Simulação 11%)</td><td>11%</td><td></td><td style="color: #e74c3c;">R$ ${func.descontos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td></tr>
                        </tbody>
                    </table>
                    <div class="totals">
                        <table>
                            <tr><th>Total de Vencimentos</th><td>R$ ${func.salarioBase.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td></tr>
                            <tr><th>Total de Descontos</th><td style="color: #e74c3c;">R$ ${func.descontos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td></tr>
                            <tr><th>Líquido a Receber</th><td style="font-weight: bold; color: #27ae60;">R$ ${liquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td></tr>
                        </table>
                    </div>
                </div>
                <button class="print-btn" onclick="window.print()">🖨️ Imprimir Holerite</button>
            </body>
            </html>
        `;

        const printWindow = window.open('', '_blank', 'width=850,height=700');
        if (printWindow) {
            printWindow.document.write(holeriteHtml);
            printWindow.document.close();
        } else {
            showCustomAlert('Erro', 'O navegador bloqueou a abertura do holerite. Permita os pop-ups e tente novamente.');
        }
    }

    // Filtros
    const searchInput = document.getElementById('searchInput');
    const statusFilter = document.getElementById('statusFilter');
    const clearFilters = document.getElementById('clearFilters');

    function applyFilters() {
        const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
        const status = statusFilter ? statusFilter.value : 'todos';

        const filtered = folhaData.filter(item => {
            const matchesSearch = item.nome.toLowerCase().includes(searchTerm) || (item.cargo || '').toLowerCase().includes(searchTerm);
            const matchesStatus = status === 'todos' || item.statusFolha === status;
            return matchesSearch && matchesStatus;
        });

        renderTable(filtered);
    }

    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (statusFilter) statusFilter.addEventListener('change', applyFilters);
    
    if (clearFilters) {
        clearFilters.addEventListener('click', () => {
            if (searchInput) searchInput.value = '';
            if (statusFilter) statusFilter.value = 'todos';
            renderTable(folhaData);
        });
    }

    const btnProcessar = document.getElementById('btn-processar');
    if (btnProcessar) {
        btnProcessar.addEventListener('click', () => {
            showCustomAlert('Aviso', 'Funcionalidade de processamento de folha em lote será implementada em futuras atualizações.');
        });
    }

    // Iniciar
    await loadFolha();
});
