import { randomBytes } from 'node:crypto'
import { existsSync, unlinkSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BrowserWindow } from 'electron'

/** 正在打印的隐藏窗口：取消时销毁它，让挂起的 printToPDF 尽快结束 */
let activeWindow: BrowserWindow | null = null

export function cancelActivePrint(): void {
  const win = activeWindow
  if (win && !win.isDestroyed()) win.destroy()
}

/**
 * 隐藏 BrowserWindow 加载自包含临时 HTML，再用 printToPDF 出 PDF。
 * 仅主进程 app ready 之后调用；临时文件与窗口在 finally 里一定清理。
 */
export async function printHtmlToPdf(html: string): Promise<Buffer> {
  const tempPath = join(
    tmpdir(),
    `framepick-pickbook-${Date.now()}-${randomBytes(4).toString('hex')}.html`
  )
  await writeFile(tempPath, html, 'utf8')
  let win: BrowserWindow | null = null
  try {
    win = new BrowserWindow({
      show: false,
      width: 794,
      height: 1123,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        webSecurity: true
      }
    })
    activeWindow = win
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    win.webContents.on('will-navigate', (event) => event.preventDefault())
    await win.loadFile(tempPath)
    // 等字体与 base64 图片解码完成再打印，否则末页可能缺图
    await win.webContents.executeJavaScript(`(async () => {
      await document.fonts.ready
      const imgs = [...document.images]
      await Promise.all(imgs.map((img) => img.complete && img.naturalWidth > 0
        ? Promise.resolve()
        : new Promise((resolve) => { img.onload = resolve; img.onerror = resolve })))
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return true
    })()`)
    const pdf = await win.webContents.printToPDF({
      printBackground: true,
      preferCSSPageSize: true
    })
    return pdf
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`生成 PDF 失败：${message}`)
  } finally {
    if (win && !win.isDestroyed()) win.destroy()
    if (activeWindow === win) activeWindow = null
    try {
      if (existsSync(tempPath)) unlinkSync(tempPath)
    } catch {
      /* 清理失败不影响结果 */
    }
  }
}
