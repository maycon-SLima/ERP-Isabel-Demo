import { initial, categories } from './loja.js'

const key = 'isabel.catalogo'
const suppliers = [
    {id:'norte', nome:'Ateliê Norte', ativo:true},
    {id:'sul', nome:'Linha Sul', ativo:true}
]

function read() {
    const stored = localStorage.getItem(key)
    if (!stored) return {
        products: initial().products.filter(p => p.category !== 'Saias').map(p => ({
            id:p.code, sku:'#'+p.code, nome:p.name, categoria:p.category, preco:p.price/100,
            quantidade:p.qty, fornecedorId:p.category === 'Acessórios' ? 'sul' : 'norte', ativo:true
        })),
        history:[]
    }
    const data = JSON.parse(stored)
    data.products.forEach(validate)
    for (const entry of data.history) {
        if (!['ENTRADA','SAIDA'].includes(entry.tipo) || entry.motivo !== 'Ajuste Manual' ||
            ![entry.quantidade, entry.quantidadeAnterior, entry.quantidadeNova, entry.data.seconds].every(Number.isSafeInteger)) throw Error()
    }
    return data
}

function validate(p) {
    if (typeof p.id !== 'string' || !/^[A-Z0-9-]{2,16}$/.test(p.id) || p.sku !== '#'+p.id ||
        typeof p.nome !== 'string' || p.nome.trim().length < 2 || p.nome.length > 50 ||
        !categories.includes(p.categoria) || !suppliers.some(s => s.id === p.fornecedorId) ||
        !Number.isInteger(p.quantidade) || p.quantidade < 0 || p.quantidade > 99999 ||
        !Number.isFinite(p.preco) || p.preco <= 0 || p.preco > 99999.99) throw Error('Produto inválido')
}

export const collection = (_, name) => ({name})
export const doc = (_, name, id) => ({name,id})
export const where = (field,operator,value) => item => operator === '==' && item[field] === value
export const orderBy = () => () => true
export const query = (ref,...filters) => ({...ref,filters})

export async function getDocs({name, filters=[]}) {
    const data = read()
    const items = {products:data.products, fornecedores:suppliers, estoque_historico:data.history}[name]
    const docs = items.filter(item => filters.every(test => test(item)))
        .map(item => ({id:item.id,data:() => item}))
    return {docs, empty:!docs.length, forEach:cb => docs.forEach(cb)}
}

export async function getDoc(ref) {
    const found = (await getDocs(ref)).docs.find(item => item.id === ref.id)
    return {exists:() => Boolean(found), data:() => found?.data()}
}

export async function addDoc(ref, product) {
    const data = read()
    const id = product.sku.slice(1)
    if (ref.name !== 'products' || data.products.some(p => p.id === id)) throw Error('Código em uso')
    validate({...product,id})
    data.products.push({...product,id})
    localStorage.setItem(key,JSON.stringify(data))
}

export async function updateDoc(ref, changes) {
    const data = read()
    const product = data.products.find(p => p.id === ref.id)
    if (ref.name !== 'products' || !product) throw Error('Produto não encontrado')
    const before = product.quantidade
    Object.assign(product,changes)
    validate(product)
    const diff = product.quantidade - before
    if (diff) {
        data.history.unshift({
            produtoId: product.id, tipo: diff > 0 ? 'ENTRADA' : 'SAIDA',
            quantidade: Math.abs(diff), quantidadeAnterior: before, quantidadeNova: product.quantidade,
            motivo: 'Ajuste Manual', data: {seconds: Math.floor(Date.now()/1000)}
        })
    }
    localStorage.setItem(key,JSON.stringify(data))
}
