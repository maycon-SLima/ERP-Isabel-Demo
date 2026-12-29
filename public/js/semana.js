export const week = [
  ['Seg',1450,12], ['Ter',2300,17], ['Qua',1780,15], ['Qui',2940,21],
  ['Sex',2510,18], ['Sáb',3960,30], ['Dom',3160,24]
]
export const revenue = week.reduce((sum, [,sales]) => sum + sales, 0)
export const orders = week.reduce((sum, [,,count]) => sum + count, 0)
