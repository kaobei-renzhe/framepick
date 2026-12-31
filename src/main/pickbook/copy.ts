import type { PickbookLocale } from '../../shared/types'

export interface PickbookCopy {
  /** 封面左上品牌字标 */
  brand: string
  /** 页脚品牌 */
  footerBrand: string
  /** 封面主标题 */
  title: string
  labels: {
    project: string
    client: string
    date: string
    photos: string
  }
  /** 封面选片说明 */
  howto: string
  /** 图版页页眉右侧（不带日期） */
  plateRight: string
  pageNo: (page: number, total: number) => string
  photoCount: (count: number) => string
  docTitle: (title: string) => string
}

export const PICKBOOK_COPY: Record<PickbookLocale, PickbookCopy> = {
  zh: {
    brand: '拾帧 framepick',
    footerBrand: '拾帧 · framepick',
    title: '选片册',
    labels: { project: '项目', client: '客户', date: '日期', photos: '张数' },
    howto: '记下喜欢的编号，回复如「要：3、7、12；要修：5；不要：2」；其余的可以说「不要的：其余」。',
    plateRight: '选片册',
    pageNo: (page, total) => `第 ${page} / ${total} 页`,
    photoCount: (count) => `共 ${count} 张`,
    docTitle: (title) => `${title} · 选片册`
  },
  en: {
    brand: '拾帧 framepick',
    footerBrand: '拾帧 · framepick',
    title: 'Selection Book',
    labels: { project: 'Project', client: 'Client', date: 'Date', photos: 'Photos' },
    howto:
      'Note the numbers you like and reply, e.g. “Keep: 3, 7, 12; Retouch: 5; Reject: 2”. For the rest you can say “Reject: the rest”.',
    plateRight: 'Selection Book',
    pageNo: (page, total) => `Page ${page} of ${total}`,
    photoCount: (count) => `${count} photos`,
    docTitle: (title) => `${title} · Selection Book`
  }
}

export function normalizePickbookLocale(value: unknown): PickbookLocale {
  return value === 'en' ? 'en' : 'zh'
}
