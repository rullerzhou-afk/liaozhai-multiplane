import { useLang } from './i18n'

export { useT } from './i18n'

/** 语言切换：英文为主，可以换成中文 */
export function LangSwitch() {
  const lang = useLang((s) => s.lang)
  const setLang = useLang((s) => s.setLang)
  return (
    <div className="lang" role="group" aria-label="Language">
      <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
      <button className={lang === 'zh' ? 'on' : ''} onClick={() => setLang('zh')}>中文</button>
    </div>
  )
}
