import { addDays, isWeekend } from 'date-fns'
import type { Interacao, Status } from './types'

// Dias de offset na sequência base (D1, D2, D3, D5, D7, D10)
const DIAS_TOQUE = [0, 1, 2, 4, 6, 9]

export function calcularDataUtil(base: Date, diasUteis: number): Date {
  let data = new Date(base)
  let count = 0
  while (count < diasUteis) {
    data = addDays(data, 1)
    if (!isWeekend(data)) count++
  }
  return data
}

export function calcularDatasInteracoes(dataBase: Date): Date[] {
  return DIAS_TOQUE.map((d) =>
    d === 0 ? dataBase : calcularDataUtil(dataBase, d)
  )
}

export function getStatusInteracao(interacao: Interacao): Status {
  if (interacao.data_enviada) return 'enviado'
  const hoje = new Date().toISOString().split('T')[0]
  if (interacao.data_programada < hoje) return 'atrasado'
  return 'pendente'
}
