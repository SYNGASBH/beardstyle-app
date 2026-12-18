import styles from './ResultsScreen.module.css'

/**
 * Circular percentage gauge. Animates from 0 on mount via CSS.
 */
export function ScoreRing({ value, size = 80, tone = 'dark' }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0))
  const stroke = Math.max(6, Math.round(size / 11))
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const offset = c * (1 - v / 100)

  return (
    <div
      className={`${styles.ring} ${tone === 'gold' ? styles.ringGold : ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${v}%`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle className={styles.ringTrack} cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" />
        <circle
          className={styles.ringValue}
          cx={size / 2} cy={size / 2} r={r}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ '--ring-c': c }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className={styles.ringText} style={{ fontSize: Math.round(size / 4.2) }}>
        {v}<small>%</small>
      </span>
    </div>
  )
}
