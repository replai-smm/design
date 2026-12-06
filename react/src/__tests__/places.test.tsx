/**
 * Приманки правил пачки 1: коробка в коробке (А2), фильтр в теле колонки (В4), поле — белое с краем и тоном края (Б1),
 * состояние пункта левой панели — вид и слово (Д2), клавиша без списка и без слова (Е1, Е2), клавиша на кнопке — работает
 * и попадает в список «?».
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { ClickableTile, ExpandableTile, Tile, TileAboveTheFoldContent, TileBelowTheFoldContent } from '../components/Tile'
import { ThreeColumn } from '../components/ThreeColumn'
import { FilterBar } from '../components/FilterBar'
import { TextInput } from '../components/TextInput'
import { Select, SelectGroup, SelectItem } from '../components/Select'
import { Button, IconButton } from '../components/Button'
import { ArrowDown } from '../lib/icons.gen'
import type { ReactNode } from 'react'
import { SideNav, SideNavItems, SideNavLink } from '../components/UIShell'
import { ShortcutProvider } from '../components/Shortcuts'
import { Modal } from '../components/Modal'
import { useShortcut } from '../lib/shortcuts'
import { Link } from '../components/Link'

const quiet = () => vi.spyOn(console, 'error').mockImplementation(() => {})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('А2: коробка в коробке', () => {
  it('приманка: плитка в плитке, кликабельная в плитке, раскрытие в лице плитки — ошибка; рядом — можно', () => {
    quiet()
    expect(() => render(<Tile><Tile>в</Tile></Tile>)).toThrow(/коробка в коробке/)
    expect(() => render(<Tile><ClickableTile href="#x">в</ClickableTile></Tile>)).toThrow(/коробка в коробке/)
    expect(() =>
      render(
        <Tile>
          <ExpandableTile>
            <TileAboveTheFoldContent>а</TileAboveTheFoldContent>
            <TileBelowTheFoldContent>б</TileBelowTheFoldContent>
          </ExpandableTile>
        </Tile>,
      ),
    ).toThrow(/коробка в коробке/)
    expect(() => render(<><Tile>а</Tile><Tile>б</Tile></>)).not.toThrow()
  })
})

describe('В4: фильтр списка — в шапке колонки', () => {
  const filter = <FilterBar filters={[]} value={{}} onChange={() => {}} />
  it('приманка: фильтр в теле колонки — ошибка; в шапке — можно', () => {
    quiet()
    expect(() => render(<ThreeColumn labels={['Список', 'Карточка']} active={0} onBack={() => {}} first={filter} second="б" />)).toThrow(/фильтр в теле колонки/)
    expect(() => render(<ThreeColumn labels={['Список', 'Карточка']} active={0} onBack={() => {}} headers={[filter]} first="а" second="б" />)).not.toThrow()
  })

  it('приманка: поле вида списка (SelectGroup) — только вторым рядом шапки (views); в теле, в первом ряду и чужое в ряду вида — ошибка', () => {
    quiet()
    const view = (
      <SelectGroup aria-label="Вид списка">
        <Select id="k" labelText="Вид" hideLabel size="sm">
          <SelectItem value="" text="Все виды" />
        </Select>
        <Select id="o" labelText="Порядок" hideLabel size="sm">
          <SelectItem value="new" text="Новые сверху" />
        </Select>
      </SelectGroup>
    )
    const cols = { labels: ['Список', 'Карточка'] as [string, string], active: 0 as const, onBack: () => {}, second: 'б' }
    expect(() => render(<ThreeColumn {...cols} first={view} />)).toThrow(/поле вида списка в теле колонки/)
    expect(() => render(<ThreeColumn {...cols} headers={[view]} first="а" />)).toThrow(/поле вида списка в первом ряду шапки/)
    expect(() => render(<ThreeColumn {...cols} headers={['вкладки']} views={[<Button key="b">Ещё</Button>]} first="а" />)).toThrow(/в ряду вида списка \(views\) — только SelectGroup/)
    cleanup()
    render(<ThreeColumn {...cols} headers={['вкладки']} views={[view]} first="а" />)
    const group = screen.getByRole('group', { name: 'Вид списка' })
    const row = group.closest('[data-part="column-view"]')!
    expect(row, 'поле вида — во втором ряду шапки').not.toBeNull()
    expect(row.previousElementSibling?.getAttribute('data-part'), 'второй ряд стоит сразу под первым').toBe('column-header')
    expect(row.previousElementSibling!.className, 'край один — под вторым рядом').not.toContain('border-b')
    expect(group.className.split(' '), 'поле вида — во всю ширину колонки').toContain('flex-1')
    // Общий край частей — правилом ds.css (скругление только у внешних углов, вторая часть заходит на край первой)
    const css = readFileSync(resolve(import.meta.dirname, '..', 'ds.css'), 'utf8')
    expect(css, 'наживка: части составного поля стоят двумя отдельными полями').toMatch(/\[data-slot='select-group'\] > \[data-slot='select'\]:not\(:first-child\) select \{[^}]*margin-left: -1px/)
  })

  it('шапка колонки — один ряд (В6): части стоят в ряд без переноса, поля ставит шапка', () => {
    render(<ThreeColumn labels={['Список', 'Карточка']} active={0} onBack={() => {}} headers={[<>фильтр</>]} first="а" second="б" />)
    const head = document.querySelector('[data-part="column-header"]')!
    expect(head.className.split(' '), 'наживка: шапка переносит части — над списком три ряда управления').toContain('flex-nowrap')
    expect(head.className.split(' ')).toContain('px-blocks')
    // Правило — в ds.css (вне слоёв, сильнее классов части): классом «*:shrink-0» его перебивал min-w-0 flex-1 поля темы,
    // и «Все темы» сжималось в ноль (повтор ревью пачки 1, Н1).
    const css = readFileSync(resolve(import.meta.dirname, '..', 'ds.css'), 'utf8')
    const rule = /\[data-part='column-header'\] > \* \{([^}]*)\}/.exec(css)
    expect(rule, 'наживка: части шапки сжимаются и наезжают друг на друга').not.toBeNull()
    expect(rule![1]).toContain('flex-shrink: 0')
    expect(rule![1], 'наживка: растущая часть режет своё слово посередине, когда у соседа «99+»').toContain('min-width: max-content')
    expect(css, 'правило шапки — вне @layer, иначе классы части его перебьют').not.toMatch(/@layer/)
  })

  it('приманка: голая стрелка порядка в шапке колонки — ошибка; кнопка со словом и значком — можно (Е2)', () => {
    quiet()
    const head = (part: ReactNode) => <ThreeColumn labels={['Список', 'Карточка']} active={0} onBack={() => {}} headers={[part]} first="а" second="б" />
    expect(() => render(head(<IconButton kind="ghost" size="sm" label="Сначала новые"><ArrowDown /></IconButton>))).toThrow(/в шапке колонки кнопка-значок/)
    expect(() => render(head(<Button kind="ghost" size="sm" renderIcon={ArrowDown}>Новые сверху</Button>))).not.toThrow()
  })
})

describe('Б1, Б3: поле и ссылка', () => {
  it('поле — белое с краем; тон края: ошибка — danger, предупреждение — warning; ссылка подчёркнута всегда', () => {
    render(
      <>
        <TextInput id="a" labelText="Имя" />
        <TextInput id="b" labelText="Почта" invalid invalidText="Нет @" />
        <TextInput id="c" labelText="Сайт" warn warnText="Без https" />
        <Link href="#x">Отдельная ссылка</Link>
      </>,
    )
    const [a, b, c] = ['Имя', 'Почта', 'Сайт'].map((n) => screen.getByLabelText(n).className)
    expect(a).toContain('bg-surface')
    expect(a).toContain('border-line-strong')
    expect(b).toContain('border-danger')
    expect(c).toContain('border-warning')
    expect(screen.getByRole('link').className).toContain('underline')
  })
})

describe('Д2: состояние пункта левой панели', () => {
  const nav = (status: never) =>
    render(
      <SideNav aria-label="н" expanded>
        <SideNavItems>
          <SideNavLink onClick={() => {}} status={status}>Пульс</SideNavLink>
        </SideNavItems>
      </SideNav>,
    )
  it('приманка: состояние без слова или чужого вида — ошибка', () => {
    quiet()
    expect(() => nav({ kind: 'failed', label: '' } as never)).toThrow(/вид из словаря IconIndicator и слово/)
    expect(() => nav({ kind: 'красный', label: 'плохо' } as never)).toThrow(/вид из словаря IconIndicator и слово/)
  })
  it('вид и слово — видны рядом с пунктом', () => {
    nav({ kind: 'caution-minor', label: 'внимание' } as never)
    expect(screen.getByText('внимание')).toBeTruthy()
  })
})

describe('Е1, Е2: клавиши', () => {
  function Screen({ label }: { label: string }) {
    useShortcut(['J'], label, () => {})
    return null
  }
  it('приманка: клавиша без ShortcutProvider и клавиша без слова — ошибка', () => {
    quiet()
    expect(() => render(<Button shortcut={['E']}>Закрыть</Button>)).toThrow(/без ShortcutProvider/)
    expect(() => render(<ShortcutProvider><Screen label="" /></ShortcutProvider>)).toThrow(/у клавиши нет слова/)
  })
  it('клавиша на кнопке видна, нажимает её и стоит в списке «?» словом кнопки', () => {
    const click = vi.fn()
    render(
      <ShortcutProvider>
        <Button shortcut={['E']} onClick={click}>Закрыть без ответа</Button>
        <Screen label="Следующая строка" />
      </ShortcutProvider>,
    )
    expect(screen.getByRole('button', { name: /Закрыть без ответа/ }).getAttribute('aria-keyshortcuts')).toBe('E')
    fireEvent.keyDown(window, { key: 'e', code: 'KeyE' })
    expect(click).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(window, { key: '?', code: 'Slash', shiftKey: true })
    const list = screen.getByRole('dialog')
    expect(list.textContent).toContain('Закрыть без ответа')
    expect(list.textContent).toContain('Следующая строка')
  })
  it('клавиша действует только в своём слое: при открытом окне кнопка и клавиша экрана за ним молчат, кнопка окна — работает', () => {
    const behind = vi.fn()
    const next = vi.fn()
    const inside = vi.fn()
    function Next() {
      useShortcut(['J'], 'Следующая строка', next)
      return null
    }
    const { rerender } = render(
      <ShortcutProvider>
        <Button shortcut={['E']} onClick={behind}>Закрыть без ответа</Button>
        <Next />
      </ShortcutProvider>,
    )
    // Приманка: клавиша не знает слоя — «E» за окном подтверждения закрывает задачу.
    rerender(
      <ShortcutProvider>
        <Button shortcut={['E']} onClick={behind}>Закрыть без ответа</Button>
        <Next />
        <Modal open modalHeading="Убрать из команды?" onRequestClose={() => {}} passiveModal>
          <Button shortcut={['Ctrl', 'Enter']} onClick={inside}>Убрать</Button>
        </Modal>
      </ShortcutProvider>,
    )
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'e', code: 'KeyE' })
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'j', code: 'KeyJ' })
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Enter', code: 'Enter', ctrlKey: true })
    expect(behind).not.toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
    expect(inside).toHaveBeenCalledTimes(1)
  })
})

describe('три колонки — по месту, а не по окну', () => {
  // Слово Саши 05.12 (desktop — цель), решение Штаба 07.12: ширина боковых колонок — от ширины их области. Приманки:
  // боковая колонка с шириной от окна (`lg:w-panel`) и доли боковых, съедающие середину.
  it('боковая колонка несёт предел меры (data-max), а не ширину от окна', () => {
    const { container } = render(<ThreeColumn labels={['Посты', 'Пост', 'Комментарий']} active={1} onBack={() => {}} firstWidth="md" thirdWidth="lg" first="а" second="б" third="в" />)
    const cols = [...container.querySelectorAll<HTMLElement>('section.ds-col')]
    expect(cols.map((c) => c.dataset.max)).toEqual(['narrow', undefined, 'panel'])
    for (const c of cols) expect(c.className, 'наживка: ширина колонки от окна').not.toMatch(/lg:w-(rail|narrow|list|panel|wide)\b/)
    expect(container.querySelector('[data-part="columns"]')).not.toBeNull()
  })

  it('область колонок — контейнер; середине всегда остаётся не меньше трети', () => {
    const css = readFileSync(resolve(__dirname, '../ds.css'), 'utf8')
    expect(css).toMatch(/\[data-part='columns'\]\s*\{\s*container-type: inline-size;/)
    const share = (n: string, i: string) => Number(css.match(new RegExp(`data-columns='${n}'\\] \\.ds-col\\[data-column='${i}'\\] \\{ --ds-col-share: (\\d+)cqw`))?.[1])
    expect(share('3', '0') + share('3', '2'), 'наживка: три колонки — середине меньше трети').toBeLessThanOrEqual(67)
    expect(share('2', '0'), 'наживка: две колонки — список шире половины').toBeLessThanOrEqual(50)
  })
})
