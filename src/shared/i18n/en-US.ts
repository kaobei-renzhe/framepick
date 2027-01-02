import type { MessageKey } from './zh-CN'

// Record<MessageKey, string> 让缺 key / 多 key / 拼错 key 在 typecheck 直接报错
export const enUS: Record<MessageKey, string> = {
  'app.name': 'Framepick',
  'settings.language.title': 'Language',
  'settings.language.desc':
    'Changes apply immediately and are remembered next launch. The English interface is still being completed.',
  'settings.language.system.label': 'Follow system',
  'settings.language.system.hint': 'Chinese on Chinese systems, English otherwise',
  'settings.language.zh.label': '中文',
  'settings.language.zh.hint': 'Always use Simplified Chinese',
  'settings.language.en.label': 'English',
  'settings.language.en.hint': 'Always use English (still being completed)',
  'welcome.backTo': 'Back to {name}',
  'welcome.backCurrent': 'Back to current library',
  'welcome.loading': 'Loading libraries…',
  'welcome.tagline':
    'Local-first photo library — photos, cameras and words, all in one place',
  'welcome.newLibrary': 'New library',
  'welcome.openLibrary': 'Open existing library',
  'welcome.openExistingShort': 'Open existing',
  'welcome.footnote.line1': 'A library is just a regular folder',
  'welcome.footnote.line2':
    'It stores the library data and thumbnail cache; originals stay where they are',
  'welcome.footnote.inline':
    'A library is just a regular folder. It stores the library data and thumbnail cache; originals stay where they are.',
  'welcome.pickOrCreate': 'Pick a library, or create a new one',
  'welcome.count_one': '{n} photo',
  'welcome.count_other': '{n} photos',
  'welcome.missing.driveOffline': 'Drive not connected — reconnect and retry',
  'welcome.missing.gone': 'Folder not found',
  'welcome.indexMissing': 'Index missing (originals are still here)',
  'welcome.relocate': 'Relocate',
  'welcome.relocateFailed': 'Relocate failed',
  'welcome.actions': 'Library actions',
  'welcome.rename': 'Rename',
  'welcome.removeFromList': 'Remove from list',
  'welcome.deleteIndex': 'Delete index data',
  'welcome.deleteIndexConfirmTitle': 'Delete the index data for "{name}"?',
  'welcome.deleteIndexConfirmBody':
    'This deletes the index, thumbnails and preview cache. Originals are not touched.',
  'welcome.removeConfirmTitle': 'Remove "{name}" from the list?',
  'welcome.removeConfirmBody':
    'This only removes it from the list. The library, originals and tags on disk stay as they are.',
  'welcome.notice.title': 'Cannot find the data file for this library:',
  'welcome.notice.body':
    'The index may have been moved or deleted. Your originals are still in the library — open the library and refresh it to rebuild the index, but tags, ratings and other metadata cannot be recovered.',
  'welcome.avatarFallback': 'L',
  'welcome.heal.restoreBackup': 'Restore from backup…',
  'welcome.heal.rebuildFromXmp': 'Rebuild index from XMP…',
  'welcome.heal.corruptTitle': 'Library index is corrupted',
  'welcome.heal.corruptBody':
    'Your originals are untouched. You can restore the index from a backup, or rebuild it from your originals and XMP.',
  'welcome.heal.repair': 'Repair index…',
  'onboarding.step.build.title': 'Create library',
  'onboarding.step.build.hint': 'Create or open a library',
  'onboarding.step.import.title': 'Drop in photos',
  'onboarding.step.import.hint': 'Drag folders or photos into the window',
  'onboarding.step.rate.title': 'Rate a photo',
  'onboarding.step.rate.hint': 'Select a photo and press 1–5, or click a star',
  'onboarding.dismiss': 'Dismiss guide',
  'firstRun.title': 'What will you mainly use Framepick for?',
  'firstRun.body':
    'This decides which features the sidebar shows first. Nothing is locked — you can change it anytime.',
  'firstRun.manage.title': 'Organize my photos and references',
  'firstRun.manage.body':
    'Import, search, tag and drag out to use. The portrait workspace and client delivery stay under "More" for now.',
  'firstRun.pro.title': 'Shoot for clients and deliver to them',
  'firstRun.pro.body':
    'Portrait workspace, client picks and client feedback are all available right away.',
  'firstRun.hint': 'You can change this later in Settings → Appearance → Usage',
  'time.neverOpened': 'Never opened',
  'time.justNow': 'Just now',
  'time.minutesAgo_one': '{n} minute ago',
  'time.minutesAgo_other': '{n} minutes ago',
  'time.hoursAgo_one': '{n} hour ago',
  'time.hoursAgo_other': '{n} hours ago',
  'time.daysAgo_one': '{n} day ago',
  'time.daysAgo_other': '{n} days ago',
  'time.monthsAgo_one': '{n} month ago',
  'time.monthsAgo_other': '{n} months ago',
  'time.yearsAgo_one': '{n} year ago',
  'time.yearsAgo_other': '{n} years ago'
}
