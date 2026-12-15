import { TAJWEED_QURAN_ONLY_POLICY } from '../data/tajweedContentPolicy';

export const LATHAWIYA_TARGETS = ['ث', 'ذ', 'ظ'] as const;

export const DIACRITIC_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u0640]/;

export const LATHAWIYA_SESSION_TARGETS_PER_LETTER = 5;
export const LATHAWIYA_SESSION_DISTRACTORS = 5;
export const LATHAWIYA_SESSION_SIZE =
  LATHAWIYA_SESSION_TARGETS_PER_LETTER * LATHAWIYA_TARGETS.length +
  LATHAWIYA_SESSION_DISTRACTORS; // 20 مثالاً قرآنياً في كل جلسة

export interface WordBankItem {
  w: string;
  has: boolean;
  /** مرجع الكلمة من القرآن الكريم (الالتزام بقاعدة TAJWEED_QURAN_ONLY_POLICY) */
  surah: string;
}

export interface LetterUnit {
  type: 'letter' | 'space';
  base: string;
  extra: string;
  isTarget: boolean;
}

/**
 * بنك كلمات درس الحروف اللثوية:
 * جميع الكلمات التالية مأخوذة حصرياً من القرآن الكريم وفق TAJWEED_QURAN_ONLY_POLICY.
 */
export const LATHAWIYA_WORD_BANK: WordBankItem[] = [
  // كلمات قرآنية بحرف الثاء (ث) — ١٦ كلمة
  { w: 'مَثَلُ', has: true, surah: 'البقرة: ٢٦١' },
  { w: 'كَثِيرًا', has: true, surah: 'البقرة: ٢٦' },
  { w: 'بَثَّ', has: true, surah: 'البقرة: ١٦٤' },
  { w: 'ثَلَاثَةٍ', has: true, surah: 'المجادلة: ٧' },
  { w: 'حَدِيثُ', has: true, surah: 'الغاشية: ١' },
  { w: 'ثَابِتٌ', has: true, surah: 'إبراهيم: ٢٤' },
  { w: 'أَثْقَالَهَا', has: true, surah: 'الزلزلة: ٢' },
  { w: 'الْغَيْثَ', has: true, surah: 'الشورى: ٢٨' },
  { w: 'الْكَوْثَرَ', has: true, surah: 'الكوثر: ١' },
  { w: 'التَّكَاثُرُ', has: true, surah: 'التكاثر: ١' },
  { w: 'الْمَبْثُوثِ', has: true, surah: 'القارعة: ٤' },
  { w: 'ثَمَرَاتٍ', has: true, surah: 'فصلت: ٤٧' },
  { w: 'ثَقُلَتْ', has: true, surah: 'القارعة: ٦' },
  { w: 'مَثْوَاهُ', has: true, surah: 'يوسف: ٢١' },
  { w: 'يَبْعَثُ', has: true, surah: 'الحج: ٧' },
  { w: 'ثِيَابًا', has: true, surah: 'الكهف: ٣١' },

  // كلمات قرآنية بحرف الذال (ذ) — ١٦ كلمة
  { w: 'ذَهَبَ', has: true, surah: 'هود: ٧٤' },
  { w: 'عَذَابٌ', has: true, surah: 'البقرة: ٧' },
  { w: 'أَخَذَ', has: true, surah: 'آل عمران: ٨١' },
  { w: 'ذِكْرٌ', has: true, surah: 'الأنبياء: ٥٠' },
  { w: 'ذَرْعًا', has: true, surah: 'هود: ٧٧' },
  { w: 'وَتُذِلُّ', has: true, surah: 'آل عمران: ٢٦' },
  { w: 'لَذَّةٍ', has: true, surah: 'محمد: ١٥' },
  { w: 'ذَرَّةٍ', has: true, surah: 'الزلزلة: ٧' },
  { w: 'ذُرِّيَّةً', has: true, surah: 'آل عمران: ٣٨' },
  { w: 'يَذْكُرُونَ', has: true, surah: 'آل عمران: ١٩١' },
  { w: 'يُكَذِّبُونَ', has: true, surah: 'المطففين: ١١' },
  { w: 'ذِي', has: true, surah: 'التكوير: ٢٠' },
  { w: 'الَّذِي', has: true, surah: 'الناس: ٥' },
  { w: 'يُعَذِّبُ', has: true, surah: 'المائدة: ٤٠' },
  { w: 'تَذْكِرَةً', has: true, surah: 'طه: ٣' },
  { w: 'إِذَا', has: true, surah: 'الفلق: ٣' },

  // كلمات قرآنية بحرف الظاء (ظ) — ١٦ كلمة
  { w: 'عَظِيمٌ', has: true, surah: 'البقرة: ٧' },
  { w: 'ظَلَّ', has: true, surah: 'النحل: ٥٨' },
  { w: 'نَاظِرَةٌ', has: true, surah: 'القيامة: ٢٣' },
  { w: 'حَفِيظٌ', has: true, surah: 'سبأ: ٢١' },
  { w: 'ظِلٍّ', has: true, surah: 'المرسلات: ٣٠' },
  { w: 'ظُلُمَاتٍ', has: true, surah: 'البقرة: ١٧' },
  { w: 'نَظَرَ', has: true, surah: 'المدثر: ٢١' },
  { w: 'يَنظُرُونَ', has: true, surah: 'الغاشية: ١٧' },
  { w: 'ظَالِمِينَ', has: true, surah: 'القلم: ٢٩' },
  { w: 'كَظِيمٌ', has: true, surah: 'النحل: ٥٨' },
  { w: 'ظَهْرَكَ', has: true, surah: 'الشرح: ٣' },
  { w: 'حَافِظِينَ', has: true, surah: 'الأنبياء: ٨٢' },
  { w: 'مَوْعِظَةٌ', has: true, surah: 'يونس: ٥٧' },
  { w: 'مَحْفُوظٍ', has: true, surah: 'البروج: ٢٢' },
  { w: 'ظَاهِرَةً', has: true, surah: 'لقمان: ٢٠' },
  { w: 'يُحَافِظُونَ', has: true, surah: 'المعارج: ٣٤' },

  // كلمات قرآنية خالية من الحروف اللثوية — ١٦ كلمة
  { w: 'أَمَرَ', has: false, surah: 'البقرة: ٢٧' },
  { w: 'سَأَلَ', has: false, surah: 'المعارج: ١' },
  { w: 'بَطْشَ', has: false, surah: 'البروج: ١٢' },
  { w: 'خَلَقَ', has: false, surah: 'العلق: ٢' },
  { w: 'كَتَبَ', has: false, surah: 'الأنعام: ١٢' },
  { w: 'سَلَامٌ', has: false, surah: 'القدر: ٥' },
  { w: 'كِتَابٌ', has: false, surah: 'الأنعام: ٩٢' },
  { w: 'الْقَمَرُ', has: false, surah: 'القمر: ١' },
  { w: 'عِلْمًا', has: false, surah: 'طه: ١١٤' },
  { w: 'حَكِيمٌ', has: false, surah: 'الحجر: ٢٥' },
  { w: 'بَسًّا', has: false, surah: 'الواقعة: ٥' },
  { w: 'زَرْعًا', has: false, surah: 'السجدة: ٢٧' },
  { w: 'ضَلَّ', has: false, surah: 'البقرة: ١٠٨' },
  { w: 'نَاضِرَةٌ', has: false, surah: 'القيامة: ٢٢' },
  { w: 'مَسَّهُ', has: false, surah: 'المعارج: ٢٠' },
  { w: 'صِرَاطٍ', has: false, surah: 'الشورى: ٥٢' },
];

export { TAJWEED_QURAN_ONLY_POLICY };

export function tokenizeLathawiya(text: string): LetterUnit[] {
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
      isTarget: (LATHAWIYA_TARGETS as readonly string[]).includes(ch),
    });
  }
  return units;
}

export function shuffleItems<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Builds an 8-card word round containing exactly 3 target words (one each for ث, ذ, ظ)
 * and 5 non-target distractor words, shuffled for the 4x2 word challenge grid.
 */
export function buildWordsRound(
  bank: readonly WordBankItem[] = LATHAWIYA_WORD_BANK,
  distractorCount = 5,
  rng: () => number = Math.random
): WordBankItem[] {
  const chosenTargets: WordBankItem[] = [];

  for (const targetLetter of LATHAWIYA_TARGETS) {
    const matching = bank.filter(
      (item) => item.has && item.w.includes(targetLetter) && !chosenTargets.includes(item)
    );
    if (matching.length > 0) {
      const picked = shuffleItems(matching, rng)[0];
      chosenTargets.push(picked);
    }
  }

  const distractors = shuffleItems(
    bank.filter((item) => !item.has),
    rng
  ).slice(0, distractorCount);

  return shuffleItems([...chosenTargets, ...distractors], rng);
}

export function getTargetTokenIndices(units: readonly LetterUnit[]): number[] {
  const indices: number[] = [];
  units.forEach((unit, idx) => {
    if (unit.type === 'letter' && unit.isTarget) {
      indices.push(idx);
    }
  });
  return indices;
}

/**
 * Builds a 20-example sequential session by default: 15 target words (5 each for ث, ذ, ظ)
 * plus 5 distractor words without Lathawiya letters, shuffled in random order.
 */
export function buildSequentialWordsSession(
  bank: readonly WordBankItem[] = LATHAWIYA_WORD_BANK,
  targetsPerLetter = LATHAWIYA_SESSION_TARGETS_PER_LETTER,
  distractorCount = LATHAWIYA_SESSION_DISTRACTORS,
  rng: () => number = Math.random
): WordBankItem[] {
  const chosenTargets: WordBankItem[] = [];

  for (const targetLetter of LATHAWIYA_TARGETS) {
    const matching = shuffleItems(
      bank.filter(
        (item) => item.has && item.w.includes(targetLetter) && !chosenTargets.includes(item)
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

export interface LathawiyaAudioPairDefinition {
  pairId: string;
  targetLetter: 'ث' | 'ذ' | 'ظ';
  contrastLetter: 'س' | 'ز' | 'ض';
  targetWord: string;
  targetSurah: string;
  contrastWord: string;
  contrastSurah: string;
}

export interface LathawiyaAudioQuizItem {
  id: string;
  pairId: string;
  targetLetter: 'ث' | 'ذ' | 'ظ';
  contrastLetter: 'س' | 'ز' | 'ض';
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
 * أزواج قرآنية متقابلة في المخرج والصوت لاختبار التمييز السمعي في درس الحروف اللثوية.
 * جميع الكلمات مسجّلة ومطابقة لخريطة الصوت المنفرد في LATHAWIYA_HUSARY_AUDIO_MAP.
 */
export const LATHAWIYA_AUDIO_PAIRS: readonly LathawiyaAudioPairDefinition[] = [
  {
    pairId: 'tha-baththa',
    targetLetter: 'ث',
    contrastLetter: 'س',
    targetWord: 'بَثَّ',
    targetSurah: 'الشورى: ٢٩',
    contrastWord: 'بَسًّا',
    contrastSurah: 'الواقعة: ٥',
  },
  {
    pairId: 'tha-mathalu',
    targetLetter: 'ث',
    contrastLetter: 'س',
    targetWord: 'مَثَلُ',
    targetSurah: 'البقرة: ٢٦١',
    contrastWord: 'مَسَّهُ',
    contrastSurah: 'المعارج: ٢٠',
  },
  {
    pairId: 'thal-dharan',
    targetLetter: 'ذ',
    contrastLetter: 'ز',
    targetWord: 'ذَرْعًا',
    targetSurah: 'هود: ٧٧',
    contrastWord: 'زَرْعًا',
    contrastSurah: 'السجدة: ٢٧',
  },
  {
    pairId: 'thal-tadharu',
    targetLetter: 'ذ',
    contrastLetter: 'ز',
    targetWord: 'تَذَرُ',
    targetSurah: 'المدثر: ٢٨',
    contrastWord: 'تَزِرُ',
    contrastSurah: 'الأنعام: ١٦٤',
  },
  {
    pairId: 'zha-zhalla',
    targetLetter: 'ظ',
    contrastLetter: 'ض',
    targetWord: 'ظَلَّ',
    targetSurah: 'النحل: ٥٨',
    contrastWord: 'ضَلَّ',
    contrastSurah: 'البقرة: ١٠٨',
  },
  {
    pairId: 'zha-nazirah',
    targetLetter: 'ظ',
    contrastLetter: 'ض',
    targetWord: 'نَاظِرَةٌ',
    targetSurah: 'القيامة: ٢٣',
    contrastWord: 'نَاضِرَةٌ',
    contrastSurah: 'القيامة: ٢٢',
  },
];

/**
 * Builds a 12-question auditory discrimination session covering all 6 minimal pairs
 * in both directions (6 target Lathawiya words + 6 contrast non-Lathawiya words),
 * shuffling options and avoiding back-to-back questions from the same minimal pair.
 */
export function buildAudioQuizSession(
  pairs: readonly LathawiyaAudioPairDefinition[] = LATHAWIYA_AUDIO_PAIRS,
  rng: () => number = Math.random
): LathawiyaAudioQuizItem[] {
  const rawItems: LathawiyaAudioQuizItem[] = [];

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
  // Separate adjacent items sharing the same pairId when possible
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

