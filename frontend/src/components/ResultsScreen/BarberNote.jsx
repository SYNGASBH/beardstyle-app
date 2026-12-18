import { useState } from 'react'
import { lengthGuide, translateFrequency } from './resultsCopy'
import styles from './ResultsScreen.module.css'

const MONTHS_BS = ['januar', 'februar', 'mart', 'april', 'maj', 'juni',
  'juli', 'august', 'septembar', 'oktobar', 'novembar', 'decembar']

// Browsers often lack bs-BA locale data, so format by hand
function formatDateBs(value) {
  if (!value) return null
  const d = new Date(value)
  if (isNaN(d)) return null
  return `${d.getDate()}. ${MONTHS_BS[d.getMonth()]} ${d.getFullYear()}.`
}

/**
 * Printable summary a client can show their barber.
 */
export function BarberNote({ analysisDate, selectedStyleName, shapeName, lengthGuidance, trimming }) {
  const [copied, setCopied] = useState(false)
  const guide = lengthGuide(lengthGuidance)
  const freq = translateFrequency(trimming)

  const formattedDate = formatDateBs(analysisDate)

  const plainText = [
    'BeardStyle — napomena za frizera',
    selectedStyleName && `Željeni stil: ${selectedStyleName}`,
    shapeName && `Oblik lica: ${shapeName}`,
    ...guide.map(g => `${g.label}: ${g.text.toLowerCase()}`),
    freq && `Trimanje: ${freq}`,
    'Molim prilagodite liniju obraza i vrata prema rastu dlake uživo.',
  ].filter(Boolean).join('\n')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(plainText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className={styles.note} id="barber-note">
      <div className={styles.noteHead}>
        <div>
          <h3 className={styles.noteTitle}>✂ Napomena za frizera</h3>
          <p className={styles.noteSubtitle}>Pokaži ovo svom frizeru ili je pošalji prije termina.</p>
        </div>
        <div className={styles.noteBtns}>
          <button className={styles.btnLinkSm} onClick={copy}>{copied ? 'Kopirano ✓' : 'Kopiraj'}</button>
          <button className={styles.btnLinkSm} onClick={() => window.print()}>Štampaj</button>
        </div>
      </div>

      <div className={styles.noteSpec}>
        <div><span>Željeni stil</span><strong>{selectedStyleName || '—'}</strong></div>
        {shapeName && <div><span>Oblik lica</span><strong>{shapeName}</strong></div>}
        {guide.map(g => (
          <div key={g.key}><span>{g.label}</span><strong>{g.text}</strong></div>
        ))}
        {freq && <div><span>Trimanje</span><strong>{freq}</strong></div>}
      </div>

      <div className={styles.noteContent}>
        <p>
          Analiza je uzela u obzir oblik lica, strukturu vilice i proporcije lica.
          Molimo prilagodite preporuku iskustvu i procjeni klijentove teksture dlaka uživo.
        </p>
        <p>
          Provjerite rast na obrazima i vratu prije odabira konačne linije, i preporučite
          proizvode za održavanje prema tipu kože.
        </p>
      </div>

      {formattedDate && (
        <p className={styles.noteMeta}>Generisano: {formattedDate} &middot; BeardStyle AI</p>
      )}
    </div>
  )
}
