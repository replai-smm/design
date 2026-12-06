/**
 * Принципы дизайн-системы машиной (design/lint/principles.mjs; README «Правила — держит машина»): полки Storybook,
 * только токены, свои компоненты с именами ДС, глубокий импорт, облик экрана (поверхность, черта, знаки). Новое держит, старое — долг (храповик против базы PR).
 */
import { describe, it, expect, afterAll } from 'vitest'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { storyTitle, shelfProblem, ownComponents, dsNames, deepImports, lookProblems, check } from '../lint/principles.mjs'

const design = resolve(import.meta.dirname, '..')
const cli = resolve(design, 'lint/principles.mjs')

describe('полка из файла историй', () => {
  it('CSF: export default { title }, const meta = { … } satisfies Meta, export default meta; MDX', () => {
    expect(storyTitle(`export default { title: 'Компоненты/Окно', args: { title: 'не это' } }`)).toBe('Компоненты/Окно')
    expect(storyTitle(`const meta = {\n  component: X,\n  args: { title: 'Привет' },\n  title: "Экраны/SCR-03 Инбокс",\n} satisfies Meta<typeof X>\nexport default meta`)).toBe('Экраны/SCR-03 Инбокс')
    expect(storyTitle(`const meta: Meta<typeof X> = { title: \`Части продукта/Шапка\` }\nexport default meta`)).toBe('Части продукта/Шапка')
    expect(storyTitle(`import { Meta } from '@storybook/blocks'\n<Meta title="Основы/Цвета" />`)).toBe('Основы/Цвета')
  })
  it('без title (Storybook назвал бы по пути) — null; title переменной — null', () => {
    expect(storyTitle(`export default { component: X, args: { title: 'x' } }`)).toBeNull()
    expect(storyTitle(`const t = 'Экраны/SCR-01'\nexport default { title: t }`)).toBeNull()
  })
})

describe('полки', () => {
  it('ДС: Основы · Компоненты · Паттерны', () => {
    for (const t of ['Основы/Роли', 'Компоненты/Элементы/Кнопка', 'Компоненты/Поверхности/Карточка', 'Компоненты/Составные/Три колонки', 'Паттерны/Формы'])
      expect(shelfProblem(t, 'ds')).toBeNull()
    for (const t of ['Компоненты/Кнопка', 'Компоненты/Основы/Роли', 'Элементы/Кнопка', 'Атомы/Кнопка', 'Кнопка', 'Экраны/SCR-01 Вход'])
      expect(shelfProblem(t, 'ds')).toMatch(/не полка/)
  })
  it('продукт: только Экраны/SCR-NN …; полка ДС — «не дублируется»', () => {
    for (const t of ['Экраны/SCR-03 Инбокс', 'Экраны/SCR-12', 'Экраны/SCR-03 Инбокс/Пусто', 'Экраны/SCR-03 Инбокс/Строка очереди'])
      expect(shelfProblem(t, 'product')).toBeNull()
    expect(shelfProblem('Инбокс/Очередь', 'product')).toMatch(/не полка/)
    expect(shelfProblem('Экраны/Инбокс', 'product')).toMatch(/не полка/)
    expect(shelfProblem('Части продукта/Шапка', 'product')).toMatch(/не полка/)
    expect(shelfProblem('Элементы/Кнопка', 'product')).toMatch(/не дублируется/)
    expect(shelfProblem('Компоненты/Вкладки', 'product')).toMatch(/не дублируется/)
    expect(shelfProblem('Паттерны/Формы', 'product')).toMatch(/не дублируется/)
    expect(shelfProblem(null, 'product')).toMatch(/нет title/)
  })
  it('истории самой ДС-React — все на полках', () => {
    const r = check({ repo: design, kind: 'ds', roots: ['react/src'], strict: true })
    expect(r.block.filter((x) => x.check === 'полки')).toEqual([])
  })
})

describe('свои компоненты с именами ДС', () => {
  const names = dsNames()
  it('имена — компоненты из react/src/index.ts, без типов и хуков', () => {
    for (const n of ['Button', 'Modal', 'ThreeColumn', 'ChatThread', 'Tag', 'ConfirmProvider']) expect(names.has(n)).toBe(true)
    for (const n of ['ButtonProps', 'useToast', 'cx', 'TAG_TYPES', 'SERIES', 'TONES']) expect(names.has(n)).toBe(false)
  })
  it('ловит function, const, class; не ловит импорт, вызов и строку с ds-allow', () => {
    const src = [
      `import { Button } from '@replai-smm/design'`,
      `export function Modal(props) { return null }`,
      `const Tabs = ({ items }) => null`,
      `export const Tile: FC = () => null`,
      `class Tooltip extends Component {}`,
      `const x = <Button>ok</Button>`,
      `const Avatar = forwardRef(() => null) // ds-allow: своя картинка продукта, интент I-avatar`,
      `const ModalTitle = () => null`,
    ].join('\n')
    expect(ownComponents(src, names)).toEqual([
      { name: 'Modal', line: 2 },
      { name: 'Tabs', line: 3 },
      { name: 'Tile', line: 4 },
      { name: 'Tooltip', line: 5 },
    ])
  })
})

describe('глубокий импорт (ds/deep-import)', () => {
  const specs = (text: string) => deepImports(text).map((d: { spec: string; line: number }) => `${d.line} ${d.spec}`)
  it('приманка: путь мимо exports — красный (from, import(), require, import без имён)', () => {
    expect(
      specs(
        [
          `import { Button } from '@replai-smm/design/react/src/components/Button'`,
          `const m = await import("@replai-smm/design/react/src/index")`,
          `const r = require('@replai-smm/design/lib/architecture.mjs')`,
          `import '@replai-smm/design/react/src/ds.css'`,
        ].join('\n'),
      ),
    ).toEqual([
      '1 @replai-smm/design/react/src/components/Button',
      '2 @replai-smm/design/react/src/index',
      '3 @replai-smm/design/lib/architecture.mjs',
      '4 @replai-smm/design/react/src/ds.css',
    ])
  })
  it('не трогает: корень, пути из exports, комментарий, строку с ds-allow', () => {
    expect(
      specs(
        [
          `import { Button, Page } from '@replai-smm/design'`,
          `import { TONES } from '@replai-smm/design/tokens'`,
          `import scale from '@replai-smm/design/scale.json'`,
          `import { scan } from '@replai-smm/design/lint/scan'`,
          `import '@replai-smm/design/fonts/IBMPlexSans-Regular.woff2'`,
          `// было: from '@replai-smm/design/react/src/components/Button'`,
          `import { x } from '@replai-smm/design/react/src/x' // ds-allow: мост до выпуска v1.1, интент I-bridge`,
        ].join('\n'),
      ),
    ).toEqual([])
  })
})

describe('храповик против базы PR', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ds-principles-'))
  const g = (...a: string[]) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8' })
  const put = (p: string, s: string) => {
    mkdirSync(join(dir, p, '..'), { recursive: true })
    writeFileSync(join(dir, p), s)
  }
  g('init', '-q', '-b', 'main')
  g('config', 'user.email', 't@t')
  g('config', 'user.name', 't')
  put('src/old.stories.tsx', `export default { title: 'Инбокс/Очередь' }\nexport const A = {}\n`)
  put('src/good.stories.tsx', `export default { title: 'Экраны/SCR-03 Инбокс' }\n`)
  put('src/ui/button.tsx', `export function Button() { return null }\n`)
  put('src/a.css', `.a { color: #fff; padding: 12px }\n`)
  put('src/legacy.ts', `import { Button } from '@replai-smm/design/react/src/components/Button'\n`)
  put('src/__tests__/x.test.tsx', `const Modal = () => null; expect(c).toBe('#fff')\n`)
  g('add', '.')
  g('commit', '-qm', 'база')
  g('checkout', '-qb', 'pr')
  put('src/old.stories.tsx', `export default { title: 'Инбокс/Очередь' }\nexport const A = {}\nexport const B = {}\n`)
  put('src/good.stories.tsx', `export default { title: 'Инбокс' }\n`)
  put('src/new.stories.tsx', `export default { title: 'Компоненты/Кнопка' }\n`)
  put('src/ui/button.tsx', `export function Button() { return null }\nexport const x = 1\n`)
  put('src/a.css', `.a { color: #fff; padding: 12px; margin: 8px }\n`)
  put('src/dialog.tsx', `export function Modal() { return <div style={{ padding: 12 }} /> }\n`)
  put('src/legacy.ts', `import { Button } from '@replai-smm/design/react/src/components/Button'\nexport const x = 1\n`)
  put('src/deep.ts', `import { Tile } from '@replai-smm/design/react/src/components/Tile'\n`)
  put('src/__tests__/x.test.tsx', `const Modal = () => null; expect(c).toBe('#000')\n`)
  g('add', '.')
  g('commit', '-qm', 'PR')
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  it('новое держит, старое — долг', () => {
    const r = check({ repo: dir, kind: 'product', roots: ['src'], base: 'main' })
    const k = (l: any[]) => l.map((x) => `${x.check} ${x.file}`).sort()
    expect(k(r.block)).toEqual([
      'импорт src/deep.ts', // новый глубокий импорт
      'полки src/good.stories.tsx', // была верной — сломать нельзя
      'полки src/new.stories.tsx', // новый файл — сразу на полку
      'свои src/dialog.tsx',
      'токены src/a.css', // margin: 8px — новое; color и padding — долг
      'токены src/dialog.tsx',
    ])
    expect(r.block.find((x) => x.file === 'src/a.css').text).toContain('margin: 8px')
    expect(k(r.warn)).toEqual(['импорт src/legacy.ts', 'полки src/old.stories.tsx', 'свои src/ui/button.tsx', 'токены src/a.css'])
  })

  it('командная строка: новое — выход 1; без базы — отчёт, выход 0; незакоммиченное тоже смотрит', () => {
    const run = (...a: string[]) => {
      try {
        return { code: 0, out: execFileSync('node', [cli, ...a], { cwd: dir, encoding: 'utf8' }) }
      } catch (e: any) {
        return { code: e.status, out: String(e.stdout) + String(e.stderr) }
      }
    }
    const pr = run('--kind', 'product', '--base', 'main', 'src')
    expect(pr.code).toBe(1)
    expect(pr.out).toContain('✗ дизайн-система')
    expect(run('--kind', 'product', 'src').code).toBe(0)
    expect(run('--kind', 'product', '--strict', 'src').code).toBe(1)
    expect(run('src').code).toBe(2)

    g('checkout', '-q', 'main')
    put('src/fresh.stories.tsx', `export default { title: 'Экраны/SCR-04 Шапка' }\n`)
    put('src/fresh2.stories.tsx', `export default { title: 'Шапка' }\n`)
    const local = run('--kind', 'product', '--base', 'main', 'src')
    expect(local.code).toBe(1)
    expect(local.out).toContain('src/fresh2.stories.tsx')
    expect(local.out).not.toContain('src/fresh.stories.tsx:')
  })
})

describe('облик экрана: поверхность (А3), черта (Б3), знаки (Б5)', () => {
  it('приманка: своя белая коробка в рамке, своя черта, «Отправить ↗», эмодзи — красные; комментарий и no-underline — нет', () => {
    const text = [
      `export const A = () => <div className="rounded-surface border border-line bg-surface p-blocks shadow-overlay">x</div>`,
      `export const B = () => <button className="text-accent underline">Удалить</button>`,
      `export const C = () => <Button>Отправить ↗</Button>`,
      `export const D = () => <span>🔴 упало</span>`,
      `// стрелка → в комментарии — не видна человеку`,
      `export const E = () => <a className="no-underline">x</a>`,
    ].join('\n')
    expect(lookProblems(text).map((f: any) => `${f.line} ${f.rule} ${f.value}`).sort()).toEqual([
      '1 поверхность bg-surface',
      '1 поверхность rounded-surface',
      '1 поверхность shadow-overlay',
      '2 черта underline',
      '3 знаки ↗',
      '4 знаки 🔴',
    ])
  })

  it('храповик: новое держит, старое — долг; истории не смотрит', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ds-look-'))
    const g = (...a: string[]) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8' })
    const put = (p: string, s: string) => {
      mkdirSync(join(dir, p, '..'), { recursive: true })
      writeFileSync(join(dir, p), s)
    }
    try {
      g('init', '-q', '-b', 'main')
      g('config', 'user.email', 't@t')
      g('config', 'user.name', 't')
      put('src/old.tsx', `export const A = () => <a className="underline">x</a>\n`)
      g('add', '.')
      g('commit', '-qm', 'база')
      g('checkout', '-qb', 'pr')
      put('src/old.tsx', `export const A = () => <a className="underline">x</a>\nexport const B = 1\n`)
      put('src/new.tsx', `export const C = () => <div className="bg-surface">Отправить ↗</div>\n`)
      put('src/new.stories.tsx', `export default { title: 'Экраны/SCR-01 Х' }\nexport const S = () => <div className="bg-surface" />\n`)
      g('add', '.')
      g('commit', '-qm', 'PR')
      const r = check({ repo: dir, kind: 'product', roots: ['src'], base: 'main' })
      const k = (l: any[]) => l.filter((x) => x.check === 'облик').map((x) => x.file).sort()
      expect(k(r.block)).toEqual(['src/new.tsx', 'src/new.tsx'])
      expect(k(r.warn)).toEqual(['src/old.tsx'])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
