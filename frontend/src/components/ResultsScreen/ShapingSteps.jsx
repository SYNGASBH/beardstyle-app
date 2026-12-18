import { shapingSteps } from './resultsCopy'
import styles from './ResultsScreen.module.css'

const ICONS = {
  comb: (
    <path d="M6 10h28v6H6zM9 16v12M13 16v12M17 16v12M21 16v12M25 16v12M29 16v12" />
  ),
  trimmer: (
    <>
      <rect x="14" y="12" width="12" height="22" rx="4" />
      <path d="M12 6h16v6H12zM14 6V3M18 6V3M22 6V3M26 6V3M20 20v6" />
    </>
  ),
  cheek: (
    <>
      <path d="M8 6c0 14 6 22 14 24" strokeDasharray="3 3" />
      <path d="M8 6c-1 16 4 26 14 30s14-10 14-30" />
    </>
  ),
  neck: (
    <>
      <path d="M6 8c2 14 8 20 14 20s12-6 14-20" />
      <path d="M8 24c6 8 18 8 24 0" strokeDasharray="3 3" />
      <circle cx="20" cy="33" r="1.6" />
    </>
  ),
  oil: (
    <>
      <path d="M16 4h8v5h-8zM14 9h12l2 6v17a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V15z" />
      <path d="M20 19c-3 4-3 6 0 8 3-2 3-4 0-8z" />
    </>
  ),
}

/**
 * Numbered "how to shape it" guide, in the style of a barbershop
 * infographic. Lengths come from the AI analysis when available.
 */
export function ShapingSteps({ styleName, lengthGuidance }) {
  const steps = shapingSteps(lengthGuidance)

  return (
    <section className={styles.howto}>
      <div className={styles.howtoHead}>
        <span className={styles.howtoKicker}>Vodič korak po korak</span>
        <h3 className={styles.howtoTitle}>
          Kako oblikovati{styleName ? <>: <em>{styleName}</em></> : ' bradu'}
        </h3>
      </div>
      <ol className={styles.howtoList}>
        {steps.map((s, i) => (
          <li key={s.title} className={styles.howtoStep} style={{ animationDelay: `${i * 70}ms` }}>
            <span className={styles.howtoNum}>{i + 1}</span>
            <svg className={styles.howtoIcon} viewBox="0 0 40 40" aria-hidden="true">{ICONS[s.icon]}</svg>
            <p className={styles.howtoStepTitle}>{s.title}</p>
            <p className={styles.howtoText}>{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
