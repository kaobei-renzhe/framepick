import type { PickbookLocale } from '../../shared/types'
import type { PickHtmlShot } from '../pickHtml'
import { PICKBOOK_COPY, normalizePickbookLocale } from './copy'

export const PICKBOOK_PER_PAGE = 12

export interface PickbookShot extends PickHtmlShot {
  seq: number
}

export interface PickbookHtmlInput {
  title: string
  client: string
  date: string
  lang?: PickbookLocale
  shots: PickbookShot[]
}

/** 封面 1 页 + 图版每 12 张 1 页 */
export function pickbookPageCount(count: number): number {
  return 1 + Math.ceil(Math.max(0, count) / PICKBOOK_PER_PAGE)
}

export function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const STYLE = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #fff; }
body { font-family: "Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif; color: #111; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page { width: 210mm; height: 297mm; padding: 12mm; overflow: hidden; background: #fff; display: flex; flex-direction: column; break-after: page; page-break-after: always; }
.page.last { break-after: auto; page-break-after: auto; }
.cover .brand { font-size: 10pt; font-weight: 700; letter-spacing: 1.2pt; color: #555; }
.cover-main { flex: 1; display: flex; flex-direction: column; justify-content: center; padding-bottom: 26mm; }
.cover-title { margin: 0; font-size: 44pt; font-weight: 700; letter-spacing: 6pt; text-align: center; color: #111; }
.cover-meta { width: 120mm; margin: 16mm auto 0; }
.meta-row { display: flex; justify-content: space-between; align-items: baseline; padding: 3mm 0; border-bottom: 0.25mm solid #ddd; font-size: 11pt; }
.meta-label { color: #555; }
.meta-value { color: #111; font-weight: 700; }
.cover-howto { margin: 0; padding-top: 5mm; border-top: 0.3mm solid #ddd; font-size: 10pt; line-height: 6mm; color: #555; }
.plate-header { display: flex; justify-content: space-between; font-size: 8pt; color: #888; padding-bottom: 2mm; border-bottom: 1px solid #ddd; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); column-gap: 6mm; row-gap: 5mm; margin-top: 4mm; align-content: start; }
.cell { min-width: 0; }
.img-box { width: 58mm; height: 43.5mm; border: 0.5px solid #e5e5e5; overflow: hidden; background: #fff; }
.img-box img { width: 100%; height: 100%; object-fit: contain; display: block; }
.caption { margin-top: 1.5mm; font-size: 9pt; font-weight: 700; color: #111; text-align: left; }
.plate-footer { margin-top: auto; display: flex; justify-content: space-between; font-size: 8pt; color: #888; padding-top: 2mm; border-top: 1px solid #ddd; }
`

function renderCover(input: PickbookHtmlInput, lang: PickbookLocale, isLast: boolean): string {
  const copy = PICKBOOK_COPY[lang]
  const rows = [
    `<div class="meta-row"><span class="meta-label">${escapeHtml(copy.labels.project)}</span><span class="meta-value">${escapeHtml(input.title)}</span></div>`,
    input.client.trim()
      ? `<div class="meta-row"><span class="meta-label">${escapeHtml(copy.labels.client)}</span><span class="meta-value">${escapeHtml(input.client)}</span></div>`
      : '',
    `<div class="meta-row"><span class="meta-label">${escapeHtml(copy.labels.date)}</span><span class="meta-value">${escapeHtml(input.date)}</span></div>`,
    `<div class="meta-row"><span class="meta-label">${escapeHtml(copy.labels.photos)}</span><span class="meta-value">${escapeHtml(copy.photoCount(input.shots.length))}</span></div>`
  ]
    .filter(Boolean)
    .join('\n      ')
  return `<section class="page cover${isLast ? ' last' : ''}">
  <div class="brand">${escapeHtml(copy.brand)}</div>
  <div class="cover-main">
    <h1 class="cover-title">${escapeHtml(copy.title)}</h1>
    <div class="cover-meta">
      ${rows}
    </div>
  </div>
  <p class="cover-howto">${escapeHtml(copy.howto)}</p>
</section>`
}

function renderPlate(
  input: PickbookHtmlInput,
  lang: PickbookLocale,
  shots: PickbookShot[],
  page: number,
  totalPages: number
): string {
  const copy = PICKBOOK_COPY[lang]
  const client = input.client.trim()
  const headerLeft = client ? `${input.title} · ${client}` : input.title
  const cells = shots
    .map((shot) => {
      const no = String(shot.seq).padStart(3, '0')
      return `<div class="cell">
        <div class="img-box"><img src="data:image/jpeg;base64,${shot.b64}" alt="#${no}"></div>
        <div class="caption">#${no}</div>
      </div>`
    })
    .join('\n      ')
  return `<section class="page plate${page === totalPages ? ' last' : ''}">
  <header class="plate-header">
    <span>${escapeHtml(headerLeft)}</span>
    <span>${escapeHtml(`${copy.plateRight} · ${input.date}`)}</span>
  </header>
  <div class="grid">
      ${cells}
  </div>
  <footer class="plate-footer">
    <span>${escapeHtml(copy.footerBrand)}</span>
    <span>${escapeHtml(copy.pageNo(page, totalPages))}</span>
  </footer>
</section>`
}

/** 生成 A4 自包含选片册 HTML：图片 base64 内嵌，水印已烘进像素，不叠矢量水印 */
export function buildPickbookHtml(input: PickbookHtmlInput): string {
  const lang = normalizePickbookLocale(input.lang)
  const copy = PICKBOOK_COPY[lang]
  const totalPages = pickbookPageCount(input.shots.length)
  const pages = [renderCover(input, lang, totalPages === 1)]
  for (let page = 2; page <= totalPages; page++) {
    const start = (page - 2) * PICKBOOK_PER_PAGE
    pages.push(
      renderPlate(input, lang, input.shots.slice(start, start + PICKBOOK_PER_PAGE), page, totalPages)
    )
  }
  const htmlLang = lang === 'en' ? 'en' : 'zh-CN'
  return `<!doctype html>
<html lang="${htmlLang}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(copy.docTitle(input.title))}</title>
<style>${STYLE}</style>
</head>
<body>
${pages.join('\n')}
</body>
</html>`
}
