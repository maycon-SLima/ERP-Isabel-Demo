import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomAlert } from './ui.js';
import { db } from './auth.js';
import { collection, getDocs, query, orderBy } from "./demo.js";

async function initializeFolhaPagamento() {
    const user = await checkAuth();
    if (!user) return;

    // Inicializa a interface padrão compartilhada
    await setupSharedUI(user);

    const tbody = document.getElementById('folha-table-body');
    const btnGerarRelatorio = document.getElementById('btn-gerar-relatorio');
    const mesReferencia = document.getElementById('mes-referencia');
    
    if (mesReferencia) {
        const hoje = new Date();
        mesReferencia.textContent = hoje.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).toUpperCase();
    }

    let funcionarios = [];
    let totalFolha = 0;

    async function loadFuncionarios() {
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Carregando dados da folha...</td></tr>';
        
        try {
            const q = query(collection(db, 'funcionarios'), orderBy('nome'));
            const querySnapshot = await getDocs(q);
            
            funcionarios = [];
            totalFolha = 0;
            
            querySnapshot.forEach((docSnap) => {
                const data = docSnap.data();
                // Carrega apenas funcionários ativos
                if (data.status !== 'inativo') {
                    funcionarios.push({ id: docSnap.id, ...data });
                    totalFolha += parseFloat(data.salario) || 0;
                }
            });

            renderTable();
            
            const totalEl = document.getElementById('total-folha');
            if (totalEl) {
                totalEl.textContent = `R$ ${totalFolha.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
            }
        } catch (error) {
            console.error("Erro ao carregar funcionários para folha:", error);
            if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #ff6b6b;">Erro ao carregar os dados da folha.</td></tr>';
        }
    }

    function renderTable() {
        if (!tbody) return;
        tbody.innerHTML = '';
        
        if (funcionarios.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Nenhum funcionário ativo encontrado.</td></tr>';
            return;
        }

        funcionarios.forEach(func => {
            const salario = parseFloat(func.salario) || 0;
            
            // Simulação de descontos (INSS/IRRF fictícios a 11% para fins de demonstração)
            const descontos = salario * 0.11; 
            const liquido = salario - descontos;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${func.matricula || '-'}</td>
                <td><strong>${func.nome || 'Sem Nome'}</strong></td>
                <td>${func.cargo || '-'}</td>
                <td>R$ ${salario.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                <td style="color: #27ae60; font-weight: bold;">R$ ${liquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                <td>
                    <button class="btn-icon text-primary btn-holerite" data-id="${func.id}" title="Gerar Holerite"><i class="fas fa-file-invoice-dollar"></i></button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Adiciona os eventos de clique para os botões de ação
        document.querySelectorAll('.btn-holerite').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                gerarHoleriteFalso(id);
            });
        });
    }

    function gerarHoleriteFalso(id) {
        const func = funcionarios.find(f => f.id === id);
        if (!func) return;

        const salario = parseFloat(func.salario) || 0;
        const descontos = salario * 0.11;
        const liquido = salario - descontos;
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
                            <tr><td>Salário Base</td><td>30 dias</td><td>R$ ${salario.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td><td></td></tr>
                            <tr><td>INSS / IRRF (Simulação 11%)</td><td>11%</td><td></td><td style="color: #e74c3c;">R$ ${descontos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td></tr>
                        </tbody>
                    </table>
                    <div class="totals">
                        <table>
                            <tr><th>Total de Vencimentos</th><td>R$ ${salario.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td></tr>
                            <tr><th>Total de Descontos</th><td style="color: #e74c3c;">R$ ${descontos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td></tr>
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

    // Lógica para o Relatório Falso
    if (btnGerarRelatorio) {
        btnGerarRelatorio.addEventListener('click', () => {
            const dataAtual = new Date().toLocaleDateString('pt-BR');
            
            let tableRows = '';
            funcionarios.forEach(func => {
                const salario = parseFloat(func.salario) || 0;
                tableRows += `
                    <tr>
                        <td>${func.nome || '-'}</td>
                        <td>${func.cargo || '-'}</td>
                        <td>R$ ${salario.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                    </tr>
                `;
            });

            const reportHtml = `
                <!DOCTYPE html>
                <html lang="pt-BR">
                <head>
                    <meta charset="UTF-8">
                    <title>Relatório de Folha de Pagamento</title>
                    <style>
                        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #333; }
                        .header { text-align: center; border-bottom: 2px solid #2c3e50; padding-bottom: 20px; margin-bottom: 30px; }
                        .header h1 { margin: 0; color: #2c3e50; font-size: 28px;}
                        .header p { margin: 5px 0; color: #7f8c8d; }
                        table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
                        th { background-color: #f8f9fa; font-weight: bold; color: #2c3e50; }
                        .footer { text-align: right; font-size: 1.4em; font-weight: bold; border-top: 2px solid #2c3e50; padding-top: 15px; }
                        .print-btn { display: block; margin: 30px auto; padding: 12px 25px; background: #3498db; color: #fff; border: none; cursor: pointer; border-radius: 5px; font-size: 16px; }
                        .print-btn:hover { background: #2980b9; }
                        @media print { .print-btn { display: none; } }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h1>ERP Demo LTDA</h1>
                        <p>CNPJ: DEMO | Inscrição Estadual: DEMO</p>
                        <p><strong>Relatório Falso de Folha de Pagamento - Competência: ${dataAtual}</strong></p>
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th>Nome do Funcionário</th>
                                <th>Cargo</th>
                                <th>Salário Bruto</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tableRows}
                        </tbody>
                    </table>
                    <div class="footer">
                        Total Geral da Folha: R$ ${totalFolha.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </div>
                    <button class="print-btn" onclick="window.print()">Imprimir Relatório</button>
                </body>
                </html>
            `;

            // Abre uma nova janela para o relatório
            const printWindow = window.open('', '_blank', 'width=900,height=600');
            if (printWindow) {
                printWindow.document.write(reportHtml);
                printWindow.document.close();
            } else {
                showCustomAlert('Erro', 'O navegador bloqueou a abertura do relatório. Permita os pop-ups e tente novamente.');
            }
        });
    }

    // Delegação de eventos no tbody para garantir que cliques nos botões
    // dinâmicos de 'Gerar Holerite' funcionem sempre
    if (tbody) {
        tbody.addEventListener('click', (e) => {
            const btnHolerite = e.target.closest('.btn-holerite');
            if (btnHolerite) {
                const id = btnHolerite.getAttribute('data-id');
                gerarHoleriteFalso(id);
            }
        });
    }

    await loadFuncionarios();
}

document.addEventListener('DOMContentLoaded', initializeFolhaPagamento);