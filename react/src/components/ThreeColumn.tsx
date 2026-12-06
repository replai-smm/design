/**
 * Три колонки «список → лента → карточка» (почта, сообщения, заказы). С 1024 px видны все, каждая
 * прокручивается сама; уже — по одной (`active`), во второй и третьей сверху «← назад» к предыдущей, переход — выезд
 * 0,6 с, фокус — на колонку. Без `third` — две колонки «список → карточка».
 * - Шапка — у каждой колонки своя (`headers`, В4): фильтр и порядок списка — в шапке колонки списка, действия открытого —
 *   в его колонке. Первый ряд шапки — один ряд (В6): её части стоят детьми в ряд сами, переноса нет, каждая — не уже своего слова
 *   (растущая `flex-1` только добавляет ширину сверху; правило — в ds.css); не влезли — значит, лишнее
 *   уходит выше (что меняет обе колонки — в шапку страницы) или в меню. Полосы над колонками во всю ширину нет — места для
 *   неё в свойствах нет. Тело колонки прокручивается само, шапка стоит; `FilterBar` в теле колонки — ошибка в разработке.
 * - Вид списка — второй ряд шапки (`views`, правило В6, слово Саши 06.12): одно поле `SelectGroup` во всю ширину колонки
 *   («Все темы | Новые сверху»). Всё, что меняет весь список, стоит в нём, а не у одной секции; в ряду вида — только
 *   `SelectGroup`, а `SelectGroup` в первом ряду или в теле — ошибка в разработке.
 * `phone="sheets"` — рабочее место: на телефоне видна лента, первая колонка — шторкой слева, третья — снизу
 * (`sheet`, `onSheetChange`); шторка — то же окно ДС (`Modal` без кнопок; слева — его внутренняя шторка `LeftSheet`).
 */
import { isValidElement, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { FOCUS } from '../lib/anatomy'
import { cx, rule } from '../lib/cx'
import { ColumnBodyContext, ColumnHeaderContext, ColumnViewContext } from '../lib/place'
import { Button } from './Button'
import { Icon } from './Icon'
import { LeftSheet, Modal } from './Modal'
import { SelectGroup } from './Select'

export type ColumnIndex = 0 | 1 | 2

export interface ThreeColumnProps {
  first: ReactNode
  second: ReactNode
  /** Нет — раскладка в две колонки. */
  third?: ReactNode
  /** Названия колонок — подписи областей и слова «← назад». */
  labels: [string, string, string] | [string, string]
  /** Какая колонка видна на телефоне. */
  active: ColumnIndex
  /** «← назад» на телефоне: к колонке `to`. */
  onBack: (to: ColumnIndex) => void
  /** Ширина первой колонки на ноутбуке; `lg` — список работы (очередь, разговоры): узкий, а открытое — вторая колонка, главная и широкая. */
  firstWidth?: 'sm' | 'md' | 'lg'
  /** Ширина третьей колонки на ноутбуке; вторая — остальное. */
  thirdWidth?: 'lg' | 'xl'
  /** Шапки колонок по порядку (В4): у списка — его фильтр и порядок; у открытого — его заголовок. Один ряд, части — детьми (фрагментом). */
  headers?: Array<ReactNode | undefined>
  /** Вид списка по колонкам — второй ряд шапки: одно поле `SelectGroup` во всю ширину (тема и порядок всего списка). */
  views?: Array<ReactNode | undefined>
  /** Телефон: stack — по одной с «← назад»; sheets — лента, первая и третья — шторками. */
  phone?: 'stack' | 'sheets'
  /** sheets: какая шторка открыта (0 — слева, 2 — снизу). */
  sheet?: 0 | 2 | null
  onSheetChange?: (sheet: 0 | 2 | null) => void
  className?: string
}

/** Второй ряд шапки колонки: в нём только поле вида списка, во всю ширину. */
function ColumnView({ children }: { children: ReactNode }) {
  rule(isValidElement(children) && children.type === SelectGroup, 'в ряду вида списка (views) — только SelectGroup: второй ряд шапки не для кнопок и вкладок (В6)')
  return (
    <div data-part="column-view" className="flex min-w-0 shrink-0 border-b border-line px-blocks pb-items">
      <ColumnHeaderContext.Provider value>
        <ColumnViewContext.Provider value>{children}</ColumnViewContext.Provider>
      </ColumnHeaderContext.Provider>
    </div>
  )
}

// Предел ширины боковых колонок — мера ДС; сама ширина — доля области колонок (ds.css «по месту»), а не окна.
const FIRST = { sm: 'rail', md: 'narrow', lg: 'list' } as const
const THIRD = { lg: 'panel', xl: 'wide' } as const
const PHONE = '(max-width: 63.99rem)'

function usePhone(): boolean {
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.(PHONE).matches))
  useEffect(() => {
    const mq = window.matchMedia?.(PHONE)
    if (!mq) return
    const on = () => setPhone(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return phone
}

export function ThreeColumn({ first, second, third, labels, active, onBack, firstWidth = 'sm', thirdWidth = 'lg', headers = [], views = [], phone: phoneMode = 'stack', sheet = null, onSheetChange, className }: ThreeColumnProps) {
  const phone = usePhone()
  const sheets = phoneMode === 'sheets' && phone
  const two = third === undefined
  const cols = two ? [first, second] : [first, second, third]
  const refs = useRef<Array<HTMLElement | null>>([])
  const was = useRef(active)
  const [dir, setDir] = useState<'forward' | 'back' | undefined>(undefined)

  useLayoutEffect(() => {
    if (was.current === active) return
    setDir(active > was.current ? 'forward' : 'back')
    was.current = active
    if (typeof window !== 'undefined' && window.matchMedia?.(PHONE).matches) refs.current[active]?.focus({ preventScroll: true })
  }, [active])

  // Шапка, вид и тело колонки — одни и те же на ноутбуке и в шторке телефона: поиск и фильтры колонки не теряются (В4).
  const inside = (i: number, content: ReactNode) => (
    <>
      {headers[i] && (
        <div data-part="column-header" className={cx('flex min-w-0 shrink-0 flex-nowrap items-center gap-compact overflow-x-auto px-blocks py-items', !views[i] && 'border-b border-line')}>
          <ColumnHeaderContext.Provider value>{headers[i]}</ColumnHeaderContext.Provider>
        </div>
      )}
      {views[i] && <ColumnView>{views[i]}</ColumnView>}
      <div data-part="column-body" className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">
        <ColumnBodyContext.Provider value>{content}</ColumnBodyContext.Provider>
      </div>
    </>
  )

  return (
    <div data-slot="three-column" data-columns={cols.length} data-active={active} data-phone={phoneMode} className={cx('flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-canvas', className)}>
      <div data-part="columns" className="flex min-h-0 min-w-0 flex-1">
        {cols.map((content, i) => {
          if (sheets && i !== 1) {
            const Sheet = i === 0 ? LeftSheet : Modal
            return (
              <Sheet key={i} passiveModal modalHeading={labels[i]} open={sheet === i} onRequestClose={() => onSheetChange?.(null)}>
                {inside(i, content)}
              </Sheet>
            )
          }
          const on = sheets || i === active
          return (
            <section
              key={i}
              ref={(el) => {
                refs.current[i] = el
              }}
              tabIndex={-1}
              aria-label={labels[i]}
              data-column={i}
              data-active={on}
              data-dir={on ? dir : undefined}
              data-max={i === 0 ? FIRST[firstWidth] : i === 2 ? THIRD[thirdWidth] : undefined}
              className={cx(
                'ds-col min-h-0 min-w-0 flex-col bg-surface',
                FOCUS,
                on ? 'flex w-full' : 'hidden',
                'lg:flex',
                i === 1 && cx('lg:w-auto lg:flex-1 lg:border-line', two ? 'lg:border-l' : 'lg:border-x'),
              )}
            >
              {i > 0 && phoneMode === 'stack' && (
                <div className="border-b border-line px-items py-tight lg:hidden">
                  <Button kind="ghost" size="sm" onClick={() => onBack((i - 1) as ColumnIndex)} data-part="column-back">
                    <Icon name="arrow-left" />
                    {labels[i - 1]}
                  </Button>
                </div>
              )}
              {inside(i, content)}
            </section>
          )
        })}
      </div>
    </div>
  )
}
