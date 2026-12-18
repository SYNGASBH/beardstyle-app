import { StyleArt } from './StyleArt'
import { effortLevel } from './resultsCopy'
import styles from './ResultsScreen.module.css'

export function StyleCard({ style, rank, selected, onSelect, onDetail, onRealistic }) {
  const effort = effortLevel(style.maintenance)

  return (
    <div
      className={`${styles.card} ${selected ? styles.selected : ''}`}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect() } }}
      style={{ animationDelay: `${Math.min(rank, 8) * 60}ms` }}
    >
      <div className={styles.cardArt}>
        <StyleArt style={style} />
        {rank && <span className={`${styles.rank} ${rank === 1 ? styles.rankTop : ''}`}>#{rank}</span>}
        {selected && <span className={styles.cardCheck} aria-hidden="true">✓</span>}
      </div>

      <div className={styles.cardBody}>
        <p className={styles.cardName}>{style.name}</p>

        {style.matchScore != null ? (
          <div className={styles.matchRow}>
            <div className={styles.matchTrack}>
              <div className={styles.matchFill} style={{ width: `${style.matchScore}%` }} />
            </div>
            <span className={styles.matchVal}>{style.matchScore}%</span>
          </div>
        ) : (
          style.matchLabel && <p className={styles.cardMatch}>{style.matchLabel}</p>
        )}

        <p className={styles.cardDesc}>{style.desc}</p>

        {effort && <span className={`${styles.effort} ${styles['effort_' + effort.key]}`}>{effort.label}</span>}

        <div className={styles.cardActions}>
          {onRealistic && (
            <button
              className={styles.btnGoldSm}
              onClick={(e) => { e.stopPropagation(); onRealistic(style) }}
              title="Generiši realističnu sliku sa ovim stilom"
            >
              Na mojoj slici
            </button>
          )}
          <button
            className={styles.btnLinkSm}
            onClick={(e) => { e.stopPropagation(); onDetail() }}
          >
            Detalji
          </button>
        </div>
      </div>
    </div>
  )
}
