import { checkAuth } from './protected.js';
import { setupSharedUI } from './ui.js';
import { db } from './auth.js';
import { collection, getDocs, query, where, orderBy } from "./demo.js";

document.addEventListener('DOMContentLoaded', async () => {
    const user = await checkAuth();
    if (!user) return;
    await setupSharedUI(user);

    const tableBody = document.getElementById('ponto-table-body');
    const dateFilter = document.getElementById('dateFilter');
    
    // Set today as default date
    const today = new Date();
    dateFilter.value = today.toISOString().split('T')[0];

    let allData = [];

    async function loadData() {
        if (!tableBody) return;
        tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center;">Carregando dados...</td></tr>';
        
        try {
            // 1. Load active employees
            const funcQuery = query(collection(db, 'funcionarios'), orderBy('nome'));
            const funcSnap = await getDocs(funcQuery);
            const funcionarios = [];
            funcSnap.forEach(doc => {
                const data = doc.data();
                if (data.status !== 'inativo') {
                    funcionarios.push({ id: doc.id, ...data });
                }
            });

            // 2. Load punch records for the selected date
            const selectedDate = new Date(dateFilter.value + 'T00:00:00');
            const nextDate = new Date(selectedDate);
            nextDate.setDate(selectedDate.getDate() + 1);

            const punchesByUser = {};
            
            try {
                const punchQuery = query(
                    collection(db, "punchRecords"),
                    where("timestamp", ">=", selectedDate),
                    where("timestamp", "<", nextDate),
                    orderBy("timestamp", "asc")
                );
                const punchSnap = await getDocs(punchQuery);
                
                // Group punches by userId
                punchSnap.forEach(doc => {
                    const data = doc.data();
                    if (!punchesByUser[data.userId]) {
                        punchesByUser[data.userId] = [];
                    }
                    punchesByUser[data.userId].push({
                        type: data.type,
                        time: data.timestamp.toDate()
                    });
                });
            } catch (punchError) {
                console.warn("Aviso: Permissão negada ao ler punchRecords. Verifique as regras do Firestore no Console. Erro:", punchError.message);
                // We continue with empty punches if there's a permission error
            }

            // 3. Combine data
            allData = funcionarios.map(func => {
                const userPunches = punchesByUser[func.uid || func.id] || [];

                let entrada = "--:--", saidaAlmoco = "--:--", retornoAlmoco = "--:--", saida = "--:--";
                let status = "ausente";

                if (userPunches.length > 0) {
                    status = "trabalhando";
                    entrada = formatTime(userPunches[0]?.time);
                    if (userPunches[1]) {
                        saidaAlmoco = formatTime(userPunches[1].time);
                        status = "almoco";
                    }
                    if (userPunches[2]) {
                        retornoAlmoco = formatTime(userPunches[2].time);
                        status = "trabalhando";
                    }
                    if (userPunches[3]) {
                        saida = formatTime(userPunches[3].time);
                        status = "ausente";
                    }
                }

                return {
                    id: func.id,
                    nome: func.nome || "Sem Nome",
                    departamento: func.departamento || "-",
                    entrada,
                    saidaAlmoco,
                    retornoAlmoco,
                    saida,
                    status
                };
            });

            applyFilters();
        } catch (error) {
            console.error("Erro ao carregar dados integrados:", error);
            tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: red;">Erro ao carregar os dados: ${error.message}</td></tr>`;
        }
    }

    function formatTime(date) {
        if (!date) return "--:--";
        return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }

    function renderTable(data) {
        if (!tableBody) return;
        tableBody.innerHTML = '';
        
        if (data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center;">Nenhum registro encontrado.</td></tr>';
            return;
        }

        data.forEach(item => {
            const tr = document.createElement('tr');
            
            let statusBadge = '';
            switch (item.status) {
                case 'trabalhando':
                    statusBadge = '<span class="status-badge status-active" style="background-color: #e8f5e9; color: #2e7d32; padding: 4px 8px; border-radius: 4px; font-size: 0.85em;">Trabalhando</span>';
                    break;
                case 'almoco':
                    statusBadge = '<span class="status-badge" style="background-color: #fff3e0; color: #ef6c00; padding: 4px 8px; border-radius: 4px; font-size: 0.85em;">Em Almoço</span>';
                    break;
                case 'ausente':
                    statusBadge = '<span class="status-badge" style="background-color: #ffebee; color: #c62828; padding: 4px 8px; border-radius: 4px; font-size: 0.85em;">Ausente/Saiu</span>';
                    break;
            }

            tr.innerHTML = `
                <td><strong>${item.nome}</strong></td>
                <td>${item.departamento}</td>
                <td>${item.entrada}</td>
                <td>${item.saidaAlmoco}</td>
                <td>${item.retornoAlmoco}</td>
                <td>${item.saida}</td>
                <td>${statusBadge}</td>
                <td>
                    <button class="btn-action btn-edit" title="Ver Detalhes" style="background: none; border: none; color: #1976d2; cursor: pointer; padding: 4px;"><i class="fas fa-eye"></i></button>
                    <button class="btn-action btn-edit" title="Ajustar Ponto" style="background: none; border: none; color: #ef6c00; cursor: pointer; padding: 4px;"><i class="fas fa-edit"></i></button>
                </td>
            `;
            tableBody.appendChild(tr);
        });
    }

    // Filter logic
    const searchInput = document.getElementById('searchInput');
    const statusFilter = document.getElementById('statusFilter');
    const clearFilters = document.getElementById('clearFilters');

    function applyFilters() {
        const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
        const status = statusFilter ? statusFilter.value : 'todos';

        const filtered = allData.filter(item => {
            const matchesSearch = item.nome.toLowerCase().includes(searchTerm) || item.departamento.toLowerCase().includes(searchTerm);
            const matchesStatus = status === 'todos' || item.status === status;
            return matchesSearch && matchesStatus;
        });

        renderTable(filtered);
    }

    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (statusFilter) statusFilter.addEventListener('change', applyFilters);
    if (dateFilter) dateFilter.addEventListener('change', loadData);
    
    if (clearFilters) {
        clearFilters.addEventListener('click', () => {
            if (searchInput) searchInput.value = '';
            if (statusFilter) statusFilter.value = 'todos';
            dateFilter.value = today.toISOString().split('T')[0];
            loadData();
        });
    }

    // Load initial data
    await loadData();
});
