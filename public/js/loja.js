export const key = 'isabel.demo.v1'
export const categories = ['Vestidos','Blusas','Calças','Acessórios','Casacos','Saias']
export const money = cents => (cents / 100).toLocaleString('pt-BR', {style:'currency', currency:'BRL'})
export const sameDate = (a,b) => new Date(a).toDateString() === new Date(b).toDateString()

export function initial() {
  const items = [
    ['VE-012','Vestido Aurora',0,18990,3],
    ['BL-085','Camisa de linho',1,14990,26],
    ['CA-016','Calça pantalona',2,21900,14],
    ['AC-032','Bolsa meia-lua',3,16900,0],
    ['CS-014','Blazer Siena',4,28990,5],
    ['SA-006','Saia midi',5,12990,18],
    ['VE-019','Vestido Íris',0,23900,21],
    ['BL-035','Regata canelada',1,7900,32]
  ]
  return { products: items.map(([code,name,index,price,qty]) =>
    ({code,name,category:categories[index],price,qty})), days:[] }
}

function checkProduct({code,name,category,price,qty}) {
  if (!/^[A-Z0-9-]{2,16}$/.test(code) || typeof code !== 'string') throw Error('Confira o código.')
  if (typeof name !== 'string' || name.trim().length < 2 || name.length > 50) throw Error('Informe um nome de 2 a 50 caracteres.')
  if (!categories.includes(category)) throw Error('Escolha uma categoria.')
  if (!Number.isInteger(price) || price < 1 || price > 9999999) throw Error('Confira o preço.')
  if (!Number.isInteger(qty) || qty < 0 || qty > 99999) throw Error('Informe uma quantidade inteira de 0 a 99999.')
}

export function saveProduct(data, product, original) {
  product.code = product.code.trim().toUpperCase()
  checkProduct(product)
  const index = data.products.findIndex(p => p.code === product.code)
  if (original) {
    if (index < 0 || original !== product.code) throw Error('Código inválido para edição.')
    data.products[index] = product
  } else {
    if (index >= 0) throw Error('Esse código já existe. Use outro código.')
    data.products.unshift(product)
  }
}

export function punch(data, now) {
  const last = data.days[0]
  if (last && now.getTime() < last.at(-1)) throw Error('Confira o relógio do dispositivo.')
  if (!last || !sameDate(now,last[0])) data.days.unshift([])
  if (data.days[0].length === 4) throw Error('Jornada encerrada.')
  data.days[0].push(now.getTime())
}

export function worked(day, now = Date.now()) {
  return day.reduce((total,time,i) => i%2 ? total : total + Math.max(0,(day[i+1] ?? now)-time),0)
}

export function validate(data) {
  if (!Array.isArray(data.products) || !Array.isArray(data.days)) throw Error()
  data.products.forEach(checkProduct)
  if (new Set(data.products.map(p => p.code)).size !== data.products.length) throw Error()
  let previous = Infinity
  for (const day of data.days) {
    if (!Array.isArray(day) || !day.length || day.length > 4 || day.at(-1) >= previous ||
      day.some((t,i) => !Number.isSafeInteger(t) || t < 0 || !sameDate(t,day[0]) || t < day[i-1])) throw Error()
    previous = day[0]
  }
  return data
}

let snapshot
export function read() {
  snapshot = localStorage.getItem(key)
  return snapshot === null ? initial() : validate(JSON.parse(snapshot))
}

export function persist(data) {
  if (localStorage.getItem(key) !== snapshot) throw Error('Dados alterados em outra aba. Recarregue a página.')
  const next = JSON.stringify(validate(data))
  try {
    localStorage.setItem(key,next)
    snapshot = next
  } catch {
    throw Error('Sem espaço ou permissão para salvar neste navegador.')
  }
}
