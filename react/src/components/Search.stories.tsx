import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Search } from './Search'

function Demo({ initial, clearable }: { initial: string; clearable?: boolean }) {
  const [v, set] = useState(initial)
  return <Search labelText="Поиск по группам" placeholder="Название группы" value={v} onChange={(e) => set(e.target.value)} clearable={clearable} className="max-w-popup" />
}

const meta = {
  title: 'Компоненты/Поля/Search',
  component: Demo,
  parameters: { layout: 'padded' },
  args: { initial: '' },
} satisfies Meta<typeof Demo>
export default meta
type S = StoryObj<typeof meta>

export const Обычное: S = {}
/** Набрано — «очистить»; Esc тоже стирает. */
export const Набрано: S = { args: { initial: 'склад' } }
/** У списка свой сброс на виду («Сбросить поиск» в «ничего не найдено») — своего «×» у поля нет: сброс один. */
export const СбросУСписка: S = { args: { initial: 'склад', clearable: false } }
