import { useState } from 'react'
import { Link } from 'react-router-dom'
import { StyleArt } from './StyleArt'
import { ScoreRing } from './ScoreRing'
import styles from './ResultsScreen.module.css'

export function StyleDetail({ style, rank, zones, onBack, onRealistic }) {
  const [guides, setGuides] = useState(true)
  const pros = style.keyBenefits?.length ? style.keyBenefits : style.pros || []

  return (
    <div className={styles.detail}>
      <button className={styles.back} onClick={onBack}>&larr; Nazad na stilove</button>

      <div className={styles.detailHero}>
        <div className={styles.detailArtCol}>
          <div className={styles.detailIllus}>
            <StyleArt style={style} blueprint={guides ? zones : null} />
          </div>
          {style.imageUrl && style.illustrationAvailable !== false && (
            <button className={styles.guideToggle} onClick={() => setGuides(g => !g)} aria-pressed={guides}>
              <span className={`${styles.switch} ${guides ? styles.switchOn : ''}`} /> Tehničke vodilice
            </button>
          )}
        </div>
        <div className={styles.detailInfo}>
          {rank > 0 && <span className={styles.detailRank}>#{rank} preporuka</span>}
          <h3 className={styles.detailName}>{style.name}</h3>
          <p className={styles.detailWhy}>{style.reasoning || style.why}</p>

          {style.visualBalance && (
            <div className={styles.balance}>
              <span className={styles.balanceLabel}>Kako balansira lice</span>
              <p>{style.visualBalance}</p>
            </div>
          )}

          <div className={styles.detailTags}>
            {pros.map((p, i) => (
              <span key={`p${i}`} className={styles.chipPro}>✓ {p}</span>
            ))}
            {style.cons?.map((c, i) => (
              <span key={`c${i}`} className={styles.chipCon}>! {c}</span>
            ))}
          </div>

          <div className={styles.topActions}>
            {onRealistic && (
              <button className={styles.btnGold} onClick={() => onRealistic(style)}>
                Isprobaj na svojoj slici
              </button>
            )}
            <Link className={styles.btnOutlineDark} to={`/ar-tryon?style=${encodeURIComponent(style.id)}`}>
              📷 AR kamera
            </Link>
          </div>
        </div>
        {style.matchScore != null && (
          <div className={styles.detailScore}>
            <ScoreRing value={style.matchScore} size={84} />
            <span className={styles.topScoreLabel}>poklapanje</span>
          </div>
        )}
      </div>

      {style.maintenance && Object.keys(style.maintenance).length > 0 && (
        <div className={styles.maintenance}>
          <p className={styles.maintTitle}>Zahtjevnost održavanja</p>
          {Object.entries(style.maintenance).map(([label, val]) => (
            <div key={label} className={styles.maintRow}>
              <span className={styles.maintLabel}>{label}</span>
              <div className={styles.maintBarWrap}>
                <div className={styles.maintBar} style={{ width: `${val}%` }} />
              </div>
              <span className={styles.maintVal}>{val}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
