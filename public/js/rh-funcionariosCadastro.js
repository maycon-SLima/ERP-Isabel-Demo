import { db } from './auth.js';
import { collection, addDoc, doc, getDoc, updateDoc } from "./demo.js";
import { checkAuth } from './protected.js';
import { setupSharedUI } from './ui.js';

document.addEventListener('DOMContentLoaded', async () => {
    const user = await checkAuth();
    if (!user) return;
    await setupSharedUI(user);
    
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');

    const form = document.getElementById('funcionarioForm');
    const pageTitle = document.getElementById('page-title');

    setupMasks();

    if (id) {
        if (pageTitle) pageTitle.textContent = 'Editar Funcionário';
        document.title = 'Editar Funcionário | RH e DP';
        const breadcrumbEl = document.getElementById('breadcrumb');
        if (breadcrumbEl) breadcrumbEl.textContent = document.title;
        await loadFuncionarioData(id);
    } else {
        // Nada a alterar, usa os titulos padroes
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btnSalvar');
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';
            
            await saveFuncionario();
            
            btn.disabled = false;
            btn.textContent = 'Salvar Funcionário';
        });
    }
});

function setupMasks() {
    const cpfInput = document.getElementById('cpf');
    if (cpfInput) {
        cpfInput.addEventListener('input', (e) => {
            let v = e.target.value.replace(/\D/g, "");
            v = v.replace(/(\d{3})(\d)/, "$1.$2");
            v = v.replace(/(\d{3})(\d)/, "$1.$2");
            v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
            e.target.value = v.substring(0, 14);
        });
    }

    const rgInput = document.getElementById('rg');
    if (rgInput) {
        rgInput.addEventListener('input', (e) => {
            let v = e.target.value.replace(/\D/g, "");
            v = v.replace(/(\d{2})(\d)/, "$1.$2");
            v = v.replace(/(\d{3})(\d)/, "$1.$2");
            v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
            e.target.value = v.substring(0, 12);
        });
    }

    const telefoneInput = document.getElementById('telefone');
    if (telefoneInput) {
        telefoneInput.addEventListener('input', (e) => {
            let v = e.target.value.replace(/\D/g, "");
            v = v.replace(/^(\d{2})(\d)/g, "($1) $2");
            v = v.replace(/(\d)(\d{4})$/, "$1-$2");
            e.target.value = v.substring(0, 15);
        });
    }

    const salarioInput = document.getElementById('salario');
    if (salarioInput) {
        salarioInput.addEventListener('input', (e) => {
            let v = e.target.value.replace(/\D/g, "");
            if (v === '') {
                e.target.value = '';
                return;
            }
            v = (parseInt(v, 10) / 100).toFixed(2);
            v = v.replace(".", ",");
            v = v.replace(/(\d)(?=(\d{3})+(?!\d))/g, "$1.");
            e.target.value = "R$ " + v;
        });
    }
}

function formatCurrency(value) {
    if (!value && value !== 0) return '';
    let v = parseFloat(value).toFixed(2);
    v = v.replace(".", ",");
    v = v.replace(/(\d)(?=(\d{3})+(?!\d))/g, "$1.");
    return "R$ " + v;
}

async function loadFuncionarioData(id) {
    try {
        const docRef = doc(db, 'funcionarios', id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            document.getElementById('funcionarioId').value = id;
            document.getElementById('nome').value = data.nome || '';
            document.getElementById('cpf').value = data.cpf || '';
            document.getElementById('rg').value = data.rg || '';
            document.getElementById('dataNascimento').value = data.dataNascimento || '';
            document.getElementById('telefone').value = data.telefone || '';
            document.getElementById('email').value = data.email || '';
            document.getElementById('matricula').value = data.matricula || '';
            document.getElementById('cargo').value = data.cargo || '';
            document.getElementById('departamento').value = data.departamento || '';
            document.getElementById('dataAdmissao').value = data.dataAdmissao || '';
            document.getElementById('salario').value = data.salario ? formatCurrency(data.salario) : '';
            document.getElementById('status').value = data.status || 'ativo';
        } else {
            alert('Funcionário não encontrado!');
            window.location.href = '/rh-funcionarios';
        }
    } catch (error) {
        console.error("Erro ao carregar dados do funcionário:", error);
        alert("Erro ao carregar dados. Verifique o console.");
    }
}

async function saveFuncionario() {
    const id = document.getElementById('funcionarioId').value;
    
    let salarioStr = document.getElementById('salario').value;
    let salarioNum = null;
    if (salarioStr) {
        // Remove R$, spaces, and periods. Keep comma as decimal separator, then replace it with period for parseFloat.
        salarioStr = salarioStr.replace(/[^\d,-]/g, '').replace(',', '.');
        salarioNum = parseFloat(salarioStr);
    }

    const data = {
        nome: document.getElementById('nome').value,
        cpf: document.getElementById('cpf').value,
        rg: document.getElementById('rg').value,
        dataNascimento: document.getElementById('dataNascimento').value,
        telefone: document.getElementById('telefone').value,
        email: document.getElementById('email').value,
        matricula: document.getElementById('matricula').value,
        cargo: document.getElementById('cargo').value,
        departamento: document.getElementById('departamento').value,
        dataAdmissao: document.getElementById('dataAdmissao').value,
        salario: isNaN(salarioNum) ? null : salarioNum,
        status: document.getElementById('status').value,
        updatedAt: new Date().toISOString()
    };

    try {
        if (id) {
            // Edit
            const docRef = doc(db, 'funcionarios', id);
            await updateDoc(docRef, data);
            alert('Funcionário atualizado com sucesso!');
        } else {
            // Create
            data.createdAt = new Date().toISOString();
            await addDoc(collection(db, 'funcionarios'), data);
            alert('Funcionário cadastrado com sucesso!');
        }
        window.location.href = '/rh-funcionarios';
    } catch (error) {
        console.error("Erro ao salvar funcionário:", error);
        alert("Erro ao salvar. Verifique o console.");
    }
}
