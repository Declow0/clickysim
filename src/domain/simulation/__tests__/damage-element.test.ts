import { describe, expect, it } from 'vitest'
import { resolveDamageElement } from '../damage-element'

describe('resolveDamageElement', () => {
  describe('reaction overrides', () => {
    it('shattered → physical', () => {
      expect(
        resolveDamageElement({
          reaction: 'shattered',
          category: 'attack',
          weaponType: 'Sword',
          charKey: 'Eula',
          charElement: 'cryo',
        }),
      ).toBe('physical')
    })
    it('overloaded reaction returns pyro', () => {
      expect(
        resolveDamageElement({
          reaction: 'overloaded',
          category: 'attack',
          weaponType: 'sword',
          charKey: 'X',
          charElement: 'pyro',
        }),
      ).toBe('pyro')
    })
    it('hyperbloom reaction returns dendro', () => {
      expect(
        resolveDamageElement({
          reaction: 'hyperbloom',
          category: 'skill',
          weaponType: 'sword',
          charKey: 'X',
          charElement: 'pyro',
        }),
      ).toBe('dendro')
    })
    it('vaporize (amplifying) returns null - caller falls back to char element', () => {
      expect(
        resolveDamageElement({
          reaction: 'vaporize',
          category: 'skill',
          weaponType: 'sword',
          charKey: 'X',
          charElement: 'pyro',
        }),
      ).toBeNull()
    })
  })

  describe('attack-family on infusable weapons → omni', () => {
    for (const weapon of ['Sword', 'Claymore', 'Polearm'] as const) {
      for (const cat of ['attack', 'charge', 'aim', 'plunge'] as const) {
        it(`${weapon} + ${cat} → omni`, () => {
          expect(
            resolveDamageElement({
              reaction: null,
              category: cat,
              weaponType: weapon,
              charKey: 'X',
              charElement: 'pyro',
            }),
          ).toBe('omni')
        })
      }
    }
  })

  describe('catalyst → char element', () => {
    for (const cat of ['attack', 'charge', 'aim', 'plunge'] as const) {
      it(`Catalyst + ${cat} → char element`, () => {
        expect(
          resolveDamageElement({
            reaction: null,
            category: cat,
            weaponType: 'Catalyst',
            charKey: 'Mona',
            charElement: 'hydro',
          }),
        ).toBe('hydro')
      })
    }
  })

  describe('bow rules', () => {
    it('Bow + aim → char element', () => {
      expect(
        resolveDamageElement({
          reaction: null,
          category: 'aim',
          weaponType: 'Bow',
          charKey: 'Tighnari',
          charElement: 'dendro',
        }),
      ).toBe('dendro')
    })
    for (const cat of ['attack', 'charge', 'plunge'] as const) {
      it(`Bow + ${cat} → physical`, () => {
        expect(
          resolveDamageElement({
            reaction: null,
            category: cat,
            weaponType: 'Bow',
            charKey: 'Tighnari',
            charElement: 'dendro',
          }),
        ).toBe('physical')
      })
    }
  })

  describe('skill / burst', () => {
    it('skill without physical override → char element', () => {
      expect(
        resolveDamageElement({
          reaction: null,
          category: 'skill',
          weaponType: 'Sword',
          charKey: 'Bennett',
          charElement: 'pyro',
        }),
      ).toBe('pyro')
    })
    it('burst with physical override → physical', () => {
      expect(
        resolveDamageElement({
          reaction: null,
          category: 'burst',
          weaponType: 'Claymore',
          charKey: 'eula',
          charElement: 'cryo',
          sourceName: 'Lightfall Sword',
          physicalAbilities: { eula: new Set(['Lightfall Sword']) },
        }),
      ).toBe('physical')
    })
    it('Skirk-style "Normal (Skill)" → char element (cryo), not omni', () => {
      // gcsim source "Normal 1 (Skill)" → inferActionCategory returns 'skill',
      // so resolveDamageElement uses char element instead of treating it as a
      // regular attack-family melee swing (which would return 'omni').
      expect(
        resolveDamageElement({
          reaction: null,
          category: 'skill',
          weaponType: 'sword',
          charKey: 'skirk',
          charElement: 'cryo',
          sourceName: 'Normal 1 (Skill)',
        }),
      ).toBe('cryo')
    })
    it('skill on character not in physical-abilities → char element', () => {
      expect(
        resolveDamageElement({
          reaction: null,
          category: 'skill',
          weaponType: 'Sword',
          charKey: 'Bennett',
          charElement: 'pyro',
          sourceName: 'Fantastic Voyage',
          physicalAbilities: {},
        }),
      ).toBe('pyro')
    })
  })
})
