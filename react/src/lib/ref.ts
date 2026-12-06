/**
 * Одна ссылка на элемент для своего и чужого `ref`: компонент держит элемент себе и отдаёт его тому, кто передал `ref`.
 * Очистку чужой функции-ссылки (React 19 — её возврат) зовёт при снятии элемента, иначе — `ref(null)`.
 */
import type { Ref, RefObject } from 'react'

export function joinRefs<T>(...refs: Array<Ref<T> | RefObject<T | null> | undefined>): (el: T | null) => () => void {
  return (el) => {
    const undo = refs.map((r) => {
      if (typeof r === 'function') {
        const cleanup = r(el)
        return typeof cleanup === 'function' ? cleanup : () => r(null)
      }
      if (r) {
        r.current = el
        return () => {
          r.current = null
        }
      }
      return () => {}
    })
    return () => undo.forEach((u) => u())
  }
}
