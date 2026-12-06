import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useShortcut } from '../lib/shortcuts'
import { Button } from './Button'
import { ContainedList, ContainedListItem } from './ContainedList'
import { ShortcutListButton, ShortcutProvider } from './Shortcuts'

const rows = ['Первая строка', 'Вторая строка', 'Третья строка']

/**
 * Клавиша — на самом действии: «Сохранить Ctrl Enter», «Закрыть E». Клавиша экрана без кнопки («J — следующая строка») —
 * в списке «?», который открывает «Клавиши» в шапке списка, к которому клавиши относятся.
 */
function Example() {
  const [at, setAt] = useState(0)
  useShortcut(['J'], 'Следующая строка списка', () => setAt((i) => Math.min(i + 1, rows.length - 1)))
  useShortcut(['K'], 'Предыдущая строка списка', () => setAt((i) => Math.max(i - 1, 0)))
  return (
    <div className="flex max-w-wide flex-col gap-blocks">
      <ContainedList label="Строки" action={<ShortcutListButton />}>
        {rows.map((r, i) => (
          <ContainedListItem key={r} aria-current={i === at || undefined} onClick={() => setAt(i)}>
            {r}
          </ContainedListItem>
        ))}
      </ContainedList>
      <div className="flex flex-wrap items-center gap-items">
        <Button shortcut={['Ctrl', 'Enter']}>Сохранить</Button>
        <Button kind="secondary" shortcut={['E']}>
          Закрыть
        </Button>
      </div>
    </div>
  )
}

const meta = {
  title: 'Компоненты/Слои/ShortcutProvider',
  component: ShortcutProvider,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ShortcutProvider>
export default meta
type S = StoryObj<typeof meta>

export const Обычное: S = {
  render: () => (
    <ShortcutProvider>
      <Example />
    </ShortcutProvider>
  ),
}
