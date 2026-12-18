/**
 * Bosnian display copy and small helpers for the results screen.
 * Kept separate from the components so they stay easy to test.
 */

export const SHAPE_NAMES_BS = {
  oval:     'Ovalno',
  round:    'Okruglo',
  square:   'Kvadratno',
  heart:    'Srcoliko',
  diamond:  'Dijamant',
  oblong:   'Izduženo',
  triangle: 'Trouglasto',
}

export const SHAPE_INSIGHTS = {
  oval: {
    summary: 'Uravnotežene proporcije čela, jagodica i vilice.',
    goal: 'Zadrži balans: gotovo svaki stil ti pristaje, pa biraj po karakteru i vremenu za održavanje.',
  },
  round: {
    summary: 'Širi obrazi i mekša linija vilice.',
    goal: 'Izduži lice: više dužine na bradi, kraće i čišće sa strane.',
  },
  square: {
    summary: 'Jaka, uglasta vilica i ravna linija čela.',
    goal: 'Omekšaj uglove: zaobljenije linije i umjerena dužina na bradi.',
  },
  heart: {
    summary: 'Šire čelo i uža, šiljatija brada.',
    goal: 'Dodaj volumen dolje: puniji donji dio lica balansira široko čelo.',
  },
  diamond: {
    summary: 'Istaknute jagodice, uže čelo i brada.',
    goal: 'Popuni bradu i vilicu, a obraze drži kraćim da jagodice ne dominiraju.',
  },
  oblong: {
    summary: 'Lice je duže nego što je široko.',
    goal: 'Dodaj širinu sa strane i izbjegavaj previše dugu bradu na vrhu.',
  },
  triangle: {
    summary: 'Šira vilica i uže čelo.',
    goal: 'Kraće sa strane, kontrolisan volumen na bradi da se vilica smiri.',
  },
}

const VALUE_BS = {
  soft: 'meka', medium: 'srednja', strong: 'jaka', angular: 'uglasta',
  prominent: 'istaknute', subtle: 'blage',
  pointed: 'šiljata', rounded: 'zaobljena', square: 'četvrtasta',
  excellent: 'odlična', good: 'dobra', fair: 'solidna',
  narrow: 'usko', wide: 'široko', short: 'kratko', long: 'dugo',
}

export function translateValue(value) {
  if (value == null) return null
  const key = String(value).toLowerCase().trim()
  return VALUE_BS[key] || String(value)
}

/** Face-profile tiles built from Claude's facialCharacteristics. */
export function profileTiles(characteristics) {
  const c = parseMaybeJson(characteristics) || {}
  return [
    { key: 'jaw',   label: 'Vilica',    value: translateValue(c.jawlineStructure) },
    { key: 'cheek', label: 'Jagodice',  value: translateValue(c.cheekbones) },
    { key: 'chin',  label: 'Brada',     value: translateValue(c.chinShape) },
    { key: 'sym',   label: 'Simetrija', value: translateValue(c.facialSymmetry) },
  ].filter(t => t.value)
}

const LENGTH_LEVEL = {
  none: 0, clean: 0,
  thin: 1, stubble: 1, short: 1,
  medium: 2,
  long: 3,
  full: 4,
}

const LENGTH_LABEL = ['Bez', 'Kratko', 'Srednje', 'Dugo', 'Puno']

/** Turns stylingAdvice.lengthGuidance into rows with a 0–4 level. */
export function lengthGuide(lengthGuidance) {
  const g = lengthGuidance || {}
  return [
    { key: 'chin',      label: 'Brada',  raw: g.chin },
    { key: 'cheeks',    label: 'Obrazi', raw: g.cheeks },
    { key: 'mustache',  label: 'Brkovi', raw: g.mustache },
    { key: 'sideburns', label: 'Zalisci', raw: g.sideburns },
  ]
    .filter(r => r.raw)
    .map(r => {
      const level = LENGTH_LEVEL[String(r.raw).toLowerCase().trim()]
      return {
        ...r,
        level: level ?? null,
        text: level != null ? LENGTH_LABEL[level] : String(r.raw),
      }
    })
}

const TIME_BS = { low: 'Malo', medium: 'Umjereno', high: 'Puno' }
const DIFFICULTY_BS = { beginner: 'Početnik', intermediate: 'Srednji nivo', advanced: 'Napredno' }

export function translateTime(v) {
  return v ? TIME_BS[String(v).toLowerCase()] || v : null
}
export function translateDifficulty(v) {
  return v ? DIFFICULTY_BS[String(v).toLowerCase()] || v : null
}
export function translateFrequency(v) {
  if (!v) return null
  const m = String(v).match(/every\s+([\d\s–-]+)\s*days?/i)
  if (m) return `svakih ${m[1].trim()} dana`
  if (/daily|every day/i.test(v)) return 'svaki dan'
  if (/weekly|every week/i.test(v)) return 'jednom sedmično'
  return v
}

/** Average of a style's maintenance bars → a short effort label. */
export function effortLevel(maintenance) {
  const vals = Object.values(maintenance || {}).map(Number).filter(n => !isNaN(n))
  if (!vals.length) return null
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length
  if (avg < 35) return { key: 'low', label: 'Lako održavanje' }
  if (avg < 60) return { key: 'mid', label: 'Umjereno održavanje' }
  return { key: 'high', label: 'Zahtjevno održavanje' }
}

/** Highest match first; styles without a score keep their order at the end. */
export function rankStyles(styles) {
  return styles
    .map((s, i) => ({ s, i }))
    .sort((a, b) => {
      const sa = a.s.matchScore, sb = b.s.matchScore
      if (sa == null && sb == null) return a.i - b.i
      if (sa == null) return 1
      if (sb == null) return -1
      return sb - sa
    })
    .map(({ s }) => s)
}

export function parseMaybeJson(value) {
  if (typeof value !== 'string') return value
  try { return JSON.parse(value) } catch { return null }
}
