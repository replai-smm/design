/**
 * Метка ИИ (Carbon: AILabel) — слово «ИИ» в рамке рядом с тем, что сделала машина: тема, черновик, важность. По нажатию —
 * объяснение словами (`explanation`), почему машина так решила. После правки человеком (`revised`) метка говорит
 * «ИИ, поправлено» — видно, где текст уже человеческий. Блёстки и знаков без слова нет (NN/g: блёстку не читают как «ИИ»).
 */
import type { ReactNode } from 'react'
import { cx } from '../lib/cx'
import { Toggletip, ToggletipButton, ToggletipContent } from './Toggletip'

export interface AILabelProps {
  /** Почему машина так решила — одной-двумя фразами. Нет — метка без раскрытия. */
  explanation?: ReactNode
  /** Человек поправил сделанное машиной. */
  revised?: boolean
  className?: string
}

const LOOK = 'inline-flex min-h-icon items-center rounded-control border border-line-strong px-tight text-caption text-fg-muted'

export function AILabel({ explanation, revised = false, className }: AILabelProps) {
  const word = (
    <span data-slot="ai-label" className={cx(LOOK, className)}>
      {revised ? 'ИИ, поправлено' : 'ИИ'}
    </span>
  )
  if (!explanation) return word
  return (
    <span className="inline-flex items-center gap-tight">
      {word}
      <Toggletip align="bottom-start">
        <ToggletipButton label="Почему так решил ИИ" />
        <ToggletipContent>{explanation}</ToggletipContent>
      </Toggletip>
    </span>
  )
}
