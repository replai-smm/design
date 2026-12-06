/**
 * Состояние вместо данных (П12): первый запуск, всё сделано, ничего не найдено, нет доступа, ошибка — слова матрицы
 * облика; «сведения» — данных нет не из-за беды, и человеку есть что сделать («кабинет обновился — обновите страницу»):
 * знак «инфо», `role="status"`. Красный знак «ошибка» там, где ничего не сломано, — неправда. Плитка (`Tile`) со знаком тона состояния; у «ошибки» — подложка тона (Г1), заголовком и одним действием («Повторить», «Сбросить фильтры»).
 * «Всё сделано» и «первый запуск» — разные состояния. Загрузка — не здесь: скелет той же формы (`SkeletonText`, `SkeletonPlaceholder`).
 */
import { useContext, type ReactNode } from 'react'
import { KIND_BG } from '../lib/anatomy'
import { cx } from '../lib/cx'
import { ColumnBodyContext } from '../lib/place'
import { STATE_TONE, type StateKind } from '../lib/vocab'
import { Icon } from './Icon'
import { Tile } from './Tile'

export interface StateViewProps {
  kind: StateKind
  title: ReactNode
  description?: ReactNode
  /** Что сделать дальше: тихая кнопка или главная `<Button kind="primary">`. */
  action?: ReactNode
  className?: string
}

export function StateView({ kind, title, description, action, className }: StateViewProps) {
  // В теле колонки поверхность уже есть — плитка в ней была бы коробкой в коробке (А2): тот же текст на линии шапки колонки.
  const inColumn = useContext(ColumnBodyContext)
  // Сбой ждёт человека (Г1): подложка тона «ошибка» — громче «пусто» и не тише «внимания». Плитка — вид `error`,
  // в колонке — та же подложка из анатомии.
  const failed = kind === 'ошибка'
  const box = { 'data-slot': 'state-view', 'data-state': kind, role: failed ? 'alert' : 'status' } as const
  const body = (
    <div className="flex flex-col items-start gap-items">
      <div className="flex items-center gap-items">
        <Icon tone={STATE_TONE[kind]} />
        <p data-part="title" className="m-0 text-heading text-fg">
          {title}
        </p>
      </div>
      {description && <p className="m-0 max-w-prose text-body text-fg-muted">{description}</p>}
      {action}
    </div>
  )
  return inColumn ? (
    <div {...box} data-place="column" className={cx('p-blocks', failed && KIND_BG.error, className)}>
      {body}
    </div>
  ) : (
    <Tile {...box} kind={failed ? 'error' : undefined} className={className}>
      {body}
    </Tile>
  )
}
