/**
 * Всплывающая панель под кнопкой (Carbon: Popover, PopoverContent) — поверхность слоя с любым содержимым: выбор рамки,
 * короткая форма, дерево галочек. Управляемая: открыта, пока `open`; закрывает её тот, кто открыл (нажатие мимо, Esc —
 * у продукта, как у Carbon). Поверхность — край, фон, угол и тень слоя даёт только она (А3): экран своей не рисует.
 * Ширину берёт по содержимому до меры `narrow`; на телефоне и планшете (уже 1024) — во всю ширину окна под шапкой,
 * иначе панель под кнопкой у правого края уезжает за окно.
 */
import { createContext, useContext, type ComponentPropsWithRef, type HTMLAttributes, type ReactNode } from 'react'
import { SURFACE } from '../lib/anatomy'
import { cx, rule } from '../lib/cx'

const PopoverContext = createContext<{ open: boolean } | null>(null)

export interface PopoverProps extends ComponentPropsWithRef<'div'> {
  /** Открыта ли панель. */
  open: boolean
  /** Кнопка, которая открывает панель, и `PopoverContent`. */
  children?: ReactNode
}

/** Обёртка: кнопка и панель под ней. `ref` — на обёртку (нажатие мимо панели продукт ловит по ней). */
export function Popover({ open, className, children, ...rest }: PopoverProps) {
  return (
    <PopoverContext.Provider value={{ open }}>
      <div data-slot="popover" data-open={open || undefined} className={cx('min-w-0 lg:relative', className)} {...rest}>
        {children}
      </div>
    </PopoverContext.Provider>
  )
}

export interface PopoverContentProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
}

/** Сама панель: поверхность слоя под кнопкой. Вне `Popover` — ошибка в разработке. */
export function PopoverContent({ className, children, ...rest }: PopoverContentProps) {
  const ctx = useContext(PopoverContext)
  rule(ctx !== null, 'PopoverContent — только внутри Popover: панель стоит под своей кнопкой')
  if (!ctx?.open) return null
  return (
    <div
      data-slot="popover-content"
      className={cx(
        SURFACE,
        'shadow-raised fixed inset-x-tight top-touch z-30 mt-tight overflow-hidden lg:absolute lg:inset-x-auto lg:left-0 lg:top-full lg:z-20 lg:w-narrow',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}
