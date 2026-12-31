const EXPERIMENTAL_KEY = 'lunaris:cull:experimental'

/** 实验标记开关（疑似模糊）：默认开；只存 localStorage，不新增设置项 */
export function readCullExperimental(): boolean {
  try {
    return localStorage.getItem(EXPERIMENTAL_KEY) !== '0'
  } catch {
    return true
  }
}

export function writeCullExperimental(on: boolean): void {
  try {
    localStorage.setItem(EXPERIMENTAL_KEY, on ? '1' : '0')
  } catch {
    /* 存储不可用时只影响本次会话 */
  }
}
