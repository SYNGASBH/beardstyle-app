import styleIdentity from '../data/styleIdentity.json'
import stylesData from '../data/styles.json'
import { BEARD_STYLES, getStylesForShape } from '../data/beardStyles'

// Build lookup maps
const stylesById = Object.fromEntries(
  stylesData.styles.map(s => [s.id, s])
)
const beardStylesById = Object.fromEntries(
  BEARD_STYLES.map(s => [s.id, s])
)

// Mapiranje Claude slug-ova na beardStyles id-ove
// Claude vraca slug poput 'full-beard', a beardStyles koristi 'puna-brada'
const SLUG_TO_BEARD_ID = Object.fromEntries(
  styleIdentity.flatMap(s => [s.id, s.slug, ...s.aliases].map(alias => [alias, s.id]))
)

// Mapiranje Claude outputa -> kljucevi face shape
const SHAPE_ALIASES = {
  oval:         'oval',
  ovalno:       'oval',
  oval_face:    'oval',
  round:        'round',
  okruglo:      'round',
  rounded:      'round',
  square:       'square',
  kvadratno:    'square',
  squared:      'square',
  heart:        'heart',
  srce:         'heart',
  srcoliko:     'heart',
  heart_shaped: 'heart',
  diamond:      'diamond',
  dijamant:     'diamond',
  oblong:       'oblong',
  pravokutno:   'oblong',
  pravougaono:  'oblong',
  rectangular:  'oblong',
  triangle:     'triangle',
  trokutno:     'triangle',
  trougaono:    'triangle',
  duguljasto:   'oblong',
  rectangle:    'oblong',
  long:         'oblong',
  trouglasto:   'triangle',
  dijamantno:   'diamond',
}

/**
 * Normalize confidence to 0–1 range.
 * Handles: 88, "88.00", 0.88, null
 */
function normalizeConfidence(aiData) {
  const raw = aiData.faceShapeConfidence ?? aiData.confidence ?? null
  if (raw == null) return null
  const num = Number(raw)
  if (isNaN(num)) return null
  // If > 1, it's a percentage (e.g. 88) — convert to 0–1
  return num > 1 ? num / 100 : num
}

// DB columns may come back as JSON strings
function parseMaybeJson(value) {
  if (typeof value !== 'string') return value
  try { return JSON.parse(value) } catch { return null }
}

function extractJson(text) {
  const stripped = text.replace(/```json\n?|\n?```/gi, '').trim()
  const match = stripped.match(/\{[\s\S]*\}/)
  if (!match) throw new Error(`Neispravan Claude odgovor: ${text.slice(0, 120)}`)
  return JSON.parse(match[0])
}

function normalizeShape(raw) {
  return (raw || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // č→c, š→s, ž→z, ć→c
    .replace(/đ/g, 'dj')
    .replace(/\(.*?\)/g, ' ')                          // ukloni "(duguljasto)"
    .trim()
    .split(/[\s_\-,/]+/)[0]                            // samo prva riječ
    .replace(/[^a-z]/g, '')
}

/**
 * Merge Claude AI recommendations with both data sources:
 * - styles.json (technical beard classifier data)
 * - beardStyles.js (UX-rich display data with imageUrl, pros/cons, maintenance)
 *
 * Returns data shaped for ResultsScreen component.
 */
export function mergeRecommendations(claudeRawText) {
  // 1. Parse Claude odgovora
  let aiData
  try {
    aiData = typeof claudeRawText === 'string'
      ? extractJson(claudeRawText)
      : claudeRawText
  } catch (err) {
    console.error('[mergeRecommendations] JSON parse failed:', err.message)
    aiData = { faceShape: 'oval', faceShapeConfidence: 0, recommendedStyles: [] }
  }

  // 2. Normalize face shape
  const rawShape    = aiData.faceShape || aiData.face_shape || aiData.shape || ''
  const normalized  = normalizeShape(rawShape)
  const resolvedKey = SHAPE_ALIASES[normalized] || 'oval'

  if (!SHAPE_ALIASES[normalized]) {
    console.warn(`[mergeRecommendations] Nepoznat oblik "${rawShape}" -> fallback oval`)
  }

  // 3. Build enriched beard styles array for ResultsScreen
  const aiRecs = aiData.recommendedStyles || []

  const mergedStyles = aiRecs.map((rec, idx) => {
    const slug = rec.slug || ''
    const beardId = SLUG_TO_BEARD_ID[slug] || slug
    const beardData = beardStylesById[beardId] || null
    const identity = styleIdentity.find(style => style.id === beardId)
    const techData = stylesById[identity?.slug || slug] || null

    const hasScore = rec.matchScore != null && !isNaN(Number(rec.matchScore))

    return {
      // Unique id for React key + selection
      id:         beardId || `ai-${idx}`,
      slug:       identity?.slug || slug || null,
      // Display fields (prefer beardStyles.js, fallback to Claude)
      name:       beardData?.name || rec.styleName,
      shape:      beardData?.shape || slug,
      imageUrl:   beardData?.imageUrl || identity?.imageUrl || null,
      // false for "Ilustracija u pripremi" placeholder sketches
      illustrationAvailable: identity?.illustrationAvailable !== false,
      desc:       beardData?.desc || rec.reasoning?.slice(0, 100) || '',
      matchLabel: hasScore ? `${Math.round(Number(rec.matchScore))}% poklapanje` : (beardData?.matchLabel || ''),
      why:        beardData?.why || rec.reasoning || '',
      pros:       beardData?.pros || rec.keyBenefits || [],
      cons:       beardData?.cons || [],
      maintenance: beardData?.maintenance || null,
      // Raw AI data
      matchScore:    hasScore ? Math.round(Number(rec.matchScore)) : null,
      reasoning:     rec.reasoning,
      keyBenefits:   rec.keyBenefits || [],
      visualBalance: rec.visualBalance || '',
      // Technical data from styles.json
      techData: techData ? {
        family:      techData.family,
        lengthClass: techData.length_class,
        tags:        techData.ui?.tags || [],
        filters:     techData.ui?.filters || {},
      } : null,
      matched: !!beardData,
    }
  })

  // 4. If Claude returned fewer than 3 styles, fill from beardStyles.js
  if (mergedStyles.length < 3) {
    const existingIds = new Set(mergedStyles.map(s => s.id))
    const fillers = getStylesForShape(resolvedKey)
      .filter(s => !existingIds.has(s.id))
      .slice(0, 3 - mergedStyles.length)
      .map(s => ({
        id:          s.id,
        slug:        s.slug,
        name:        s.name,
        shape:       s.shape,
        imageUrl:    s.imageUrl,
        illustrationAvailable: s.illustrationAvailable !== false,
        desc:        s.desc,
        matchLabel:  s.matchLabel,
        why:         s.why,
        pros:        s.pros,
        cons:        s.cons,
        maintenance: s.maintenance,
        matchScore:  null,
        reasoning:   s.why,
        keyBenefits: s.pros,
        visualBalance: '',
        techData:    null,
        matched:     true,
      }))
    mergedStyles.push(...fillers)
  }

  // 5. Extract features from AI characteristics
  const chars = parseMaybeJson(aiData.facialCharacteristics) || {}
  const features = [
    chars.jawlineStructure && `Vilica: ${chars.jawlineStructure}`,
    chars.cheekbones && `Jagodice: ${chars.cheekbones}`,
    chars.foreheadWidth && `Celo: ${chars.foreheadWidth}`,
  ].filter(Boolean)

  // 6. Return shape expected by ResultsScreen
  return {
    aiAnalysis: {
      faceShape:       resolvedKey,
      rawShape:        rawShape,
      confidence:      normalizeConfidence(aiData),
      features:        features,
      characteristics: parseMaybeJson(aiData.facialCharacteristics) || null,
      stylingAdvice:   parseMaybeJson(aiData.stylingAdvice) || null,
      maintenance:     parseMaybeJson(aiData.maintenanceGuide) || null,
      additionalNotes: aiData.additionalNotes || '',
    },
    beardStyles: mergedStyles,
    meta: {
      resolvedFrom:     normalized,
      fallbackUsed:     !SHAPE_ALIASES[normalized],
      totalRecommended: mergedStyles.length,
      matchedWithData:  mergedStyles.filter(s => s.matched).length,
      timestamp:        new Date().toISOString(),
    },
  }
}
