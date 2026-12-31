import { describe, expect, it } from 'vitest'
import { PICKBOOK_COPY, normalizePickbookLocale } from './copy'
import { PICKBOOK_PER_PAGE, buildPickbookHtml, escapeHtml, pickbookPageCount } from './html'
import type { PickbookShot } from './html'

function makeShots(count: number, seqs?: number[]): PickbookShot[] {
  return Array.from({ length: count }, (_, index) => ({
    seq: seqs ? seqs[index] : index + 1,
    width: 1200,
    height: 800,
    b64: `QUJD${index}`
  }))
}

function baseInput(overrides: Partial<Parameters<typeof buildPickbookHtml>[0]> = {}) {
  return {
    title: '小林 · 老门东街拍',
    client: '王女士',
    date: '2026-12-31',
    lang: 'zh' as const,
    shots: makeShots(3),
    ...overrides
  }
}

describe('pickbook 页数与转义', () => {
  it('页数公式：封面 1 页 + 每 12 张 1 页', () => {
    expect(PICKBOOK_PER_PAGE).toBe(12)
    expect(pickbookPageCount(0)).toBe(1)
    expect(pickbookPageCount(1)).toBe(2)
    expect(pickbookPageCount(30)).toBe(4)
    expect(pickbookPageCount(200)).toBe(18)
    expect(pickbookPageCount(999)).toBe(85)
  })

  it('escapeHtml 覆盖 & < > " 单引号', () => {
    expect(escapeHtml(`<a href="x" title='y'>&</a>`)).toBe(
      '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;'
    )
  })

  it('normalizePickbookLocale 缺省中文，只认 en', () => {
    expect(normalizePickbookLocale('en')).toBe('en')
    expect(normalizePickbookLocale('zh')).toBe('zh')
    expect(normalizePickbookLocale(undefined)).toBe('zh')
    expect(normalizePickbookLocale('fr')).toBe('zh')
  })
})

describe('中文 30 张版式', () => {
  const html = buildPickbookHtml(baseInput({ shots: makeShots(30) }))

  it('共 4 页：封面 1 + 图版 3，最后一页不带分页', () => {
    expect(html.match(/<section class="page/g)).toHaveLength(4)
    expect(html).toContain('class="page cover"')
    expect(html).toMatch(/class="page plate last"/)
    expect(html).toContain('.page.last { break-after: auto; page-break-after: auto; }')
  })

  it('封面 6 要素与选片说明齐全', () => {
    expect(html).toContain('拾帧 framepick')
    expect(html).toContain('>选片册</h1>')
    expect(html).toContain('>项目</span>')
    expect(html).toContain('小林 · 老门东街拍')
    expect(html).toContain('>客户</span>')
    expect(html).toContain('王女士')
    expect(html).toContain('>日期</span>')
    expect(html).toContain('2026-12-31')
    expect(html).toContain('>张数</span>')
    expect(html).toContain('共 30 张')
    expect(html).toContain('记下喜欢的编号，回复如「要：3、7、12；要修：5；不要：2」')
  })

  it('编号 #001–#030 连续，按每页 12 张切分（12 / 12 / 6）', () => {
    for (let i = 1; i <= 30; i++) {
      expect(html).toContain(`#${String(i).padStart(3, '0')}`)
    }
    expect(html).not.toContain('#031')
    const plates = html.split('<section class="page plate')
    expect(plates).toHaveLength(4)
    expect((plates[1].match(/class="cell"/g) ?? []).length).toBe(12)
    expect((plates[2].match(/class="cell"/g) ?? []).length).toBe(12)
    expect((plates[3].match(/class="cell"/g) ?? []).length).toBe(6)
  })

  it('页眉与页脚文案正确', () => {
    expect(html).toContain('<span>小林 · 老门东街拍 · 王女士</span>')
    expect(html).toContain('<span>选片册 · 2026-12-31</span>')
    expect(html).toContain('<span>拾帧 · framepick</span>')
    expect(html).toContain('第 2 / 4 页')
    expect(html).toContain('第 4 / 4 页')
  })

  it('编号取 shot.seq 而非页内序号', () => {
    const shotHtml = buildPickbookHtml(baseInput({ shots: makeShots(2, [7, 12]) }))
    expect(shotHtml).toContain('#007')
    expect(shotHtml).toContain('#012')
    expect(shotHtml).not.toContain('#001')
    expect(shotHtml).toContain('alt="#007"')
  })
})

describe('英文与边界', () => {
  it('英文版全部静态文案为英文', () => {
    const html = buildPickbookHtml(baseInput({ lang: 'en', shots: makeShots(30) }))
    expect(html).toContain('<html lang="en">')
    expect(html).toContain('>Selection Book</h1>')
    expect(html).toContain('>Project</span>')
    expect(html).toContain('>Client</span>')
    expect(html).toContain('>Date</span>')
    expect(html).toContain('>Photos</span>')
    expect(html).toContain('30 photos')
    expect(html).toContain('Selection Book · 2026-12-31')
    expect(html).toContain('Page 2 of 4')
    expect(html).toContain('Page 4 of 4')
    expect(html).not.toContain('选片册')
    expect(html).toContain('<title>小林 · 老门东街拍 · Selection Book</title>')
  })

  it('客户为空时整行省略，页眉只留项目名', () => {
    const html = buildPickbookHtml(baseInput({ client: '   ' }))
    expect(html).not.toContain('>客户</span>')
    expect(html).not.toContain('<span>小林 · 老门东街拍 · </span>')
    expect(html).toContain('<span>小林 · 老门东街拍</span>')
  })

  it('标题与客户里的特殊字符全部转义，不产生裸标签', () => {
    const html = buildPickbookHtml(
      baseInput({ title: `A&B <img src=x> "q" 's'`, client: `C<D>` })
    )
    expect(html).not.toContain('<img src=x>')
    expect(html).toContain('A&amp;B &lt;img src=x&gt; &quot;q&quot; &#39;s&#39;')
    expect(html).toContain('C&lt;D&gt;')
  })

  it('自包含：无外链、无脚本、图片为 data URL', () => {
    const html = buildPickbookHtml(baseInput())
    expect(html).not.toMatch(/<link\b/i)
    expect(html).not.toMatch(/<script\b/i)
    expect(html).not.toMatch(/https?:\/\//i)
    expect(html).toContain('src="data:image/jpeg;base64,QUJD0"')
    expect(html).toContain('<meta charset="utf-8">')
  })

  it('A4 版式与字体、纯灰阶、不叠矢量水印', () => {
    const html = buildPickbookHtml(baseInput())
    expect(html).toContain('@page { size: A4; margin: 0; }')
    expect(html).toContain('width: 210mm; height: 297mm; padding: 12mm;')
    expect(html).toContain('overflow: hidden')
    expect(html).toContain('grid-template-columns: repeat(3, 1fr)')
    expect(html).toContain('column-gap: 6mm; row-gap: 5mm')
    expect(html).toContain('width: 58mm; height: 43.5mm')
    expect(html).toContain('object-fit: contain')
    expect(html).toContain('print-color-adjust: exact')
    expect(html).toContain('font-family: "Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif')
    expect(html).not.toContain('class="watermark"')
    expect(html).not.toMatch(/rotate\(/)
  })

  it('0 张时只有封面一页且标记 last', () => {
    const html = buildPickbookHtml(baseInput({ shots: [] }))
    expect(html.match(/<section class="page/g)).toHaveLength(1)
    expect(html).toContain('class="page cover last"')
    expect(html).toContain('共 0 张')
  })

  it('13 张切成 12 + 1，末页不足照排不补位', () => {
    const html = buildPickbookHtml(baseInput({ shots: makeShots(13) }))
    expect(html.match(/<section class="page/g)).toHaveLength(3)
    const plates = html.split('<section class="page plate')
    expect((plates[1].match(/class="cell"/g) ?? []).length).toBe(12)
    expect((plates[2].match(/class="cell"/g) ?? []).length).toBe(1)
  })

  it('zh / en 两套文案结构完整', () => {
    for (const locale of ['zh', 'en'] as const) {
      const copy = PICKBOOK_COPY[locale]
      expect(copy.brand).toBe('拾帧 framepick')
      expect(copy.footerBrand).toBe('拾帧 · framepick')
      expect(copy.title.length).toBeGreaterThan(0)
      expect(copy.labels.project.length).toBeGreaterThan(0)
      expect(copy.labels.client.length).toBeGreaterThan(0)
      expect(copy.labels.date.length).toBeGreaterThan(0)
      expect(copy.labels.photos.length).toBeGreaterThan(0)
      expect(copy.howto.length).toBeGreaterThan(0)
      expect(copy.plateRight.length).toBeGreaterThan(0)
      expect(copy.pageNo(2, 4)).toContain('2')
      expect(copy.pageNo(2, 4)).toContain('4')
      expect(copy.photoCount(5)).toContain('5')
      expect(copy.docTitle('T')).toContain('T')
    }
  })
})
