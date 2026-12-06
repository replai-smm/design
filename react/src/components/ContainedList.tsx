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
 *   (`kind="secondary" size="sm" renderIcon`), остальное — в меню «⋯» (`OverflowMenu`). Проверка в разработке. У строки с
 *   заголовком действие — своей колонкой справа у верха строки: длинный текст под кнопку не заходит, справка в конце текста
 *   остаётся у текста. На телефоне действие уходит своей строкой под содержимое: кнопка не съедает строку.
 * - Подробности строки (`details`) — раскрываются под ней нажатием на строку, шеврон в начале: числа и дела, которым тесно
 *   в справке «i». Строка с подробностями — кнопка раскрытия, другого нажатия у неё нет.
 * - Строка, которая ждёт действия человека («ответ не ушёл»), — на подложке тона (`tone`): важное видно среди обычных.
 *   Знак беды или внимания в строке и есть «ждёт человека»: такая строка без `tone` (или знак беды при `tone="warning"`)
 *   — ошибка в разработке. Глаз находит строку по подложке, а не по кнопке (Г1).
 * - Строка-переход (`navigates`) — шеврон в конце: видно, что строка открывается.
 * - Заголовок раскрытой группы липнет к верху колонки, пока её строки на экране; свёрнутые группы в конце списка липнут
 *   к низу колонки: в какой я группе и как дойти до следующих — видно при любой длине списка.
 * - Правка строки на месте (`ContainedListItemEdit`): поле и «Сохранить» видом главной, рядом «Отмена»; на кнопках — Enter и Esc,
 *   которых человек в поле и ждёт. Главная одна на состояние (П5): пока строку правят, главное действие экрана уступает.
 * - `kind="disclosed"` — список внутри другого слоя (панель, окно): своей коробки у него нет, только линии строк (А2).
 * - Высота строки — `size` (sm 32 · md 40 · lg 48); без него — 48 на телефоне, 40 на ноутбуке.
 * Пусто, ошибка и загрузка — сборкой рядом (StateView, SkeletonText); «Показать ещё» — `more` (паттерн «Обрезка содержимого»).
 */
import { Children, createContext, isValidElement, useContext, useId, useRef, useState, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode } from 'react'
import { FOCUS } from '../lib/anatomy'
import { cx, rule } from '../lib/cx'
import type { ContainedListKind, RowTone, Size } from '../lib/vocab'
import { ROW_TONE_BG, useRowToneMatchesMarks } from '../lib/rowTone'
import { Button, GroupActions, RowActions } from './Button'
import { Kbd } from '../lib/kbd'
import { TextInput } from './TextInput'
import { ChevronDown } from '../lib/icons.gen'
import { Icon } from './Icon'
import { SkeletonText } from './SkeletonText'

const HEIGHT: Record<Size, string> = { sm: 'min-h-dense', md: 'min-h-control', lg: 'min-h-touch' }
const rowHeight = (size?: Size) => (size ? HEIGHT[size] : 'min-h-touch md:min-h-control')
/** Высота строк и вид разделителей — от списка к строкам. */
const ListContext = createContext<{ size?: Size; inset: boolean; nobodyWaits: boolean }>({ inset: false, nobodyWaits: false })
/** Свёрнутая группа в конце списка: сколько свёрнутых групп под ней — от этого её место у низа колонки. */
const GroupStackContext = createContext<number | null>(null)

/** Свёрнутые группы подряд в конце списка — каждой её место снизу; остальные дети — как есть. */
function stackTrailingGroups(children: ReactNode): ReactNode {
  const items = Children.toArray(children)
  let below = 0
  for (let i = items.length - 1; i >= 0; i--) {
    const el = items[i]
    if (!isValidElement<ContainedListGroupProps>(el) || el.type !== ContainedListGroup || el.props.expanded !== false) break
    items[i] = (
      <GroupStackContext.Provider key={el.key} value={below}>
        {el}
      </GroupStackContext.Provider>
    )
    below += 1
  }
  return items
}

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
  /**
   * Показана не вся выборка (паттерн «Обрезка содержимого»): под списком «Показаны N из M» и малая кнопка с рамкой
   * «Показать ещё» (Б2: текст без рамки за кнопку не читается). Без `onMore` — только число: больше показать нельзя.
   */
  more?: { shown: number; total: number; onMore?: () => void }
  /**
   * Ждать здесь некого — работа остановлена намеренно (в архиве, выключено). Строки такого списка без подложки тона
   * и без знака беды или внимания: беда там, где делать нечего, зовёт человека зря (слово Саши 06.12 (г), Г1).
   */
  nobodyWaits?: boolean
  children?: ReactNode
  className?: string
}

/** Коробка списка — одно место для списка и его скелета: загрузка той же формы, что список. */
function listBox(kind: ContainedListKind) {
  // clip, а не hidden: hidden делает список прокруткой, и заголовки групп перестают липнуть к колонке
  return cx('m-0 list-none bg-surface p-0', kind === 'disclosed' ? 'border-y border-line' : 'overflow-clip rounded-surface border border-line')
}

/** Список строк (Carbon: ContainedList). */
export function ContainedList({ label, action, kind = 'on-page', isInset = false, size, more, nobodyWaits = false, children, className, 'aria-label': name, ...rest }: ContainedListProps) {
  const id = useId()
  // Два числа об одной выборке не спорят (Д2): показанных не больше, чем всего.
  rule(!more || more.shown <= more.total, `«Показаны ${more?.shown} из ${more?.total}»: показанных больше, чем всего — числа из разных выборок`)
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
        <ul
          role="list"
          aria-labelledby={label ? `${id}-label` : undefined}
          aria-label={label ? undefined : name}
          className={listBox(kind)}
        >
          <ListContext.Provider value={{ size, inset: isInset, nobodyWaits }}>{stackTrailingGroups(children)}</ListContext.Provider>
        </ul>
      )}
      {more && more.shown < more.total && (
        <div data-part="more" className="flex flex-col items-center gap-tight py-items">
          <p className="text-caption text-fg-muted">
            Показаны {more.shown} из {more.total}
          </p>
          {more.onMore && (
            <Button kind="secondary" size="sm" renderIcon={ChevronDown} onClick={more.onMore}>
              Показать ещё
            </Button>
          )}
        </div>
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
  /** Строка ждёт действия человека — подложка тона: `danger` — беда («ответ не ушёл»), `warning` — внимание. */
  tone?: RowTone
  /** Строка открывает другое место — шеврон в конце (только с `onClick`). */
  navigates?: boolean
  /**
   * Подробности строки — раскрываются под ней нажатием на строку (шеврон в начале, `aria-expanded`): числа, шаги, дела.
   * Строка с подробностями сама — кнопка раскрытия, поэтому `onClick` и `navigates` с ними не бывают.
   */
  details?: ReactNode
  /** Подробности раскрыты с самого начала. */
  defaultExpanded?: boolean
  className?: string
}

/** Строка списка (Carbon: ContainedListItem). */
export function ContainedListItem({ action, title, meta, children, disabled = false, onClick, renderIcon: RenderIcon, tone, navigates = false, details, defaultExpanded = false, className, ...rest }: ContainedListItemProps) {
  rule(!navigates || Boolean(onClick), 'строка-переход (navigates) — с onClick: без него она никуда не ведёт')
  const expandable = details !== undefined && details !== null
  rule(!expandable || !onClick, 'строка с подробностями (details) сама раскрывается — onClick у неё не бывает: у строки одно нажатие')
  const { size, inset, nobodyWaits } = useContext(ListContext)
  const [expanded, setExpanded] = useState(defaultExpanded)
  const detailsId = useId()
  const placed = title !== undefined || meta !== undefined
  const row = useRef<HTMLLIElement | null>(null)
  useRowToneMatchesMarks(row, tone, nobodyWaits)
  const content = (
    <>
      {expandable && <Icon name={expanded ? 'chevron-down' : 'chevron-right'} className="shrink-0 text-fg-muted" />}
      {RenderIcon && <RenderIcon aria-hidden="true" className="size-icon shrink-0" />}
      {placed ? (
        <div className="flex min-w-0 flex-1 flex-col gap-tight">
          <div className="flex min-w-0 items-baseline gap-items">
            {/* Имя сжимается последним: держит свою ширину (не шире строки), а сведение забирает остаток и обрезается первым. */}
            <span data-part="row-title" className="max-w-full shrink-0 truncate text-heading">
              {title}
            </span>
            {meta !== undefined && (
              <span data-part="row-meta" className="ml-auto min-w-0 space-x-items truncate text-caption tabular-nums text-fg-muted">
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
      {navigates && <Icon name="chevron-right" className="shrink-0 text-fg-muted" />}
    </>
  )
  const pad = cx('flex min-w-0 flex-1 items-center gap-items px-compact py-items text-start text-body', placed && 'px-blocks', rowHeight(size))
  const press = onClick ?? (expandable ? () => setExpanded((v) => !v) : undefined)
  return (
    <li
      ref={row}
      data-slot="contained-list-item"
      data-tone={tone}
      // Действие — своей колонкой справа у верха строки: текст под кнопку не заходит. На телефоне колонке не хватает места —
      // действие уходит своей строкой под содержимое и строку не съедает.
      className={cx('relative min-w-0 aria-[current=true]:bg-selected', tone ? ROW_TONE_BG[tone] : 'bg-surface', inset ? 'ds-rule-inset' : 'border-b border-line last:border-b-0', className)}
      {...rest}
    >
      {/* Наведение на строку заливает её шапку целиком, вместе с колонкой действия: кнопка действия — часть строки, а не чужая. */}
      <div data-part="row-head" className={cx('flex min-w-0 flex-wrap gap-x-items md:flex-nowrap has-[[data-part=row-press]:enabled:hover]:bg-hover', placed ? 'items-start' : 'items-center')}>
        {press ? (
          <button type="button" data-part="row-press" disabled={disabled} onClick={press} aria-expanded={expandable ? expanded : undefined} aria-controls={expandable ? detailsId : undefined} className={cx(pad, 'cursor-pointer text-fg disabled:cursor-not-allowed disabled:text-fg-disabled', FOCUS)}>
            {content}
          </button>
        ) : (
          <div className={cx(pad, disabled ? 'text-fg-disabled' : 'text-fg')}>{content}</div>
        )}
        {action && (
          <div data-part="row-action" className={cx('flex shrink-0 items-center gap-tight pr-items', placed ? 'basis-full pb-items pl-blocks md:basis-auto md:pt-tight md:pb-0 md:pl-0' : '')}>
            <RowActions>{action}</RowActions>
          </div>
        )}
      </div>
      {expandable && expanded && (
        <div id={detailsId} data-part="row-details" className="px-blocks pb-items pl-sections text-body text-fg">
          {details}
        </div>
      )}
    </li>
  )
}

export interface ContainedListItemEditProps {
  /** id поля: по нему подпись и ошибка связаны с полем. */
  id: string
  /** Что правят: «Переименовать тему «доставка»» — имя формы и подпись поля для читалки. */
  labelText: string
  value: string
  onChange(value: string): void
  /** Enter или «Сохранить». */
  onSave(): void
  /** Esc или «Отмена». */
  onCancel(): void
  /** Сохраняется — «Сохранить» гаснет, второй раз не нажать. */
  saving?: boolean
  maxLength?: number
  /** Что не так со значением — под полем словами («Назовите тему»). */
  invalidText?: string
}

/** Строка списка в режиме правки на месте: поле, «Сохранить» (Enter) и «Отмена» (Esc). */
export function ContainedListItemEdit({ id, labelText, value, onChange, onSave, onCancel, saving = false, maxLength, invalidText }: ContainedListItemEditProps) {
  const { inset } = useContext(ListContext)
  return (
    <li data-slot="contained-list-item-edit" className={cx('flex min-w-0 bg-surface px-compact py-items', inset ? 'ds-rule-inset' : 'border-b border-line last:border-b-0')}>
      {/* Имя у поля, а не у формы: читалка не называет одно и то же дважды */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSave()
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return
          e.preventDefault()
          e.stopPropagation()
          onCancel()
        }}
        className="flex min-w-0 flex-1 items-start gap-items"
      >
        <TextInput
          id={id}
          labelText={labelText}
          hideLabel
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={maxLength}
          invalid={Boolean(invalidText)}
          invalidText={invalidText}
          autoFocus
          className="flex-1"
        />
        <Button kind="primary" type="submit" disabled={saving}>
          Сохранить
          <Kbd keys={['Enter']} />
        </Button>
        <Button kind="secondary" onClick={onCancel}>
          Отмена
          <Kbd keys={['Esc']} />
        </Button>
      </form>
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
  /** Действие над всей группой («Закрыть все») — у заголовка справа, видно и у свёрнутой: малая кнопка с рамкой
   * (`size="sm"`, не текст), подтверждение на месте — тоже кнопками. Проверка в разработке. */
  action?: ReactNode
  children?: ReactNode
}

/**
 * Группа строк в одном списке (А4): заголовок на утопленной полосе с числом, строки — те же `ContainedListItem`. Своей прокрутки
 * и своей коробки у группы нет — места для них в свойствах нет (`className` не берётся): прокручивается колонка целиком.
 */
export function ContainedListGroup({ label, count = null, expanded = true, onToggle, meta, action, children }: ContainedListGroupProps) {
  const id = useId()
  const below = useContext(GroupStackContext)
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
  const bar = 'flex h-dense w-full min-w-0 items-center gap-items bg-canvas px-blocks text-start'
  // Свёрнутая в конце списка — у низа колонки, над ней — те, что ниже: заголовок (h-dense) и линия над ним.
  const pinned: CSSProperties | undefined = below === null ? undefined : { bottom: `calc(${below} * (var(--ds-size-dense) + 1px))` }
  return (
    <li data-slot="contained-list-group" data-expanded={expanded} style={pinned} className={cx('m-0 list-none border-t border-line first:border-t-0', pinned && 'sticky z-10')}>
      <div data-part="group-head" className={cx('flex min-w-0 items-stretch bg-canvas has-[[data-part=group-press]:hover]:bg-hover', expanded && 'sticky top-0 z-10')}>
        {onToggle ? (
          <button type="button" data-part="group-press" aria-expanded={expanded} onClick={onToggle} className={cx(bar, 'cursor-pointer', FOCUS)}>
            {head}
          </button>
        ) : (
          <div className={bar}>{head}</div>
        )}
        {action && (
          <div className="flex shrink-0 items-center gap-items pr-items">
            <GroupActions>{action}</GroupActions>
          </div>
        )}
      </div>
      {expanded && (
        <ul role="list" aria-labelledby={`${id}-label`} className="m-0 list-none border-t border-line p-0">
          {children}
        </ul>
      )}
    </li>
  )
}

export interface ContainedListSkeletonProps {
  /** Сколько строк-заглушек: столько, сколько обычно видно, а не одна строка «Загрузка…». */
  rowCount?: number
  /** У строк есть текст под заголовком — заглушка в две строки. */
  withText?: boolean
  /** Подпись списка, если она известна до данных. */
  label?: ReactNode
  kind?: ContainedListKind
  size?: Size
  /** Что грузится — для читалки. */
  'aria-label'?: string
}

/**
 * Место списка при загрузке — та же форма (паттерн «Загрузка», как `DataTableSkeleton` у таблицы): та же коробка и линии строк,
 * в строке — заглушка заголовка (и текста). Коробка берётся из того же места, что у списка: скелет не разойдётся с ним видом.
 */
export function ContainedListSkeleton({ rowCount = 5, withText = false, label, kind = 'on-page', size, 'aria-label': name = 'Загружается' }: ContainedListSkeletonProps) {
  return (
    <div data-slot="contained-list-skeleton" data-kind={kind} aria-busy="true" aria-label={name} className="flex min-w-0 flex-col gap-items">
      {label && <div className={kind === 'disclosed' ? 'text-caption text-fg-muted' : 'text-heading text-fg'}>{label}</div>}
      <ul role="list" className={listBox(kind)}>
        {Array.from({ length: rowCount }, (_, i) => (
          <li key={i} data-part="skeleton-row" className={cx('flex min-w-0 flex-col justify-center gap-tight border-b border-line px-blocks py-items last:border-b-0', rowHeight(size))}>
            <SkeletonText width={i % 2 ? '40%' : '55%'} />
            {withText && <SkeletonText width="80%" />}
          </li>
        ))}
      </ul>
    </div>
  )
}
