import { TAJWEED_QURAN_ONLY_POLICY } from '../data/tajweedContentPolicy';
import { DIACRITIC_RE, shuffleItems, type LetterUnit, type WordBankItem } from './lathawiyaChallenge';

export const NOON_MEEM_TARGETS = ['نّ', 'مّ'] as const;

export const NOON_MEEM_LETTER_POOL: readonly string[] = [
  'نّ', 'مّ', 'نْ', 'مْ', 'نَ', 'مُ', 'لّ', 'رّ', 'بّ', 'كّ', 'سّ', 'تّ', 'دّ', 'هـ',
];

export const NOON_MEEM_SESSION_TARGETS_PER_LETTER = 7;
export const NOON_MEEM_SESSION_DISTRACTORS = 6;
export const NOON_MEEM_SESSION_SIZE =
  NOON_MEEM_SESSION_TARGETS_PER_LETTER * NOON_MEEM_TARGETS.length +
  NOON_MEEM_SESSION_DISTRACTORS; // 20 مثالاً قرآنياً في كل جلسة

export { TAJWEED_QURAN_ONLY_POLICY };

/**
 * بنك كلمات درس النون والميم المشددتين:
 * جميع الكلمات التالية مأخوذة حصرياً من القرآن الكريم وفق TAJWEED_QURAN_ONLY_POLICY.
 */
export const NOON_MEEM_WORD_BANK: WordBankItem[] = [
  // كلمات قرآنية بنون مشددة (نّ) — ١٦ كلمة
  { w: 'إِنَّ', has: true, surah: 'الكوثر: ٣' },
  { w: 'النَّاسِ', has: true, surah: 'الناس: ١' },
  { w: 'الْخَنَّاسِ', has: true, surah: 'الناس: ٤' },
  { w: 'الْجِنَّةِ', has: true, surah: 'الناس: ٦' },
  { w: 'النَّعِيمِ', has: true, surah: 'التكاثر: ٨' },
  { w: 'جَهَنَّمَ', has: true, surah: 'النبإ: ٢١' },
  { w: 'لَتُسْأَلُنَّ', has: true, surah: 'التكاثر: ٨' },
  { w: 'أَنَّا', has: true, surah: 'عبس: ٢٥' },
  { w: 'مَنَّ', has: true, surah: 'آل عمران: ١٦٤' },
  { w: 'النَّارَ', has: true, surah: 'آل عمران: ١٣١' },
  { w: 'جَنَّةٍ', has: true, surah: 'الحاقة: ٢٢' },
  { w: 'إِنَّهُمْ', has: true, surah: 'البقرة: ١٢' },
  { w: 'إِنِّي', has: true, surah: 'البقرة: ٣٠' },
  { w: 'وَلَكِنَّ', has: true, surah: 'البقرة: ١٠٢' },
  { w: 'إِنَّا', has: true, surah: 'الكوثر: ١' },
  { w: 'فَإِنَّ', has: true, surah: 'البقرة: ٢٥٨' },

  // كلمات قرآنية بميم مشددة (مّ) — ١٦ كلمة
  { w: 'ثُمَّ', has: true, surah: 'التكاثر: ٤' },
  { w: 'عَمَّ', has: true, surah: 'النبإ: ١' },
  { w: 'مُحَمَّدٌ', has: true, surah: 'آل عمران: ١٤٤' },
  { w: 'أُمَّةٍ', has: true, surah: 'آل عمران: ١١٠' },
  { w: 'مِمَّا', has: true, surah: 'البقرة: ٣٦' },
  { w: 'إِمَّا', has: true, surah: 'الأعراف: ٣٥' },
  { w: 'حَمَّالَةَ', has: true, surah: 'المسد: ٤' },
  { w: 'فَأَمَّا', has: true, surah: 'القارعة: ٦' },
  { w: 'لَمَّا', has: true, surah: 'الأنعام: ٥' },
  { w: 'جَمًّا', has: true, surah: 'الفجر: ٢٠' },
  { w: 'عَمَّا', has: true, surah: 'البقرة: ١٣٤' },
  { w: 'أَمَّا', has: true, surah: 'الأنعام: ١٤٣' },
  { w: 'أُمَّةٌ', has: true, surah: 'البقرة: ١٣٤' },
  { w: 'وَأَمَّا', has: true, surah: 'القارعة: ٨' },
  { w: 'وَلَمَّا', has: true, surah: 'البقرة: ٨٩' },
  { w: 'هَمَّ', has: true, surah: 'المائدة: ١١' },

  // كلمات قرآنية خالية من النون والميم المشددتين — ١٨ كلمة
  { w: 'أَنْعَمْتَ', has: false, surah: 'الفاتحة: ٧' },
  { w: 'نَعْبُدُ', has: false, surah: 'الفاتحة: ٥' },
  { w: 'نَصْرُ', has: false, surah: 'النصر: ١' },
  { w: 'نُورًا', has: false, surah: 'النساء: ١٧٤' },
  { w: 'سَمِيعٌ', has: false, surah: 'البقرة: ١٨١' },
  { w: 'الْقَمَرُ', has: false, surah: 'القمر: ١' },
  { w: 'عَمَلًا', has: false, surah: 'التوبة: ١٠٢' },
  { w: 'يَعْمَلُونَ', has: false, surah: 'البقرة: ٩٦' },
  { w: 'شَجَرَةِ', has: false, surah: 'طه: ١٢٠' },
  { w: 'الْكَوْثَرَ', has: false, surah: 'الكوثر: ١' },
  { w: 'وَالْقَلَمِ', has: false, surah: 'القلم: ١' },
  { w: 'سَلَامٌ', has: false, surah: 'القدر: ٥' },
  { w: 'لَمْ', has: false, surah: 'الإخلاص: ٣' },
  { w: 'أَنَا', has: false, surah: 'الكهف: ٣٤' },
  { w: 'جَمَعَ', has: false, surah: 'الهمزة: ٢' },
  { w: 'عَمَلَ', has: false, surah: 'آل عمران: ١٩٥' },
  { w: 'مَنْ', has: false, surah: 'غافر: ٤٠' },
  { w: 'نَارًا', has: false, surah: 'الليل: ١٤' },
];

export function tokenizeNoonMeem(text: string): LetterUnit[] {
  const units: LetterUnit[] = [];
  for (const ch of text) {
    if (ch === ' ') {
      units.push({ type: 'space', base: ' ', extra: '', isTarget: false });
      continue;
    }
    if (DIACRITIC_RE.test(ch) && units.length && units[units.length - 1].type === 'letter') {
      units[units.length - 1].extra += ch;
      continue;
    }
    units.push({
      type: 'letter',
      base: ch,
      extra: '',
      isTarget: false,
    });
  }

  for (const unit of units) {
    if (unit.type === 'letter') {
      const isNoonOrMeem = unit.base === 'ن' || unit.base === 'م';
      const hasShaddah = unit.extra.includes('\u0651') || unit.base.includes('ّ');
      unit.isTarget = isNoonOrMeem && hasShaddah;
    }
  }

  return units;
}

export function getNoonMeemTargetTokenIndices(units: readonly LetterUnit[]): number[] {
  const indices: number[] = [];
  units.forEach((unit, idx) => {
    if (unit.type === 'letter' && unit.isTarget) {
      indices.push(idx);
    }
  });
  return indices;
}

function hasShaddahForBase(word: string, baseChar: 'ن' | 'م'): boolean {
  return tokenizeNoonMeem(word).some(
    (u) => u.type === 'letter' && u.isTarget && u.base === baseChar
  );
}

/**
 * Builds a 20-example sequential session by default: 14 target words (7 each for نّ and مّ)
 * plus 6 distractor words without Noon/Meem Mushaddadah, shuffled in random order.
 */
export function buildNoonMeemWordsSession(
  bank: readonly WordBankItem[] = NOON_MEEM_WORD_BANK,
  targetsPerLetter = NOON_MEEM_SESSION_TARGETS_PER_LETTER,
  distractorCount = NOON_MEEM_SESSION_DISTRACTORS,
  rng: () => number = Math.random
): WordBankItem[] {
  const chosenTargets: WordBankItem[] = [];

  for (const baseChar of ['ن', 'م'] as const) {
    const matching = shuffleItems(
      bank.filter(
        (item) => item.has && hasShaddahForBase(item.w, baseChar) && !chosenTargets.includes(item)
      ),
      rng
    );
    chosenTargets.push(...matching.slice(0, targetsPerLetter));
  }

  const distractors = shuffleItems(
    bank.filter((item) => !item.has),
    rng
  ).slice(0, distractorCount);

  return shuffleItems([...chosenTargets, ...distractors], rng);
}

export interface NoonMeemAudioPairDefinition {
  pairId: string;
  targetLetter: 'نّ' | 'مّ';
  contrastLetter: 'ن' | 'م';
  targetWord: string;
  targetSurah: string;
  contrastWord: string;
  contrastSurah: string;
}

export interface NoonMeemAudioQuizItem {
  id: string;
  pairId: string;
  targetLetter: 'نّ' | 'مّ';
  contrastLetter: 'ن' | 'م';
  spokenWord: string;
  spokenSurah: string;
  contrastWord: string;
  contrastSurah: string;
  spokenHasTarget: boolean;
  options: [
    { word: string; surah: string; hasTarget: boolean },
    { word: string; surah: string; hasTarget: boolean },
  ];
}

/**
 * أزواج قرآنية متقابلة في الغنة والشدة لاختبار التمييز السمعي في درس النون والميم المشددتين.
 * جميع الكلمات مسجّلة ومطابقة لخريطة الصوت المنفرد في NOON_MEEM_HUSARY_AUDIO_MAP.
 */
export const NOON_MEEM_AUDIO_PAIRS: readonly NoonMeemAudioPairDefinition[] = [
  {
    pairId: 'noon-anna',
    targetLetter: 'نّ',
    contrastLetter: 'ن',
    targetWord: 'أَنَّا',
    targetSurah: 'عبس: ٢٥',
    contrastWord: 'أَنَا',
    contrastSurah: 'الكهف: ٣٤',
  },
  {
    pairId: 'noon-manna',
    targetLetter: 'نّ',
    contrastLetter: 'ن',
    targetWord: 'مَنَّ',
    targetSurah: 'آل عمران: ١٦٤',
    contrastWord: 'مَنْ',
    contrastSurah: 'غافر: ٤٠',
  },
  {
    pairId: 'noon-annara',
    targetLetter: 'نّ',
    contrastLetter: 'ن',
    targetWord: 'النَّارَ',
    targetSurah: 'آل عمران: ١٣١',
    contrastWord: 'نَارًا',
    contrastSurah: 'الليل: ١٤',
  },
  {
    pairId: 'meem-amma',
    targetLetter: 'مّ',
    contrastLetter: 'م',
    targetWord: 'عَمَّ',
    targetSurah: 'النبإ: ١',
    contrastWord: 'عَمَلَ',
    contrastSurah: 'آل عمران: ١٩٥',
  },
  {
    pairId: 'meem-jamma',
    targetLetter: 'مّ',
    contrastLetter: 'م',
    targetWord: 'جَمًّا',
    targetSurah: 'الفجر: ٢٠',
    contrastWord: 'جَمَعَ',
    contrastSurah: 'الهمزة: ٢',
  },
  {
    pairId: 'meem-lamma',
    targetLetter: 'مّ',
    contrastLetter: 'م',
    targetWord: 'لَمَّا',
    targetSurah: 'الأنعام: ٥',
    contrastWord: 'لَمْ',
    contrastSurah: 'الإخلاص: ٣',
  },
];

/**
 * Builds a 12-question auditory discrimination session covering all 6 minimal pairs
 * in both directions (6 Noon/Meem Mushaddadah words + 6 non-shaddah contrast words),
 * shuffling options and avoiding back-to-back questions from the same minimal pair.
 */
export function buildNoonMeemAudioQuizSession(
  pairs: readonly NoonMeemAudioPairDefinition[] = NOON_MEEM_AUDIO_PAIRS,
  rng: () => number = Math.random
): NoonMeemAudioQuizItem[] {
  const rawItems: NoonMeemAudioQuizItem[] = [];

  for (const pair of pairs) {
    const targetOpt = { word: pair.targetWord, surah: pair.targetSurah, hasTarget: true };
    const contrastOpt = { word: pair.contrastWord, surah: pair.contrastSurah, hasTarget: false };

    const flipA = rng() >= 0.5;
    rawItems.push({
      id: `${pair.pairId}:target`,
      pairId: pair.pairId,
      targetLetter: pair.targetLetter,
      contrastLetter: pair.contrastLetter,
      spokenWord: pair.targetWord,
      spokenSurah: pair.targetSurah,
      contrastWord: pair.contrastWord,
      contrastSurah: pair.contrastSurah,
      spokenHasTarget: true,
      options: flipA ? [contrastOpt, targetOpt] : [targetOpt, contrastOpt],
    });

    const flipB = rng() >= 0.5;
    rawItems.push({
      id: `${pair.pairId}:contrast`,
      pairId: pair.pairId,
      targetLetter: pair.targetLetter,
      contrastLetter: pair.contrastLetter,
      spokenWord: pair.contrastWord,
      spokenSurah: pair.contrastSurah,
      contrastWord: pair.targetWord,
      contrastSurah: pair.targetSurah,
      spokenHasTarget: false,
      options: flipB ? [contrastOpt, targetOpt] : [targetOpt, contrastOpt],
    });
  }

  const shuffled = shuffleItems(rawItems, rng);
  for (let i = 1; i < shuffled.length; i++) {
    if (shuffled[i].pairId === shuffled[i - 1].pairId) {
      const swapIdx = shuffled.findIndex(
        (candidate, idx) =>
          idx > i &&
          candidate.pairId !== shuffled[i - 1].pairId &&
          (idx + 1 >= shuffled.length || candidate.pairId !== shuffled[idx + 1].pairId)
      );
      if (swapIdx !== -1) {
        [shuffled[i], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[i]];
      }
    }
  }

  return shuffled;
}
