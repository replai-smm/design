/** Оболочка продукта (Carbon: UI Shell): шапка, левая панель, правая панель, пункты, «перейти к содержимому». */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { Header, HeaderGlobalAction, HeaderGlobalBar, HeaderMenuButton, HeaderMenuItem, HeaderName, HeaderNavigation, HeaderPanel, SideNav, SideNavDivider, SideNavItems, SideNavLink, SideNavPanel, SkipToContent } from '../index'
import { User as UserIcon } from '../lib/icons.gen'
import { Button, ShortcutProvider } from '../index'

describe('шапка', () => {
  it('ориентир banner с именем; одна строка 48 px, липкая', () => {
    render(<Header aria-label="Продукт">содержимое</Header>)
    const h = screen.getByRole('banner', { name: 'Продукт' })
    expect(h.className).toContain('h-touch')
    expect(h.className).toContain('sticky')
  })

  it('кнопка меню: имя, aria-expanded, прячется от lg, если панель постоянна', () => {
    const onClick = vi.fn()
    const { rerender } = render(<HeaderMenuButton aria-label="Меню" isCollapsible onClick={onClick} />)
    const b = screen.getByRole('button', { name: 'Меню' })
    expect(b.getAttribute('aria-expanded')).toBe('false')
    expect(b.className).toContain('lg:hidden')
    fireEvent.click(b)
    expect(onClick).toHaveBeenCalledTimes(1)
    rerender(<HeaderMenuButton aria-label="Закрыть меню" isActive onClick={onClick} />)
    expect(screen.getByRole('button', { name: 'Закрыть меню' }).getAttribute('aria-expanded')).toBe('true')
  })

  it('название: с href — ссылка на главную, без него — действие', () => {
    const onClick = vi.fn()
    const { rerender } = render(<HeaderName href="/main" prefix="Мой">Продукт</HeaderName>)
    expect(screen.getByRole('link', { name: /Мой\s*Продукт/ }).getAttribute('href')).toBe('/main')
    rerender(<HeaderName onClick={onClick}>Продукт</HeaderName>)
    fireEvent.click(screen.getByRole('button', { name: 'Продукт' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('системная кнопка: имя и «нажата», открывает панель, а не ведёт в раздел', () => {
    render(
      <HeaderGlobalBar>
        <HeaderGlobalAction aria-label="Профиль" aria-controls="profile" isActive>
          <UserIcon />
        </HeaderGlobalAction>
      </HeaderGlobalBar>,
    )
    const b = screen.getByRole('button', { name: 'Профиль' })
    expect(b.getAttribute('aria-pressed')).toBe('true')
    expect(b.getAttribute('data-slot')).toBe('header-global-action')
    // Выбор — правилом CSS по aria-pressed: классом bg-selected он проигрывал прозрачному фону кнопки без рамки,
    // и «Платформа», открытая значком, не была отмечена (повторное ревью пачки 1, 07-1).
    const css = readFileSync(resolve(import.meta.dirname, '..', 'ds.css'), 'utf8')
    const rule = /\[data-slot='header-global-action'\]\[aria-pressed='true'\][^{]*\{([^}]*)\}/.exec(css)
    expect(rule, 'наживка: выбранный значок верхней полосы ничем не отмечен — не видно, где я').not.toBeNull()
    expect(rule![1]).toContain('background: var(--ds-selected)')
    expect(rule![1]).toContain('box-shadow: inset 0 -3px 0 var(--ds-inverse)')
  })

  it('раздел в шапке — словом (HeaderMenuItem), открытый выбран, как значок; значок шапки обязан назвать свою панель', () => {
    const onClick = vi.fn()
    render(
      <HeaderNavigation aria-label="Разделы шапки">
        <HeaderMenuItem isActive onClick={onClick}>
          Все организации
        </HeaderMenuItem>
      </HeaderNavigation>,
    )
    const nav = screen.getByRole('navigation', { name: 'Разделы шапки' })
    const item = within(nav).getByRole('button', { name: 'Все организации' })
    expect(item.getAttribute('aria-current')).toBe('page')
    fireEvent.click(item)
    expect(onClick).toHaveBeenCalledTimes(1)
    const css = readFileSync(resolve(import.meta.dirname, '..', 'ds.css'), 'utf8')
    expect(css, 'наживка: открытый раздел шапки ничем не отмечен').toMatch(/\[data-slot='header-menu-item'\]\[aria-current='page'\] \{[^}]*background: var\(--ds-selected\)/)
    // Раздел значком — то, что читалось как «настройки» (повтор 2 ревью пачки 1, Н6): без панели значок шапки не собрать
    // @ts-expect-error aria-controls обязателен — значок шапки открывает панель, раздел — слово HeaderMenuItem
    void (<HeaderGlobalAction aria-label="Платформа"><UserIcon /></HeaderGlobalAction>)
  })

  it('правая панель: закрытой в странице нет; Esc закрывает через onClose', () => {
    const onClose = vi.fn()
    const { rerender } = render(<HeaderPanel aria-label="Профиль" onClose={onClose}>тело</HeaderPanel>)
    expect(screen.queryByRole('region', { name: 'Профиль' })).toBeNull()
    rerender(
      <HeaderPanel aria-label="Профиль" expanded onClose={onClose}>
        тело
      </HeaderPanel>,
    )
    const panel = screen.getByRole('region', { name: 'Профиль' })
    expect(panel.textContent).toContain('тело')
    fireEvent.keyDown(panel, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('левая панель', () => {
  it('закрытая на узком — скрыта, от lg — постоянная; открытая — поверх страницы с затемнением, клик по нему и Esc закрывают', () => {
    const close = vi.fn()
    const { rerender, container } = render(
      <SideNav aria-label="Разделы" onOverlayClick={close}>
        <SideNavItems>
          <SideNavLink onClick={() => {}}>Раздел</SideNavLink>
        </SideNavItems>
      </SideNav>,
    )
    const nav = container.querySelector('[data-slot=side-nav]') as HTMLElement
    expect(nav.className).toContain('hidden')
    expect(nav.className).toContain('lg:flex')
    expect(nav.className).toContain('lg:self-stretch')
    expect(container.querySelector('[data-slot=side-nav-overlay]')).toBeNull()
    rerender(
      <SideNav aria-label="Разделы" expanded onOverlayClick={close}>
        <SideNavItems>
          <SideNavLink onClick={() => {}}>Раздел</SideNavLink>
        </SideNavItems>
      </SideNav>,
    )
    expect(nav.className).toContain('fixed')
    const overlay = container.querySelector('[data-slot=side-nav-overlay]') as HTMLElement
    fireEvent.click(overlay)
    expect(close).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(screen.getByRole('navigation', { name: 'Разделы' }), { key: 'Escape' })
    expect(close).toHaveBeenCalledTimes(2)
  })

  it('пункт: href — ссылка, без него — кнопка; открытый — aria-current="page"; разделитель — separator', () => {
    const onClick = vi.fn()
    render(
      <SideNav aria-label="Разделы" expanded>
        <SideNavItems>
          <SideNavLink href="#a" isActive>
            Первый
          </SideNavLink>
          <SideNavLink onClick={onClick}>Второй</SideNavLink>
          <SideNavDivider />
        </SideNavItems>
      </SideNav>,
    )
    const first = screen.getByRole('link', { name: 'Первый' })
    expect(first.getAttribute('aria-current')).toBe('page')
    expect(first.className).toContain('bg-selected')
    const second = screen.getByRole('button', { name: 'Второй' })
    expect(second.hasAttribute('aria-current')).toBe(false)
    fireEvent.click(second)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(document.querySelector('[data-slot=side-nav-divider]')?.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('левая панель поверх страницы — как окно', () => {
  function Shell({ open }: { open: boolean }) {
    return (
      <>
        <button type="button">Меню</button>
        <SideNav aria-label="Разделы" expanded={open}>
          <SideNavItems>
            <SideNavLink onClick={() => {}}>Первый</SideNavLink>
            <SideNavLink onClick={() => {}}>Второй</SideNavLink>
          </SideNavItems>
        </SideNav>
      </>
    )
  }

  it('открылась — фокус на первом пункте, Tab по кругу внутри; закрылась — фокус обратно на кнопке', () => {
    const { rerender } = render(<Shell open={false} />)
    const menu = screen.getByRole('button', { name: 'Меню' })
    menu.focus()
    rerender(<Shell open />)
    const first = screen.getByRole('button', { name: 'Первый' })
    const second = screen.getByRole('button', { name: 'Второй' })
    expect(document.activeElement).toBe(first)
    second.focus()
    fireEvent.keyDown(second, { key: 'Tab' })
    expect(document.activeElement, 'наживка: Tab с последнего пункта не уходит из панели').toBe(first)
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(second)
    rerender(<Shell open={false} />)
    expect(document.activeElement).toBe(menu)
  })
})

describe('панель у левой панели', () => {
  it('вывод — первой строкой, время — рядом мелко; вывод и низ — с полями на линии заголовка, тело — во всю ширину', () => {
    render(
      <SideNavPanel title="Пульс" expanded onClose={() => {}} summary="2 беды" meta="срез на 19:32" footer={<p>Низ</p>}>
        <p>Части</p>
      </SideNavPanel>,
    )
    const panel = screen.getByRole('region', { name: 'Пульс' })
    const summary = panel.querySelector('[data-part="panel-summary"]')!
    const body = panel.querySelector('[data-part="panel-body"]')!
    expect(body.firstElementChild, 'наживка: первая строка панели — не вывод').toBe(summary)
    expect(summary.textContent).toBe('2 бедысрез на 19:32')
    expect(summary.className.split(' ')).toContain('px-blocks')
    expect(panel.querySelector('[data-part="panel-footer"]')!.className.split(' ')).toContain('px-blocks')
    expect(body.className.split(' '), 'наживка: у тела свои поля — список в панели встаёт коробкой в коробке').not.toContain('p-blocks')
  })

  it('экран под панелью затемнён: видно, что она поверх, а не раскладка сломалась', () => {
    const onClose = vi.fn()
    render(
      <SideNavPanel title="Пульс" expanded onClose={onClose}>
        <p>Срез</p>
      </SideNavPanel>,
    )
    const scrim = document.querySelector('[data-slot="side-nav-panel-scrim"]')!
    expect(scrim, 'наживка: под панелью нет затемнения').not.toBeNull()
    expect(scrim.className.split(' ')).toContain('bg-scrim')
    fireEvent.pointerDown(scrim)
    expect(onClose).toHaveBeenCalled()
  })

  it('панель — как окно по фокусу: фокус внутрь, Tab по кругу внутри, после закрытия — обратно на пункт', () => {
    // Приманка: фокус остаётся на пункте левой панели — на телефоне меню держит Tab у себя, до панели не дойти.
    function Shell({ open }: { open: boolean }) {
      return (
        <>
          <SideNav aria-label="Разделы" expanded>
            <SideNavItems>
              <SideNavLink onClick={() => {}} panelExpanded={open}>
                Пульс
              </SideNavLink>
            </SideNavItems>
          </SideNav>
          <SideNavPanel title="Пульс" expanded={open} onClose={() => {}} footer={<button type="button">Открыть раздел</button>}>
            <p>Срез</p>
          </SideNavPanel>
        </>
      )
    }
    const { rerender } = render(<Shell open={false} />)
    const item = screen.getByRole('button', { name: /Пульс/ })
    item.focus()
    rerender(<Shell open />)
    const panel = document.querySelector<HTMLElement>('[data-slot="side-nav-panel"]')!
    // Фокус — на самой панели, а не на «Закрыть»: фокус от скрипта браузер считает клавиатурным, и у кнопки всплыла бы
    // подсказка при каждом открытии. Приманка — фокус на первой кнопке.
    expect(document.activeElement).toBe(panel)
    fireEvent.keyDown(panel, { key: 'Tab', shiftKey: true })
    expect(document.activeElement, 'Shift+Tab с панели — на последнее внутри, не за панель').toBe(within(panel).getByRole('button', { name: 'Открыть раздел' }))
    const last = within(panel).getByRole('button', { name: 'Открыть раздел' })
    last.focus()
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(document.activeElement).toBe(within(panel).getByRole('button', { name: 'Закрыть' }))
    rerender(<Shell open={false} />)
    expect(document.activeElement).toBe(item)
  })

  it('в круге фокуса панели — и поля: Tab с «Закрыть» идёт в поле, а не по кругу на себя', () => {
    // Приманка: круг знает только ссылки и кнопки — поле в панели клавиатурой не достать.
    render(
      <SideNavPanel title="Пульс" expanded onClose={() => {}}>
        <input aria-label="Найти часть" />
      </SideNavPanel>,
    )
    const panel = document.querySelector<HTMLElement>('[data-slot="side-nav-panel"]')!
    const close = within(panel).getByRole('button', { name: 'Закрыть' })
    const field = within(panel).getByRole('textbox', { name: 'Найти часть' })
    field.focus()
    fireEvent.keyDown(field, { key: 'Tab' })
    expect(document.activeElement).toBe(close)
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(field)
  })

  it('кнопка вне Tab (tabIndex −1) не край круга: Tab из последнего поля идёт на «Закрыть»', () => {
    // Приманка: круг считает краем шаговую кнопку числового поля — Tab из поля уходит за панель.
    render(
      <SideNavPanel title="Пульс" expanded onClose={() => {}}>
        <input aria-label="Сколько" />
        <button type="button" tabIndex={-1}>
          Больше
        </button>
      </SideNavPanel>,
    )
    const panel = document.querySelector<HTMLElement>('[data-slot="side-nav-panel"]')!
    const field = within(panel).getByRole('textbox', { name: 'Сколько' })
    field.focus()
    fireEvent.keyDown(field, { key: 'Tab' })
    expect(document.activeElement).toBe(within(panel).getByRole('button', { name: 'Закрыть' }))
  })

  it('Escape — верхнему слою: окно поверх панели и поле, уже взявшее Escape, панель не закрывают', () => {
    // Приманка: панель слушает Escape на всём документе и закрывается вместе с окном и со списком поля.
    const onClose = vi.fn()
    render(
      <>
        <SideNavPanel title="Пульс" expanded onClose={onClose}>
          <input aria-label="Найти" onKeyDown={(e) => e.key === 'Escape' && e.preventDefault()} />
        </SideNavPanel>
        <div data-slot="modal">
          <button type="button">В окне</button>
        </div>
      </>,
    )
    fireEvent.keyDown(screen.getByRole('button', { name: 'В окне' }), { key: 'Escape' })
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Найти' }), { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
    const panel = document.querySelector<HTMLElement>('[data-slot="side-nav-panel"]')!
    fireEvent.keyDown(within(panel).getByRole('button', { name: 'Закрыть' }), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('клавиша кнопки за панелью молчит, пока панель открыта: панель — свой слой', () => {
    const behind = vi.fn()
    render(
      <ShortcutProvider>
        <Button shortcut={['E']} onClick={behind}>Закрыть без ответа</Button>
        <SideNavPanel title="Пульс" expanded onClose={() => {}}>
          <p>Срез</p>
        </SideNavPanel>
      </ShortcutProvider>,
    )
    const panel = document.querySelector<HTMLElement>('[data-slot="side-nav-panel"]')!
    fireEvent.keyDown(panel, { key: 'e', code: 'KeyE' })
    expect(behind).not.toHaveBeenCalled()
  })

  it('пункт с открытой панелью выглядит иначе, чем открытый раздел: выбранным остаётся один пункт', () => {
    render(
      <SideNav aria-label="Разделы" expanded>
        <SideNavItems>
          <SideNavLink href="/feed" isActive>
            Лента
          </SideNavLink>
          <SideNavLink onClick={() => {}} panelExpanded>
            Пульс
          </SideNavLink>
        </SideNavItems>
      </SideNav>,
    )
    const pulse = screen.getByRole('button', { name: 'Пульс' })
    expect(pulse.getAttribute('aria-expanded')).toBe('true')
    expect(pulse.className, 'наживка: пункт с панелью закрашен как выбранный — выбраны два пункта').not.toContain('bg-selected')
    expect(pulse.className).not.toContain('ds-selected-bar')
    expect(pulse.className).toContain('outline-line-strong')
    expect(document.querySelectorAll('.bg-selected')).toHaveLength(1)
  })

  it('Esc закрывает', () => {
    const onClose = vi.fn()
    render(
      <SideNavPanel title="Пульс" expanded onClose={onClose}>
        <p>Срез</p>
      </SideNavPanel>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })
})

describe('перейти к содержимому', () => {
  it('переводит фокус на содержимое и не меняет адрес — годится для роутера на хэше', () => {
    window.location.hash = '#/admin'
    render(
      <>
        <SkipToContent />
        <main id="main-content">содержимое</main>
      </>,
    )
    fireEvent.click(screen.getByRole('link', { name: 'Перейти к основному содержимому' }))
    expect(window.location.hash, 'наживка: адрес остался маршрутом').toBe('#/admin')
    expect(document.activeElement).toBe(screen.getByRole('main'))
  })

  it('первая ссылка страницы: по умолчанию на #main-content, видна только по фокусу', () => {
    render(<SkipToContent />)
    const a = screen.getByRole('link', { name: 'Перейти к основному содержимому' })
    expect(a.getAttribute('href')).toBe('#main-content')
    expect(a.className).toContain('sr-only')
    expect(a.className).toContain('focus:not-sr-only')
  })
})
