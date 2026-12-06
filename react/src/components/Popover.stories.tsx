import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './Button'
import { Checkbox } from './Checkbox'
import { Popover, PopoverContent } from './Popover'

const meta = {
  title: 'Компоненты/Слои/Popover',
  component: Popover,
  parameters: { layout: 'padded' },
  args: {
    open: true,
    style: { minHeight: 240 },
    children: (
      <>
        <Button kind="secondary">Все клиенты</Button>
        <PopoverContent aria-label="Рамка">
          <div className="flex flex-col p-compact">
            <Checkbox id="p-all" labelText="Все клиенты" />
            <Checkbox id="p-a" labelText="Батон" />
            <Checkbox id="p-b" labelText="Кофейня «Пар»" />
          </div>
        </PopoverContent>
      </>
    ),
  },
} satisfies Meta<typeof Popover>
export default meta
type S = StoryObj<typeof meta>

/** Открыта: поверхность слоя под кнопкой — край, тень; содержимое любое. */
export const Обычное: S = {}
/** Закрыта: видна только кнопка. */
export const Закрыто: S = { args: { open: false } }
