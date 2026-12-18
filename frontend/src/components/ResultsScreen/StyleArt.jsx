import { BeardIllustration } from './BeardIllustration'
import styles from './ResultsScreen.module.css'

/**
 * Style sketch, or an honest "sketch coming" panel when no accurate
 * illustration exists yet (never another style's sketch).
 */
export function StyleArt({ style, compact = false }) {
  if (style.imageUrl && style.illustrationAvailable !== false) {
    return (
      <img
        src={style.imageUrl}
        alt={style.name}
        loading="lazy"
        className={styles.artImg}
      />
    )
  }
  return (
    <div className={styles.artPending}>
      <BeardIllustration shape={style.shape} size={compact ? 56 : 88} />
      {!compact && <span className={styles.artPendingText}>Skica u pripremi</span>}
    </div>
  )
}
