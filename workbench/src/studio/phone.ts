// 手机版（12/3 鹿鹿：“按三条改”）：竖着拿是窄屏，横着拿是矮屏。
// studio.css 里两个手机的 @media 用的是同样的数，改的时候两边一起改。
import { useSyncExternalStore } from 'react'

export const PHONE_QUERY = '(max-width: 680px), (max-height: 500px)'

const media = matchMedia(PHONE_QUERY)
const subscribe = (fn: () => void) => {
  media.addEventListener('change', fn)
  return () => media.removeEventListener('change', fn)
}

export const isPhone = () => media.matches

/** 屏幕转过来、窗口拉窄时跟着变 */
export function usePhone() {
  return useSyncExternalStore(subscribe, isPhone)
}
