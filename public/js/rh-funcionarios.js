import { db } from './auth.js';
import { collection, getDocs, doc, deleteDoc, query, orderBy } from "./demo.js";
import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomConfirm } from './ui.js';

let allFuncionarios = [];

document.addEventListener('DOMContentLoaded', async () => {
    const user = await checkAuth();
    if (!user) return;
    await setupSharedUI(user);

    await loadFuncionarios();

    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', renderTable);
    }
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
        statusFilter.addEventListener('change', renderTable);
    }
});

async function loadFuncionarios() {
    try {
        const q = query(collection(db, 'funcionarios'), orderBy('nome'));
        const querySnapshot = await getDocs(q);
        
        allFuncionarios = [];
        querySnapshot.forEach((doc) => {
            allFuncionarios.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        renderTable();
    } catch (error) {
        console.error("Erro ao carregar funcionários:", error);
        document.getElementById('funcionarios-table-body').innerHTML = `<tr><td colspan="6" class="text-center text-danger">Erro ao carregar os dados.</td></tr>`;
    }
}

function renderTable() {
    const tableBody = document.getElementById('funcionarios-table-body');
    if (!tableBody) return;

    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const statusFilter = document.getElementById('statusFilter')?.value || 'ativo';

    const filtered = allFuncionarios.filter(func => {
        const matchSearch = (func.nome || '').toLowerCase().includes(searchTerm) || 
                            (func.cpf || '').includes(searchTerm) || 
                            (func.cargo || '').toLowerCase().includes(searchTerm);
        
        const statusVal = func.status || 'ativo';
        const matchStatus = statusFilter === 'todos' || statusVal === statusFilter;

        return matchSearch && matchStatus;
    });

    if (filtered.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align: center;">Nenhum funcionário encontrado.</td></tr>`;
        return;
    }

    tableBody.innerHTML = filtered.map(func => `
        <tr>
            <td>${func.matricula || '-'}</td>
            <td><strong>${func.nome || 'Sem Nome'}</strong></td>
            <td>${func.cargo || '-'}</td>
            <td>${func.departamento || '-'}</td>
            <td><span class="badge ${func.status === 'inativo' ? 'badge-danger' : 'badge-success'}">${(func.status || 'ativo').toUpperCase()}</span></td>
            <td class="text-right">
                <a href="/rh-funcionarios-cadastro?id=${func.id}" class="btn-icon" style="display:inline-block; text-decoration:none; text-align:center; padding-top:4px;" title="Editar"><i class="fas fa-edit"></i></a>
                <button class="btn-icon text-danger" onclick="window.deleteFuncionario('${func.id}', '${func.nome}')" title="Excluir"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

window.deleteFuncionario = async function(id, nome) {
    const confirmed = await showCustomConfirm(`Excluir Funcionário`, `Tem certeza que deseja excluir o funcionário "${nome}"? Esta ação não pode ser desfeita.`);
    if (!confirmed) return;
    try {
        await deleteDoc(doc(db, 'funcionarios', id));
        await loadFuncionarios(); // recarrega a lista
    } catch (error) {
        console.error("Erro ao excluir funcionário:", error);
        alert("Erro ao excluir. Verifique o console.");
    }
};
