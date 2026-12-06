import type { Meta, StoryObj } from '@storybook/react-vite'
import { AILabel } from './AILabel'

const meta = {
  title: 'Компоненты/Элементы/AILabel',
  component: AILabel,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof AILabel>
export default meta
type S = StoryObj<typeof meta>

/** Слово «ИИ» рядом со сделанным машиной; после правки человеком — «ИИ, поправлено»; с объяснением — кнопка «почему». */
export const Обычное: S = {
  render: () => (
    <div className="flex flex-wrap items-center gap-blocks">
      <AILabel />
      <AILabel revised />
      <AILabel explanation="Черновик собран по трём похожим ответам за прошлую неделю." />
    </div>
  ),
}
