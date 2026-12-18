import { rankStyles, lengthGuide, translateFrequency, effortLevel, profileTiles } from './resultsCopy'

test('rankStyles orders by match score and keeps unscored last', () => {
  const ranked = rankStyles([
    { id: 'a', matchScore: null },
    { id: 'b', matchScore: 80 },
    { id: 'c', matchScore: 92 },
  ])
  expect(ranked.map(s => s.id)).toEqual(['c', 'b', 'a'])
})

test('lengthGuide maps AI lengths to levels', () => {
  const rows = lengthGuide({ chin: 'medium', cheeks: 'clean', mustache: 'full' })
  expect(rows.map(r => [r.key, r.level, r.text])).toEqual([
    ['chin', 2, 'Srednje'], ['cheeks', 0, 'Bez'], ['mustache', 4, 'Puno'],
  ])
})

test('translateFrequency and effortLevel', () => {
  expect(translateFrequency('every 3-5 days')).toBe('svakih 3-5 dana')
  expect(effortLevel({ a: 20, b: 30 }).key).toBe('low')
  expect(effortLevel({ a: 80, b: 60 }).key).toBe('high')
  expect(effortLevel({})).toBeNull()
})

test('profileTiles accepts a JSON string and translates values', () => {
  const tiles = profileTiles('{"jawlineStructure":"strong","facialSymmetry":"excellent"}')
  expect(tiles).toEqual([
    { key: 'jaw', label: 'Vilica', value: 'jaka' },
    { key: 'sym', label: 'Simetrija', value: 'odlična' },
  ])
})

test('shaping steps and zone millimetres use the AI lengths', () => {
  const { shapingSteps, zoneMillimetres } = require('./resultsCopy')
  const g = { chin: 'medium', cheeks: 'short', mustache: 'medium' }
  expect(zoneMillimetres(g)).toEqual({ chin: '9 mm', cheeks: '3 mm', mustache: '9 mm' })
  const steps = shapingSteps(g)
  expect(steps).toHaveLength(5)
  expect(steps[1].text).toContain('9 mm (nastavak #3)')
  expect(shapingSteps(null)[1].text).toContain('po želji')
})
