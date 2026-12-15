import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Progress from './Progress'

const render = (value: number): string =>
  renderToStaticMarkup(createElement(Progress, { value, label: '导入进度' }))

describe('Progress', () => {
  it('带 progressbar 语义：名称 + 0–100 值', () => {
    const html = render(42.4)
    expect(html).toContain('role="progressbar"')
    expect(html).toContain('aria-label="导入进度"')
    expect(html).toContain('aria-valuemin="0"')
    expect(html).toContain('aria-valuemax="100"')
    expect(html).toContain('aria-valuenow="42"')
    expect(html).toContain('width:42%')
  })

  it('越界与非法值夹到 0–100', () => {
    expect(render(-5)).toContain('aria-valuenow="0"')
    expect(render(180)).toContain('aria-valuenow="100"')
    expect(render(Number.NaN)).toContain('aria-valuenow="0"')
  })
})
