import { mergeRecommendations } from './mergeRecommendations';
import { BEARD_STYLES } from '../data/beardStyles';
import identity from '../data/styleIdentity.json';
import technical from '../data/styles.json';

test('every identity is represented exactly once in the gallery', () => {
  expect(BEARD_STYLES.map(s => s.id)).toEqual(identity.map(s => s.id));
  expect(technical.styles.map(s => s.id).sort()).toEqual(identity.map(s => s.slug).sort());
});

test.each(identity)('$slug recommendations keep the correct style', style => {
  const result = mergeRecommendations({ faceShape: 'oval', recommendedStyles: [{
    slug: style.slug, styleName: style.slug, matchScore: 90,
  }] });
  expect(result.beardStyles[0].id).toBe(style.id);
  expect(result.beardStyles[0].imageUrl).toBe(style.imageUrl);
  expect(result.beardStyles[0].matched).toBe(true);
});

describe('results page data', () => {
  it('keeps AI match scores and hides placeholder sketches', () => {
    const r = mergeRecommendations({
      faceShape: 'oval',
      recommendedStyles: [
        { slug: 'extended-goatee', matchScore: 87, reasoning: 'x' },
        { slug: 'full-beard', matchScore: 91.6 },
        { slug: 'goatee' },
      ],
    })
    const byId = Object.fromEntries(r.beardStyles.map(s => [s.id, s]))
    expect(byId['prosirana-kozja'].illustrationAvailable).toBe(false)
    expect(byId['puna-brada'].illustrationAvailable).toBe(true)
    expect(byId['prosirana-kozja'].matchLabel).toBe('87% poklapanje')
    expect(byId['puna-brada'].matchScore).toBe(92)
    expect(byId['kozja-bradica'].matchScore).toBeNull()
    expect(byId['kozja-bradica'].matchLabel).not.toMatch(/undefined/)
  })
})
