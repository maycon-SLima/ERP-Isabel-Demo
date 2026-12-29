import { sameDate } from './loja.js'

export const stages = ['Jornada não iniciada','Em expediente','Em intervalo','Em expediente','Jornada encerrada']
export const today = data => sameDate(Date.now(),data.days[0]?.[0]) ? data.days[0] : []
