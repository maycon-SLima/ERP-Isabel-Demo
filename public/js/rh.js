import { db } from './auth.js';
import { collection, getDocs } from "./demo.js";
import { checkAuth } from './protected.js';
import { setupSharedUI } from './ui.js';

document.addEventListener('DOMContentLoaded', async () => {
    const user = await checkAuth();
    if (!user) return;
    await setupSharedUI(user);

    try {
        const funcionariosSnapshot = await getDocs(collection(db, 'funcionarios'));
        const totalFuncionarios = funcionariosSnapshot.size;
        
        const totalFuncionariosEl = document.getElementById('total-funcionarios');
        if (totalFuncionariosEl) {
            totalFuncionariosEl.textContent = totalFuncionarios.toString();
        }

        // Simulação de valores para folha e férias
        const folhaTotalEl = document.getElementById('folha-total');
        if (folhaTotalEl) {
            // Placeholder: Aqui você somaria os salários dos funcionários futuramente
            let somaSalarios = 0;
            funcionariosSnapshot.forEach(doc => {
                const data = doc.data();
                if (data.salario) {
                    somaSalarios += parseFloat(data.salario) || 0;
                }
            });
            folhaTotalEl.textContent = `R$ ${somaSalarios.toFixed(2).replace('.', ',')}`;
        }

        const feriasProximasEl = document.getElementById('ferias-proximas');
        if (feriasProximasEl) {
            // Placeholder: Lógica de férias a ser implementada
            feriasProximasEl.textContent = '0';
        }

    } catch (error) {
        console.error("Erro ao buscar dados do RH:", error);
    }
});
