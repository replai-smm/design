/**
 * Оболочка продукта (Carbon: UI Shell — Header, HeaderName, HeaderMenuButton, HeaderNavigation, HeaderMenuItem, HeaderGlobalBar, HeaderGlobalAction, HeaderPanel,
 * SideNav, SideNavItems, SideNavLink, SideNavDivider, SkipToContent). Конфигурация «шапка с левой панелью» (паттерн «Шапка и
 * навигация»): одна строка шапки на любой ширине, навигация продукта — столбиком слева.
 * - `Header` — шапка, всегда видна (липкая): слева кнопка меню · название · контекст продукта · разделы шапки словами
 *   (`HeaderNavigation`, `HeaderMenuItem`: раздел вне левой панели, например платформа над всеми организациями; открытый —
 *   `isActive`, `aria-current`), справа (`HeaderGlobalBar`) — системное: кнопки-значки (`HeaderGlobalAction`) открывают панель
 *   (`HeaderPanel`), а не ведут в раздел, — поэтому значок обязан назвать свою панель (`aria-controls`, держит тип).
 * - `SideNav` — левая панель продукта: от ширины `lg` (1024) стоит постоянно рядом с содержимым, уже — скрыта и открывается поверх
 *   страницы по `expanded` (затемнение под ней, Esc и нажатие мимо закрывают: `onOverlayClick`). Открытая поверх — забирает фокус на
 *   первый пункт и держит Tab внутри, закрытая — возвращает фокус туда, откуда её открыли. `HeaderMenuButton isCollapsible` в шапке
 *   прячется там, где панель постоянна. Имена пунктов уходят в панель, а не распирают шапку.
 * - `SideNavLink` — пункт: ссылка (`href`) или действие (`onClick`, без `href` — `<button>`); открытый — `isActive` (`aria-current`).
 *   `status` — знак состояния и слово справа от имени (Д1: знак — из словаря `IconIndicator`, цвет никогда не один);
 *   `panelExpanded` — пункт открывает панель поверх экрана, а не раздел (`aria-expanded`).
 * - `SideNavPanel` — панель поверх экрана у правого края левой панели (Д1): «что где происходит» без перехода. Esc, «Закрыть» и
 *   нажатие мимо закрывают (`onClose`); строки внутри ведут дальше сами.
 * - `SkipToContent` — первая ссылка страницы: «Перейти к основному содержимому» (WCAG 2.4.1). Переводит фокус сама, адрес не
 *   меняет: при роутере на хэше (`#/раздел`) переход по `#main-content` увёл бы на неизвестный маршрут.
 * Точка перелома — `lg` Tailwind (1024), одна на ДС (у Carbon 1056). Размер шапки — 48 px (`touch`), как цель пальца.
 */
import { forwardRef, useEffect, useRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ElementType, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { FAST, FOCUS } from '../lib/anatomy'
import { cx, rule } from '../lib/cx'
import { ICON_INDICATOR, ICON_INDICATOR_KINDS, type IconIndicatorKind } from '../lib/vocab'
import { Icon } from './Icon'
import { Close, Menu } from '../lib/icons.gen'
import { IconButton } from './Button'
import { activeLayer } from '../lib/shortcuts'

export interface HeaderProps extends HTMLAttributes<HTMLElement> {
  /** Имя ориентира `banner` для читалки — обязательно (у Carbon тоже). */
  'aria-label': string
  children?: ReactNode
}

/** Шапка продукта (Carbon: Header): липкая строка 48 px; не переносится — лишнее уходит в панели. */
export function Header({ className, children, ...rest }: HeaderProps) {
  return (
    <header data-slot="header" className={cx('sticky top-0 z-20 flex h-touch min-w-0 items-center gap-tight border-b border-line bg-surface px-tight text-fg', className)} {...rest}>
      {children}
    </header>
  )
}

export interface HeaderMenuButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Имя кнопки для читалки и подсказка: «Меню». */
  'aria-label': string
  /** Левая панель открыта — значок «закрыть». */
  isActive?: boolean
  /** Скрыть кнопку там, где левая панель постоянна (от `lg`). */
  isCollapsible?: boolean
}

/** Кнопка меню в шапке (Carbon: HeaderMenuButton): открывает левую панель, где она не постоянна. */
export function HeaderMenuButton({ 'aria-label': label, isActive = false, isCollapsible = false, className, ...rest }: HeaderMenuButtonProps) {
  return (
    <IconButton kind="ghost" size="lg" label={label} data-slot="header-menu-button" aria-expanded={isActive} className={cx(isCollapsible && 'lg:hidden', className)} {...rest}>
      {isActive ? <Close /> : <Menu />}
    </IconButton>
  )
}

export interface HeaderNameProps {
  /** Переход (название ведёт на главную страницу продукта и только туда); без него — действие `onClick`. */
  href?: string
  /** Приставка перед названием (Carbon: prefix) — тихим цветом. */
  prefix?: string
  onClick?(event: MouseEvent<HTMLElement>): void
  children?: ReactNode
  className?: string
}

const NAME = `inline-flex h-touch min-w-0 shrink-0 cursor-pointer items-center gap-tight rounded-control px-compact text-title text-fg no-underline hover:bg-hover ${FAST} ${FOCUS}`

/** Название продукта в шапке (Carbon: HeaderName): ссылка на главную или действие. */
export function HeaderName({ href, prefix, onClick, children, className }: HeaderNameProps) {
  const body = (
    <>
      {prefix && <span className="text-fg-muted">{prefix}</span>}
      {children}
    </>
  )
  return href !== undefined ? (
    <a data-slot="header-name" href={href} onClick={onClick} className={cx(NAME, className)}>
      {body}
    </a>
  ) : (
    <button data-slot="header-name" type="button" onClick={onClick} className={cx(NAME, className)}>
      {body}
    </button>
  )
}

/** Разделы шапки словами (Carbon: HeaderNavigation): после названия и контекста продукта. */
export function HeaderNavigation({ 'aria-label': label, className, children }: { 'aria-label': string; className?: string; children?: ReactNode }) {
  return (
    <nav data-slot="header-navigation" aria-label={label} className={cx('flex h-touch shrink-0', className)}>
      <ul className="m-0 flex list-none items-stretch p-0">{children}</ul>
    </nav>
  )
}

export interface HeaderMenuItemProps {
  /** Переход; без него — действие `onClick` (`<button>`). */
  href?: string
  /** Раздел открыт: выбран, как вкладка (`aria-current="page"`). */
  isActive?: boolean
  onClick?(event: MouseEvent<HTMLElement>): void
  /** Слово раздела. */
  children: ReactNode
  className?: string
}

const MENU_ITEM = `inline-flex h-touch cursor-pointer items-center px-compact text-body text-fg no-underline hover:bg-hover ${FAST} ${FOCUS}`

/** Раздел в шапке (Carbon: HeaderMenuItem): слово, открытый — выбран заливкой и полоской снизу. */
export function HeaderMenuItem({ href, isActive = false, onClick, children, className }: HeaderMenuItemProps) {
  const props = { 'data-slot': 'header-menu-item', 'aria-current': isActive ? ('page' as const) : undefined, onClick, className: cx(MENU_ITEM, className) }
  return <li className="flex">{href !== undefined ? <a href={href} {...props}>{children}</a> : <button type="button" {...props}>{children}</button>}</li>
}

/** Правая часть шапки (Carbon: HeaderGlobalBar): системные кнопки, прижаты к правому краю. */
export function HeaderGlobalBar({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div data-slot="header-global-bar" className={cx('ml-auto flex shrink-0 items-center gap-tight', className)} {...rest}>
      {children}
    </div>
  )
}

export interface HeaderGlobalActionProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Имя кнопки для читалки и подсказка — обязательно. */
  'aria-label': string
  /** `id` панели (`HeaderPanel`), которую кнопка открывает, — обязательно: значок шапки открывает панель, а раздел — `HeaderMenuItem`. */
  'aria-controls': string
  /** Открытая ею панель видна: кнопка выбрана. */
  isActive?: boolean
  /** Значок — компонент из входа пакета `/icons`, ребёнком: `<User />`. */
  children: ReactNode
}

/** Системное действие в шапке (Carbon: HeaderGlobalAction): значок, который открывает панель. */
export function HeaderGlobalAction({ 'aria-label': label, 'aria-controls': panel, isActive = false, className, children, ...rest }: HeaderGlobalActionProps) {
  // Закрытой панели в странице нет — ссылка на неё только у открытой (иначе читалка ведёт в пустоту)
  return (
    <IconButton kind="ghost" size="lg" label={label} data-slot="header-global-action" aria-pressed={isActive} aria-controls={isActive ? panel : undefined} className={className} {...rest}>
      {children}
    </IconButton>
  )
}

export interface HeaderPanelProps extends Omit<HTMLAttributes<HTMLElement>, 'aria-label'> {
  /** Имя панели для читалки — обязательно. */
  'aria-label': string
  /** Панель открыта; закрытой в странице нет вовсе. */
  expanded?: boolean
  /** Esc закрывает (расширение: у Carbon закрытием ведёт продукт). */
  onClose?(): void
  children?: ReactNode
}

/** Правая панель шапки (Carbon: HeaderPanel): открывается кнопкой `HeaderGlobalAction` под шапкой, у правого края. */
export const HeaderPanel = forwardRef<HTMLElement, HeaderPanelProps>(function HeaderPanel({ expanded = false, onClose, onKeyDown, className, children, ...rest }, ref) {
  if (!expanded) return null
  const keys = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e)
    if (e.key === 'Escape') onClose?.()
  }
  return (
    <section ref={ref} data-slot="header-panel" onKeyDown={keys} className={cx('fixed right-0 top-touch z-30 w-popup max-w-full border-l border-line bg-surface shadow-overlay', className)} {...rest}>
      <div className="relative max-h-dvh overflow-y-auto p-blocks">{children}</div>
    </section>
  )
})

export interface SideNavProps extends Omit<HTMLAttributes<HTMLElement>, 'aria-label'> {
  /** Имя ориентира `navigation` для читалки — обязательно. */
  'aria-label': string
  /** Открыта поверх страницы там, где не постоянна (уже `lg`); от `lg` стоит всегда. */
  expanded?: boolean
  /** Нажатие на затемнение и Esc — закрыть. */
  onOverlayClick?(): void
  children?: ReactNode
}

/** Левая панель продукта (Carbon: SideNav): от `lg` — постоянно слева (липкая под шапкой), уже — поверх страницы по `expanded`. */
export function SideNav({ expanded = false, onOverlayClick, onKeyDown, className, children, ...rest }: SideNavProps) {
  const at = useRef<HTMLElement>(null)
  // Поверх страницы панель — как окно: фокус внутрь, Tab по кругу внутри, после закрытия — обратно (Carbon: SideNav с
  // затемнением). От `lg` панель постоянна — фокус не трогаем.
  const over = expanded && !(typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 1024px)').matches)
  useEffect(() => {
    if (!over) return
    const from = document.activeElement instanceof HTMLElement ? document.activeElement : null
    focusable(at.current)[0]?.focus()
    return () => {
      if (from?.isConnected) from.focus()
    }
  }, [over])
  const keys = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e)
    if (e.key === 'Escape') onOverlayClick?.()
    if (e.key === 'Tab' && over) {
      const all = focusable(at.current)
      const edge = e.shiftKey ? all[0] : all[all.length - 1]
      if (all.length > 0 && document.activeElement === edge) {
        e.preventDefault()
        ;(e.shiftKey ? all[all.length - 1] : all[0])?.focus()
      }
    }
  }
  return (
    <>
      {expanded && <div data-slot="side-nav-overlay" aria-hidden="true" onClick={onOverlayClick} className="fixed inset-x-0 bottom-0 top-touch z-20 bg-scrim lg:hidden" />}
      <nav
        ref={at}
        data-slot="side-nav"
        data-expanded={expanded || undefined}
        onKeyDown={keys}
        className={cx(
          'w-rail max-w-full shrink-0 flex-col border-r border-line bg-surface lg:flex lg:self-stretch',
          expanded ? 'fixed bottom-0 left-0 top-touch z-30 flex' : 'hidden',
          className,
        )}
        {...rest}
      >
        {/* Фон и рамка — на всю высоту колонки под шапкой; пункты липнут под шапкой и прокручиваются сами */}
        <div className="flex min-h-0 flex-1 flex-col lg:sticky lg:top-touch lg:max-h-dvh lg:flex-none">
          <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
        </div>
      </nav>
    </>
  )
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
// Только то, куда ходит Tab: кнопка с tabIndex −1 (шаг числового поля) в круг не входит — иначе край круга мимо Tab.
const focusable = (root: HTMLElement | null): HTMLElement[] => (root ? [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.tabIndex >= 0) : [])

/** Список пунктов левой панели (Carbon: SideNavItems). */
export function SideNavItems({ className, children, ...rest }: HTMLAttributes<HTMLUListElement>) {
  return (
    <ul data-slot="side-nav-items" className={cx('m-0 flex list-none flex-col gap-tight p-items', className)} {...rest}>
      {children}
    </ul>
  )
}

export interface SideNavLinkProps {
  /** Переход по адресу; без него — действие `onClick` (`<button>`). */
  href?: string
  /** Открытый раздел: `aria-current="page"`, выбранная заливка. */
  isActive?: boolean
  /** Значок перед словом — компонент (`renderIcon={Add}`). */
  renderIcon?: ElementType
  onClick?(event: MouseEvent<HTMLElement>): void
  /** Состояние раздела — знак и слово справа (расширение сверх Carbon): «Сбой», «В порядке». */
  status?: { kind: IconIndicatorKind; label: string }
  /**
   * Пункт открывает `SideNavPanel`: открыта ли она сейчас (`aria-expanded`); без него пункт — переход. Открытая панель —
   * рамка вокруг пункта и шеврон, а не заливка с полосой: «выбрано» остаётся у раздела, на котором человек стоит.
   */
  panelExpanded?: boolean
  children?: ReactNode
  className?: string
}

const LINK = `flex min-h-touch w-full min-w-0 cursor-pointer items-center gap-items rounded-control px-compact text-start text-body text-fg no-underline hover:bg-hover ${FAST} ${FOCUS} lg:min-h-control`

/** Пункт левой панели (Carbon: SideNavLink): ссылка или действие; число или метка — ребёнком после слова. */
export function SideNavLink({ href, isActive = false, renderIcon: RenderIcon, onClick, status, panelExpanded, children, className }: SideNavLinkProps) {
  rule(!status || (ICON_INDICATOR_KINDS.includes(status.kind) && Boolean(status.label)), 'состояние пункта — вид из словаря IconIndicator и слово (Д2): цвет никогда не один')
  rule(panelExpanded === undefined || href === undefined, 'пункт с панелью — действие (onClick), а не переход по адресу')
  const cls = cx(LINK, isActive && 'ds-selected-bar bg-selected font-semibold', panelExpanded && 'outline-1 -outline-offset-1 outline-line-strong', className)
  const look = status ? ICON_INDICATOR[status.kind] : null
  const body = (
    <>
      {RenderIcon && <RenderIcon aria-hidden="true" className="size-icon shrink-0" />}
      {children}
      {status && look && (
        <span data-part="status" data-kind={status.kind} className="ml-auto inline-flex shrink-0 items-center gap-tight text-caption font-normal text-fg-muted">
          <Icon name={look.icon} className={look.mark} />
          {status.label}
        </span>
      )}
      {panelExpanded !== undefined && <Icon name="chevron-right" className={cx('shrink-0 text-fg-muted', !status && 'ml-auto')} />}
    </>
  )
  return (
    <li data-slot="side-nav-link" className="m-0 list-none">
      {href !== undefined ? (
        <a href={href} onClick={onClick} aria-current={isActive ? 'page' : undefined} className={cls}>
          {body}
        </a>
      ) : (
        <button type="button" onClick={onClick} aria-current={isActive ? 'page' : undefined} aria-expanded={panelExpanded} className={cls}>
          {body}
        </button>
      )}
    </li>
  )
}

export interface SideNavPanelProps extends Omit<HTMLAttributes<HTMLElement>, 'aria-label' | 'title'> {
  /** Заголовок панели — и имя для читалки. */
  title: string
  /** Панель открыта; закрытой в странице нет вовсе. */
  expanded?: boolean
  /** Esc, «Закрыть» и нажатие мимо панели и мимо левой панели. */
  onClose(): void
  /** Вывод — первая строка под заголовком (Д3): «2 беды», «Всё в порядке». */
  summary?: ReactNode
  /** Сведения к выводу — мелко рядом: время среза. */
  meta?: ReactNode
  /** Низ панели: переход в раздел, оговорка. */
  footer?: ReactNode
  /** Тело — во всю ширину панели, без отступов: список в нём — `ContainedList kind="disclosed"`, без своей коробки. */
  children?: ReactNode
}

/**
 * Панель поверх экрана у левой панели (расширение сверх Carbon, Д1): открывается пунктом `SideNavLink panelExpanded`,
 * экран под ней остаётся на месте и затемнён (`scrim`, как под окном) — видно, что панель поверх, а не раскладка сломалась.
 * Порядок: заголовок · вывод (`summary`) со сведениями (`meta`) · тело во всю ширину · низ (`footer`). Ширина — колонка
 * `panel`; на телефоне — во всю ширину под шапкой.
 */
export function SideNavPanel({ title, expanded = false, onClose, summary, meta, footer, className, onKeyDown, children, ...rest }: SideNavPanelProps) {
  const box = useRef<HTMLElement | null>(null)
  // Панель поверх экрана — как окно (А3): фокус внутрь, Tab по кругу внутри, после закрытия — обратно на пункт, который
  // её открыл. Иначе фокус остаётся в левой панели, а на телефоне меню держит Tab у себя — до панели не дойти. Фокус
  // берёт сама панель, а не первая кнопка: фокус от скрипта браузер считает клавиатурным, и у «Закрыть» всплыла бы
  // подсказка — при каждом открытии и за краем панели.
  useEffect(() => {
    if (!expanded) return
    const from = document.activeElement instanceof HTMLElement ? document.activeElement : null
    box.current?.focus()
    return () => {
      if (from?.isConnected) from.focus()
    }
  }, [expanded])
  const cycle = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e)
    if (e.key !== 'Tab') return
    const all = focusable(box.current)
    // С самой панели Shift+Tab идёт на последнее внутри, а не за панель.
    const edge = e.shiftKey ? all[0] : all[all.length - 1]
    if (all.length > 0 && (document.activeElement === edge || (e.shiftKey && document.activeElement === box.current))) {
      e.preventDefault()
      ;(e.shiftKey ? all[all.length - 1] : all[0])?.focus()
    }
  }
  useEffect(() => {
    if (!expanded) return
    const away = (e: PointerEvent) => {
      const t = e.target as Element | null
      if (!t || box.current?.contains(t) || t.closest?.('[data-slot="side-nav"]')) return
      onClose()
    }
    // Escape — верхнему слою: окно поверх панели закрывается само, а клавишу, которую поле уже отработало, панель не берёт.
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && activeLayer(e.target) === box.current) onClose()
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [expanded, onClose])
  if (!expanded) return null
  return (
    <>
    <div data-slot="side-nav-panel-scrim" aria-hidden="true" className="ds-beside-nav fixed inset-x-0 bottom-0 top-touch z-20 bg-scrim" />
    <section
      ref={box}
      data-slot="side-nav-panel"
      aria-label={title}
      tabIndex={-1}
      onKeyDown={cycle}
      className={cx('fixed bottom-0 left-0 top-touch z-30 flex w-full outline-none flex-col border-r border-line bg-surface shadow-overlay ds-beside-nav lg:w-panel', className)}
      {...rest}
    >
      <div className="flex shrink-0 items-center justify-between gap-items border-b border-line py-tight pr-tight pl-blocks">
        <h2 className="m-0 min-w-0 truncate text-heading text-fg">{title}</h2>
        <IconButton kind="ghost" size="md" label="Закрыть" onClick={onClose}>
          <Close />
        </IconButton>
      </div>
      <div data-part="panel-body" className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">
        {summary !== undefined && (
          <div data-part="panel-summary" className="flex min-w-0 flex-wrap items-baseline gap-x-items px-blocks py-compact">
            <span className="min-w-0 text-heading text-fg">{summary}</span>
            {meta !== undefined && <span className="text-caption text-fg-muted">{meta}</span>}
          </div>
        )}
        {children}
        {footer !== undefined && (
          <div data-part="panel-footer" className="flex flex-col items-start gap-items px-blocks py-blocks">
            {footer}
          </div>
        )}
      </div>
    </section>
    </>
  )
}

/** Разделитель групп пунктов (Carbon: SideNavDivider). */
export function SideNavDivider({ className, ...rest }: HTMLAttributes<HTMLLIElement>) {
  return <li data-slot="side-nav-divider" aria-hidden="true" className={cx('m-0 my-items list-none border-t border-line', className)} {...rest} />
}

export interface SkipToContentProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Куда ведёт: `id` основного содержимого. */
  href?: string
}

/** Ссылка «Перейти к основному содержимому» (Carbon: SkipToContent): первая в странице, видна только с клавиатуры. */
export function SkipToContent({ href = '#main-content', className, children = 'Перейти к основному содержимому', onClick, ...rest }: SkipToContentProps) {
  // Фокус переводим сами и адрес не трогаем: при роутере на хэше переход по `#main-content` — неизвестный маршрут.
  const skip = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    const target = href.startsWith('#') ? document.getElementById(href.slice(1)) : null
    if (e.defaultPrevented || !target) return
    e.preventDefault()
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
    target.focus()
    target.scrollIntoView?.({ block: 'start' })
  }
  return (
    <a data-slot="skip-to-content" href={href} onClick={skip} className={cx('sr-only focus:not-sr-only focus:fixed focus:left-tight focus:top-tight focus:z-40 focus:rounded-control focus:bg-surface focus:px-compact focus:py-items focus:text-body focus:text-accent focus:shadow-overlay', className)} {...rest}>
      {children}
    </a>
  )
}
