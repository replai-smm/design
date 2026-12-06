/**
 * Разница двух чисел: стрелка знака тона («хорошо» — рост к лучшему, «опасно» — к худшему), число — цветом текста,
 * слово — для читалки («больше на 12,5%»). Проценты (сравнение периодов) или рубли (остаток бюджета: факт −
 * план). Другая мера (штуки, часы) — `text`: модуль разницы словами продукта («12», «3 ч 20 мин»). `tone={false}` — без
 * тона: в широкой таблице тон отвлекает от чисел, а где рост не «хорошо» и не «плохо» — тон соврал бы. Ноль — без стрелки,
 * «без изменений».
 * Разница читается в линию с числами рядом: кегль и цвет текста — от места (ячейка таблицы, строка плитки), стрелка —
 * во весь значок по середине строки. Свой мелкий кегль и сдвиг ниже строки — приманки теста.
 */
import { cx, rule } from '../lib/cx'
import { TONE } from '../lib/vocab'
import { Icon } from './Icon'

const PCT = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1, minimumFractionDigits: 1 })
const RUB = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })

export type DeltaUnit = '%' | '₽'

/** Модуль разницы словами с единицей: «12,5%», «1 234 ₽». */
export function deltaText(value: number, unit: DeltaUnit = '%'): string {
  return unit === '₽' ? `${RUB.format(Math.abs(Math.round(value)))} ₽` : `${PCT.format(Math.abs(value))}%`
}

export interface DeltaProps {
  /** Разница со знаком: рост — больше нуля. */
  value: number
  /** Рост — хорошо (по умолчанию) или плохо (расход, перерасход). */
  higherIsBetter?: boolean
  unit?: DeltaUnit
  /** Стрелка тоном (по умолчанию); `false` — без тона. */
  tone?: boolean
  /** Модуль разницы словами, когда мера — не % и не ₽: «12», «3 ч 20 мин». Тогда `unit` не задают. */
  text?: string
}

export function Delta({ value, higherIsBetter = true, unit, tone = true, text }: DeltaProps) {
  rule(!(text !== undefined && unit !== undefined), 'у разницы либо единица (`unit`), либо свои слова (`text`) — не то и другое')
  const zero = unit === '₽' ? Math.round(value) === 0 : value === 0
  const up = value > 0
  const good = up === higherIsBetter
  return (
    <span data-slot="delta" data-direction={zero ? 'none' : up ? 'up' : 'down'} className="inline-flex items-center gap-tight align-middle whitespace-nowrap">
      {zero ? (
        <span className="sr-only">без изменений,</span>
      ) : (
        <>
          <Icon name={up ? 'arrow-up' : 'arrow-down'} className={cx(tone && (good ? TONE['хорошо'].mark : TONE['опасно'].mark))} />
          <span className="sr-only">{up ? 'больше на' : 'меньше на'}</span>
        </>
      )}
      {text ?? deltaText(value, unit)}
    </span>
  )
}
