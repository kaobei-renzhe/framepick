import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import SearchInput from './SearchInput'

describe('SearchInput', () => {
  it('把 ariaLabel 透传到 input 的 aria-label（placeholder 不作数）', () => {
    const html = renderToStaticMarkup(
      createElement(SearchInput, {
        value: '',
        onChange: () => undefined,
        ariaLabel: '搜索照片',
        placeholder: '搜索文件名、标签、备注…'
      })
    )
    expect(html).toContain('aria-label="搜索照片"')
  })
})
