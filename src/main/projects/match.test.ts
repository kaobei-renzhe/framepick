import { describe, expect, it } from 'vitest'
import type { ExifData } from '../../shared/types'
import {
  candidatesFor,
  exifFingerprint,
  exifMatches,
  matchRetouched,
  normalizeStem,
  stripSuffixes,
  summarizeMatches
} from './match'
import type { MatchItem } from './match'

function exif(overrides: Partial<ExifData> = {}): ExifData {
  return {
    camera: 'Nikon Zf',
    focal: '50mm',
    aperture: 'f/2.8',
    shutter: '1/250',
    takenAt: '2026-12-31T13:54:03.000Z',
    ...overrides
  }
}

describe('normalizeStem / stripSuffixes', () => {
  it('normalizeStem 去目录、去最后扩展名、trim 小写', () => {
    expect(normalizeStem('C:\\shoot\\DSC001.JPG')).toBe('dsc001')
    expect(normalizeStem('/a/b/  My.Photo.File.JPEG ')).toBe('my.photo.file')
    expect(normalizeStem('NoExtName')).toBe('noextname')
  })

  it('stripSuffixes 剥 5 类容错后缀与全半角序号', () => {
    for (const raw of [
      'DSC001_成片.jpg',
      'DSC001-Edit.jpg',
      'DSC001_retouched.jpg',
      'DSC001_final.jpg',
      'DSC001（2）.JPG',
      'DSC001(1).jpg',
      'DSC001_成片(1).jpg',
      'DSC001_成片_final.jpg',
      'DSC001-edit(2).png'
    ]) {
      expect(stripSuffixes(normalizeStem(raw))).toBe('dsc001')
    }
    expect(stripSuffixes(normalizeStem('DSC001成片.jpg'))).toBe('dsc001')
  })

  it('stripSuffixes 不误剥 -v2 / _copy / 姓名前缀；剥空回退原值', () => {
    expect(stripSuffixes(normalizeStem('DSC001-v2.jpg'))).toBe('dsc001-v2')
    expect(stripSuffixes(normalizeStem('DSC001_copy.jpg'))).toBe('dsc001_copy')
    expect(stripSuffixes(normalizeStem('小林_DSC001.jpg'))).toBe('小林_dsc001')
    expect(stripSuffixes(normalizeStem('成片.jpg'))).toBe('成片')
    expect(stripSuffixes(normalizeStem('(1).jpg'))).toBe('(1)')
  })
})

describe('EXIF 指纹与比较', () => {
  it('exifFingerprint 截秒、camera trim 小写、曝光 trim', () => {
    const fp = exifFingerprint({
      takenAt: '2026-12-31T13:54:03.987Z',
      camera: '  NIKON zf ',
      focal: ' 50mm ',
      aperture: 'f/2.8 ',
      shutter: ' 1/250'
    })
    expect(fp).toEqual({
      takenAt: '2026-12-31T13:54:03',
      camera: 'nikon zf',
      focal: '50mm',
      aperture: 'f/2.8',
      shutter: '1/250'
    })
  })

  it('exifMatches：takenAt + camera + 至少 2 项曝光相等', () => {
    expect(exifMatches(exif(), exif({ takenAt: '2026-12-31T13:54:03.900Z' }))).toBe(true)
    expect(exifMatches(exif(), exif({ camera: ' nikon ZF ' }))).toBe(true)
    expect(exifMatches(exif(), exif({ shutter: undefined }))).toBe(true)
    expect(exifMatches(exif(), exif({ takenAt: undefined }))).toBe(false)
    expect(exifMatches(exif(), exif({ camera: '' }))).toBe(false)
    expect(exifMatches(exif(), exif({ focal: '85mm', aperture: 'f/4' }))).toBe(false)
    expect(exifMatches(exif({ focal: '50mm', aperture: 'f/2.8', shutter: undefined }), exif({ focal: '50mm', aperture: 'f/2.8', shutter: '1/500' }))).toBe(true)
    expect(exifMatches(exif(), exif({ takenAt: '2026-12-31T13:54:04.000Z' }))).toBe(false)
  })
})

describe('matchRetouched 四档与先到先得', () => {
  const originals: MatchItem[] = [
    { id: 1, name: 'DSC001.jpg' },
    { id: 2, name: 'DSC002.jpg' }
  ]

  it('explicit 精确同基名 → linked 1.0', () => {
    const [outcome] = matchRetouched(originals, [{ id: 10, name: 'dsc001.JPG' }])
    expect(outcome).toMatchObject({
      status: 'linked',
      method: 'explicit',
      confidence: 1,
      originalId: 1
    })
  })

  it('explicit 多候选同基名 → ambiguous reason basename（不自动选）', () => {
    const [outcome] = matchRetouched(
      [
        { id: 1, name: 'DSC001.jpg' },
        { id: 2, name: 'DSC001.jpg' }
      ],
      [{ id: 10, name: 'DSC001.jpg' }]
    )
    expect(outcome).toMatchObject({
      status: 'ambiguous',
      reason: 'basename',
      candidates: [1, 2]
    })
  })

  it('basename 容错后缀唯一命中 → linked 0.85', () => {
    const [outcome] = matchRetouched(originals, [{ id: 10, name: 'DSC001_成片(1).jpg' }])
    expect(outcome).toMatchObject({
      status: 'linked',
      method: 'basename',
      confidence: 0.85,
      originalId: 1
    })
  })

  it('basename 多候选 → ambiguous；不会落入 EXIF 档', () => {
    const shared = exif({ takenAt: '2026-12-31T15:00:00.000Z' })
    const [outcome] = matchRetouched(
      [
        { id: 1, name: 'DSC001.jpg', exif: shared },
        { id: 2, name: 'DSC001_Edit.jpg', exif: shared }
      ],
      [{ id: 10, name: 'DSC001_final.jpg', exif: shared }]
    )
    expect(outcome).toMatchObject({ status: 'ambiguous', reason: 'basename', candidates: [1, 2] })
  })

  it('exif 改名唯一命中 → linked 0.8', () => {
    const [outcome] = matchRetouched(
      [{ id: 1, name: 'DSC001.jpg', exif: exif() }],
      [{ id: 10, name: '客户-001.jpg', exif: exif({ takenAt: '2026-12-31T13:54:03.700Z' }) }]
    )
    expect(outcome).toMatchObject({
      status: 'linked',
      method: 'exif',
      confidence: 0.8,
      originalId: 1
    })
  })

  it('exif 多候选 → ambiguous reason exif', () => {
    const fp = exif({ takenAt: '2026-12-31T15:10:00.000Z' })
    const [outcome] = matchRetouched(
      [
        { id: 1, name: 'A001.jpg', exif: fp },
        { id: 2, name: 'A002.jpg', exif: fp }
      ],
      [{ id: 10, name: '客户-010.jpg', exif: fp }]
    )
    expect(outcome).toMatchObject({ status: 'ambiguous', reason: 'exif', candidates: [1, 2] })
  })

  it('EXIF 缺字段 / 无线索 → unmatched', () => {
    const [missing, none] = matchRetouched(
      [{ id: 1, name: 'DSC001.jpg', exif: exif() }],
      [
        { id: 10, name: '客户-001.jpg', exif: exif({ takenAt: undefined }) },
        { id: 11, name: '随手拍.jpg' }
      ]
    )
    expect(missing).toMatchObject({ status: 'unmatched', candidates: [] })
    expect(none).toMatchObject({ status: 'unmatched', candidates: [] })
  })

  it('一对多允许：同一原片两张成片都 linked，multiPerOriginal 按原片数计', () => {
    const outcomes = matchRetouched(
      [{ id: 1, name: 'DSC001.jpg' }, { id: 2, name: 'DSC002.jpg' }],
      [
        { id: 10, name: 'DSC001_成片.jpg' },
        { id: 11, name: 'DSC001-Edit.jpg' },
        { id: 12, name: 'DSC002_retouched.jpg' }
      ]
    )
    expect(outcomes.every((item) => item.status === 'linked')).toBe(true)
    const summary = summarizeMatches(outcomes, [
      { id: 1, name: 'DSC001.jpg' },
      { id: 2, name: 'DSC002.jpg' }
    ])
    expect(summary).toEqual({
      linked: { explicit: 0, basename: 3, exif: 0 },
      ambiguous: 0,
      unmatched: 0,
      pending: 0,
      multiPerOriginal: 1,
      linkedOriginalIds: [1, 2],
      originalsWithoutRetouched: 0
    })
  })

  it('summarizeMatches 汇总四档、待配对与原片缺口', () => {
    const originals: MatchItem[] = [
      { id: 1, name: 'DSC001.jpg' },
      { id: 2, name: 'DSC002.jpg' },
      { id: 3, name: 'DSC003.jpg' }
    ]
    const outcomes = matchRetouched(originals, [
      { id: 10, name: 'DSC001.jpg' },
      { id: 11, name: 'DSC001_final.jpg' },
      { id: 12, name: 'DSC002_Edit.jpg' },
      { id: 13, name: '没有线索.jpg' }
    ])
    const summary = summarizeMatches(outcomes, originals)
    expect(summary.linked).toEqual({ explicit: 1, basename: 2, exif: 0 })
    expect(summary.unmatched).toBe(1)
    expect(summary.pending).toBe(1)
    expect(summary.linkedOriginalIds).toEqual([1, 2])
    expect(summary.multiPerOriginal).toBe(1)
    expect(summary.originalsWithoutRetouched).toBe(1)
  })
})

describe('candidatesFor', () => {
  it('返回 basename / exif 候选并去重；无候选返回 []', () => {
    const originals: MatchItem[] = [
      { id: 1, name: 'DSC001.jpg' },
      { id: 2, name: 'DSC001_Edit.jpg' },
      { id: 3, name: 'DSC003.jpg', exif: exif({ takenAt: '2026-12-31T16:00:00.000Z' }) }
    ]
    expect(candidatesFor(originals, { id: 10, name: 'DSC001(1).jpg' })).toEqual([
      { itemId: 1, reason: 'basename' },
      { itemId: 2, reason: 'basename' }
    ])
    expect(candidatesFor(originals, { id: 11, name: '客户-003.jpg', exif: exif({ takenAt: '2026-12-31T16:00:00.000Z' }) })).toEqual([
      { itemId: 3, reason: 'exif' }
    ])
    expect(candidatesFor(originals, { id: 12, name: '无关.jpg' })).toEqual([])
  })
})

describe('30 个典型命名样本匹配率', () => {
  it('30 样本：正例 27/27 自动匹配（整体 27/30 = 90%），反例 3/3 进待配对且不误配', () => {
    const originals: MatchItem[] = []
    const retouched: MatchItem[] = []
    const positiveIds: number[] = []
    const negativeIds: number[] = []
    let nextOriginalId = 1
    let nextRetouchedId = 100

    const addPositive = (
      originalName: string,
      retouchedName: string,
      originalExif?: ExifData,
      retouchedExif?: ExifData
    ): void => {
      const originalId = nextOriginalId++
      originals.push({ id: originalId, name: originalName, exif: originalExif })
      const retouchedId = nextRetouchedId++
      retouched.push({ id: retouchedId, name: retouchedName, exif: retouchedExif })
      positiveIds.push(retouchedId)
    }

    // 6 张同基名
    for (let i = 1; i <= 6; i++) {
      const code = `P${String(i).padStart(3, '0')}`
      addPositive(`${code}.jpg`, `${code}.jpg`)
    }
    // 12 张容错后缀（_成片 / -Edit / _retouched / _final / (1) / （1） / 组合 / 大小写）
    const suffixes = [
      '_成片',
      '-成片',
      '成片',
      '-Edit',
      '_edit',
      '_retouched',
      '_final',
      '-final',
      '(1)',
      '（2）',
      '_成片(1)',
      '_成片_final'
    ]
    suffixes.forEach((suffix, index) => {
      const code = `S${String(index + 7).padStart(3, '0')}`
      const name = index === 9 ? `${code}${suffix}.JPG` : `${code}${suffix}.jpg`
      addPositive(`${code}.jpg`, name)
    })
    // 9 张改名保留 EXIF
    for (let i = 0; i < 9; i++) {
      const code = `E${String(19 + i).padStart(3, '0')}`
      const minute = String(10 + i).padStart(2, '0')
      const shared = exif({
        takenAt: `2026-12-31T13:${minute}:03.123Z`,
        camera: 'Nikon Zf',
        focal: '50mm',
        aperture: 'f/2.8',
        shutter: '1/250'
      })
      const retouchedExif =
        i % 3 === 0
          ? { ...shared, takenAt: `2026-12-31T13:${minute}:03.900Z`, camera: '  nikon zf ' }
          : i % 3 === 1
            ? { ...shared, aperture: undefined }
            : { ...shared, shutter: undefined, focal: '50mm' }
      addPositive(`${code}.jpg`, `客户-${String(19 + i).padStart(3, '0')}.jpg`, shared, retouchedExif)
    }

    // 反例 1：无 EXIF 改名
    originals.push({
      id: nextOriginalId++,
      name: 'N028.jpg',
      exif: exif({ takenAt: '2026-12-31T14:28:00.000Z' })
    })
    const neg1 = nextRetouchedId++
    retouched.push({ id: neg1, name: '客户-028.jpg' })
    negativeIds.push(neg1)
    // 反例 2：EXIF 多候选
    const sharedMulti = exif({ takenAt: '2026-12-31T14:29:00.000Z' })
    originals.push({ id: nextOriginalId++, name: 'N029A.jpg', exif: sharedMulti })
    originals.push({ id: nextOriginalId++, name: 'N029B.jpg', exif: sharedMulti })
    const neg2 = nextRetouchedId++
    retouched.push({ id: neg2, name: '客户-029.jpg', exif: sharedMulti })
    negativeIds.push(neg2)
    // 反例 3：EXIF 缺字段（只有 1 项曝光）
    const partial = exif({
      takenAt: '2026-12-31T14:30:00.000Z',
      focal: '50mm',
      aperture: undefined,
      shutter: undefined
    })
    originals.push({ id: nextOriginalId++, name: 'N030.jpg', exif: partial })
    const neg3 = nextRetouchedId++
    retouched.push({ id: neg3, name: '客户-030.jpg', exif: partial })
    negativeIds.push(neg3)

    const outcomes = matchRetouched(originals, retouched)
    const positiveOutcomes = outcomes.filter((item) => positiveIds.includes(item.retouchedId))
    const negativeOutcomes = outcomes.filter((item) => negativeIds.includes(item.retouchedId))
    const matched = positiveOutcomes.filter((item) => item.status === 'linked')
    const positiveRate = matched.length / positiveIds.length
    const overallRate = matched.length / 30
    expect(positiveRate).toBe(1)
    expect(positiveRate).toBeGreaterThanOrEqual(0.9)
    expect(overallRate).toBe(0.9)
    expect(positiveOutcomes).toHaveLength(27)
    expect(matched).toHaveLength(27)
    expect(negativeOutcomes.every((item) => item.status !== 'linked')).toBe(true)
    expect(negativeOutcomes[0]?.status).toBe('unmatched')
    expect(negativeOutcomes[1]).toMatchObject({ status: 'ambiguous', reason: 'exif' })
    expect(negativeOutcomes[2]?.status).toBe('unmatched')
    const summary = summarizeMatches(outcomes, originals)
    expect(summary.pending).toBe(3)
    expect(summary.ambiguous).toBe(1)
    expect(summary.unmatched).toBe(2)
  })
})
