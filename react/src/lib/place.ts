/**
 * Где стоит компонент внутри раскладки — для проверок места в разработке (В4): фильтр списка живёт в шапке колонки,
 * а не в её прокручиваемом теле и не полосой над колонками.
 */
import { createContext } from 'react'

/** Внутри тела колонки `ThreeColumn` (под её шапкой). */
export const ColumnBodyContext = createContext(false)

/** Внутри шапки колонки `ThreeColumn`: там голый значок не ставится (Е2) — порядок, «Клавиши» и прочее видны словом. */
export const ColumnHeaderContext = createContext(false)
