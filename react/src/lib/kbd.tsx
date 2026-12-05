/**
 * Знак клавиши внутри ДС: на кнопке с `shortcut` и в списке «?» (Е1). Продукту не отдаётся — нарисовать подсказку клавиши
 * отдельно от действия нечем. Цвет — цвет текста вокруг (на главной кнопке — инверсия), край — тем же цветом.
 */
import { cx } from './cx'

export interface KbdProps {
  /** Клавиши по порядку: ['Ctrl', 'Enter']. */
  keys: string[]
  className?: string
}

export function Kbd({ keys, className }: KbdProps) {
  return (
    <span data-slot="kbd" className={cx('inline-flex items-center gap-tight', className)}>
      {keys.map((k) => (
        <kbd key={k} className="inline-flex min-h-icon min-w-icon items-center justify-center rounded-control border border-current px-tight font-sans text-caption">
          {k}
        </kbd>
      ))}
    </span>
  )
}
