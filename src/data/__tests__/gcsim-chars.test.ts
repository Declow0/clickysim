import { describe, expect, it } from 'vitest'
import { GCSIM_CHAR_KEYS, GO_TO_GCSIM_CHAR } from '../gcsim-chars'

describe('gcsim-chars generated data', () => {
  describe('GO_TO_GCSIM_CHAR completeness', () => {
    it('contains all expected simple character mappings', () => {
      // Characters where lowercasing the GO key gives the gcsim canonical key
      const simpleMappings: Record<string, string> = {
        Albedo: 'albedo',
        Alhaitham: 'alhaitham',
        Aloy: 'aloy',
        Amber: 'amber',
        Arlecchino: 'arlecchino',
        Baizhu: 'baizhu',
        Barbara: 'barbara',
        Beidou: 'beidou',
        Bennett: 'bennett',
        Candace: 'candace',
        Charlotte: 'charlotte',
        Chasca: 'chasca',
        Chevreuse: 'chevreuse',
        Chiori: 'chiori',
        Chongyun: 'chongyun',
        Citlali: 'citlali',
        Clorinde: 'clorinde',
        Collei: 'collei',
        Cyno: 'cyno',
        Dahlia: 'dahlia',
        Dehya: 'dehya',
        Diluc: 'diluc',
        Diona: 'diona',
        Dori: 'dori',
        Emilie: 'emilie',
        Escoffier: 'escoffier',
        Eula: 'eula',
        Faruzan: 'faruzan',
        Fischl: 'fischl',
        Flins: 'flins',
        Freminet: 'freminet',
        Furina: 'furina',
        Gaming: 'gaming',
        Ganyu: 'ganyu',
        Gorou: 'gorou',
        Ineffa: 'ineffa',
        Jean: 'jean',
        Kaeya: 'kaeya',
        Kaveh: 'kaveh',
        Keqing: 'keqing',
        Kinich: 'kinich',
        Kirara: 'kirara',
        Klee: 'klee',
        LanYan: 'lanyan',
        Lauma: 'lauma',
        Layla: 'layla',
        Lisa: 'lisa',
        Lynette: 'lynette',
        Lyney: 'lyney',
        Mavuika: 'mavuika',
        Mika: 'mika',
        Mona: 'mona',
        Mualani: 'mualani',
        Nahida: 'nahida',
        Navia: 'navia',
        Neuvillette: 'neuvillette',
        Nilou: 'nilou',
        Ningguang: 'ningguang',
        Noelle: 'noelle',
        Ororon: 'ororon',
        Qiqi: 'qiqi',
        Razor: 'razor',
        Rosaria: 'rosaria',
        Sayu: 'sayu',
        Sethos: 'sethos',
        Shenhe: 'shenhe',
        Sigewinne: 'sigewinne',
        Skirk: 'skirk',
        Sucrose: 'sucrose',
        Tartaglia: 'tartaglia',
        Thoma: 'thoma',
        Tighnari: 'tighnari',
        Varesa: 'varesa',
        Venti: 'venti',
        Wanderer: 'wanderer',
        Wriothesley: 'wriothesley',
        Xiangling: 'xiangling',
        Xianyun: 'xianyun',
        Xiao: 'xiao',
        Xilonen: 'xilonen',
        Xingqiu: 'xingqiu',
        Xinyan: 'xinyan',
        Yanfei: 'yanfei',
        Yaoyao: 'yaoyao',
        Yelan: 'yelan',
        Yoimiya: 'yoimiya',
        Zhongli: 'zhongli',
      }
      for (const [goKey, expected] of Object.entries(simpleMappings)) {
        expect(GO_TO_GCSIM_CHAR[goKey], `mapping for ${goKey}`).toBe(expected)
      }
    })

    it('maps non-trivial character keys correctly', () => {
      // Characters where simple lowercasing would give the wrong key
      expect(GO_TO_GCSIM_CHAR.AratakiItto, 'AratakiItto').toBe('itto')
      expect(GO_TO_GCSIM_CHAR.HuTao, 'HuTao').toBe('hutao')
      expect(GO_TO_GCSIM_CHAR.KaedeharaKazuha, 'KaedeharaKazuha').toBe('kazuha')
      expect(GO_TO_GCSIM_CHAR.KamisatoAyaka, 'KamisatoAyaka').toBe('ayaka')
      expect(GO_TO_GCSIM_CHAR.KamisatoAyato, 'KamisatoAyato').toBe('ayato')
      expect(GO_TO_GCSIM_CHAR.KujouSara, 'KujouSara').toBe('sara')
      expect(GO_TO_GCSIM_CHAR.KukiShinobu, 'KukiShinobu').toBe('kuki')
      expect(GO_TO_GCSIM_CHAR.RaidenShogun, 'RaidenShogun').toBe('raiden')
      expect(GO_TO_GCSIM_CHAR.SangonomiyaKokomi, 'SangonomiyaKokomi').toBe('kokomi')
      expect(GO_TO_GCSIM_CHAR.ShikanoinHeizou, 'ShikanoinHeizou').toBe('heizou')
      expect(GO_TO_GCSIM_CHAR.YaeMiko, 'YaeMiko').toBe('yaemiko')
      expect(GO_TO_GCSIM_CHAR.YumemizukiMizuki, 'YumemizukiMizuki').toBe('mizuki')
      expect(GO_TO_GCSIM_CHAR.YunJin, 'YunJin').toBe('yunjin')
    })

    it('maps Traveler variants correctly', () => {
      expect(GO_TO_GCSIM_CHAR.TravelerAnemo, 'TravelerAnemo').toBe('lumineanemo')
      expect(GO_TO_GCSIM_CHAR.TravelerDendro, 'TravelerDendro').toBe('luminedendro')
      expect(GO_TO_GCSIM_CHAR.TravelerElectro, 'TravelerElectro').toBe('lumineelectro')
      expect(GO_TO_GCSIM_CHAR.TravelerGeo, 'TravelerGeo').toBe('luminegeo')
      expect(GO_TO_GCSIM_CHAR.TravelerHydro, 'TravelerHydro').toBe('luminehydro')
      expect(GO_TO_GCSIM_CHAR.TravelerPyro, 'TravelerPyro').toBe('luminepyro')
    })

    it('does NOT contain GO-only characters (not implemented in gcsim)', () => {
      // Characters present in GO but not yet supported in gcsim
      const goOnly = [
        'Aino',
        'Columbina',
        'Durin',
        'Iansan',
        'Ifa',
        'Illuga',
        'Jahoda',
        'Kachina',
        'Linnea',
        'Nefer',
        'Somnia',
        'Varka',
        'Zibai',
      ]
      for (const key of goOnly) {
        expect(GO_TO_GCSIM_CHAR[key], `${key} should not be in mapping`).toBeUndefined()
      }
    })

    it('has exactly the expected number of entries', () => {
      expect(Object.keys(GO_TO_GCSIM_CHAR).length).toBe(106)
    })
  })

  describe('GCSIM_CHAR_KEYS derived set', () => {
    it('has the same size as GO_TO_GCSIM_CHAR', () => {
      expect(GCSIM_CHAR_KEYS.size).toBe(Object.keys(GO_TO_GCSIM_CHAR).length)
    })

    it('contains canonical gcsim names for non-trivial mappings', () => {
      expect(GCSIM_CHAR_KEYS.has('raiden')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('ayaka')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('kuki')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('kazuha')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('kokomi')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('itto')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('sara')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('hutao')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('heizou')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('yaemiko')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('mizuki')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('yunjin')).toBe(true)
    })

    it('contains canonical gcsim names for Traveler variants', () => {
      expect(GCSIM_CHAR_KEYS.has('lumineanemo')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('luminedendro')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('lumineelectro')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('luminegeo')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('luminehydro')).toBe(true)
      expect(GCSIM_CHAR_KEYS.has('luminepyro')).toBe(true)
    })

    it('does not contain GO-style PascalCase keys as canonical names', () => {
      expect(GCSIM_CHAR_KEYS.has('RaidenShogun')).toBe(false)
      expect(GCSIM_CHAR_KEYS.has('KukiShinobu')).toBe(false)
      expect(GCSIM_CHAR_KEYS.has('KaedeharaKazuha')).toBe(false)
      expect(GCSIM_CHAR_KEYS.has('SangonomiyaKokomi')).toBe(false)
      expect(GCSIM_CHAR_KEYS.has('TravelerAnemo')).toBe(false)
    })

    it('does not contain non-existent keys', () => {
      expect(GCSIM_CHAR_KEYS.has('raidenshogun')).toBe(false)
      expect(GCSIM_CHAR_KEYS.has('kukishinobu')).toBe(false)
    })
  })
})
