/**
 * Кнопка, набор кнопок и кнопка-значок — по Carbon (Button, ButtonSet, IconButton): `kind` по умолчанию `primary`.
 * «Одна главная на поверхность» (П5) держит проверка в разработке (`rule()` бросает):
 * - на поверхности (страница, окно, карточка решения — `SurfaceProvider`) вторая `kind="primary"` — ошибка;
 * - в одном `ButtonSet` опасная кнопка (`danger…`) рядом с главной — ошибка (П10), две главные — ошибка;
 * - в строке списка и таблицы (Б4) — одно видимое действие: малая с рамкой и значком (`secondary`, `sm`, `renderIcon`),
 *   остальное — меню «Ещё»; набора кнопок в строке нет.
 * Виды: главная — инверсия (чёрная в светлой, белая в тёмной); `secondary` — тихая с рамкой; `tertiary` — рамка цвета
 * главной; `ghost` — без рамки (инструмент, строка); `danger` — заливка тона «опасно», `danger--tertiary` — рамка,
 * `danger--ghost` — слово. Значок — `renderIcon` (компонент из входа пакета `/icons`) после слова, как у Carbon;
 * значок без слова — `IconButton` с обязательной подписью `label` (подсказка и имя для читалки). Высота — `size`:
 * sm 32 · md 40 · lg 48; без `size` — 48 на телефоне и 40 на ноутбуке. Занятость — не свойство кнопки:
 * `InlineLoading` на её месте (паттерн «Загрузка»).
 */
import { createContext, forwardRef, useCallback, useContext, useId, useLayoutEffect, useRef, type ButtonHTMLAttributes, type ElementType, type HTMLAttributes, type ReactNode } from 'react'
import { CONTROL, DENSE, FAST, FOCUS } from '../lib/anatomy'
import { cx, rule } from '../lib/cx'
import { ColumnHeaderContext } from '../lib/place'
import { BUTTON_KINDS, SIZES, isDangerKind, type ButtonKind, type IconButtonKind, type PopoverAlignment, type Size } from '../lib/vocab'
import { useShortcut } from '../lib/shortcuts'
import { Kbd } from '../lib/kbd'
import { useSurface } from './layout'
import { Tooltip } from './Tooltip'

const KIND: Record<ButtonKind, string> = {
  primary: 'border border-inverse bg-inverse text-fg-inverse hover:border-inverse-hover hover:bg-inverse-hover',
  secondary: 'border border-line-strong bg-transparent text-fg hover:bg-hover',
  tertiary: 'border border-inverse bg-transparent text-fg hover:bg-inverse hover:text-fg-inverse',
  ghost: 'border border-transparent bg-transparent text-fg hover:bg-hover',
  danger: 'border border-danger bg-danger text-fg-inverse hover:border-danger-fg hover:bg-danger-fg',
  'danger--primary': 'border border-danger bg-danger text-fg-inverse hover:border-danger-fg hover:bg-danger-fg',
  'danger--tertiary': 'border border-danger bg-transparent text-danger-fg hover:bg-danger-bg',
  'danger--ghost': 'border border-transparent bg-transparent text-danger-fg hover:bg-danger-bg',
}
/**
 * Выключенная кнопка остаётся своего вида, только приглушённой: залитая (главная, опасная) — заливка цвета «выключено»,
 * с рамкой и без — рамка тихая, слово серое. Иначе выключенная главная выглядит слабее «Отмены» рядом, и человек не узнаёт
 * в ней главное действие.
 */
const FILLED_OFF =
  'disabled:border-fg-disabled disabled:bg-fg-disabled disabled:text-fg-inverse aria-disabled:border-fg-disabled aria-disabled:bg-fg-disabled aria-disabled:text-fg-inverse'
const QUIET_OFF =
  'disabled:border-line disabled:bg-transparent disabled:text-fg-disabled aria-disabled:border-line aria-disabled:bg-transparent aria-disabled:text-fg-disabled'
const OFF: Record<ButtonKind, string> = {
  primary: FILLED_OFF,
  danger: FILLED_OFF,
  'danger--primary': FILLED_OFF,
  secondary: QUIET_OFF,
  tertiary: QUIET_OFF,
  ghost: 'disabled:bg-transparent disabled:text-fg-disabled aria-disabled:bg-transparent aria-disabled:text-fg-disabled',
  'danger--tertiary': QUIET_OFF,
  'danger--ghost': 'disabled:bg-transparent disabled:text-fg-disabled aria-disabled:bg-transparent aria-disabled:text-fg-disabled',
}
const BASE =
  `inline-flex items-center justify-center gap-items rounded-control text-body whitespace-nowrap no-underline cursor-pointer ${FAST} ${FOCUS} ` +
  'disabled:cursor-not-allowed aria-disabled:cursor-not-allowed'
const HEIGHT: Record<Size, string> = { sm: DENSE, md: 'min-h-control', lg: 'min-h-touch' }
const SQUARE: Record<Size, string> = { sm: 'w-dense', md: 'w-control', lg: 'w-touch' }

/**
 * Строка списка или таблицы (Б4): одно видимое действие — малая кнопка с рамкой и значком (`secondary`, `sm`, `renderIcon`),
 * остальное — меню «Ещё» (`IconButton kind="ghost"` у `OverflowMenu`). Счёт видимых кнопок — на строку.
 */
export interface RowState {
  buttons: Set<string>
}
export const RowContext = createContext<RowState | null>(null)

/** Действия одной строки: свой счёт видимых кнопок (Б4 — одна на виду, остальное в меню). */
export function RowActions({ children }: { children?: ReactNode }) {
  const state = useRef<RowState>({ buttons: new Set() })
  return <RowContext.Provider value={state.current}>{children}</RowContext.Provider>
}

/**
 * Действие над группой строк (заголовок `ContainedListGroup`, «Закрыть все»): массовое действие — малая кнопка с рамкой,
 * а не текст; подтверждение на месте — тоже кнопками, и «Отмена» рядом — тоже с рамкой (`secondary`, Б2): без рамки она тонет
 * рядом с красной «Да, закрыть».
 */
const GroupContext = createContext(false)

export function GroupActions({ children }: { children?: ReactNode }) {
  return <GroupContext.Provider value>{children}</GroupContext.Provider>
}

const GROUP_KINDS: ButtonKind[] = ['secondary', 'tertiary', 'danger', 'danger--tertiary']

/** Набор кнопок: кто в нём главный и кто опасный. */
interface SetState {
  primaries: Set<string>
  dangers: Set<string>
}
const SetContext = createContext<SetState | null>(null)

function checkSize(size: Size | undefined) {
  rule(size === undefined || SIZES.includes(size), `размера «${String(size)}» нет: sm 32 · md 40 · lg 48 (xs, xl, 2xl — меньше цели пальца или без нужды)`)
}

/** Главная и опасная кнопка отмечаются на поверхности и в наборе — так держатся П5 и П10. */
function useKindRules(kind: ButtonKind, row?: { size?: Size; hasIcon: boolean; iconOnly: boolean }) {
  const surface = useSurface()
  const set = useContext(SetContext)
  const inRow = useContext(RowContext)
  const inGroup = useContext(GroupContext)
  const id = useId()
  if (inGroup && row && !row.iconOnly)
    rule(
      row.size === 'sm' && GROUP_KINDS.includes(kind),
      `действие над группой — малая кнопка с рамкой (size="sm", ${GROUP_KINDS.join(' · ')}), а не «${kind}»${row.size === 'sm' ? '' : ` размера ${String(row.size ?? 'md')}`}: массовое действие не похоже на переход`,
    )
  rule(BUTTON_KINDS.includes(kind), `вида кнопки «${String(kind)}» нет: ${BUTTON_KINDS.join(' · ')}`)
  if (inRow && row?.iconOnly) rule(kind === 'ghost', `в строке кнопка-значок — только меню «Ещё» (kind="ghost"), а не «${kind}» (Б4)`)
  if (inRow && row && !row.iconOnly)
    rule(
      kind === 'secondary' && row.size === 'sm' && row.hasIcon,
      `действие в строке — малая кнопка с рамкой, значком и глаголом: kind="secondary" size="sm" renderIcon, а не «${kind}»${row.hasIcon ? '' : ' без значка'} (Б4)`,
    )
  useLayoutEffect(() => {
    if (!inRow || !row || row.iconOnly) return
    inRow.buttons.add(id)
    rule(inRow.buttons.size <= 1, 'в строке второе видимое действие (Б4): одно на виду, остальные — в меню «Ещё» (OverflowMenu)')
    return () => {
      inRow.buttons.delete(id)
    }
  }, [inRow, row?.iconOnly, id])
  const primary = kind === 'primary'
  const danger = isDangerKind(kind)
  useLayoutEffect(() => {
    if (!primary || !surface) return
    surface.primaries.add(id)
    rule(surface.primaries.size <= 1, `на поверхности «${surface.name}» вторая главная кнопка (П5): одна главная на состояние экрана`)
    return () => {
      surface.primaries.delete(id)
    }
  }, [primary, surface, id])
  useLayoutEffect(() => {
    if (!set || !(primary || danger)) return
    ;(primary ? set.primaries : set.dangers).add(id)
    rule(set.primaries.size <= 1, 'в наборе кнопок две главные (П5): главная одна')
    rule(!(set.primaries.size && set.dangers.size), 'опасное действие рядом с главным (П10): унесите его в меню «…» или в окно подтверждения')
    return () => {
      set.primaries.delete(id)
      set.dangers.delete(id)
    }
  }, [primary, danger, set, id])
}

interface ButtonCommon {
  /** Вид (Carbon: kind); по умолчанию `primary` — главная, одна на поверхность. */
  kind?: ButtonKind
  /** sm 32 · md 40 · lg 48; без него — 48 на телефоне, 40 на ноутбуке. */
  size?: Size
  /** Ссылка видом кнопки: `<a href>`. */
  href?: string
  target?: string
  rel?: string
}

export interface ButtonProps extends ButtonCommon, ButtonHTMLAttributes<HTMLButtonElement> {
  /** Значок после слова — компонент значка (`renderIcon={Add}` из входа пакета `/icons`). */
  renderIcon?: ElementType
  /**
   * Клавиша действия (расширение сверх Carbon, Е1): видна на кнопке, нажимает её и попадает в список «?» со словом кнопки.
   * ['E'], ['Ctrl', 'Enter']. Нужен `ShortcutProvider` вокруг приложения.
   */
  shortcut?: string[]
  /** Слово для списка «?», если слово кнопки — не строка. */
  shortcutLabel?: string
  /**
   * Уточнение после слова — срок или число, к которому относится действие (Б4): «Исправить · 35 мин». Тише слова, внутри
   * кнопки: голый срок рядом с кнопками не говорит, к какой он относится.
   */
  note?: ReactNode
}

/** Действие по нажатию (Carbon: Button). */
export const Button = forwardRef<HTMLButtonElement & HTMLAnchorElement, ButtonProps>(function Button(
  { kind = 'primary', size, href, target, rel, renderIcon: RenderIcon, shortcut, shortcutLabel, note, className, children, type, disabled, ...rest },
  ref,
) {
  checkSize(size)
  const own = useRef<HTMLButtonElement & HTMLAnchorElement | null>(null)
  const setRef = useCallback(
    (el: (HTMLButtonElement & HTMLAnchorElement) | null) => {
      own.current = el
      if (typeof ref === 'function') ref(el)
      else if (ref) ref.current = el
    },
    [ref],
  )
  useShortcut(shortcut, shortcutLabel ?? (typeof children === 'string' ? children : ''), () => own.current?.click(), !disabled)
  rule(!RenderIcon || (children !== undefined && children !== null && children !== false), 'значок без слова — IconButton с подписью label, а не Button')
  useKindRules(kind, { size, hasIcon: Boolean(RenderIcon), iconOnly: false })
  const cls = cx(BASE, KIND[kind], OFF[kind], size ? HEIGHT[size] : CONTROL, size === 'sm' ? 'px-compact' : 'px-blocks', className)
  const body = (
    <>
      {children}
      {note !== undefined && note !== null && (
        <span data-part="note" className={cx('text-caption', disabled ? undefined : 'text-fg-muted')}>
          · {note}
        </span>
      )}
      {RenderIcon && <RenderIcon aria-hidden="true" className="size-icon shrink-0" />}
      {shortcut && <Kbd keys={shortcut} />}
    </>
  )
  return href !== undefined ? (
    <a ref={setRef} href={disabled ? undefined : href} target={target} rel={rel} aria-disabled={disabled || undefined} data-slot="button" data-kind={kind} className={cls} {...(rest as HTMLAttributes<HTMLAnchorElement>)}>
      {body}
    </a>
  ) : (
    <button ref={setRef} data-slot="button" data-kind={kind} aria-keyshortcuts={shortcut?.join('+')} className={cls} type={type ?? 'button'} disabled={disabled} {...rest}>
      {body}
    </button>
  )
})

export interface IconButtonProps extends ButtonCommon, Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  kind?: IconButtonKind
  /** Подпись: подсказка у значка и имя кнопки для читалки — обязательна. */
  label: ReactNode
  /** Значок — `<Close />` из входа пакета `/icons`. */
  children: ReactNode
  /** Где подсказка относительно кнопки; по умолчанию сверху. */
  align?: PopoverAlignment
  /** Задержка подсказки, мс. */
  enterDelayMs?: number
  /** Подсказка открыта при показе. */
  defaultOpen?: boolean
}

/** Кнопка-значок без слова (Carbon: IconButton): квадрат высоты кнопки, подпись — подсказкой и для читалки. */
export const IconButton = forwardRef<HTMLButtonElement & HTMLAnchorElement, IconButtonProps>(function IconButton(
  { kind = 'primary', size, label, align = 'top', enterDelayMs, defaultOpen, href, target, rel, className, children, type, disabled, ...rest },
  ref,
) {
  checkSize(size)
  rule(label !== undefined && label !== null && label !== '', 'у кнопки-значка нет подписи label: читалка не узнает, что она делает')
  rule(!useContext(ColumnHeaderContext), `в шапке колонки кнопка-значок «${String(label)}» (Е2): без наведения не понять, что она делает, — Button со словом и значком (renderIcon)`)
  useKindRules(kind, { size, hasIcon: true, iconOnly: true })
  const cls = cx(BASE, KIND[kind], OFF[kind], size ? cx(HEIGHT[size], SQUARE[size]) : cx(CONTROL, 'w-touch md:w-control'), 'shrink-0', className)
  return (
    <Tooltip label={label} align={align} enterDelayMs={enterDelayMs} defaultOpen={defaultOpen}>
      {href !== undefined ? (
        <a ref={ref} href={disabled ? undefined : href} target={target} rel={rel} aria-disabled={disabled || undefined} data-slot="button" data-kind={kind} className={cls} {...(rest as HTMLAttributes<HTMLAnchorElement>)}>
          {children}
        </a>
      ) : (
        <button ref={ref} data-slot="button" data-kind={kind} className={cls} type={type ?? 'button'} disabled={disabled} {...rest}>
          {children}
        </button>
      )}
    </Tooltip>
  )
})

export interface ButtonSetProps extends HTMLAttributes<HTMLDivElement> {
  /** Столбцом во всю ширину; без него — в ряд (на телефоне — одним рядом поровну). */
  stacked?: boolean
}

/**
 * Набор кнопок (Carbon: ButtonSet): дети — кнопки по порядку, главная (или залитая опасная) — первой слева, как в формах и в
 * окне (В5, слово Саши 06.12; у Carbon — последней). Главная одна, опасной рядом с главной нет — проверка в разработке.
 * В строке списка набора нет. Единственное исключение В5 — «Отправить» в поле ответа (`ReplyBox`): строка письма,
 * «Отправить» в её конце; исключение держит устройство — набор поля ответа свой (`SendButtonSet`), экрану он не дан.
 */
export function ButtonSet(props: ButtonSetProps) {
  return <OrderedSet {...props} primaryAt="first" />
}

/** Набор поля ответа: «Отправить» — последней, в конце строки письма. Только для `ReplyBox` — из пакета не выходит. */
export function SendButtonSet(props: ButtonSetProps) {
  return <OrderedSet {...props} primaryAt="last" />
}

/** Главная набора — залитая: `primary` или опасная вместо неё (`danger`); тихие красные — не главные. */
const MAIN_KINDS: readonly ButtonKind[] = ['primary', 'danger']

function OrderedSet({ stacked = false, primaryAt, className, children, ...rest }: ButtonSetProps & { primaryAt: 'first' | 'last' }) {
  const inRow = useContext(RowContext)
  const nested = useContext(SetContext)
  rule(!inRow, 'в строке списка нет набора кнопок (Б4): одно действие на виду, остальные — в меню «Ещё»')
  rule(!nested, 'набор кнопок внутри другого набора: у набора одна главная')
  const state = useRef<SetState>({ primaries: new Set(), dangers: new Set() })
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const buttons = [...(box.current?.querySelectorAll<HTMLElement>('[data-slot="button"]') ?? [])]
    const main = buttons.findIndex((b) => MAIN_KINDS.includes(b.dataset.kind as ButtonKind))
    if (main < 0) return
    rule(
      main === (primaryAt === 'first' ? 0 : buttons.length - 1),
      primaryAt === 'first'
        ? 'главная кнопка набора — первой слева (В5, слово Саши 06.12): глаз идёт слева направо и первой встречает главное дело'
        : '«Отправить» поля ответа — последней, в конце строки письма',
    )
  })
  return (
    <SetContext.Provider value={state.current}>
      <div
        ref={box}
        role="group"
        data-slot="button-set"
        data-stacked={stacked || undefined}
        className={cx('flex min-w-0 gap-items', stacked ? 'flex-col *:w-full' : 'flex-row flex-wrap items-center max-md:*:flex-1', className)}
        {...rest}
      >
        {children}
      </div>
    </SetContext.Provider>
  )
}
