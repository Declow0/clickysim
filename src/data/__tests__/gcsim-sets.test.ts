import { describe, expect, it } from 'vitest'
import { GCSIM_SET_KEYS, GO_TO_GCSIM_SET } from '../gcsim-sets'

describe('gcsim-sets generated data', () => {
  describe('GO_TO_GCSIM_SET completeness', () => {
    it('contains all expected artifact set mappings', () => {
      const expected: Record<string, string> = {
        Adventurer: 'adventurer',
        ArchaicPetra: 'archaicpetra',
        Berserker: 'berserker',
        BlizzardStrayer: 'blizzardstrayer',
        BloodstainedChivalry: 'bloodstainedchivalry',
        BraveHeart: 'braveheart',
        CrimsonWitchOfFlames: 'crimsonwitchofflames',
        DeepwoodMemories: 'deepwoodmemories',
        DefendersWill: 'defenderswill',
        DesertPavilionChronicle: 'desertpavilionchronicle',
        EchoesOfAnOffering: 'echoesofanoffering',
        EmblemOfSeveredFate: 'emblemofseveredfate',
        FinaleOfTheDeepGalleries: 'finaleofthedeepgalleries',
        FlowerOfParadiseLost: 'flowerofparadiselost',
        FragmentOfHarmonicWhimsy: 'fragmentofharmonicwhimsy',
        Gambler: 'gambler',
        GildedDreams: 'gildeddreams',
        GladiatorsFinale: 'gladiatorsfinale',
        GoldenTroupe: 'goldentroupe',
        HeartOfDepth: 'heartofdepth',
        HuskOfOpulentDreams: 'huskofopulentdreams',
        Instructor: 'instructor',
        Lavawalker: 'lavawalker',
        LongNightsOath: 'longnightsoath',
        LuckyDog: 'luckydog',
        MaidenBeloved: 'maidenbeloved',
        MarechausseeHunter: 'marechausseehunter',
        MartialArtist: 'martialartist',
        NightOfTheSkysUnveiling: 'nightoftheskysunveiling',
        NighttimeWhispersInTheEchoingWoods: 'nighttimewhispersintheechoingwoods',
        NoblesseOblige: 'noblesseoblige',
        NymphsDream: 'nymphsdream',
        ObsidianCodex: 'obsidiancodex',
        OceanHuedClam: 'oceanhuedclam',
        PaleFlame: 'paleflame',
        PrayersForDestiny: 'prayersfordestiny',
        PrayersForIllumination: 'prayersforillumination',
        PrayersForWisdom: 'prayersforwisdom',
        PrayersToSpringtime: 'prayerstospringtime',
        ResolutionOfSojourner: 'resolutionofsojourner',
        RetracingBolide: 'retracingbolide',
        Scholar: 'scholar',
        ScrollOfTheHeroOfCinderCity: 'scrolloftheheroofcindercity',
        ShimenawasReminiscence: 'shimenawasreminiscence',
        SilkenMoonsSerenade: 'silkenmoonsserenade',
        SongOfDaysPast: 'songofdayspast',
        TenacityOfTheMillelith: 'tenacityofthemillelith',
        TheExile: 'theexile',
        ThunderingFury: 'thunderingfury',
        Thundersoother: 'thundersoother',
        TinyMiracle: 'tinymiracle',
        TravelingDoctor: 'travelingdoctor',
        UnfinishedReverie: 'unfinishedreverie',
        VermillionHereafter: 'vermillionhereafter',
        ViridescentVenerer: 'viridescentvenerer',
        VourukashasGlow: 'vourukashasglow',
        WanderersTroupe: 'wandererstroupe',
      }
      for (const [goKey, exp] of Object.entries(expected)) {
        expect(GO_TO_GCSIM_SET[goKey], `mapping for ${goKey}`).toBe(exp)
      }
    })

    it('does NOT contain GO-only artifact sets (not implemented in gcsim)', () => {
      // Sets present in GO but not yet supported in gcsim
      const goOnly = ['ADayCarvedFromRisingWinds', 'AubadeOfMorningstarAndMoon']
      for (const key of goOnly) {
        expect(GO_TO_GCSIM_SET[key], `${key} should not be in mapping`).toBeUndefined()
      }
    })

    it('has exactly the expected number of entries', () => {
      expect(Object.keys(GO_TO_GCSIM_SET).length).toBe(57)
    })
  })

  describe('GCSIM_SET_KEYS derived set', () => {
    it('has the same size as GO_TO_GCSIM_SET', () => {
      expect(GCSIM_SET_KEYS.size).toBe(Object.keys(GO_TO_GCSIM_SET).length)
    })

    it('contains canonical gcsim set names', () => {
      expect(GCSIM_SET_KEYS.has('emblemofseveredfate')).toBe(true)
      expect(GCSIM_SET_KEYS.has('viridescentvenerer')).toBe(true)
      expect(GCSIM_SET_KEYS.has('crimsonwitchofflames')).toBe(true)
      expect(GCSIM_SET_KEYS.has('noblesseoblige')).toBe(true)
      expect(GCSIM_SET_KEYS.has('goldentroupe')).toBe(true)
      expect(GCSIM_SET_KEYS.has('marechausseehunter')).toBe(true)
    })

    it('does not contain GO-style PascalCase keys', () => {
      expect(GCSIM_SET_KEYS.has('EmblemOfSeveredFate')).toBe(false)
      expect(GCSIM_SET_KEYS.has('ViridescentVenerer')).toBe(false)
      expect(GCSIM_SET_KEYS.has('GoldenTroupe')).toBe(false)
    })
  })
})
