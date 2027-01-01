export const AGENT_CONFIRM_COPY = {
  title: 'AI 助手请求确认',
  actions: {
    tag_photos: '移除照片标签',
    set_note: '覆盖照片备注',
    save_smart_folder: '保存或覆盖智能文件夹'
  } as Record<string, string>,
  body: '外部 AI 助手正在请求执行破坏性操作：只改图库索引，不改原图、不写 XMP、不进撤销栈。只对这一次生效，不会记住「总是允许」。',
  summaryLabel: '参数摘要',
  deny: '拒绝',
  allow: '允许这一次'
}
