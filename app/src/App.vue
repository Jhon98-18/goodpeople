<script setup lang="ts">
import { onLaunch, onShow } from '@dcloudio/uni-app'
import { useStore } from '@/composables/useStore'
import {
  initTaskReminders,
  readLaunchRemindDate,
  syncTaskReminders,
} from '@/services/taskReminders'
import { formatDate } from '@/utils/date'

const store = useStore()
let seenDay = formatDate(new Date())

function openTodayFromRemind(date: string) {
  if (date) store.setFocusDate(date)
  setTimeout(() => {
    uni.switchTab({ url: '/pages/today/index' })
  }, 50)
}

function startReminders() {
  initTaskReminders(
    openTodayFromRemind,
    () => {
      syncTaskReminders(
        store.state.dailyTasks,
        (id) => (id ? store.getRole(id)?.name : '') ?? '',
        { force: true },
      )
    },
  )
}

/** App WebView 有时不吃纯 CSS @font-face，启动时再注册一遍（优先 ttf，App 对 woff2 不稳） */
const FONT_FACES: { family: string; source: string }[] = [
  {
    family: 'HarmonyOS Sans SC',
    source: 'url("/static/fonts/harmony/HarmonyOS_SansSC_Regular.ttf")',
  },
  {
    family: 'HarmonyOS Sans SC',
    source: 'url("/static/fonts/harmony/HarmonyOS_SansSC_Semibold.ttf")',
  },
  {
    family: 'Caveat',
    source: 'url("/static/fonts/caveat/Caveat-Regular.ttf")',
  },
  {
    family: 'Inter',
    source: 'url("/static/fonts/inter/Inter-Variable.ttf")',
  },
]

function loadFonts() {
  for (const face of FONT_FACES) {
    uni.loadFontFace({
      global: true,
      family: face.family,
      source: face.source,
      fail: (err) => {
        console.warn('[font]', face.family, err)
      },
    })
  }
}

function dismissAppSplash() {
  // #ifdef APP-PLUS
  try {
    if (typeof plus !== 'undefined') {
      plus.navigator.closeSplashscreen()
    }
  } catch {
    /* ignore */
  }
  // #endif
}

onLaunch(() => {
  dismissAppSplash()
  store.resetFocusDateToToday()
  seenDay = formatDate(new Date())
  loadFonts()
  startReminders()
})

/** 跨日后回到前台，重新落到今天；通知跳转仍可覆盖为提醒日期 */
onShow(() => {
  const today = formatDate(new Date())
  if (today !== seenDay) {
    store.resetFocusDateToToday()
    seenDay = today
  }
  // #ifdef APP-PLUS
  try {
    if (typeof plus === 'undefined' || plus.os?.name !== 'Android') return
    const date = readLaunchRemindDate()
    if (date) openTodayFromRemind(date)
  } catch {
    /* ignore */
  }
  // #endif
})
</script>

<script lang="ts">
export default {}
</script>

<style>
@import '@/styles/fonts.css';
@import '@/styles/theme.css';

page {
  height: 100%;
  overflow: hidden;
  background-color: var(--md-color-surface);
  color: var(--md-color-on-surface);
  font-family: var(--md-font-sans);
  -webkit-font-smoothing: antialiased;
  font-weight: 400;
  line-height: var(--md-line-body);
}

/* 底栏：线稿 + 文字，选中靠鼠尾草绿与指示点，去掉弧形选中底 */
.uni-tabbar {
  background-color: var(--md-color-surface) !important;
  box-shadow: none !important;
}

.uni-tabbar__item {
  background: transparent !important;
}

.uni-tabbar__label {
  font-size: 12px !important;
  line-height: 1.2 !important;
}

.uni-tabbar__icon,
.uni-tabbar__icon img {
  background: transparent !important;
  box-shadow: none !important;
  border-radius: 0 !important;
}

/* 强制继承自定义字体，避免 input/text 回落系统默认 */
text,
view,
input,
textarea,
button {
  font-family: inherit;
}
</style>
