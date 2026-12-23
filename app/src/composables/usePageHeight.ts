import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'

export function usePageHeight() {
  function measure() {
    return uni.getSystemInfoSync().windowHeight
  }

  const pageHeight = ref(measure())

  onShow(() => {
    pageHeight.value = measure()
  })

  function remeasurePageHeight() {
    pageHeight.value = measure()
  }

  return { pageHeight, remeasurePageHeight }
}
