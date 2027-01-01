import { describe, expect, it } from 'vitest'
import { parsePickReply } from './pickReply'

describe('parsePickReply', () => {
  it('解析标准回传文本', () => {
    const text = [
      '【选片结果】小林 · 老门东街拍',
      '客户：王女士',
      '',
      '要的（3 张）：',
      '001, 012, 015',
      '',
      '要修的（1 张）：',
      '012、044',
      '',
      '不要的：其余',
      '',
      '备注：',
      '015 能不能再亮一点'
    ].join('\n')
    const parsed = parsePickReply(text)
    expect(parsed.keep).toEqual([1, 12, 15])
    expect(parsed.fix).toEqual([12, 44])
    expect(parsed.rejectRest).toBe(true)
    expect(parsed.note).toBe('015 能不能再亮一点')
  })

  it('容忍换行、中文逗号与全角数字', () => {
    const text = '要的（2 张）：\n００３， ００７\n要修的（1 张）：\n7\n不要的：其余'
    const parsed = parsePickReply(text)
    expect(parsed.keep).toEqual([3, 7])
    expect(parsed.fix).toEqual([7])
    expect(parsed.rejectRest).toBe(true)
  })

  it('没有「不要的：其余」时不擅自把所有照片标成不要', () => {
    const parsed = parsePickReply('要的（1 张）：005')
    expect(parsed.keep).toEqual([5])
    expect(parsed.rejectRest).toBe(false)
  })

  it('空文本与（无）都不会解析出编号', () => {
    expect(parsePickReply('').keep).toEqual([])
    expect(parsePickReply('要的（0 张）：（无）\n要修的（0 张）：（无）').keep).toEqual([])
  })

  it('不会把「要修的」误认成「要的」', () => {
    const parsed = parsePickReply('要修的（2 张）：009, 010')
    expect(parsed.keep).toEqual([])
    expect(parsed.fix).toEqual([9, 10])
  })

  it('备注里的数字不会混进选片编号', () => {
    const parsed = parsePickReply('要的（1 张）：001\n备注：\n第 015 张再亮一点')
    expect(parsed.keep).toEqual([1])
    expect(parsed.note).toBe('第 015 张再亮一点')
  })

  it('「不要的」里的编号不能混进「要的」', () => {
    const parsed = parsePickReply('要的（1 张）：001\n不要的（5 张）：002, 003')
    expect(parsed.keep).toEqual([1])
    expect(parsed.rejectRest).toBe(false)
    const onlyReject = parsePickReply('不要的（18 张）：其余')
    expect(onlyReject.keep).toEqual([])
    expect(onlyReject.fix).toEqual([])
  })
})

describe('parsePickReply · 灵活格式扩展', () => {
  it('新格式：同一行分号分段与显式不要', () => {
    const parsed = parsePickReply('要：3、7、12；要修：5；不要：2')
    expect(parsed.keep).toEqual([3, 7, 12])
    expect(parsed.fix).toEqual([5])
    expect(parsed.reject).toEqual([2])
    expect(parsed.rejectRest).toBe(false)
    expect(parsed.unmatched).toEqual([])
    expect(parsed.total).toBe(0)
  })

  it('区间 1-3、8 展开为连续编号', () => {
    const parsed = parsePickReply('要：1-3、8；要修：9；不要：10')
    expect(parsed.keep).toEqual([1, 2, 3, 8])
    expect(parsed.fix).toEqual([9])
    expect(parsed.reject).toEqual([10])
  })

  it('分行 + 不要：其余 → rejectRest', () => {
    const parsed = parsePickReply('要：3-7\n要修：12\n不要：其余')
    expect(parsed.keep).toEqual([3, 4, 5, 6, 7])
    expect(parsed.fix).toEqual([12])
    expect(parsed.rejectRest).toBe(true)
    expect(parsed.reject).toEqual([])
  })

  it('段落顺序任意：不要在前、要在后', () => {
    const parsed = parsePickReply('不要：2、4；要：1、3')
    expect(parsed.keep).toEqual([1, 3])
    expect(parsed.reject).toEqual([2, 4])
  })

  it('带（N 张）计数与全角逗号混写仍可用', () => {
    const parsed = parsePickReply('要的（2 张）：003，005\n不要的（1 张）：008')
    expect(parsed.keep).toEqual([3, 5])
    expect(parsed.reject).toEqual([8])
    expect(parsed.fix).toEqual([])
  })

  it('空格分段 + ~ 区间；全角数字', () => {
    const parsed = parsePickReply('要：3~5 要修：7')
    expect(parsed.keep).toEqual([3, 4, 5])
    expect(parsed.fix).toEqual([7])
    expect(parsePickReply('要：３，７').keep).toEqual([3, 7])
  })

  it('支持 ～ / — / – / 至 连接符与两侧空格', () => {
    expect(parsePickReply('要：2～4').keep).toEqual([2, 3, 4])
    expect(parsePickReply('要：2 — 4').keep).toEqual([2, 3, 4])
    expect(parsePickReply('要：2 – 4').keep).toEqual([2, 3, 4])
    expect(parsePickReply('要：2至4').keep).toEqual([2, 3, 4])
    expect(parsePickReply('要：2 - 4').keep).toEqual([2, 3, 4])
  })

  it('倒写区间 7-3 等价 3-7', () => {
    expect(parsePickReply('要：7-3').keep).toEqual([3, 4, 5, 6, 7])
  })

  it('越界区间退化为单个数字：0-5 → 5；1-1000 → 1', () => {
    expect(parsePickReply('要：0-5').keep).toEqual([5])
    expect(parsePickReply('要：1-1000').keep).toEqual([1])
    expect(parsePickReply('要：1000-1002').keep).toEqual([])
  })

  it('区间单段展开上限 999 个编号', () => {
    const parsed = parsePickReply('要：1-999')
    expect(parsed.keep).toHaveLength(999)
    expect(parsed.keep[0]).toBe(1)
    expect(parsed.keep[998]).toBe(999)
  })

  it('备注里的数字不混进编号；备注到结尾', () => {
    const parsed = parsePickReply('要：3-7；备注：5 号再亮一点')
    expect(parsed.keep).toEqual([3, 4, 5, 6, 7])
    expect(parsed.note).toBe('5 号再亮一点')
  })

  it('其余不要 / 不要：其余的 / 不要的：其余 都算 rejectRest', () => {
    expect(parsePickReply('要：1；其余不要').rejectRest).toBe(true)
    expect(parsePickReply('要：1\n不要：其余的').rejectRest).toBe(true)
    expect(parsePickReply('要：1\n不要的：其余').rejectRest).toBe(true)
    expect(parsePickReply('要：1\n不要：2').rejectRest).toBe(false)
  })

  it('顿号 / 中英文逗号 / 分号 / 空格 / 换行都是分隔符', () => {
    const parsed = parsePickReply('要：1、2，3,4;5；6 7\n8')
    expect(parsed.keep).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('要修 / 要修的 / 不要 / 不要的 别名与全角冒号', () => {
    const parsed = parsePickReply('要的：1；要修的：2；不要的：3；备注：ok')
    expect(parsed.keep).toEqual([1])
    expect(parsed.fix).toEqual([2])
    expect(parsed.reject).toEqual([3])
    expect(parsed.note).toBe('ok')
    const full = parsePickReply('要：1；要修：2；不要：3')
    expect(full.keep).toEqual([1])
    expect(full.fix).toEqual([2])
    expect(full.reject).toEqual([3])
  })
})
