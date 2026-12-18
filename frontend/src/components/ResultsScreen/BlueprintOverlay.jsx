import styles from './ResultsScreen.module.css'

/**
 * Technical guide lines drawn over a style SKETCH (never over the user's
 * photo): symmetry axis, cheek line, neckline and mm length callouts.
 * Coordinates fit the standard sketch template (nose to neck, frontal).
 */
export function BlueprintOverlay({ zones = {} }) {
  const callouts = [
    zones.mustache && { x: 50, y: 27, lx: 74, ly: 14, label: `Brkovi ${zones.mustache}` },
    zones.cheeks   && { x: 16, y: 44, lx: 4,  ly: 30, label: `Obrazi ${zones.cheeks}`, left: true },
    zones.chin     && { x: 50, y: 70, lx: 78, ly: 62, label: `Brada ${zones.chin}` },
  ].filter(Boolean)

  return (
    <svg className={styles.blueprint} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {/* symmetry axis */}
      <line x1="50" y1="3" x2="50" y2="97" className={styles.bpAxis} />
      {/* cheek lines: sideburn → mouth corner */}
      <path d="M4 8 Q12 28 27 37" className={styles.bpLine} />
      <path d="M96 8 Q88 28 73 37" className={styles.bpLine} />
      {/* neckline U, two fingers above the Adam's apple */}
      <path d="M13 74 Q50 104 87 74" className={styles.bpLine} />
      <circle cx="50" cy="89" r="1.2" className={styles.bpDot} />

      {callouts.map((c, i) => (
        <g key={i}>
          <circle cx={c.x} cy={c.y} r="1.1" className={styles.bpDot} />
          <line x1={c.x} y1={c.y} x2={c.lx} y2={c.ly} className={styles.bpLeader} />
        </g>
      ))}
    </svg>
  )
}

/** Text labels sit in HTML so they don't stretch with the SVG. */
export function BlueprintLabels({ zones = {} }) {
  const items = [
    { key: 'cheekLine', text: 'Linija obraza', style: { left: '3%', top: '2%' } },
    { key: 'neckLine', text: 'Linija vrata', style: { left: '50%', bottom: '3%', transform: 'translateX(-50%)' } },
    zones.mustache && { key: 'm', text: `Brkovi ${zones.mustache}`, style: { right: '3%', top: '10%' }, mm: true },
    zones.cheeks   && { key: 'c', text: `Obrazi ${zones.cheeks}`, style: { left: '3%', top: '27%' }, mm: true },
    zones.chin     && { key: 'b', text: `Brada ${zones.chin}`, style: { right: '3%', top: '58%' }, mm: true },
  ].filter(Boolean)

  return (
    <div className={styles.bpLabels} aria-hidden="true">
      {items.map(i => (
        <span key={i.key} className={`${styles.bpLabel} ${i.mm ? styles.bpLabelMm : ''}`} style={i.style}>
          {i.text}
        </span>
      ))}
    </div>
  )
}
