/**
 * Тон строки, которая ждёт человека (Г1) — одно место для строки списка (`ContainedListItem`) и строки таблицы (`TableRow`).
 * Знак беды или внимания в строке и есть «ждёт человека»: такая строка без подложки тона (или знак беды на «warning»)
 * — ошибка в разработке. Глаз находит строку по подложке, а не по знаку в одной ячейке.
 */
import { useLayoutEffect, type RefObject } from 'react'
import { rule } from './cx'
import { ICON_INDICATOR, type IconIndicatorKind, type RowTone } from './vocab'

/** Подложка тона строки. */
export const ROW_TONE_BG: Record<RowTone, string> = { danger: 'bg-danger-bg', warning: 'bg-warning-bg' }

/**
 * Тон строки по знаку состояния (`IconIndicator kind`): та же запись, что даёт знаку цвет, даёт строке подложку — знак беды и
 * подложка беды не разойдутся. Спокойный знак — без тона.
 */
export function indicatorRowTone(kind: IconIndicatorKind): RowTone | undefined {
  const mark = ICON_INDICATOR[kind].mark
  return mark === 'text-danger' ? 'danger' : mark === 'text-warning' ? 'warning' : undefined
}

/**
 * Знак беды или внимания в содержимом строки (не в её действии и не в разнице чисел) требует подложки того же тона.
 * `nobodyWaits` — строка там, где ждать некого (работа остановлена намеренно): у неё нет ни подложки, ни такого знака.
 */
export function useRowToneMatchesMarks(row: RefObject<HTMLElement | null>, tone: RowTone | undefined, nobodyWaits = false) {
  rule(!nobodyWaits || tone === undefined, 'ждать здесь некого (список `nobodyWaits`) — строка без подложки тона (слово Саши 06.12 (г))')
  useLayoutEffect(() => {
    const el = row.current
    if (!el) return
    // Знак тона — значок цвета беды или внимания: и `Icon tone`, и знак индикатора (`IconIndicator`). Стрелка разницы — не
    // «ждёт человека», она о числах.
    const marks = [...el.querySelectorAll<SVGElement>('svg.text-danger, svg.text-warning')].filter((m) => !m.closest('[data-part="row-action"], [data-slot="delta"]'))
    if (marks.length === 0) return
    rule(!nobodyWaits, 'ждать здесь некого (список `nobodyWaits`) — в строке нет знака беды или внимания: звать человека не к чему (слово Саши 06.12 (г))')
    const danger = marks.some((m) => m.classList.contains('text-danger'))
    rule(tone !== undefined, 'строка со знаком беды или внимания ждёт человека — нужна подложка тона (`tone`, Г1)')
    rule(!danger || tone === 'danger', 'в строке знак беды — подложка тона «danger», а не «warning» (Г1)')
  })
}
