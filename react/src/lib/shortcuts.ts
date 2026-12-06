/**
 * Клавиши действий (Е1): одно место, где клавиша задаётся, работает и попадает в список «?». Задаёт её действие
 * (`Button shortcut`) или экран без кнопки (`useShortcut` — «J — следующая строка»). Показанная клавиша обязана работать:
 * без `ShortcutProvider` — ошибка в разработке.
 */
import { createContext, useContext, useEffect, useId, useRef, type RefObject } from 'react'
import { rule } from './cx'

export interface Shortcut {
  id: string
  /** Клавиши по порядку нажатия: ['J'], ['Ctrl', 'Enter']. Ctrl — это и Cmd на Mac. */
  keys: string[]
  /** Что сделает клавиша — словом: «Следующая задача», «Отправить». */
  label: string
  run: () => void
  /** Элемент действия (кнопка): по нему клавиша знает свой слой. Нет — клавиша экрана, её слой — страница. */
  at?: () => Element | null
}

export interface ShortcutRegistry {
  add(s: Shortcut): () => void
}

export const ShortcutContext = createContext<ShortcutRegistry | null>(null)

/** Совпало ли нажатие с клавишами: модификаторы — точно, главная — без учёта регистра и раскладки (по коду клавиши). */
export function matches(keys: string[], e: KeyboardEvent): boolean {
  const mods = new Set(keys.slice(0, -1).map((k) => k.toLowerCase()))
  const main = keys[keys.length - 1]!.toLowerCase()
  if (mods.has('ctrl') !== (e.ctrlKey || e.metaKey)) return false
  if (mods.has('shift') !== e.shiftKey) return false
  if (mods.has('alt') !== e.altKey) return false
  const pressed = e.key.toLowerCase()
  const code = e.code.toLowerCase()
  return pressed === main || code === `key${main}` || code === main
}

/** Слои поверх страницы: окно ДС и панель у левой панели (`SideNavPanel`) — обе держат фокус у себя. */
const LAYER = '[data-slot="modal"], [data-slot="side-nav-panel"]'

/** Слой, в котором стоит элемент: открытый слой ДС или страница (`null`). */
export const layerOf = (el: Element | null | undefined): Element | null => el?.closest(LAYER) ?? null

/**
 * Слой, в котором сейчас работает человек: слой с фокусом, иначе верхний открытый слой, иначе страница. Клавиша действует
 * только в нём — «E» кнопки за окном подтверждения не закрывает задачу, пока окно открыто.
 */
export function activeLayer(target: EventTarget | null): Element | null {
  const own = target instanceof Element ? layerOf(target) : null
  if (own) return own
  const open = document.querySelectorAll(LAYER)
  return open.length ? open[open.length - 1]! : null
}

/**
 * Задать клавишу действию: работает, пока компонент на экране и `enabled`, и только в своём слое — `at` (элемент действия)
 * внутри открытого окна; без `at` — на странице, когда окон нет.
 */
export function useShortcut(keys: string[] | undefined, label: string, run: () => void, enabled = true, at?: RefObject<Element | null>): void {
  const registry = useContext(ShortcutContext)
  const id = useId()
  const latest = useRef(run)
  latest.current = run
  rule(!keys || registry !== null, `клавиша «${keys?.join('+')}» без ShortcutProvider: показанная клавиша обязана работать и быть в списке «?» (Е1)`)
  rule(!keys || Boolean(label), 'у клавиши нет слова: подсказка говорит, что сделает клавиша (Е2)')
  const chord = keys?.join('+')
  useEffect(() => {
    if (!chord || !registry || !enabled) return
    return registry.add({ id, keys: chord.split('+'), label, run: () => latest.current(), at: at ? () => at.current : undefined })
  }, [registry, chord, label, enabled, id, at])
}
