/**
 * Клавиши (расширение сверх Carbon, Е1): `ShortcutProvider` — один раз вокруг приложения; ловит нажатия, запускает
 * действие и держит список. «?» — окно со всеми клавишами экрана словами: «J — Следующая задача». Отдельной полосы
 * подсказок нет: клавиша видна на самом действии (`Button shortcut`), а у экрана без кнопки — в списке «?»
 * (`ShortcutListButton` в шапке того, к чему клавиши относятся). Одиночные буквы не срабатывают, пока человек пишет в поле;
 * сочетания с Ctrl — срабатывают.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cx } from '../lib/cx'
import { Keyboard } from '../lib/icons.gen'
import { ShortcutContext, activeLayer, layerOf, matches, type Shortcut, type ShortcutRegistry } from '../lib/shortcuts'
import { Button } from './Button'
import { Kbd } from '../lib/kbd'
import { Modal } from './Modal'

const LIST = ['?']

const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  return Boolean(el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))
}

interface ListState {
  open: boolean
  setOpen(open: boolean): void
}

export interface ShortcutProviderProps {
  children?: ReactNode
}

/** Клавиши приложения: одно место, где они работают и откуда берётся список «?». */
export function ShortcutProvider({ children }: ShortcutProviderProps) {
  const [items, setItems] = useState<Shortcut[]>([])
  const live = useRef<Shortcut[]>([])
  const [open, setOpen] = useState(false)
  const registry = useMemo<ShortcutRegistry>(
    () => ({
      add(s) {
        live.current = [...live.current.filter((x) => x.id !== s.id), s]
        setItems(live.current)
        return () => {
          live.current = live.current.filter((x) => x.id !== s.id)
          setItems(live.current)
        }
      },
    }),
    [],
  )
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return
      if (!e.ctrlKey && !e.metaKey && typing(e.target)) return
      if (e.key === '?') {
        e.preventDefault()
        setOpen(true)
        return
      }
      const layer = activeLayer(e.target)
      const hit = [...live.current].reverse().find((s) => matches(s.keys, e) && layerOf(s.at?.()) === layer)
      if (!hit) return
      e.preventDefault()
      hit.run()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  const list = useMemo<ListState>(() => ({ open, setOpen }), [open])
  return (
    <ShortcutContext.Provider value={registry}>
      <ListContext.Provider value={list}>
        {children}
        <Modal passiveModal size="sm" open={open} modalHeading="Клавиши" onRequestClose={() => setOpen(false)}>
          <ul data-part="shortcut-list" className="m-0 flex list-none flex-col gap-items p-0">
            {items.map((s) => (
              <li key={s.id} className="flex items-center gap-compact text-body text-fg">
                <Kbd keys={s.keys} className="shrink-0" />
                <span className="min-w-0">{s.label}</span>
              </li>
            ))}
            <li className="flex items-center gap-compact text-body text-fg">
              <Kbd keys={LIST} className="shrink-0" />
              <span className="min-w-0">Этот список</span>
            </li>
          </ul>
        </Modal>
      </ListContext.Provider>
    </ShortcutContext.Provider>
  )
}

const ListContext = createContext<ListState | null>(null)

export interface ShortcutListButtonProps {
  className?: string
}

/**
 * «Клавиши» — открыть список клавиш (то же делает «?»); ставится в ряд шапки того, к чему клавиши относятся, а не отдельной
 * строкой. Слово видно всегда (Е2): голый значок клавиатуры у края не читается.
 */
export function ShortcutListButton({ className }: ShortcutListButtonProps) {
  const list = useContext(ListContext)
  const show = useCallback(() => list?.setOpen(true), [list])
  return (
    <Button kind="ghost" size="sm" renderIcon={Keyboard} onClick={show} className={cx('shrink-0', className)}>
      Клавиши
    </Button>
  )
}
export { useShortcut } from '../lib/shortcuts'
