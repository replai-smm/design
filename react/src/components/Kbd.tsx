/**
 * Клавиша (подсказка клавиатуры): «J», «K», «Ctrl+Enter» рядом с действием — человек видит, что действие есть на клавише,
 * и учит её по ходу работы (Linear, Superhuman). Пары в Carbon нет. Клавиши — словами или буквой, не знаками.
 */
import { cx } from '../lib/cx'

export interface KbdProps {
  /** Клавиши по порядку: ['Ctrl', 'Enter']. */
  keys: string[]
  className?: string
}

export function Kbd({ keys, className }: KbdProps) {
  return (
    <span data-slot="kbd" className={cx('inline-flex items-center gap-tight', className)}>
      {keys.map((k) => (
        <kbd key={k} className="inline-flex min-h-icon min-w-icon items-center justify-center rounded-control bg-layer px-tight font-sans text-caption text-fg-muted">
          {k}
        </kbd>
      ))}
    </span>
  )
}
