/**
 * Список строк своего вида (Carbon: ContainedList, ContainedListItem): подпись списка (`label`) и действие у неё
 * (`action`), строки — `ContainedListItem` детьми, в порядке данных; группы — `ContainedListGroup`.
 * - У строки три места (А7): заголовок (`title` — имя, кто), текст (дети — содержимое человека, основным кеглем) и сведения
 *   (`meta` — время, состояние, метка). Кегль выбирает место, а не экран: подписью содержимое не сделать.
 * - Строки разделяет линия всегда (А4). Группу открывает заголовок на утопленной полосе с числом (`ContainedListGroup`); у группы
 *   нет своей прокрутки — прокрутка одна, у колонки.
 * - Строка с `onClick` — кнопка во всю строку (открыть карточку рядом или окно); открытая сейчас — `aria-current`
 *   (роль «выбрано», полоса слева).
 * - Действие строки (`action`, Б4) — одно видимое: малая кнопка с рамкой, значком и глаголом результата
 *   (`kind="secondary" size="sm" renderIcon`), остальное — в меню «⋯» (`OverflowMenu`). Проверка в разработке.
 * - Высота строки — `size` (sm 32 · md 40 · lg 48); без него — 48 на телефоне, 40 на ноутбуке.
 * Пусто, ошибка, загрузка и «Показать ещё» — сборкой рядом (StateView, SkeletonText, паттерн «Обрезка содержимого»).
 */
import { createContext, useContext, useId, type ElementType, type HTMLAttributes, type ReactNode } from 'react'
import { FOCUS } from '../lib/anatomy'
import { cx } from '../lib/cx'
import type { ContainedListKind, Size } from '../lib/vocab'
import { RowActions } from './Button'
import { Icon } from './Icon'

const HEIGHT: Record<Size, string> = { sm: 'min-h-dense', md: 'min-h-control', lg: 'min-h-touch' }
const rowHeight = (size?: Size) => (size ? HEIGHT[size] : 'min-h-touch md:min-h-control')
/** Высота строк и вид разделителей — от списка к строкам. */
const ListContext = createContext<{ size?: Size; inset: boolean }>({ inset: false })

export interface ContainedListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Подпись списка — его имя для читалки. Без видимой подписи имя списку даёт `aria-label`. */
  label?: ReactNode
  /** Действие у подписи: «Добавить», поиск по списку. */
  action?: ReactNode
  /** `on-page` — на странице (по умолчанию); `disclosed` — внутри другого слоя (меню, окно), подпись мельче. */
  kind?: ContainedListKind
  /** Разделители строк с отступом от края. */
  isInset?: boolean
  size?: Size
  children?: ReactNode
  className?: string
}

/** Список строк (Carbon: ContainedList). */
export function ContainedList({ label, action, kind = 'on-page', isInset = false, size, children, className, 'aria-label': name, ...rest }: ContainedListProps) {
  const id = useId()
  return (
    <div data-slot="contained-list" data-kind={kind} data-size={size} data-inset={isInset || undefined} className={cx('flex min-w-0 flex-col gap-items', className)} {...rest}>
      {label && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-items">
          <div id={`${id}-label`} data-part="title" className={kind === 'disclosed' ? 'text-caption text-fg-muted' : 'text-heading text-fg'}>
            {label}
          </div>
          {action}
        </div>
      )}
      {children && (
        <ul role="list" aria-labelledby={label ? `${id}-label` : undefined} aria-label={label ? undefined : name} className="m-0 list-none overflow-hidden rounded-surface border border-line bg-surface p-0">
          <ListContext.Provider value={{ size, inset: isInset }}>{children}</ListContext.Provider>
        </ul>
      )}
    </div>
  )
}

export interface ContainedListItemProps extends Omit<HTMLAttributes<HTMLLIElement>, 'onClick' | 'children' | 'title'> {
  /** Одно видимое действие — `Button kind="secondary" size="sm" renderIcon` — и/или меню «⋯» (`OverflowMenu`). */
  action?: ReactNode
  /** Заголовок строки: имя, кто — роль заголовка. */
  title?: ReactNode
  /** Сведения: время, состояние, метка — подписью справа от заголовка. */
  meta?: ReactNode
  children?: ReactNode
  disabled?: boolean
  /** Строка — кнопка во всю ширину. */
  onClick?: () => void
  /** Значок перед содержимым — компонент из входа пакета `/icons`. */
  renderIcon?: ElementType
  className?: string
}

/** Строка списка (Carbon: ContainedListItem). */
export function ContainedListItem({ action, title, meta, children, disabled = false, onClick, renderIcon: RenderIcon, className, ...rest }: ContainedListItemProps) {
  const { size, inset } = useContext(ListContext)
  const placed = title !== undefined || meta !== undefined
  const content = (
    <>
      {RenderIcon && <RenderIcon aria-hidden="true" className="size-icon shrink-0" />}
      {placed ? (
        <div className="flex min-w-0 flex-1 flex-col gap-tight">
          <div className="flex min-w-0 items-baseline gap-items">
            <span data-part="row-title" className="min-w-0 truncate text-heading">
              {title}
            </span>
            {meta !== undefined && (
              <span data-part="row-meta" className="ml-auto flex shrink-0 items-baseline gap-items text-caption tabular-nums text-fg-muted">
                {meta}
              </span>
            )}
          </div>
          {children !== undefined && children !== null && (
            <div data-part="row-text" className="min-w-0 text-body">
              {children}
            </div>
          )}
        </div>
      ) : (
        <div className="min-w-0 flex-1">{children}</div>
      )}
    </>
  )
  const pad = cx('flex min-w-0 flex-1 items-center gap-items px-compact py-items text-start text-body', placed && 'px-blocks', rowHeight(size))
  return (
    <li
      data-slot="contained-list-item"
      className={cx('relative flex min-w-0 items-center gap-items bg-surface aria-[current=true]:bg-selected', inset ? 'ds-rule-inset' : 'border-b border-line last:border-b-0', className)}
      {...rest}
    >
      {onClick ? (
        <button type="button" disabled={disabled} onClick={onClick} className={cx(pad, 'cursor-pointer text-fg hover:bg-hover disabled:cursor-not-allowed disabled:text-fg-disabled', FOCUS)}>
          {content}
        </button>
      ) : (
        <div className={cx(pad, disabled ? 'text-fg-disabled' : 'text-fg')}>{content}</div>
      )}
      {action && (
        <div className="flex shrink-0 items-center gap-tight pr-items">
          <RowActions>{action}</RowActions>
        </div>
      )}
    </li>
  )
}

export interface ContainedListGroupProps {
  /** Имя группы — заголовком на утопленной полосе. */
  label: ReactNode
  /** Сколько строк в группе — числом справа; `null` — не знаем, числа нет. */
  count?: number | null
  /** Группа раскрывается нажатием на заголовок: свёрнутая показывает только его. Без `onToggle` — всегда раскрыта. */
  expanded?: boolean
  onToggle?: () => void
  /** Сведения в заголовке группы после имени: срок, пояснение — подписью. */
  meta?: ReactNode
  /** Действие над всей группой («Закрыть все») — у заголовка справа, видно и у свёрнутой (как действие у подписи `ContainedList`). */
  action?: ReactNode
  children?: ReactNode
}

/**
 * Группа строк в одном списке (А4): заголовок на утопленной полосе с числом, строки — те же `ContainedListItem`. Своей прокрутки
 * и своей коробки у группы нет — места для них в свойствах нет (`className` не берётся): прокручивается колонка целиком.
 */
export function ContainedListGroup({ label, count = null, expanded = true, onToggle, meta, action, children }: ContainedListGroupProps) {
  const id = useId()
  const head = (
    <>
      {onToggle && <Icon name={expanded ? 'chevron-down' : 'chevron-right'} />}
      <span id={`${id}-label`} className="min-w-0 truncate text-heading text-fg">
        {label}
      </span>
      {meta !== undefined && <span className="min-w-0 truncate text-caption text-fg-muted">{meta}</span>}
      {count !== null && <span className="ml-auto shrink-0 text-caption tabular-nums text-fg">{count}</span>}
    </>
  )
  const bar = 'flex min-h-dense w-full min-w-0 items-center gap-items border-b border-line bg-canvas px-blocks text-start'
  return (
    <li data-slot="contained-list-group" data-expanded={expanded} className="m-0 list-none border-b border-line last:border-b-0">
      <div className="flex min-w-0 items-stretch bg-canvas">
        {onToggle ? (
          <button type="button" aria-expanded={expanded} onClick={onToggle} className={cx(bar, 'cursor-pointer hover:bg-hover', FOCUS)}>
            {head}
          </button>
        ) : (
          <div className={bar}>{head}</div>
        )}
        {action && <div className="flex shrink-0 items-center border-b border-line pr-items">{action}</div>}
      </div>
      {expanded && (
        <ul role="list" aria-labelledby={`${id}-label`} className="m-0 list-none p-0">
          {children}
        </ul>
      )}
    </li>
  )
}
