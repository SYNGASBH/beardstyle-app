import { useState, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { FaceShapeIcon } from './FaceShapeIcon'
import { StyleCard } from './StyleCard'
import { StyleDetail } from './StyleDetail'
import { BarberNote } from './BarberNote'
import { AdvicePanel } from './AdvicePanel'
import { ScoreRing } from './ScoreRing'
import { StyleArt } from './StyleArt'
import { userAPI } from '../../services/api'
import {
  SHAPE_NAMES_BS, SHAPE_INSIGHTS, profileTiles, rankStyles, effortLevel, zoneMillimetres,
} from './resultsCopy'
import styles from './ResultsScreen.module.css'

const TABS = [
  { id: 'stilovi',  label: 'Stilovi' },
  { id: 'detalji',  label: 'Detalji' },
  { id: 'savjeti',  label: 'Savjeti' },
  { id: 'napomena', label: 'Za frizera' },
]

export function ResultsScreen({ result, imageUrl, onSave, onShare, onReset, onRealistic }) {
  const { aiAnalysis } = result
  const beardStyles = useMemo(() => rankStyles(result.beardStyles || []), [result.beardStyles])
  const topPick = beardStyles[0]

  const [tab, setTab]               = useState('stilovi')
  const [selectedId, setSelectedId] = useState(topPick?.id ?? null)
  const [saving, setSaving]         = useState(false)
  const [saveMsg, setSaveMsg]       = useState(null)

  const selectedStyle = beardStyles.find(s => s.id === selectedId)
  const shapeName = SHAPE_NAMES_BS[aiAnalysis.faceShape] ?? aiAnalysis.faceShape
  const insight = SHAPE_INSIGHTS[aiAnalysis.faceShape]
  const tiles = profileTiles(aiAnalysis.characteristics)
  const zones = zoneMillimetres(aiAnalysis.stylingAdvice?.lengthGuidance)
  const confidencePct = aiAnalysis.confidence ? Math.round(aiAnalysis.confidence * 100) : null

  const openDetail = (id) => {
    setSelectedId(id)
    setTab('detalji')
  }

  const handleSave = useCallback(async () => {
    if (!selectedId || saving) return
    setSaving(true)
    setSaveMsg(null)

    try {
      const payload = {
        faceShape:          aiAnalysis.faceShape,
        recommendedStyleId: selectedId,
        confidenceScore:    aiAnalysis.confidence ?? null,
        imageUrl:           imageUrl ?? null,
        rawResult:          result,
      }

      const { data } = await userAPI.saveAnalysis(payload)

      setSaveMsg({ ok: true, text: 'Rezultat sačuvan!' })
      onSave?.({ ...result, selectedStyleId: selectedId, savedId: data.analysis.id })
    } catch (err) {
      const msg = err.response?.status === 401
        ? 'Prijavite se da sačuvate rezultat'
        : 'Greška pri čuvanju. Pokušajte ponovo.'
      setSaveMsg({ ok: false, text: msg })
    } finally {
      setSaving(false)
    }
  }, [selectedId, saving, aiAnalysis, imageUrl, result, onSave])

  return (
    <div className={styles.page}>

      {/* ── Hero: photo + face shape ─────────────────── */}
      <section className={styles.hero}>
        <div className={styles.smoke} aria-hidden="true"><span /><span /><span /></div>
        <div className={styles.grain} aria-hidden="true" />
        <div className={styles.heroInner}>
          <ol className={styles.steps} aria-label="Napredak">
            <li className={styles.stepDone}>Fotografija</li>
            <li className={styles.stepDone}>AI analiza</li>
            <li className={styles.stepNow}>Tvoje preporuke</li>
          </ol>

          <div className={styles.heroGrid}>
            <div className={styles.photoFrame}>
              {imageUrl
                ? <img src={imageUrl} alt="Tvoja fotografija" className={styles.photo} />
                : <div className={styles.photoEmpty}><FaceShapeIcon shape={aiAnalysis.faceShape} size={96} /></div>
              }
              <span className={styles.photoBadge}>
                <FaceShapeIcon shape={aiAnalysis.faceShape} size={22} />
                {shapeName}
              </span>
            </div>

            <div className={styles.heroInfo}>
              <p className={styles.kicker}>Oblik lica</p>
              <h1 className={styles.shapeName}>
                {shapeName}<span className={styles.shapeSuffix}> lice</span>
              </h1>
              {insight && <p className={styles.heroSummary}>{insight.summary}</p>}

              {tiles.length > 0 && (
                <div className={styles.profile}>
                  {tiles.map(t => (
                    <div key={t.key} className={styles.profileTile}>
                      <span className={styles.profileLabel}>{t.label}</span>
                      <span className={styles.profileValue}>{t.value}</span>
                    </div>
                  ))}
                </div>
              )}

              {insight && (
                <div className={styles.goal}>
                  <span className={styles.goalIcon} aria-hidden="true">◎</span>
                  <p><strong>Cilj:</strong> {insight.goal}</p>
                </div>
              )}
            </div>

            {confidencePct != null && (
              <div className={styles.heroScore}>
                <ScoreRing value={confidencePct} size={112} tone="gold" />
                <span className={styles.heroScoreLabel}>AI sigurnost</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className={styles.body}>

        {/* ── Top pick ───────────────────────────────── */}
        {topPick && (
          <section className={styles.topPick}>
            <div className={styles.topArt}>
              <StyleArt style={topPick} blueprint={zones} />
            </div>
            <div className={styles.topInfo}>
              <span className={styles.ribbon}>★ Najbolji izbor za tebe</span>
              <h2 className={styles.topName}>{topPick.name}</h2>
              <p className={styles.topWhy}>{topPick.reasoning || topPick.why || topPick.desc}</p>
              <div className={styles.chips}>
                {(topPick.keyBenefits?.length ? topPick.keyBenefits : topPick.pros || [])
                  .slice(0, 3)
                  .map((b, i) => <span key={i} className={styles.chipPro}>✓ {b}</span>)}
                {effortLevel(topPick.maintenance) && (
                  <span className={styles.chipNeutral}>{effortLevel(topPick.maintenance).label}</span>
                )}
              </div>
              <div className={styles.topActions}>
                {onRealistic && (
                  <button className={styles.btnGold} onClick={() => onRealistic(topPick)}>
                    Isprobaj na svojoj slici
                  </button>
                )}
                <Link className={styles.btnOutline} to={`/ar-tryon?style=${encodeURIComponent(topPick.id)}`}>
                  📷 Uživo kamerom (AR)
                </Link>
                <button className={styles.btnLink} onClick={() => openDetail(topPick.id)}>
                  Detalji →
                </button>
              </div>
            </div>
            {topPick.matchScore != null && (
              <div className={styles.topScore}>
                <ScoreRing value={topPick.matchScore} size={88} />
                <span className={styles.topScoreLabel}>poklapanje</span>
              </div>
            )}
          </section>
        )}

        {/* ── Tabs ───────────────────────────────────── */}
        <nav className={styles.tabs} role="tablist">
          {TABS.map(t => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={`${styles.tab} ${tab === t.id ? styles.active : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className={styles.panelWrap} key={tab}>

          {tab === 'stilovi' && (
            <>
              <p className={styles.panelHint}>
                Odaberi stil karticom. Rangirano po tome koliko odgovara tvom licu.
              </p>
              <div className={styles.grid}>
                {beardStyles.map((style, idx) => (
                  <StyleCard
                    key={style.id}
                    rank={idx + 1}
                    style={style}
                    selected={style.id === selectedId}
                    onSelect={() => setSelectedId(style.id)}
                    onDetail={() => openDetail(style.id)}
                    onRealistic={onRealistic}
                  />
                ))}
              </div>
            </>
          )}

          {tab === 'detalji' && selectedStyle && (
            <StyleDetail
              style={selectedStyle}
              rank={beardStyles.indexOf(selectedStyle) + 1}
              zones={zones}
              onBack={() => setTab('stilovi')}
              onRealistic={onRealistic}
            />
          )}

          {tab === 'savjeti' && (
            <AdvicePanel
              faceShape={aiAnalysis.faceShape}
              advice={aiAnalysis.stylingAdvice}
              maintenance={aiAnalysis.maintenance}
              notes={aiAnalysis.additionalNotes}
              styleName={selectedStyle?.name}
            />
          )}

          {tab === 'napomena' && (
            <BarberNote
              analysisDate={result.meta?.timestamp}
              selectedStyleName={selectedStyle?.name}
              shapeName={shapeName}
              lengthGuidance={aiAnalysis.stylingAdvice?.lengthGuidance}
              trimming={aiAnalysis.maintenance?.trimmingFrequency}
            />
          )}

        </div>
      </div>

      {/* ── Sticky actions ─────────────────────────── */}
      <footer className={styles.actionBar}>
        <div className={styles.actionInner}>
          <div className={styles.actionSelected}>
            <span className={styles.actionKicker}>Odabrano</span>
            <span className={styles.actionName}>{selectedStyle?.name ?? '—'}</span>
            {saveMsg && (
              <span className={saveMsg.ok ? styles.saveOk : styles.saveErr}>{saveMsg.text}</span>
            )}
          </div>
          <button className={styles.btnGhost} onClick={onReset}>Nova analiza</button>
          <button className={styles.btnGhost} onClick={() => onShare?.(result)}>Podijeli</button>
          <button className={styles.btnPrimary} onClick={handleSave} disabled={saving || !selectedId}>
            {saving ? 'Čuvam…' : 'Sačuvaj rezultat'}
          </button>
        </div>
      </footer>

    </div>
  )
}
