import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { allWorking, many, projects, type ProjectRow } from '../stories/fixtures'
import { Add, Undo } from '../lib/icons.gen'
import { Button } from './Button'
import { IconIndicator } from './IconIndicator'
import { ContainedList, ContainedListGroup, ContainedListItem, ContainedListItemEdit } from './ContainedList'
import { OverflowMenu, OverflowMenuItem } from './OverflowMenu'
import { SkeletonText } from './SkeletonText'
import { StateView } from './StateView'

/**
 * Проекты: подпись и «Добавить» у неё; у строки три места — заголовок (имя), сведения (команда) и текст (причина); строка —
 * кнопка во всю ширину, открытая — `aria-current`; одно видимое действие с рамкой и значком, остальное — в меню «⋯».
 */
function Projects({ rows = projects, selected }: { rows?: ProjectRow[]; selected?: string }) {
  return (
    <ContainedList
      label="Проекты"
      className="max-w-wide"
      action={
        <Button kind="ghost" size="sm" renderIcon={Add}>
          Добавить
        </Button>
      }
    >
      {rows.map((r) => (
        <ContainedListItem
          key={r.id}
          onClick={() => {}}
          aria-current={r.id === selected || undefined}
          title={r.name}
          meta={r.team}
          action={
            <>
              <Button kind="secondary" size="sm" renderIcon={Undo} aria-label={`Вернуть в работу: ${r.name}`}>
                Вернуть в работу
              </Button>
              <OverflowMenu iconDescription={`Ещё: ${r.name}`} flipped>
                <OverflowMenuItem itemText="Переименовать" />
                <OverflowMenuItem itemText="Удалить" isDelete hasDivider />
              </OverflowMenu>
            </>
          }
        >
          <span className="block truncate">{r.reason}</span>
        </ContainedListItem>
      ))}
    </ContainedList>
  )
}

const meta = {
  title: 'Компоненты/Коллекции/ContainedList',
  component: Projects,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Projects>
export default meta
type S = StoryObj<typeof meta>

export const Обычное: S = {}
/** Открытая строка — «выбрано» и aria-current (её карточка видна рядом). */
export const Выбрана: S = { args: { selected: 'p6' } }
/** Группы в одном списке (А4): заголовок на утопленной полосе с числом, свёрнутая группа — только заголовок и действие над группой; прокрутка одна. */
export const Группы: S = {
  render: function Groups() {
    const [open, setOpen] = useState('a')
    const half = Math.ceil(projects.length / 2)
    const parts = [
      { key: 'a', label: 'Ждут решения', rows: projects.slice(0, half) },
      { key: 'b', label: 'Остальные', rows: projects.slice(half) },
    ]
    return (
      <ContainedList label="Проекты" className="max-w-wide">
        {parts.map((g) => (
          <ContainedListGroup
            key={g.key}
            label={g.label}
            count={g.rows.length}
            expanded={open === g.key}
            onToggle={() => setOpen(open === g.key ? '' : g.key)}
            action={g.key === 'b' ? <Button kind="danger--tertiary" size="sm">Закрыть все ({g.rows.length})</Button> : undefined}
          >
            {g.rows.map((r) => (
              <ContainedListItem key={r.id} onClick={() => {}} title={r.name} meta={r.team}>
                <span className="block truncate">{r.reason}</span>
              </ContainedListItem>
            ))}
          </ContainedListGroup>
        ))}
      </ContainedList>
    )
  },
}
/** Загрузка — скелет строк той же высоты; `aria-busy` — у области, которая грузит. */
export const Загрузка: S = {
  tags: ['state:загрузка'],
  render: () => (
    <div role="status" aria-busy="true" className="max-w-wide">
      <span className="sr-only">Проекты: загрузка</span>
      <ContainedList label="Проекты">
        {Array.from({ length: 5 }, (_, i) => (
          <ContainedListItem key={i}>
            <SkeletonText width={i % 2 ? '50%' : '75%'} />
          </ContainedListItem>
        ))}
      </ContainedList>
    </div>
  ),
}
/** Ошибка и пусто — StateView на месте строк. */
export const Ошибка: S = { tags: ['state:ошибка'], render: () => <StateView kind="ошибка" title="Список не загрузился" action={<Button kind="secondary">Повторить</Button>} /> }
export const ПервыйЗапуск: S = { tags: ['state:первый запуск'], render: () => <StateView kind="первый запуск" title="Проектов пока нет" /> }
export const ВсёСделано: S = { tags: ['state:всё сделано'], args: { rows: allWorking } }
export const НичегоНеНайдено: S = { tags: ['state:ничего не найдено'], render: () => <StateView kind="ничего не найдено" title="Ничего не найдено" action={<Button kind="secondary">Сбросить поиск</Button>} /> }
export const НетДоступа: S = { tags: ['state:нет доступа'], render: () => <StateView kind="нет доступа" title="Нет доступа к проектам" /> }

function ShowMore() {
  const [limit, setLimit] = useState(50)
  return (
    <div className="flex max-w-wide flex-col gap-items">
      <Projects rows={many.slice(0, limit)} />
      {limit < many.length && (
        <div>
          <Button kind="ghost" onClick={() => setLimit(limit + 50)}>
            Показать ещё · {many.length - limit}
          </Button>
        </div>
      )}
    </div>
  )
}
/** 150 строк: первые 50 и «Показать ещё» (паттерн «Обрезка содержимого»). */
export const Много: S = { tags: ['state:много'], render: () => <ShowMore /> }

/** Правка строки на месте: поле, «Сохранить» видом главной с Enter, «Отмена» с рамкой и Esc. */
function EditInPlace() {
  const [name, setName] = useState('акции')
  return (
    <ContainedList aria-label="Темы" className="max-w-wide">
      <ContainedListItem>доставка</ContainedListItem>
      <ContainedListItemEdit id="topic-edit" labelText="Переименовать тему «акции»" value={name} onChange={setName} onSave={() => {}} onCancel={() => setName('акции')} />
      <ContainedListItem>кухня</ContainedListItem>
    </ContainedList>
  )
}
export const ПравкаНаМесте: S = { render: () => <EditInPlace /> }

/** Подробности строки: нажатие раскрывает под строкой числа и дела, которым тесно в справке «i»; шеврон в начале. */
/** Ждать некого (`nobodyWaits`): работа остановлена намеренно — строки без подложки и без знака беды, только спокойное состояние. */
export const ЖдатьНекого: S = {
  render: () => (
    <ContainedList label="Проекты в архиве" nobodyWaits className="max-w-wide">
      <ContainedListItem title="Кофейня" meta={<IconIndicator kind="not-started" label="Остановлено" />} />
      <ContainedListItem title="Студия" meta={<IconIndicator kind="not-started" label="Остановлено" />} />
    </ContainedList>
  ),
}

export const Подробности: S = {
  render: () => (
    <ContainedList label="Части" className="max-w-wide">
      <ContainedListItem title="Фоновая работа" meta="проверено 19:32" defaultExpanded details={<p>Задачи ждут очереди 12 мин — обычно до 1 мин. Последняя выполнена в 19:05.</p>}>
        Задачи ждут дольше обычного
      </ContainedListItem>
      <ContainedListItem title="Разбор машиной" details={<p>3 задачи без разметки дольше 30 минут.</p>}>
        Разметка отстаёт
      </ContainedListItem>
    </ContainedList>
  ),
}

/** Длинный текст строки кончается у колонки действия: под кнопку не заходит; на телефоне кнопка — своей строкой под текстом. */
export const ДлинныйТекст: S = {
  render: () => (
    <ContainedList label="Беды" className="max-w-wide">
      <ContainedListItem
        title="Поток комментариев"
        meta="с 20.09 14:14"
        action={
          <Button kind="secondary" size="sm" renderIcon={Undo}>
            Переподключить
          </Button>
        }
      >
        Пекарня на Мойке: доставка комментариев остановилась — сервер Replai удалён из группы ВКонтакте, новые комментарии не приходят
      </ContainedListItem>
    </ContainedList>
  ),
}
