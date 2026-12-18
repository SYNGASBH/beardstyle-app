import { BeardIllustration } from './BeardIllustration'
import { BlueprintOverlay, BlueprintLabels } from './BlueprintOverlay'
import styles from './ResultsScreen.module.css'

/**
 * Style sketch, or an honest "sketch coming" panel when no accurate
 * illustration exists yet (never another style's sketch).
 * With `blueprint`, technical guide lines are drawn over the sketch.
 */
export function StyleArt({ style, compact = false, blueprint = null }) {
  if (style.imageUrl && style.illustrationAvailable !== false) {
    return (
      <div className={styles.artWrap}>
        <img
          src={style.imageUrl}
          alt={style.name}
          loading="lazy"
          className={styles.artImg}
        />
        {blueprint && (
          <>
            <BlueprintOverlay zones={blueprint} />
            <BlueprintLabels zones={blueprint} />
          </>
        )}
      </div>
    )
  }
  return (
    <div className={styles.artPending}>
      <BeardIllustration shape={style.shape} size={compact ? 56 : 88} />
      {!compact && <span className={styles.artPendingText}>Skica u pripremi</span>}
    </div>
  )
}
