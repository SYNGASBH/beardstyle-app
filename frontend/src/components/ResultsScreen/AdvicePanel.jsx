import { ShapingSteps } from './ShapingSteps'
import {
  SHAPE_INSIGHTS, lengthGuide, guardFor, translateTime, translateDifficulty, translateFrequency,
} from './resultsCopy'
import styles from './ResultsScreen.module.css'

/**
 * Personal styling advice from the AI analysis: what to emphasise,
 * where to keep length, and how much upkeep to expect.
 */
export function AdvicePanel({ faceShape, advice, maintenance, notes, styleName }) {
  const emphasize = advice?.emphasize || []
  const minimize = advice?.minimize || []
  const guide = lengthGuide(advice?.lengthGuidance)
  const m = maintenance || {}
  const stats = [
    { label: 'Trimanje', value: translateFrequency(m.trimmingFrequency) },
    { label: 'Vrijeme', value: translateTime(m.timeCommitment) },
    { label: 'Težina', value: translateDifficulty(m.difficultyLevel) },
  ].filter(s => s.value)
  const products = m.recommendedProducts || []
  const techniques = m.stylingTechniques || []

  const hasAi = emphasize.length || minimize.length || guide.length || stats.length || products.length
  const insight = SHAPE_INSIGHTS[faceShape]

  const steps = <ShapingSteps styleName={styleName} lengthGuidance={advice?.lengthGuidance} />

  if (!hasAi) {
    return (
      <div className={styles.advice}>
        {steps}
        <div className={styles.adviceEmpty}>
          <p className={styles.adviceTitle}>Opšti savjet za ovaj oblik lica</p>
          <p>{insight?.goal || 'Biraj stil prema karakteru i vremenu koje imaš za održavanje.'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.advice}>
      {steps}
      {(emphasize.length > 0 || minimize.length > 0) && (
        <div className={styles.adviceDuo}>
          <div className={`${styles.adviceCard} ${styles.adviceDo}`}>
            <p className={styles.adviceTitle}>Naglasi</p>
            <ul>{emphasize.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </div>
          <div className={`${styles.adviceCard} ${styles.adviceDont}`}>
            <p className={styles.adviceTitle}>Izbjegavaj</p>
            <ul>{minimize.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </div>
        </div>
      )}

      {guide.length > 0 && (
        <div className={styles.adviceCard}>
          <p className={styles.adviceTitle}>Preporučena dužina po zoni i nastavak trimera</p>
          {guide.map(g => (
            <div key={g.key} className={styles.lengthRow}>
              <span className={styles.lengthLabel}>{g.label}</span>
              <div className={styles.lengthDots} aria-label={g.text}>
                {[1, 2, 3, 4].map(n => (
                  <span key={n} className={`${styles.lengthDot} ${g.level != null && n <= g.level ? styles.lengthDotOn : ''}`} />
                ))}
              </div>
              <span className={styles.lengthText}>
                {g.text}
                {guardFor(g.level) && <small>{guardFor(g.level).mm} · {guardFor(g.level).guard}</small>}
              </span>
            </div>
          ))}
        </div>
      )}

      {stats.length > 0 && (
        <div className={styles.statRow}>
          {stats.map(s => (
            <div key={s.label} className={styles.stat}>
              <span className={styles.statLabel}>{s.label}</span>
              <span className={styles.statValue}>{s.value}</span>
            </div>
          ))}
        </div>
      )}

      {(products.length > 0 || techniques.length > 0) && (
        <div className={styles.adviceDuo}>
          {products.length > 0 && (
            <div className={styles.adviceCard}>
              <p className={styles.adviceTitle}>Proizvodi</p>
              <ul>{products.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </div>
          )}
          {techniques.length > 0 && (
            <div className={styles.adviceCard}>
              <p className={styles.adviceTitle}>Tehnike oblikovanja</p>
              <ul>{techniques.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </div>
          )}
        </div>
      )}

      {notes && <p className={styles.adviceNote}>💡 {notes}</p>}
    </div>
  )
}
