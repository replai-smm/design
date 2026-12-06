/** Коллекции (Carbon: DataTable + Table-части, ContainedList, Pagination): строки в порядке данных, сортировка по кругу, в строке — только ghost, страницы. */
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { ReactNode } from 'react'
import { Button, ContainedList, Icon, IconIndicator, ContainedListGroup, ContainedListItem, ContainedListItemEdit, ContainedListSkeleton, DataTable, DataTableSkeleton, Pagination, Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow, type DataTableHeader, type DataTableInputRow, type DataTableProps } from '../index'
import { Add } from '../lib/icons.gen'
import { accounts, projects } from '../stories/fixtures'

/** Таблица как у Carbon: render-prop и части. */
function Grid(props: Omit<DataTableProps, 'children'> & { title?: string }) {
  return (
    <DataTable {...props}>
      {({ rows, headers, getHeaderProps, getRowProps, getTableProps, getTableContainerProps, getCellProps }) => (
        <TableContainer title={props.title} {...getTableContainerProps()}>
          <Table {...getTableProps()}>
            <TableHead>
              <TableRow>
                {headers.map((header) => (
                  <TableHeader key={header.key} {...getHeaderProps({ header })}>
                    {header.header}
                  </TableHeader>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} {...getRowProps({ row })}>
                  {row.cells.map((cell) => (
                    <TableCell key={cell.id} {...getCellProps({ cell })}>
                      {cell.value as ReactNode}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </DataTable>
  )
}

const H: DataTableHeader[] = [
  { key: 'name', header: 'Счёт' },
  { key: 'left', header: 'Остаток' },
]
const rowsOf = (): DataTableInputRow[] => accounts.map(({ id, name, left }) => ({ id, name, left }))
const names = () => screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell')[0]?.textContent)
const header = (n: string) => screen.getByRole('columnheader', { name: new RegExp(n) })

describe('DataTable: строки и части', () => {
  it('строки — в порядке данных; ячейка связана с заголовком (headers → id); заголовок контейнера — имя таблицы', () => {
    render(<Grid title="Счета" rows={rowsOf()} headers={H} />)
    expect(names()).toEqual(accounts.map((a) => a.name))
    const table = screen.getByRole('table', { name: 'Счета' })
    const cell = within(table).getAllByRole('cell')[1]
    expect(document.getElementById(cell.getAttribute('headers')!)?.textContent).toBe('Остаток')
    expect(table.closest('[data-part=scroll]')!.className.split(/\s+/)).toEqual(expect.arrayContaining(['relative', 'overflow-x-auto']))
  })

  it('isSelected строки — роль «выбрано»; размер — высота ячеек; без него — 48/40', () => {
    const rows = rowsOf().map((r) => ({ ...r, isSelected: r.id === 'a2' }))
    const { rerender } = render(<Grid rows={rows} headers={H} />)
    expect(document.querySelector('[data-selected]')?.className).toContain('bg-selected')
    expect(screen.getAllByRole('cell')[0].className).toContain('h-touch md:h-control')
    rerender(<Grid rows={rows} headers={H} size="sm" />)
    expect(screen.getAllByRole('cell')[0].className).toContain('h-dense')
  })

  it('первая колонка стоит при прокрутке вбок (ds.css)', () => {
    const css = readFileSync(resolve(import.meta.dirname, '..', 'ds.css'), 'utf8')
    expect(css).toMatch(/\.ds-table :is\(th, td\):first-child \{\s*position: sticky;/)
  })
})

describe('DataTable: сортировка — выбор человека (Carbon)', () => {
  it('по кругу NONE → ASC → DESC → NONE; aria-sort; onClick заголовка — с новым состоянием', () => {
    const onClick = vi.fn()
    function Own() {
      return (
        <DataTable isSortable rows={rowsOf()} headers={H}>
          {({ rows, headers, getHeaderProps, getCellProps, getRowProps }) => (
            <Table aria-label="К">
              <TableHead>
                <TableRow>
                  {headers.map((header) => (
                    <TableHeader key={header.key} {...getHeaderProps({ header, onClick })}>
                      {header.header}
                    </TableHeader>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id} {...getRowProps({ row })}>
                    {row.cells.map((cell) => (
                      <TableCell key={cell.id} {...getCellProps({ cell })}>
                        {String(cell.value ?? '')}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DataTable>
      )
    }
    render(<Own />)
    const button = () => within(header('Остаток')).getByRole('button')
    expect(header('Остаток').getAttribute('aria-sort')).toBe('none')
    fireEvent.click(button())
    expect(header('Остаток').getAttribute('aria-sort')).toBe('ascending')
    expect(onClick).toHaveBeenLastCalledWith(expect.anything(), { sortHeaderKey: 'left', sortDirection: 'ASC' })
    expect(names()[0]).toBe('Счёт склада') // пустое — как пустая строка (Carbon), вверху по возрастанию
    expect(names()[1]).toBe('Счёт маркетинга')
    fireEvent.click(button())
    expect(header('Остаток').getAttribute('aria-sort')).toBe('descending')
    expect(names()[0]).toBe('Счёт поддержки')
    fireEvent.click(button())
    expect(header('Остаток').getAttribute('aria-sort')).toBe('none')
    expect(names()).toEqual(accounts.map((a) => a.name))
  })

  it('isSortable у заголовка сильнее таблицы; sortRow — своё сравнение', () => {
    const sortRow = vi.fn((a: unknown, b: unknown, { sortDirection }: { sortDirection: string }) => (sortDirection === 'ASC' ? String(b).localeCompare(String(a)) : 0))
    render(<Grid isSortable sortRow={sortRow} rows={rowsOf()} headers={[{ ...H[0]! }, { ...H[1]!, isSortable: false }]} />)
    expect(within(header('Остаток')).queryByRole('button')).toBeNull()
    fireEvent.click(within(header('Счёт')).getByRole('button'))
    expect(sortRow).toHaveBeenCalled()
    expect(names()[0]).toBe([...accounts].map((a) => a.name).sort((a, b) => b.localeCompare(a))[0])
  })
})

describe('DataTable: колонка чисел', () => {
  it('isNumeric у заголовка — заголовок и ячейки по правому краю, цифры одной ширины', () => {
    const headers: DataTableHeader[] = [
      { key: 'name', header: 'Имя' },
      { key: 'waiting', header: 'Ждут ответа', isNumeric: true },
    ]
    render(<Grid rows={[{ id: '1', name: 'А', waiting: 47 }, { id: '2', name: 'Б', waiting: 2 }]} headers={headers} />)
    expect(screen.getByRole('columnheader', { name: 'Ждут ответа' }).className).toContain('text-end')
    expect(screen.getByRole('columnheader', { name: 'Имя' }).className).toContain('text-start')
    const cell = screen.getByRole('cell', { name: '47' })
    expect(cell.className, 'наживка: 47 против 2 выровнены влево').toContain('text-end')
    expect(cell.className).toContain('tabular-nums')
    expect(screen.getByRole('cell', { name: 'А' }).className).not.toContain('text-end')
  })
})

describe('DataTable: строка, которая ждёт человека', () => {
  const table = (row: ReactNode) => (
    <Table>
      <TableBody>{row}</TableBody>
    </Table>
  )
  it('тон строки — та же подложка, что у строки списка; приманки: знак беды без тона и беда на «warning»', () => {
    render(
      table(
        <TableRow tone="danger">
          <TableCell>ВКонтакте</TableCell>
          <TableCell>
            <Icon tone="опасно" /> отвечает с ошибками
          </TableCell>
        </TableRow>,
      ),
    )
    const tr = document.querySelector<HTMLElement>('[data-slot="table-row"]')!
    expect(tr.getAttribute('data-tone')).toBe('danger')
    expect(tr.className).toContain('bg-danger-bg')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(
      () =>
        render(
          table(
            <TableRow>
              <TableCell>
                <Icon tone="опасно" /> отвечает с ошибками
              </TableCell>
            </TableRow>,
          ),
        ),
      'наживка: знак беды в одной ячейке широкой таблицы, строка без подложки',
    ).toThrow(/подложка тона/)
    expect(() =>
      render(
        table(
          <TableRow tone="warning">
            <TableCell>
              <IconIndicator kind="failed" label="Беда" />
            </TableCell>
          </TableRow>,
        ),
      ),
    ).toThrow(/«danger»/)
  })
})

describe('DataTableSkeleton', () => {
  it('та же форма: заголовки колонок видны, строки — скелетами', () => {
    const { container } = render(<DataTableSkeleton headers={H} rowCount={3} showHeader={false} showToolbar={false} />)
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Счёт', 'Остаток'])
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3)
    expect(container.querySelectorAll('tbody [data-slot=skeleton-text]').length).toBe(6)
  })
})

describe('ContainedListSkeleton', () => {
  it('та же форма, что список: та же коробка, линии строк, заглушки вместо заголовков; область занята', () => {
    const { container } = render(
      <>
        <ContainedList aria-label="Темы">
          <ContainedListItem>акции</ContainedListItem>
        </ContainedList>
        <ContainedListSkeleton rowCount={4} withText aria-label="Темы загружаются" />
      </>,
    )
    const [list, skeleton] = [...container.querySelectorAll('ul')]
    // Приманка: коробка списка поменялась, а у скелета — нет (или наоборот) → красное.
    expect(skeleton!.className).toBe(list!.className)
    expect(container.querySelector('[aria-label="Темы загружаются"]')?.getAttribute('aria-busy')).toBe('true')
    expect(skeleton!.querySelectorAll('[data-part=skeleton-row]')).toHaveLength(4)
    expect(skeleton!.querySelectorAll('[data-slot=skeleton-text]')).toHaveLength(8)
  })
})

describe('ContainedList', () => {
  it('группа (А4): заголовок с числом раскрывает строки; действие над группой видно и у свёрнутой, вне кнопки заголовка', () => {
    const toggle = vi.fn()
    const close = vi.fn()
    render(
      <ContainedList label="Очередь">
        <ContainedListGroup label="Спам" count={3} expanded={false} onToggle={toggle} action={<Button kind="danger--tertiary" size="sm" onClick={close}>Закрыть все (3)</Button>}>
          <ContainedListItem title="строка" />
        </ContainedListGroup>
      </ContainedList>,
    )
    const head = screen.getByRole('button', { name: /Спам/ })
    expect(head.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText('строка')).toBeNull()
    const act = screen.getByRole('button', { name: 'Закрыть все (3)' })
    expect(head.contains(act)).toBe(false)
    fireEvent.click(act)
    expect(close).toHaveBeenCalledTimes(1)
    expect(toggle).not.toHaveBeenCalled()
    fireEvent.click(head)
    expect(toggle).toHaveBeenCalledTimes(1)
  })

  it('действие над группой — малая кнопка с рамкой: красный текст без рамки — ошибка в разработке', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() =>
      render(
        <ContainedList label="Очередь">
          <ContainedListGroup label="Спам" count={3} expanded={false} onToggle={() => {}} action={<Button kind="danger--ghost" size="sm">Закрыть все (3)</Button>} />
        </ContainedList>,
      ),
    ).toThrow(/действие над группой — малая кнопка с рамкой/)
  })

  it('приманка: «Отмена» подтверждения в заголовке группы без рамки — ошибка; с рамкой — можно', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const confirm = (cancel: 'ghost' | 'secondary') => (
      <ContainedList label="Очередь">
        <ContainedListGroup
          label="Спам"
          count={3}
          expanded={false}
          onToggle={() => {}}
          action={
            <>
              <Button kind="danger" size="sm">Да, закрыть</Button>
              <Button kind={cancel} size="sm">Отмена</Button>
            </>
          }
        />
      </ContainedList>
    )
    expect(() => render(confirm('ghost'))).toThrow(/действие над группой — малая кнопка с рамкой/)
    expect(() => render(confirm('secondary'))).not.toThrow()
  })

  it('заголовок раскрытой группы липнет к верху колонки; свёрнутые в конце — к низу, одна над другой', () => {
    render(
      <ContainedList label="Очередь">
        <ContainedListGroup label="Критичные" count={240} expanded onToggle={() => {}}>
          <ContainedListItem title="строка" />
        </ContainedListGroup>
        <ContainedListGroup label="Плановые" count={5} expanded={false} onToggle={() => {}} />
        <ContainedListGroup label="Спам" count={2} expanded={false} onToggle={() => {}} />
      </ContainedList>,
    )
    const groups = [...document.querySelectorAll<HTMLElement>('[data-slot="contained-list-group"]')]
    expect(groups[0]!.querySelector('[data-part="group-head"]')!.className, 'наживка: заголовок раскрытой группы уезжает с её строками').toContain('sticky top-0')
    expect(groups[0]!.className).not.toContain('sticky')
    expect(groups[1]!.className, 'наживка: свёрнутая группа — за 240 строками').toContain('sticky')
    expect(groups[1]!.style.bottom).toBe('calc(1 * (var(--ds-size-dense) + 1px))')
    expect(groups[2]!.style.bottom).toBe('calc(0 * (var(--ds-size-dense) + 1px))')
    const list = document.querySelector('[data-slot="contained-list"] > ul')!
    expect(list.className, 'наживка: overflow-hidden делает список прокруткой — липкость пропадает').not.toContain('overflow-hidden')
  })

  it('строка с заголовком: действие своей колонкой у верха строки, на телефоне — строкой под содержимым; ждущая действия — на подложке тона', () => {
    render(
      <ContainedList label="Сделано">
        <ContainedListItem title="Георгий Ли" meta="12:30" tone="danger" onClick={() => {}} action={<Button kind="secondary" size="sm" renderIcon={Add}>Отправить снова</Button>}>
          текст комментария
        </ContainedListItem>
        <ContainedListItem title="Лада" onClick={() => {}} navigates />
      </ContainedList>,
    )
    const rows = [...document.querySelectorAll<HTMLElement>('[data-slot="contained-list-item"]')]
    const action = rows[0]!.querySelector<HTMLElement>('[data-part="row-action"]')!
    const cls = action.className.split(' ')
    expect(cls, 'наживка: кнопка поверх строки — длинный текст заходит под неё').not.toContain('absolute')
    expect(action.parentElement!.className, 'действие и содержимое — соседи в одном ряду: текст кончается у колонки действия').toContain('md:flex-nowrap')
    expect(action.parentElement!.className, 'действие у верха строки, а не по середине многострочного текста').toContain('items-start')
    expect(cls, 'на телефоне действие своей строкой — кнопка не съедает строку').toContain('basis-full')
    expect(cls).toContain('md:basis-auto')
    expect(rows[0]!.getAttribute('data-tone')).toBe('danger')
    expect(rows[0]!.className, 'наживка: строка «ждёт действия» не выделена среди обычных').toContain('bg-danger-bg')
    expect(rows[1]!.className).toContain('bg-surface')
    expect(rows[1]!.querySelector('svg'), 'наживка: строка-переход без шеврона — не видно, что она открывается').not.toBeNull()
  })

  it('наведение заливает шапку строки целиком — вместе с колонкой действия; приманка: заливка только у кнопки строки', () => {
    render(
      <ContainedList label="Части">
        <ContainedListItem title="Поток комментариев" tone="danger" details="1 из 4 групп не в порядке" action={<Button kind="secondary" size="sm" renderIcon={Add}>Переподключить</Button>}>
          доставка сломана
        </ContainedListItem>
        <ContainedListGroup label="Работают" count={2} expanded={false} onToggle={() => {}} action={<Button kind="secondary" size="sm" renderIcon={Add}>Все</Button>}>
          <ContainedListItem title="Разбор" />
        </ContainedListGroup>
      </ContainedList>,
    )
    const head = document.querySelector<HTMLElement>('[data-part="row-head"]')!
    const press = head.querySelector<HTMLElement>('[data-part="row-press"]')!
    expect(head.contains(head.querySelector('[data-part="row-action"]')), 'действие — в той же шапке, что и нажатие строки').toBe(true)
    expect(head.className, 'заливка наведения — у шапки строки целиком').toContain('has-[[data-part=row-press]:enabled:hover]:bg-hover')
    expect(press.className, 'наживка: заливка у кнопки строки обрывается перед колонкой действия').not.toContain('hover:bg-hover')
    const group = document.querySelector<HTMLElement>('[data-part="group-head"]')!
    expect(group.className).toContain('has-[[data-part=group-press]:hover]:bg-hover')
    expect(group.querySelector<HTMLElement>('[data-part="group-press"]')!.className, 'наживка: заливка группы — только у её кнопки').not.toContain('hover:bg-hover')
  })

  it('строка со знаком беды или внимания — на подложке своего тона; приманки: без тона и беда на «warning»', () => {
    render(
      <ContainedList label="Группы">
        <ContainedListItem title="Пекарня" tone="danger">
          <Icon tone="опасно" /> доставка сломана
        </ContainedListItem>
        <ContainedListItem title="Кофейня" tone="warning">
          <Icon tone="внимание" /> тишина
        </ContainedListItem>
        <ContainedListItem title="Студия">
          <Icon tone="хорошо" /> работает
        </ContainedListItem>
      </ContainedList>,
    )
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() =>
      render(
        <ContainedList label="Группы">
          <ContainedListItem title="Пекарня">
            <Icon tone="опасно" /> доставка сломана
          </ContainedListItem>
        </ContainedList>,
      ),
    ).toThrow(/подложка тона/)
    expect(() =>
      render(
        <ContainedList label="Группы">
          <ContainedListItem title="Пекарня" tone="warning">
            <Icon tone="опасно" /> доставка сломана
          </ContainedListItem>
        </ContainedList>,
      ),
    ).toThrow(/«danger»/)
    expect(
      () =>
        render(
          <ContainedList label="Группы">
            <ContainedListItem title="Пекарня">
              <IconIndicator kind="caution-minor" label="Тишина" />
            </ContainedListItem>
          </ContainedList>,
        ),
      'наживка: знак индикатора состояния без подложки строки',
    ).toThrow(/подложка тона/)
  })

  it('список, где ждать некого (nobodyWaits): строки спокойные; приманки — подложка тона и знак внимания в такой строке', () => {
    render(
      <ContainedList label="Проекты в архиве" nobodyWaits>
        <ContainedListItem title="Студия">
          <IconIndicator kind="not-started" label="Остановлено" />
        </ContainedListItem>
      </ContainedList>,
    )
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(
      () =>
        render(
          <ContainedList label="Проекты в архиве" nobodyWaits>
            <ContainedListItem title="Студия" tone="warning">
              приём стоит
            </ContainedListItem>
          </ContainedList>,
        ),
      'наживка: подложка у строки, где ждать некого',
    ).toThrow(/без подложки тона/)
    expect(
      () =>
        render(
          <ContainedList label="Проекты в архиве" nobodyWaits>
            <ContainedListItem title="Студия">
              <IconIndicator kind="caution-major" label="Тишина" />
            </ContainedListItem>
          </ContainedList>,
        ),
      'наживка: знак внимания у строки, где ждать некого',
    ).toThrow(/нет знака беды или внимания/)
  })

  it('строка с подробностями раскрывается нажатием: шеврон, aria-expanded, подробности под строкой; приманка — подробности и onClick вместе', () => {
    render(
      <ContainedList label="Части">
        <ContainedListItem title="Фоновая работа" details={<p>задачи ждут 12 мин</p>}>
          Задачи ждут дольше обычного
        </ContainedListItem>
      </ContainedList>,
    )
    const press = screen.getByRole('button', { name: /Фоновая работа/ })
    expect(press.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText('задачи ждут 12 мин'), 'свёрнутая — подробностей не видно').toBeNull()
    fireEvent.click(press)
    expect(press.getAttribute('aria-expanded')).toBe('true')
    const details = screen.getByText('задачи ждут 12 мин').closest<HTMLElement>('[data-part="row-details"]')!
    expect(press.getAttribute('aria-controls')).toBe(details.id)
    fireEvent.click(press)
    expect(screen.queryByText('задачи ждут 12 мин')).toBeNull()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() =>
      render(
        <ContainedList label="Части">
          <ContainedListItem title="Фоновая работа" details="подробности" onClick={() => {}} />
        </ContainedList>,
      ),
    ).toThrow(/одно нажатие/)
  })

  it('тесно на линии заголовка — первым сжимается сведение, имя последним', () => {
    render(
      <ContainedList label="Сделано">
        <ContainedListItem title="Лада Николаевна" meta="когда — не знаем" />
      </ContainedList>,
    )
    const title = document.querySelector('[data-part="row-title"]')!.className.split(' ')
    const meta = document.querySelector('[data-part="row-meta"]')!.className.split(' ')
    expect(title, 'наживка: имя сжимается вместе со временем и обрезается «Лада Н…»').toContain('shrink-0')
    expect(title, 'имя длиннее строки всё же обрезается, а не вылезает').toContain('max-w-full')
    expect(meta, 'наживка: сведение не сжимается и отнимает место у имени').not.toContain('shrink-0')
    expect(meta).toContain('truncate')
  })

  it('список внутри слоя (disclosed) — без своей коробки, только линии строк (А2)', () => {
    render(
      <ContainedList kind="disclosed" aria-label="Части">
        <ContainedListItem title="Воркер" />
      </ContainedList>,
    )
    const ul = document.querySelector('[data-slot="contained-list"] > ul')!
    expect(ul.className, 'наживка: коробка в коробке').not.toContain('rounded-surface')
    expect(ul.className).toContain('border-y')
  })

  it('подпись — имя списка; строка с onClick — кнопка; открытая — aria-current и «выбрано»', () => {
    const onClick = vi.fn()
    render(
      <ContainedList label="Проекты">
        {projects.slice(0, 3).map((p) => (
          <ContainedListItem key={p.id} onClick={onClick} aria-current={p.id === 'p2' || undefined}>
            {p.name}
          </ContainedListItem>
        ))}
      </ContainedList>,
    )
    const list = screen.getByRole('list', { name: 'Проекты' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: projects[0]!.name }))
    expect(onClick).toHaveBeenCalled()
    const cur = document.querySelectorAll('[aria-current=true]')
    expect(cur).toHaveLength(1)
    expect(cur[0].className).toContain('aria-[current=true]:bg-selected')
  })

  it('без видимой подписи имя список получает от aria-label — сам список, а не обёртка', () => {
    render(
      <ContainedList aria-label="Проекты в работе">
        <ContainedListItem>Северный</ContainedListItem>
      </ContainedList>,
    )
    const list = screen.getByRole('list', { name: 'Проекты в работе' })
    expect(list.tagName).toBe('UL')
    expect(document.querySelectorAll('[aria-label="Проекты в работе"]')).toHaveLength(1)
  })

  it('без onClick — не кнопка; выключенная кнопка не нажимается', () => {
    const onClick = vi.fn()
    render(
      <ContainedList>
        <ContainedListItem>просто</ContainedListItem>
        <ContainedListItem onClick={onClick} disabled>
          выкл
        </ContainedListItem>
      </ContainedList>,
    )
    expect(screen.queryByRole('button', { name: 'просто' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'выкл' }))
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('ContainedListItemEdit: правка строки на месте', () => {
  it('«Сохранить» — главная с Enter, «Отмена» — с рамкой и Esc; Enter сохраняет, Esc отменяет; ошибка — словами под полем', () => {
    // Приманка: «Сохранить» снова тихий, а клавиш на кнопках нет (ревью пачки 3, пара 19.2) — красное.
    const onSave = vi.fn()
    const onCancel = vi.fn()
    render(
      <ContainedList aria-label="Темы">
        <ContainedListItemEdit id="e" labelText="Переименовать тему «акции»" value="акции" onChange={() => {}} onSave={onSave} onCancel={onCancel} invalidText="Назовите тему" />
      </ContainedList>,
    )
    const save = screen.getByRole('button', { name: /Сохранить/ })
    const cancel = screen.getByRole('button', { name: /Отмена/ })
    expect(save.getAttribute('data-kind')).toBe('primary')
    expect(cancel.getAttribute('data-kind')).toBe('secondary')
    expect(save.textContent).toContain('Enter')
    expect(cancel.textContent).toContain('Esc')
    const field = screen.getByRole('textbox', { name: 'Переименовать тему «акции»' })
    fireEvent.submit(field.closest('form')!)
    expect(onSave).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Назовите тему')).toBeTruthy()
  })
})

describe('Pagination', () => {
  it('видные строки, выбор страницы и размера, стрелки; onChange({ page, pageSize })', () => {
    const onChange = vi.fn()
    render(<Pagination totalItems={150} pageSize={25} pageSizes={[10, 25, 50]} onChange={onChange} />)
    expect(document.querySelector('[data-part=range]')!.textContent).toBe('1–25 из 150')
    const back = screen.getByRole('button', { name: 'Предыдущая страница' }) as HTMLButtonElement
    expect(back.disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Следующая страница' }))
    expect(onChange).toHaveBeenLastCalledWith({ page: 2, pageSize: 25 })
    expect(document.querySelector('[data-part=range]')!.textContent).toBe('26–50 из 150')
    fireEvent.change(screen.getByRole('combobox', { name: 'Страница из 6' }), { target: { value: '6' } })
    expect(onChange).toHaveBeenLastCalledWith({ page: 6, pageSize: 25 })
    expect((screen.getByRole('button', { name: 'Следующая страница' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(screen.getByRole('combobox', { name: 'Строк на странице:' }), { target: { value: '50' } })
    expect(onChange).toHaveBeenLastCalledWith({ page: 1, pageSize: 50 })
    expect(document.querySelector('[data-part=range]')!.textContent).toBe('1–50 из 150')
  })

  it('число неизвестно: «страница N», вперёд — пока не isLastPage', () => {
    const { rerender } = render(<Pagination pagesUnknown page={3} pageSize={10} />)
    expect(screen.getByText('страница 3')).toBeTruthy()
    expect(document.querySelector('[data-part=range]')!.textContent).toBe('21–30')
    expect((screen.getByRole('button', { name: 'Следующая страница' }) as HTMLButtonElement).disabled).toBe(false)
    rerender(<Pagination pagesUnknown page={3} pageSize={10} isLastPage />)
    expect((screen.getByRole('button', { name: 'Следующая страница' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('список: показана не вся выборка', () => {
  it('«Показаны N из M» и малая кнопка с рамкой «Показать ещё»; спорящие числа краснеют (Б2, Д2)', () => {
    const more = vi.fn()
    render(
      <ContainedList aria-label="Разговоры" more={{ shown: 2, total: 137, onMore: more }}>
        <ContainedListItem title="Анна" />
        <ContainedListItem title="Борис" />
      </ContainedList>,
    )
    expect(screen.getByText('Показаны 2 из 137')).toBeTruthy()
    const btn = screen.getByRole('button', { name: /Показать ещё/ })
    expect(btn.getAttribute('data-kind')).toBe('secondary')
    fireEvent.click(btn)
    expect(more).toHaveBeenCalledOnce()
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      // приманка: на экране 30, а «всего» — число другой выборки
      expect(() => render(<ContainedList aria-label="р" more={{ shown: 30, total: 4 }} />)).toThrow(/из разных выборок/)
    } finally {
      quiet.mockRestore()
    }
  })
})
