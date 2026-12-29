import { db } from './auth.js';
import { collection, addDoc, doc, updateDoc, getDocs, getDoc, query, orderBy, deleteDoc } from "./demo.js";

export const LOGISTICA_STATUS = {
    AGUARDANDO_COTACAO: 'Aguardando Cotação',
    AGUARDANDO_PAGAMENTO: 'Aguardando Pagamento do Frete',
    COTADO: 'Cotação Realizada (Aguardando Despache)',
    DESPACHADO: 'Encomenda Despachada',
    ENTREGUE: 'Encomenda Entregue',
    CANCELADO: 'Cancelado'
};

export async function getLogisticaPedidos() {
    try {
        const q = query(collection(db, "logistica_pedidos"), orderBy("criado_em", "desc"));
        const querySnapshot = await getDocs(q);
        const pedidos = [];
        querySnapshot.forEach((doc) => {
            pedidos.push({ id: doc.id, ...doc.data() });
        });
        return pedidos;
    } catch (e) {
        console.error("Erro ao buscar pedidos de logística: ", e);
        return [];
    }
}

export async function getLogisticaPedidoById(id) {
    try {
        const docRef = doc(db, "logistica_pedidos", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() };
        } else {
            return null;
        }
    } catch (e) {
        console.error("Erro ao buscar pedido de logística: ", e);
        return null;
    }
}

export async function createLogisticaPedido(pedidoData) {
    try {
        const docRef = await addDoc(collection(db, "logistica_pedidos"), {
            ...pedidoData,
            status: LOGISTICA_STATUS.AGUARDANDO_COTACAO,
            criado_em: new Date().toISOString(),
        });
        return { success: true, id: docRef.id };
    } catch (e) {
        console.error("Erro ao criar pedido de logística: ", e);
        return { success: false, error: e.message };
    }
}

export async function updateLogisticaPedido(id, updateData) {
    try {
        const pedidoRef = doc(db, "logistica_pedidos", id);
        await updateDoc(pedidoRef, {
            ...updateData,
            atualizado_em: new Date().toISOString()
        });
        return { success: true };
    } catch (e) {
        console.error("Erro ao atualizar pedido: ", e);
        return { success: false, error: e.message };
    }
}

export async function cancelarLogisticaPedido(id) {
    try {
        const pedidoRef = doc(db, "logistica_pedidos", id);
        await updateDoc(pedidoRef, {
            status: LOGISTICA_STATUS.CANCELADO,
            atualizado_em: new Date().toISOString()
        });
        return { success: true };
    } catch (e) {
        console.error("Erro ao cancelar pedido: ", e);
        return { success: false, error: e.message };
    }
}

export async function addCotacaoToPedido(id, cotacaoData) {
    try {
        const pedidoRef = doc(db, "logistica_pedidos", id);
        await updateDoc(pedidoRef, {
            ...cotacaoData,
            status: LOGISTICA_STATUS.AGUARDANDO_PAGAMENTO,
            atualizado_em: new Date().toISOString()
        });
        return { success: true };
    } catch (e) {
        console.error("Erro ao adicionar cotação ao pedido: ", e);
        return { success: false, error: e.message };
    }
}

export async function sinalizarDespache(id, rastreio) {
    try {
        const pedidoRef = doc(db, "logistica_pedidos", id);
        await updateDoc(pedidoRef, {
            codigo_rastreio: rastreio,
            status: LOGISTICA_STATUS.DESPACHADO,
            atualizado_em: new Date().toISOString()
        });
        return { success: true };
    } catch (e) {
        console.error("Erro ao sinalizar despache: ", e);
        return { success: false, error: e.message };
    }
}

export async function marcarComoEntregue(id) {
    try {
        const pedidoRef = doc(db, "logistica_pedidos", id);
        await updateDoc(pedidoRef, {
            status: LOGISTICA_STATUS.ENTREGUE,
            atualizado_em: new Date().toISOString()
        });
        return { success: true };
    } catch (e) {
        console.error("Erro ao marcar como entregue: ", e);
        return { success: false, error: e.message };
    }
}
