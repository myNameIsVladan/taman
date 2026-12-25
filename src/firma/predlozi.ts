// „Želim kuhinju koja je…“: koju od šest kuhinja predlažemo i zašto (FR-007).
import type { OznakaKuhinje } from './kuhinje/oznake.ts'

export const TONOVI = ['svijetla', 'topla', 'tamna'] as const
export const ZA_KOGA = ['stan', 'porodica'] as const
export type Ton = (typeof TONOVI)[number]
export type ZaKoga = (typeof ZA_KOGA)[number]

type Predlog = { kuhinja: OznakaKuhinje; zasto: { me: string; en: string } }
export const predlozi: Record<Ton, Record<ZaKoga, Predlog>> = {
  svijetla: {
    stan: {
      kuhinja: 'bijela',
      zasto: {
        me: 'Bijeli fronti i ploča u dekoru hrasta čine mali prostor širim.',
        en: 'White fronts and an oak-effect worktop make a small room look wider.',
      },
    },
    porodica: {
      kuhinja: 'hrast',
      zasto: {
        me: 'Hrast i travertin ostaju svijetli i kad je kuhinja velika.',
        en: 'Oak and travertine stay light even in a large kitchen.',
      },
    },
  },
  topla: {
    stan: {
      kuhinja: 'maslinasta',
      zasto: {
        me: 'Prigušena zelena je topla i ne traži mnogo svjetla.',
        en: 'Muted green is warm and does not need much light.',
      },
    },
    porodica: {
      kuhinja: 'orah',
      zasto: {
        me: 'Ostrvo je i radna ploča i sto za doručak.',
        en: 'The island is both a worktop and a breakfast table.',
      },
    },
  },
  tamna: {
    stan: {
      kuhinja: 'tamna',
      zasto: {
        me: 'Orah gore i svjetlo ispod njega drže tamnu kuhinju toplom.',
        en: 'Walnut above and the light beneath it keep a dark kitchen warm.',
      },
    },
    porodica: {
      kuhinja: 'tamna',
      zasto: {
        me: 'Tamni kamen lako podnosi svakodnevno kuvanje.',
        en: 'Dark stone takes everyday cooking in its stride.',
      },
    },
  },
}
