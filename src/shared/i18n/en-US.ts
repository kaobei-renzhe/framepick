import type { MessageKey } from './zh-CN'

// Record<MessageKey, string> 让缺 key / 多 key / 拼错 key 在 typecheck 直接报错
export const enUS: Record<MessageKey, string> = {
  'settings.language.title': 'Language',
  'settings.language.desc':
    'Changes apply immediately and are remembered next launch. The English interface is still being completed.',
  'settings.language.system.label': 'Follow system',
  'settings.language.system.hint': 'Chinese on Chinese systems, English otherwise',
  'settings.language.zh.label': '中文',
  'settings.language.zh.hint': 'Always use Simplified Chinese',
  'settings.language.en.label': 'English',
  'settings.language.en.hint': 'Always use English (still being completed)'
}
