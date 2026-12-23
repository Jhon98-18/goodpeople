import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

test('Android manifest and offline packer both target API 36', async () => {
  const manifest = JSON.parse(await readFile('src/manifest.json', 'utf8'))
  const packer = await readFile('scripts/pack-android.ps1', 'utf8')

  assert.equal(manifest['app-plus'].distribute.android.targetSdkVersion, 36)
  assert.ok(
    packer.includes(
      "$content = $content -replace 'targetSdkVersion\\s+\\d+', 'targetSdkVersion 36'",
    ),
  )
})

test('boot rescheduling cancels all persisted alarm ids before rebuilding', async () => {
  const source = await readFile('scripts/android-native/ReminderAlarms.java', 'utf8')
  const reschedule = source.slice(source.indexOf('public static void rescheduleFromPrefs'))
  const cancelAt = reschedule.indexOf('cancelPersistedAlarms')
  const parseAt = reschedule.indexOf('new JSONArray(json)')
  const scheduleAt = reschedule.indexOf('setExactAndAllowWhileIdle')

  assert.notEqual(cancelAt, -1)
  assert.ok(cancelAt < parseAt)
  assert.ok(cancelAt < scheduleAt)
})
