import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Headphones,
  Layers,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Volume2,
  X,
} from 'lucide-react';

import { InteractiveGhunnahMakhraj } from './InteractiveGhunnahMakhraj';
import { MushafProgram, prefetchMushafDataset } from './MushafProgram';
import { type MushafLetterUnit } from './MushafLineRow';
import { NOON_MEEM_HUSARY_AUDIO_MAP } from '../data/noonMeemHusaryAudioMap';
import { toArabicDigits, tokenizeMushafText } from '../utils/mushafData';
import { playTabSwitch } from '../utils/feedbackEffects';
import {
  playHusaryWordAudio,
  stopHusaryWordAudio,
  subscribeHusaryAudioState,
  type HusaryAudioPlaybackState,
} from '../utils/husaryWordAudio';
import { shuffleItems, type WordBankItem } from '../utils/lathawiyaChallenge';
import {
  NOON_MEEM_LETTER_POOL,
  NOON_MEEM_TARGETS,
  NOON_MEEM_WORD_BANK,
  buildNoonMeemAudioQuizSession,
  buildNoonMeemWordsSession,
  getNoonMeemTargetTokenIndices,
  tokenizeNoonMeem,
  type NoonMeemAudioQuizItem,
} from '../utils/noonMeemChallenge';
import {
  panelVariants,
  staggerItemVariants,
  type TajweedTabId,
} from './tajweed/tajweedConfig';

type NoonMeemHighlightKey =
  | 'lathawiya-emerald'
  | 'lathawiya-amber'
  | 'lathawiya-contrast';

const IS_BLINK_TEXT_SHAPER =
  typeof navigator !== 'undefined' &&
  !/iPhone|iPad|iPod/i.test(navigator.userAgent) &&
  /Chrome\/|Chromium\/|Edg\/|OPR\//.test(navigator.userAgent);

const noonMeemHighlightRanges: Record<NoonMeemHighlightKey, Set<Range>> = {
  'lathawiya-emerald': new Set(),
  'lathawiya-amber': new Set(),
  'lathawiya-contrast': new Set(),
};

function syncNoonMeemCssHighlights(): void {
  if (typeof CSS === 'undefined' || !('highlights' in CSS) || typeof Highlight === 'undefined') {
    return;
  }
  const hlRegistry = (CSS as unknown as { highlights: Map<string, Highlight> }).highlights;
  (Object.keys(noonMeemHighlightRanges) as NoonMeemHighlightKey[]).forEach((key) => {
    const ranges = noonMeemHighlightRanges[key];
    if (ranges.size > 0) {
      hlRegistry.set(key, new Highlight(...Array.from(ranges)));
    } else {
      hlRegistry.delete(key);
    }
  });
}

const NoonMeemPairWord: React.FC<{
  before?: string;
  target: string;
  after?: string;
  variant: 'target' | 'contrast';
  theme: 'emerald' | 'amber';
  title: string;
  audioState: HusaryAudioPlaybackState;
}> = ({ before = '', target, after = '', variant, theme, title, audioState }) => {
  const chipRef = useRef<HTMLSpanElement | null>(null);
  const fullText = `${before}${target}${after}`;
  const audioKey = `nm-pair:${fullText}`;
  const isThisActive = audioState.activeKey === audioKey && audioState.status !== 'idle';
  const isThisLoading = audioState.activeKey === audioKey && audioState.status === 'loading';
  const isThisPlaying = audioState.activeKey === audioKey && audioState.status === 'playing';
  const surahRef = NOON_MEEM_HUSARY_AUDIO_MAP[fullText]?.surah;
  const highlightKey: NoonMeemHighlightKey =
    variant === 'contrast' ? 'lathawiya-contrast' : `lathawiya-${theme}`;

  useLayoutEffect(() => {
    if (IS_BLINK_TEXT_SHAPER) return;
    const el = chipRef.current;
    const textNode = el?.firstChild;
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;

    const start = before.length;
    const end = Math.min(textNode.textContent?.length ?? 0, start + target.length);
    if (end <= start) return;

    const range = document.createRange();
    range.setStart(textNode, start);
    range.setEnd(textNode, end);
    noonMeemHighlightRanges[highlightKey].add(range);
    syncNoonMeemCssHighlights();

    return () => {
      noonMeemHighlightRanges[highlightKey].delete(range);
      syncNoonMeemCssHighlights();
    };
  }, [before, target, after, highlightKey]);

  return (
    <button
      type="button"
      className={`lathawiya-word-chip ${variant === 'target' ? 'is-target' : 'is-contrast'} ${
        isThisLoading ? 'is-audio-loading' : ''
      } ${isThisPlaying ? 'is-audio-playing' : ''}`}
      dir="rtl"
      title={surahRef ? `${title} · استمع إلى نطق الكلمة (${surahRef})` : `${title} · استمع إلى نطق الكلمة`}
      aria-pressed={isThisActive}
      onClick={() => playHusaryWordAudio(fullText, audioKey)}
    >
      <span ref={chipRef} className="lathawiya-word-text">
        {IS_BLINK_TEXT_SHAPER ? (
          <>
            {before}
            <span className={`highlight-target-char ${variant === 'target' ? 'correct' : 'contrast'}`}>
              {target}
            </span>
            {after}
          </>
        ) : (
          fullText
        )}
      </span>
      <span className="lathawiya-word-audio-icon" aria-hidden="true">
        {isThisLoading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Volume2 className="w-3.5 h-3.5" />
        )}
      </span>
    </button>
  );
};

interface NoonMeemSectionProps {
  isActive?: boolean;
  activeTab: TajweedTabId;
  tabDirection: 1 | -1;
  onTabChange?: (tab: TajweedTabId) => void;
  onWordsSubTabChange?: (sub: 'extract' | 'audio') => void;
  onApplySubTabChange?: (sub: 'surah' | 'free') => void;
  playChime: (success?: boolean) => void;
  triggerConfetti: () => void;
}

const isCardTarget = (ch: string): boolean =>
  (NOON_MEEM_TARGETS as readonly string[]).includes(ch);

export const NoonMeemSection: React.FC<NoonMeemSectionProps> = ({
  isActive = true,
  activeTab,
  tabDirection,
  onTabChange,
  onWordsSubTabChange,
  onApplySubTabChange,
  playChime,
  triggerConfetti,
}) => {
  // Tab 1 audio state
  const [husaryAudioState, setHusaryAudioState] = useState<HusaryAudioPlaybackState>({
    activeKey: null,
    status: 'idle',
  });

  useEffect(() => {
    const unsubHusary = subscribeHusaryAudioState(setHusaryAudioState);
    return () => {
      unsubHusary();
      stopHusaryWordAudio();
    };
  }, []);

  useEffect(() => {
    stopHusaryWordAudio();
  }, [activeTab]);

  // Tab 2: Level 1 Countdown State
  const [level1Cards, setLevel1Cards] = useState<string[]>(() => shuffleItems(NOON_MEEM_LETTER_POOL));
  const [level1CorrectSet, setLevel1CorrectSet] = useState<Set<number>>(new Set());
  const [level1Revealed, setLevel1Revealed] = useState(false);
  const [level1WrongIndex, setLevel1WrongIndex] = useState<number | null>(null);
  const [level1InitialDuration, setLevel1InitialDuration] = useState(30);
  const [level1TimeLeft, setLevel1TimeLeft] = useState(30);
  const [level1Active, setLevel1Active] = useState(true);
  const [level1TimerStatus, setLevel1TimerStatus] = useState<'idle' | 'running' | 'paused' | 'finished'>('idle');
  const [durationPopoverOpen, setDurationPopoverOpen] = useState(false);
  const timerClockWrapperRef = useRef<HTMLDivElement>(null);

  // Tab 3: Word Practice Sub-mode ('extract' | 'audio')
  const [wordsSubTab, setWordsSubTab] = useState<'extract' | 'audio'>('extract');

  // Tab 3 - Mode 1: Sequential Single-Word Extraction State (20 Quranic examples)
  const [wordsSession, setWordsSession] = useState<WordBankItem[]>(() =>
    buildNoonMeemWordsSession(NOON_MEEM_WORD_BANK)
  );
  const [wordIdx, setWordIdx] = useState(0);
  const [wordsCompletedSet, setWordsCompletedSet] = useState<Set<number>>(new Set());
  const [wordsHadMistakeSet, setWordsHadMistakeSet] = useState<Set<number>>(new Set());
  const [wordsFirstTrySet, setWordsFirstTrySet] = useState<Set<number>>(new Set());
  const [wordsSummaryOpen, setWordsSummaryOpen] = useState(false);
  const [wordFoundLetters, setWordFoundLetters] = useState<Set<number>>(new Set());
  const [wordWrongLetterIdx, setWordWrongLetterIdx] = useState<number | null>(null);
  const [wordNoneWrong, setWordNoneWrong] = useState(false);
  const [wordNoneCorrect, setWordNoneCorrect] = useState(false);
  const [wordRevealed, setWordRevealed] = useState(false);
  const wordWrongTimeoutRef = useRef<number | null>(null);

  // Tab 3 - Mode 2: Minimal-Pair Auditory Discrimination State (12 Quranic audio questions)
  const [audioQuizSession, setAudioQuizSession] = useState<NoonMeemAudioQuizItem[]>(() =>
    buildNoonMeemAudioQuizSession()
  );
  const [audioQuizIdx, setAudioQuizIdx] = useState(0);
  const [audioQuizAnswers, setAudioQuizAnswers] = useState<Record<number, string>>({});
  const [audioQuizSummaryOpen, setAudioQuizSummaryOpen] = useState(false);

  // Tab 4: Application Sub-tabs ('surah' | 'free')
  const [activeSubTab, setActiveSubTab] = useState<'surah' | 'free'>(() => {
    if (typeof window === 'undefined') return 'surah';
    try {
      const raw = window.localStorage.getItem('talakah_tajweed_noon_meem_v2');
      if (raw === 'free') return 'free';
    } catch {
      // Ignore storage issues
    }
    return 'surah';
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('talakah_tajweed_noon_meem_v2', activeSubTab);
    } catch {
      // Ignore storage issues
    }
  }, [activeSubTab]);

  useEffect(() => {
    onWordsSubTabChange?.(wordsSubTab);
  }, [wordsSubTab, onWordsSubTabChange]);

  useEffect(() => {
    onApplySubTabChange?.(activeSubTab);
  }, [activeSubTab, onApplySubTabChange]);

  useEffect(() => {
    if (activeTab === 'apply') {
      prefetchMushafDataset();
    }
  }, [activeTab]);

  // Tab 4: Free Text State
  const [freeText, setFreeText] = useState('');
  const [appliedFreeText, setAppliedFreeText] = useState('');
  const [freeCorrectSet, setFreeCorrectSet] = useState<Set<number>>(new Set());
  const [freeRevealed, setFreeRevealed] = useState(false);
  const [freeStatus, setFreeStatus] = useState<{ msg: string; kind: 'ok' | 'bad' | null }>({
    msg: '',
    kind: null,
  });
  const [freeWrongIdx, setFreeWrongIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!isActive) {
      stopHusaryWordAudio();
      setDurationPopoverOpen(false);
      setLevel1TimerStatus((prev) => (prev === 'running' ? 'paused' : prev));
    }
  }, [isActive]);

  useEffect(() => {
    if (!isActive || !durationPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (timerClockWrapperRef.current && !timerClockWrapperRef.current.contains(e.target as Node)) {
        setDurationPopoverOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDurationPopoverOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isActive, durationPopoverOpen]);

  useEffect(() => {
    if (activeTab !== 'letters') {
      setDurationPopoverOpen(false);
    }
  }, [activeTab]);

  const startLevel1Round = () => {
    setLevel1Cards(shuffleItems(NOON_MEEM_LETTER_POOL));
    setLevel1CorrectSet(new Set());
    setLevel1Revealed(false);
    setLevel1WrongIndex(null);
    setLevel1TimeLeft(level1InitialDuration);
    setLevel1Active(true);
    setLevel1TimerStatus('idle');
    setDurationPopoverOpen(false);
  };

  const handleStartOrPauseTimer = () => {
    setDurationPopoverOpen(false);
    if (level1TimerStatus === 'idle') {
      setLevel1TimerStatus('running');
    } else if (level1TimerStatus === 'running') {
      setLevel1TimerStatus('paused');
    } else if (level1TimerStatus === 'paused') {
      setLevel1TimerStatus('running');
    } else if (level1TimerStatus === 'finished') {
      startLevel1Round();
    }
  };

  const handleResetTimer = () => {
    setDurationPopoverOpen(false);
    setLevel1TimeLeft(level1InitialDuration);
    setLevel1CorrectSet(new Set());
    setLevel1Revealed(false);
    setLevel1WrongIndex(null);
    setLevel1Active(true);
    setLevel1TimerStatus('idle');
  };

  const handleSelectPresetDuration = (seconds: number) => {
    if (level1TimerStatus === 'finished' || level1Revealed) {
      setLevel1Cards(shuffleItems(NOON_MEEM_LETTER_POOL));
    }
    setLevel1InitialDuration(seconds);
    setLevel1TimeLeft(seconds);
    setLevel1Active(true);
    setLevel1TimerStatus('idle');
    setLevel1CorrectSet(new Set());
    setLevel1Revealed(false);
    setLevel1WrongIndex(null);
    setDurationPopoverOpen(false);
  };

  useEffect(() => {
    if (!isActive || activeTab !== 'letters' || !level1Active || level1TimerStatus !== 'running') return;
    const timer = window.setInterval(() => {
      setLevel1TimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isActive, activeTab, level1Active, level1TimerStatus]);

  useEffect(() => {
    if (activeTab === 'letters' && level1TimerStatus === 'running' && level1TimeLeft <= 0) {
      setLevel1Active(false);
      setLevel1TimerStatus('finished');
      playChime(false);
    }
  }, [activeTab, level1TimeLeft, level1TimerStatus, playChime]);

  const handleLevel1Click = (ch: string, index: number) => {
    if (!level1Active || level1CorrectSet.has(index)) return;

    if (level1TimerStatus === 'idle' || level1TimerStatus === 'paused') {
      setLevel1TimerStatus('running');
    }

    if (isCardTarget(ch)) {
      playChime(true);
      const nextSet = new Set(level1CorrectSet);
      nextSet.add(index);
      setLevel1CorrectSet(nextSet);

      if (nextSet.size === NOON_MEEM_TARGETS.length) {
        setLevel1Active(false);
        setLevel1TimerStatus('finished');
        triggerConfetti();
      }
    } else {
      playChime(false);
      setLevel1WrongIndex(index);
      window.setTimeout(() => setLevel1WrongIndex(null), 450);
    }
  };

  const applyWordStateForIndex = (
    targetIdx: number,
    session: readonly WordBankItem[],
    completedSet: ReadonlySet<number>
  ) => {
    if (wordWrongTimeoutRef.current !== null) {
      window.clearTimeout(wordWrongTimeoutRef.current);
      wordWrongTimeoutRef.current = null;
    }
    setWordWrongLetterIdx(null);
    setWordNoneWrong(false);
    setWordRevealed(false);

    if (completedSet.has(targetIdx)) {
      const targetItem = session[targetIdx];
      if (targetItem?.has) {
        const targetIndices = getNoonMeemTargetTokenIndices(tokenizeNoonMeem(targetItem.w));
        setWordFoundLetters(new Set(targetIndices));
        setWordNoneCorrect(false);
      } else {
        setWordFoundLetters(new Set());
        setWordNoneCorrect(true);
      }
      return;
    }

    setWordFoundLetters(new Set());
    setWordNoneCorrect(false);
  };

  const startWordsSession = () => {
    stopHusaryWordAudio();
    const nextSession = buildNoonMeemWordsSession(NOON_MEEM_WORD_BANK);
    const emptyCompleted = new Set<number>();
    setWordsSession(nextSession);
    setWordIdx(0);
    setWordsCompletedSet(emptyCompleted);
    setWordsHadMistakeSet(new Set());
    setWordsFirstTrySet(new Set());
    setWordsSummaryOpen(false);
    applyWordStateForIndex(0, nextSession, emptyCompleted);
  };

  const startAudioQuizSession = () => {
    stopHusaryWordAudio();
    setAudioQuizSession(buildNoonMeemAudioQuizSession());
    setAudioQuizIdx(0);
    setAudioQuizAnswers({});
    setAudioQuizSummaryOpen(false);
  };

  const handleWordsSubTabChange = (nextSub: 'extract' | 'audio') => {
    if (nextSub === wordsSubTab) return;
    stopHusaryWordAudio();
    playTabSwitch();
    setWordsSubTab(nextSub);
  };

  const currentWordItem = wordsSession[wordIdx] || NOON_MEEM_WORD_BANK[0];
  const currentWordTokens = tokenizeNoonMeem(currentWordItem.w);
  const currentWordTargetIndices = getNoonMeemTargetTokenIndices(currentWordTokens);

  const handleWordLetterTap = (isTarget: boolean, idx: number) => {
    if (wordFoundLetters.has(idx) || wordsCompletedSet.has(wordIdx)) return;

    if (wordWrongTimeoutRef.current !== null) {
      window.clearTimeout(wordWrongTimeoutRef.current);
      wordWrongTimeoutRef.current = null;
    }

    if (isTarget) {
      playChime(true);
      setWordWrongLetterIdx(null);
      setWordNoneWrong(false);
      const nextFound = new Set(wordFoundLetters);
      nextFound.add(idx);
      setWordFoundLetters(nextFound);

      if (nextFound.size >= currentWordTargetIndices.length && currentWordTargetIndices.length > 0) {
        const nextCompleted = new Set(wordsCompletedSet);
        nextCompleted.add(wordIdx);
        setWordsCompletedSet(nextCompleted);

        if (!wordsHadMistakeSet.has(wordIdx) && !wordRevealed) {
          setWordsFirstTrySet((prev) => {
            const next = new Set(prev);
            next.add(wordIdx);
            return next;
          });
        }

        if (nextCompleted.size === wordsSession.length) {
          triggerConfetti();
        }
      }
    } else {
      playChime(false);
      setWordsHadMistakeSet((prev) => {
        const next = new Set(prev);
        next.add(wordIdx);
        return next;
      });
      setWordWrongLetterIdx(idx);
      wordWrongTimeoutRef.current = window.setTimeout(() => {
        setWordWrongLetterIdx(null);
      }, 2200);
    }
  };

  const handleWordNoneClick = () => {
    if (wordsCompletedSet.has(wordIdx)) return;

    if (wordWrongTimeoutRef.current !== null) {
      window.clearTimeout(wordWrongTimeoutRef.current);
      wordWrongTimeoutRef.current = null;
    }

    if (!currentWordItem.has) {
      playChime(true);
      setWordWrongLetterIdx(null);
      setWordNoneWrong(false);
      setWordNoneCorrect(true);
      const nextCompleted = new Set(wordsCompletedSet);
      nextCompleted.add(wordIdx);
      setWordsCompletedSet(nextCompleted);

      if (!wordsHadMistakeSet.has(wordIdx) && !wordRevealed) {
        setWordsFirstTrySet((prev) => {
          const next = new Set(prev);
          next.add(wordIdx);
          return next;
        });
      }

      if (nextCompleted.size === wordsSession.length) {
        triggerConfetti();
      }
    } else {
      playChime(false);
      setWordsHadMistakeSet((prev) => {
        const next = new Set(prev);
        next.add(wordIdx);
        return next;
      });
      setWordNoneWrong(true);
      wordWrongTimeoutRef.current = window.setTimeout(() => {
        setWordNoneWrong(false);
      }, 2200);
    }
  };

  const handleWordsPrev = () => {
    if (wordIdx <= 0) return;
    stopHusaryWordAudio();
    const prevIdx = wordIdx - 1;
    setWordIdx(prevIdx);
    applyWordStateForIndex(prevIdx, wordsSession, wordsCompletedSet);
  };

  const handleWordsNext = () => {
    stopHusaryWordAudio();
    if (wordIdx < wordsSession.length - 1) {
      const nextIdx = wordIdx + 1;
      setWordIdx(nextIdx);
      applyWordStateForIndex(nextIdx, wordsSession, wordsCompletedSet);
    } else if (wordsCompletedSet.size === wordsSession.length) {
      setWordsSummaryOpen(true);
    } else {
      startWordsSession();
    }
  };

  const currentAudioQuizItem = audioQuizSession[audioQuizIdx] || audioQuizSession[0];
  const selectedAudioAnswer = audioQuizAnswers[audioQuizIdx] ?? null;
  const isAudioQuizAnswered = selectedAudioAnswer !== null;
  const audioQuizCorrectCount = audioQuizSession.reduce(
    (count, item, idx) => count + (audioQuizAnswers[idx] === item.spokenWord ? 1 : 0),
    0
  );
  const audioQuizAnsweredCount = Object.keys(audioQuizAnswers).length;

  const handleAudioQuizSelect = (chosenWord: string) => {
    if (isAudioQuizAnswered || !currentAudioQuizItem) return;
    const isCorrect = chosenWord === currentAudioQuizItem.spokenWord;
    playChime(isCorrect);
    const nextAnswers = { ...audioQuizAnswers, [audioQuizIdx]: chosenWord };
    setAudioQuizAnswers(nextAnswers);

    if (Object.keys(nextAnswers).length === audioQuizSession.length) {
      triggerConfetti();
    }
  };

  const handleAudioQuizPrev = () => {
    if (audioQuizIdx <= 0) return;
    stopHusaryWordAudio();
    setAudioQuizIdx(audioQuizIdx - 1);
  };

  const handleAudioQuizNext = () => {
    stopHusaryWordAudio();
    if (audioQuizIdx < audioQuizSession.length - 1) {
      setAudioQuizIdx(audioQuizIdx + 1);
    } else if (audioQuizAnsweredCount === audioQuizSession.length) {
      setAudioQuizSummaryOpen(true);
    } else {
      const firstUnanswered = audioQuizSession.findIndex((_, idx) => audioQuizAnswers[idx] === undefined);
      if (firstUnanswered !== -1) {
        setAudioQuizIdx(firstUnanswered);
      } else {
        setAudioQuizSummaryOpen(true);
      }
    }
  };

  const freeTokens = tokenizeMushafText(appliedFreeText, ['ن', 'م'], 'noon_meem_shaddah');
  const freeTotalTargets = freeTokens.filter((t) => t.type === 'letter' && t.isTarget).length;

  const handleFreeLetterClick = (unit: MushafLetterUnit, idx: number) => {
    if (freeCorrectSet.has(idx)) {
      const next = new Set(freeCorrectSet);
      next.delete(idx);
      setFreeCorrectSet(next);
      setFreeStatus({ msg: '', kind: null });
      return;
    }

    if (unit.isTarget) {
      playChime(true);
      const next = new Set(freeCorrectSet);
      next.add(idx);
      setFreeCorrectSet(next);
      setFreeStatus({ msg: 'أحسنت! هذا حرف غنة مشدد ✓', kind: 'ok' });
      if (next.size === freeTotalTargets && freeTotalTargets > 0) {
        setFreeStatus({ msg: 'أحسنت! وجدت كل النون والميم المشددتين ✓', kind: 'ok' });
        triggerConfetti();
      }
    } else {
      playChime(false);
      setFreeWrongIdx(idx);
      setFreeStatus({ msg: 'حاول مرة أخرى، هذا ليس نونًا أو ميمًا مشددة', kind: 'bad' });
      window.setTimeout(() => setFreeWrongIdx(null), 450);
    }
  };

  const handleLetterCardClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const cardEl = e.currentTarget;
    cardEl.classList.remove('tapped', 'card-active');
    void cardEl.offsetWidth;
    cardEl.classList.add('tapped', 'card-active');

    const rect = cardEl.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const size = Math.max(rect.width, rect.height) * 1.7;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${x - size / 2}px`;
    ripple.style.top = `${y - size / 2}px`;
    cardEl.appendChild(ripple);
    window.setTimeout(() => ripple.remove(), 650);

    playChime(true);
  };

  return (
    <AnimatePresence initial={false} mode="wait" custom={tabDirection}>
      {/* TAB 1: EXPLANATION */}
      {activeTab === 'explain' && (
        <motion.section
          key="explain-noon-meem"
          className="panel active"
          id="panel-explain-noon-meem"
          custom={tabDirection}
          variants={panelVariants}
          initial="enter"
          animate="center"
          exit="exit"
        >
          <div className="card explain-card" id="card-explain-overview">
            <div className="explain-grid" id="explain-main-grid">
              {/* Column 1: Letter Cards & Definition */}
              <motion.div variants={staggerItemVariants} className="explain-col-letters" id="explain-col-letters">
                <header className="explain-col-header" id="col-header-letters">
                  <h2 className="intro-subheading subheading-prominent theme-emerald">
                    <span className="subheading-accent-bar" aria-hidden="true" />
                    <span className="subheading-text">حكم النون والميم المشددتين</span>
                  </h2>
                </header>

                <div className="letters-trio duo-grid" id="letters-duo-showcase">
                  {/* Card 1: Noon Mushaddadah (Emerald Theme) */}
                  <div className="card-glow-wrap">
                    <div
                      className="letter-card c1"
                      id="letter-card-noon"
                      onClick={handleLetterCardClick}
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = e.clientX - rect.left;
                        const y = e.clientY - rect.top;
                        const centerX = rect.width / 2;
                        const centerY = rect.height / 2;
                        const rotateX = ((y - centerY) / centerY) * -5;
                        const rotateY = ((x - centerX) / centerX) * 5;
                        e.currentTarget.style.setProperty('--mouse-x', `${(x / rect.width) * 100}%`);
                        e.currentTarget.style.setProperty('--mouse-y', `${(y / rect.height) * 100}%`);
                        e.currentTarget.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px) scale(1.012)`;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = '';
                        e.currentTarget.style.removeProperty('--mouse-x');
                        e.currentTarget.style.removeProperty('--mouse-y');
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          playChime(true);
                        }
                      }}
                    >
                      <div className="card-shimmer-highlight" aria-hidden="true" />
                      <svg className="deco-pattern" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                        <circle cx="100" cy="20" r="52" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.35" />
                        <circle cx="100" cy="20" r="38" stroke="currentColor" strokeWidth="1.2" opacity="0.45" />
                        <circle cx="100" cy="20" r="22" stroke="currentColor" strokeWidth="1" opacity="0.5" />
                        <circle cx="100" cy="20" r="8" fill="currentColor" opacity="0.25" />
                        <rect x="76" y="-4" width="48" height="48" rx="6" transform="rotate(45 100 20)" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                        <rect x="76" y="-4" width="48" height="48" rx="6" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                        <path d="M100 -35 V75 M45 20 H155 M61 -19 L139 59 M61 59 L139 -19" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />
                      </svg>
                      <div className="glyph glyph-noon">نّ</div>
                      <div className="glyph-name">النون المشددة</div>
                    </div>
                  </div>

                  {/* Card 2: Meem Mushaddadah (Amber Theme) */}
                  <div className="card-glow-wrap">
                    <div
                      className="letter-card c2"
                      id="letter-card-meem"
                      onClick={handleLetterCardClick}
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = e.clientX - rect.left;
                        const y = e.clientY - rect.top;
                        const centerX = rect.width / 2;
                        const centerY = rect.height / 2;
                        const rotateX = ((y - centerY) / centerY) * -5;
                        const rotateY = ((x - centerX) / centerX) * 5;
                        e.currentTarget.style.setProperty('--mouse-x', `${(x / rect.width) * 100}%`);
                        e.currentTarget.style.setProperty('--mouse-y', `${(y / rect.height) * 100}%`);
                        e.currentTarget.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px) scale(1.012)`;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = '';
                        e.currentTarget.style.removeProperty('--mouse-x');
                        e.currentTarget.style.removeProperty('--mouse-y');
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          playChime(true);
                        }
                      }}
                    >
                      <div className="card-shimmer-highlight" aria-hidden="true" />
                      <svg className="deco-pattern" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                        <circle cx="100" cy="20" r="52" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.35" />
                        <circle cx="100" cy="20" r="38" stroke="currentColor" strokeWidth="1.2" opacity="0.45" />
                        <circle cx="100" cy="20" r="22" stroke="currentColor" strokeWidth="1" opacity="0.5" />
                        <circle cx="100" cy="20" r="8" fill="currentColor" opacity="0.25" />
                        <rect x="76" y="-4" width="48" height="48" rx="6" transform="rotate(45 100 20)" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                        <rect x="76" y="-4" width="48" height="48" rx="6" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                        <path d="M100 -35 V75 M45 20 H155 M61 -19 L139 59 M61 59 L139 -19" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />
                      </svg>
                      <div className="glyph glyph-meem">مّ</div>
                      <div className="glyph-name">الميم المشددة</div>
                    </div>
                  </div>
                </div>

                <div className="letters-definition-card" id="letters-def-card">
                  <div className="def-rule-container" id="def-part-intro">
                    <p className="def-rule-text">
                      إخراج غُنَّة بمقدار حركتين من الخيشوم عند النطق بـ نون أو ميم مشددتين
                    </p>
                  </div>

                  <div className="def-spec-strip" id="def-part-makhraj">
                    <div className="def-spec-item" id="triad-item-makhraj">
                      <div className="def-spec-badge">المخرج</div>
                      <div className="def-spec-value">الخيشوم</div>
                    </div>

                    <div className="def-spec-divider" aria-hidden="true" />

                    <div className="def-spec-item" id="triad-item-miqdar">
                      <div className="def-spec-badge">المقدار</div>
                      <div className="def-spec-value">حركتان</div>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Column 2: Interactive Anatomical Makhraj Visualizer for Ghunnah (الخيشوم) */}
              <motion.div variants={staggerItemVariants} className="explain-col-makhraj" id="explain-col-makhraj">
                <header className="explain-col-header" id="col-header-makhraj">
                  <h2 className="intro-subheading subheading-prominent theme-amber">
                    <span className="subheading-accent-bar" aria-hidden="true" />
                    <span className="subheading-text">التدرب على زمن الغُنَّة الصحيح</span>
                  </h2>
                </header>

                <InteractiveGhunnahMakhraj playChime={playChime} />
              </motion.div>
            </div>
          </div>

          {/* Bottom Capsule: Matn Quote + Interactive Quranic Minimal-Pair Comparison */}
          <motion.div variants={staggerItemVariants} className="lathawiya-bottom-vowels-bar" id="noon-meem-bottom-bar">
            <div className="vowels-bar-header" id="vowels-bar-header">
              <span className="vowels-bar-title-tag" id="vowels-bar-title-tag">
                الشاهد التجويدي — قارن المشدد بغير المشدد
              </span>
              <span className="vowels-bar-audio-hint">
                <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>اضغط على أي كلمة للاستماع إلى نطقها الصحيح</span>
              </span>
            </div>

            <div className="matn-quote-banner" id="matn-quote-banner">
              <span className="matn-quote-text">
                «وَغُنَّ مِيمًا ثُمَّ نُونًا شُدِّدَا ... وَسَمِّ كُلاًّ حَرْفَ غُنَّةٍ بَدَا»
              </span>
            </div>

            <div className="vowels-compact-grid duo lathawiya-pairs-grid" id="noon-meem-mistakes-grid">
              {/* Col 1: Noon Mushaddadah vs Noon */}
              <div className="vowels-letter-col theme-emerald lathawiya-pair-col" id="col-letter-noon-mushaddad">
                <div className="lathawiya-pair-col-head">
                  <div className="mistake-letter-tag" id="tag-noon">نّ</div>
                  <div className="lathawiya-confusion-label">
                    <span>فرّقها عن</span>
                    <span className="lathawiya-confused-letter" aria-label="النون غير المشددة">ن</span>
                  </div>
                </div>

                <div className="lathawiya-pairs-card" id="two-cols-box-noon">
                  <div className="lathawiya-pairs-subhead">
                    <span className="lathawiya-subhead-label is-target">مشددة بغنة</span>
                    <span aria-hidden="true" />
                    <span className="lathawiya-subhead-label is-contrast">غير مشددة</span>
                  </div>

                  <div className="lathawiya-pairs-list">
                    <div className="lathawiya-pair-row">
                      <NoonMeemPairWord
                        before="أَ"
                        target="نَّ"
                        after="ا"
                        variant="target"
                        theme="emerald"
                        title="نطق النون المشددة في كلمة: أَنَّا"
                        audioState={husaryAudioState}
                      />
                      <span className="lathawiya-pair-neq" aria-hidden="true">≠</span>
                      <NoonMeemPairWord
                        before="أَ"
                        target="نَ"
                        after="ا"
                        variant="contrast"
                        theme="emerald"
                        title="نطق النون غير المشددة في كلمة: أَنَا"
                        audioState={husaryAudioState}
                      />
                    </div>

                    <div className="lathawiya-pair-row">
                      <NoonMeemPairWord
                        before="مَ"
                        target="نَّ"
                        variant="target"
                        theme="emerald"
                        title="نطق النون المشددة في كلمة: مَنَّ"
                        audioState={husaryAudioState}
                      />
                      <span className="lathawiya-pair-neq" aria-hidden="true">≠</span>
                      <NoonMeemPairWord
                        before="مَ"
                        target="نْ"
                        variant="contrast"
                        theme="emerald"
                        title="نطق النون الساكنة في كلمة: مَنْ"
                        audioState={husaryAudioState}
                      />
                    </div>

                    <div className="lathawiya-pair-row">
                      <NoonMeemPairWord
                        before="ال"
                        target="نَّ"
                        after="ارَ"
                        variant="target"
                        theme="emerald"
                        title="نطق النون المشددة في كلمة: النَّارَ"
                        audioState={husaryAudioState}
                      />
                      <span className="lathawiya-pair-neq" aria-hidden="true">≠</span>
                      <NoonMeemPairWord
                        target="نَ"
                        after="ارًا"
                        variant="contrast"
                        theme="emerald"
                        title="نطق النون غير المشددة في كلمة: نَارًا"
                        audioState={husaryAudioState}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="vowels-col-divider" aria-hidden="true" />

              {/* Col 2: Meem Mushaddadah vs Meem */}
              <div className="vowels-letter-col theme-amber lathawiya-pair-col" id="col-letter-meem-mushaddad">
                <div className="lathawiya-pair-col-head">
                  <div className="mistake-letter-tag" id="tag-meem">مّ</div>
                  <div className="lathawiya-confusion-label">
                    <span>فرّقها عن</span>
                    <span className="lathawiya-confused-letter" aria-label="الميم غير المشددة">م</span>
                  </div>
                </div>

                <div className="lathawiya-pairs-card" id="two-cols-box-meem">
                  <div className="lathawiya-pairs-subhead">
                    <span className="lathawiya-subhead-label is-target">مشددة بغنة</span>
                    <span aria-hidden="true" />
                    <span className="lathawiya-subhead-label is-contrast">غير مشددة</span>
                  </div>

                  <div className="lathawiya-pairs-list">
                    <div className="lathawiya-pair-row">
                      <NoonMeemPairWord
                        before="عَ"
                        target="مَّ"
                        variant="target"
                        theme="amber"
                        title="نطق الميم المشددة في كلمة: عَمَّ"
                        audioState={husaryAudioState}
                      />
                      <span className="lathawiya-pair-neq" aria-hidden="true">≠</span>
                      <NoonMeemPairWord
                        before="عَ"
                        target="مَ"
                        after="لَ"
                        variant="contrast"
                        theme="amber"
                        title="نطق الميم غير المشددة في كلمة: عَمَلَ"
                        audioState={husaryAudioState}
                      />
                    </div>

                    <div className="lathawiya-pair-row">
                      <NoonMeemPairWord
                        before="جَ"
                        target="مًّ"
                        after="ا"
                        variant="target"
                        theme="amber"
                        title="نطق الميم المشددة في كلمة: جَمًّا"
                        audioState={husaryAudioState}
                      />
                      <span className="lathawiya-pair-neq" aria-hidden="true">≠</span>
                      <NoonMeemPairWord
                        before="جَ"
                        target="مَ"
                        after="عَ"
                        variant="contrast"
                        theme="amber"
                        title="نطق الميم غير المشددة في كلمة: جَمَعَ"
                        audioState={husaryAudioState}
                      />
                    </div>

                    <div className="lathawiya-pair-row">
                      <NoonMeemPairWord
                        before="لَ"
                        target="مَّ"
                        after="ا"
                        variant="target"
                        theme="amber"
                        title="نطق الميم المشددة في كلمة: لَمَّا"
                        audioState={husaryAudioState}
                      />
                      <span className="lathawiya-pair-neq" aria-hidden="true">≠</span>
                      <NoonMeemPairWord
                        before="لَ"
                        target="مْ"
                        variant="contrast"
                        theme="amber"
                        title="نطق الميم الساكنة في كلمة: لَمْ"
                        audioState={husaryAudioState}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.section>
      )}

      {/* TAB 2: LEVEL 1 - ISOLATED LETTERS */}
      {activeTab === 'letters' && (
        <motion.section
          key="letters"
          className="panel active"
          id="panel-letters"
          custom={tabDirection}
          variants={panelVariants}
          initial="enter"
          animate="center"
          exit="exit"
        >
          <div className="card" id="card-level1-game">
            <svg className="card-level1-deco" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <circle cx="100" cy="20" r="52" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.35" />
              <circle cx="100" cy="20" r="38" stroke="currentColor" strokeWidth="1.2" opacity="0.45" />
              <circle cx="100" cy="20" r="22" stroke="currentColor" strokeWidth="1" opacity="0.5" />
              <rect x="76" y="-4" width="48" height="48" rx="6" transform="rotate(45 100 20)" stroke="currentColor" strokeWidth="1" opacity="0.4" />
              <rect x="76" y="-4" width="48" height="48" rx="6" stroke="currentColor" strokeWidth="1" opacity="0.4" />
            </svg>
            <motion.h2 variants={staggerItemVariants} className="intro-heading">
              <span className="ih-row">
                <span className="ih-line"></span>
                <span className="ih-diamond"></span>
                <span className="ih-badge badge-search" aria-hidden="true">
                  <Search className="ih-badge-icon" />
                </span>
                <span className="ih-text">ابحث عن النون والميم المشددتين</span>
                <span className="ih-diamond"></span>
                <span className="ih-line ih-line-r"></span>
              </span>
            </motion.h2>

            {(() => {
              const ratio = Math.max(0, Math.min(1, level1TimeLeft / level1InitialDuration));
              const isWon = level1CorrectSet.size === NOON_MEEM_TARGETS.length;
              const isExpired = level1TimerStatus === 'finished' && !isWon;
              const isDanger = level1TimerStatus === 'running' && level1TimeLeft <= 5;
              const isWarn = level1TimerStatus === 'running' && level1TimeLeft <= 10 && level1TimeLeft > 5;
              const urgencyClass = isWon
                ? 'won'
                : isExpired
                ? 'expired'
                : isDanger
                ? 'danger'
                : isWarn
                ? 'warning'
                : level1TimerStatus;

              return (
                <motion.div variants={staggerItemVariants} className="challenge-timer-row" id="letters-stats-row">
                  <div className={`challenge-timer-dock ${urgencyClass}`} id="letters-pro-timer-dock">
                    <div className="challenge-timer-main">
                      <div className="challenge-timer-actions">
                        <button
                          type="button"
                          className="challenge-timer-btn primary pill-action"
                          onClick={handleStartOrPauseTimer}
                          title={
                            level1TimerStatus === 'running'
                              ? 'إيقاف مؤقت'
                              : level1TimerStatus === 'finished'
                              ? 'جولة جديدة'
                              : level1TimerStatus === 'paused'
                              ? 'استئناف المؤقت'
                              : 'بدء المؤقت'
                          }
                          aria-label={
                            level1TimerStatus === 'running'
                              ? 'إيقاف مؤقت'
                              : level1TimerStatus === 'finished'
                              ? 'جولة جديدة'
                              : level1TimerStatus === 'paused'
                              ? 'استئناف المؤقت'
                              : 'بدء المؤقت'
                          }
                        >
                          {level1TimerStatus === 'running' ? (
                            <Pause className="w-3.5 h-3.5" fill="currentColor" strokeWidth={1.5} />
                          ) : level1TimerStatus === 'finished' ? (
                            <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.4} />
                          ) : (
                            <Play className="w-3.5 h-3.5" fill="currentColor" strokeWidth={1.5} />
                          )}
                          <span className="challenge-timer-btn-text">
                            {level1TimerStatus === 'running'
                              ? 'إيقاف'
                              : level1TimerStatus === 'finished'
                              ? 'جديد'
                              : level1TimerStatus === 'paused'
                              ? 'استئناف'
                              : 'بدء'}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="challenge-timer-btn circle-reset"
                          onClick={handleResetTimer}
                          title="إعادة ضبط المؤقت"
                          aria-label="إعادة ضبط المؤقت"
                          disabled={level1TimeLeft === level1InitialDuration && level1TimerStatus === 'idle'}
                        >
                          <RotateCcw className="w-4 h-4" strokeWidth={2.2} />
                        </button>
                      </div>

                      <div className="challenge-clock-anchor" ref={timerClockWrapperRef}>
                        <button
                          type="button"
                          className={`challenge-timer-clock ${durationPopoverOpen ? 'open' : ''}`}
                          id="letters-timer-value"
                          onClick={() => setDurationPopoverOpen((prev) => !prev)}
                          aria-expanded={durationPopoverOpen}
                          aria-haspopup="true"
                          title="اضغط لاختيار مدة المؤقت"
                        >
                          <span className="challenge-timer-digits">
                            {toArabicDigits(String(Math.floor(level1TimeLeft / 60)).padStart(2, '0'))}
                            <span className="challenge-timer-colon">:</span>
                            {toArabicDigits(String(level1TimeLeft % 60).padStart(2, '0'))}
                          </span>
                          <ChevronDown
                            className={`challenge-clock-chevron ${durationPopoverOpen ? 'rotated' : ''}`}
                            aria-hidden="true"
                          />
                        </button>

                        <AnimatePresence>
                          {durationPopoverOpen && (
                            <div className="challenge-duration-popover-pos">
                              <motion.div
                                className="challenge-duration-popover"
                                role="group"
                                aria-label="اختيار مدة الاختبار"
                                style={{ transformOrigin: 'top center' }}
                                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                                animate={{
                                  opacity: 1,
                                  y: 0,
                                  scale: 1,
                                  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                                }}
                                exit={{
                                  opacity: 0,
                                  y: -5,
                                  scale: 0.96,
                                  transition: { duration: 0.15, ease: [0.4, 0, 1, 1] },
                                }}
                              >
                                <div className="challenge-duration-group">
                                  {[15, 30, 45, 60].map((sec) => {
                                    const isSelected = level1InitialDuration === sec;
                                    return (
                                      <motion.button
                                        key={sec}
                                        type="button"
                                        className={`challenge-duration-btn ${isSelected ? 'active' : ''}`}
                                        onClick={() => handleSelectPresetDuration(sec)}
                                        aria-pressed={isSelected}
                                        aria-label={`${toArabicDigits(sec)} ثانية`}
                                        whileTap={{ scale: 0.96 }}
                                        transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
                                      >
                                        <span className="challenge-duration-label">
                                          <span className="challenge-duration-num">{toArabicDigits(sec)}</span>
                                        </span>
                                        {isSelected && (
                                          <motion.span
                                            layoutId="appleDurationPill"
                                            className="challenge-duration-pill"
                                            transition={{ type: 'spring', stiffness: 520, damping: 41, mass: 0.8 }}
                                            aria-hidden="true"
                                          />
                                        )}
                                      </motion.button>
                                    );
                                  })}
                                </div>
                              </motion.div>
                            </div>
                          )}
                        </AnimatePresence>
                      </div>

                      <div
                        className={`challenge-found-nodes ${isWon ? 'complete' : ''}`}
                        aria-live="polite"
                        aria-label={`تم اكتشاف ${toArabicDigits(level1CorrectSet.size)} من ${toArabicDigits(NOON_MEEM_TARGETS.length)} حروف`}
                        title={`المكتشف: ${toArabicDigits(level1CorrectSet.size)} من ${toArabicDigits(NOON_MEEM_TARGETS.length)}`}
                      >
                        {NOON_MEEM_TARGETS.map((_, slotIdx) => {
                          const isFound = slotIdx < level1CorrectSet.size;
                          return (
                            <span
                              key={slotIdx}
                              className={`challenge-found-node ${isFound ? 'found' : ''}`}
                              aria-hidden="true"
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className="challenge-timer-track"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={level1InitialDuration}
                      aria-valuenow={level1TimeLeft}
                      aria-label="الوقت المتبقي"
                    >
                      <div
                        className="challenge-timer-fill"
                        style={{ transform: `scaleX(${ratio})` }}
                      />
                    </div>
                  </div>
                </motion.div>
              );
            })()}

            <motion.div variants={staggerItemVariants} className="letter-grid" id="letters-grid">
              {level1Cards.map((ch, idx) => {
                const isCorrect = level1CorrectSet.has(idx);
                const isRevealed = level1Revealed && isCardTarget(ch) && !isCorrect;
                const isWrong = level1WrongIndex === idx;

                return (
                  <div
                    key={idx}
                    id={`letter-tile-${idx}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`حرف ${ch}`}
                    className={`tile-btn ${isCorrect ? 'correct' : ''} ${isRevealed ? 'revealed' : ''} ${isWrong ? 'wrong' : ''}`}
                    onClick={() => handleLevel1Click(ch, idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleLevel1Click(ch, idx);
                      }
                    }}
                  >
                    <svg className="tile-deco-pattern" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <circle cx="100" cy="20" r="52" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.35" />
                      <circle cx="100" cy="20" r="38" stroke="currentColor" strokeWidth="1.2" opacity="0.45" />
                      <circle cx="100" cy="20" r="22" stroke="currentColor" strokeWidth="1" opacity="0.5" />
                      <circle cx="100" cy="20" r="8" fill="currentColor" opacity="0.25" />
                      <rect x="76" y="-4" width="48" height="48" rx="6" transform="rotate(45 100 20)" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                      <rect x="76" y="-4" width="48" height="48" rx="6" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                    </svg>
                    <span className="tile-glyph">{ch}</span>
                  </div>
                );
              })}
            </motion.div>

            <motion.div variants={staggerItemVariants} className="controls-row" id="letters-controls">
              <button
                type="button"
                className="btn"
                id="letters-reveal"
                onClick={() => setLevel1Revealed(true)}
              >
                إظهار الحل
              </button>
              <button
                type="button"
                className="btn primary"
                id="letters-new"
                onClick={startLevel1Round}
              >
                بطاقات جديدة
              </button>
            </motion.div>
          </div>
        </motion.section>
      )}

      {/* TAB 3: LEVEL 2 - WORDS (EXTRACTION + AUDITORY DISCRIMINATION) */}
      {activeTab === 'words' && (
        <motion.section
          key="words"
          className="panel active"
          id="panel-words"
          custom={tabDirection}
          variants={panelVariants}
          initial="enter"
          animate="center"
          exit="exit"
        >
          <div className="card" id="card-level2-words">
            <svg className="card-level1-deco" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <circle cx="100" cy="20" r="52" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.35" />
              <circle cx="100" cy="20" r="38" stroke="currentColor" strokeWidth="1.2" opacity="0.45" />
              <circle cx="100" cy="20" r="22" stroke="currentColor" strokeWidth="1" opacity="0.5" />
              <rect x="76" y="-4" width="48" height="48" rx="6" transform="rotate(45 100 20)" stroke="currentColor" strokeWidth="1" opacity="0.4" />
              <rect x="76" y="-4" width="48" height="48" rx="6" stroke="currentColor" strokeWidth="1" opacity="0.4" />
            </svg>
            <motion.h2 variants={staggerItemVariants} className="intro-heading">
              <span className="ih-row">
                <span className="ih-line"></span>
                <span className="ih-diamond"></span>
                <span className="ih-badge badge-words" aria-hidden="true">
                  {wordsSubTab === 'audio' ? (
                    <Headphones className="ih-badge-icon" />
                  ) : (
                    <Layers className="ih-badge-icon" />
                  )}
                </span>
                <span className="ih-text">
                  {wordsSubTab === 'audio'
                    ? 'ميّز النون والميم المشددتين بالسمع'
                    : 'ابحث عن النون والميم المشددتين داخل الكلمة'}
                </span>
                <span className="ih-diamond"></span>
                <span className="ih-line ih-line-r"></span>
              </span>
            </motion.h2>

            <motion.div
              variants={staggerItemVariants}
              className="sub-tabs apply-segmented-group"
              id="words-sub-tabs"
              role="tablist"
              aria-label="اختر نوع التدريب في الكلمات"
            >
              <button
                type="button"
                role="tab"
                aria-selected={wordsSubTab === 'extract'}
                id="words-sub-tab-extract"
                className={`sub-tab-btn ${wordsSubTab === 'extract' ? 'active' : ''}`}
                onClick={() => handleWordsSubTabChange('extract')}
              >
                {wordsSubTab === 'extract' && (
                  <motion.span
                    layoutId="wordsSubTabPill"
                    className="apply-subtab-pill"
                    transition={{ type: 'spring', stiffness: 520, damping: 41, mass: 0.8 }}
                    aria-hidden="true"
                  />
                )}
                <span className="apply-subtab-label">استخراج الحرف</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={wordsSubTab === 'audio'}
                id="words-sub-tab-audio"
                className={`sub-tab-btn ${wordsSubTab === 'audio' ? 'active' : ''}`}
                onClick={() => handleWordsSubTabChange('audio')}
              >
                {wordsSubTab === 'audio' && (
                  <motion.span
                    layoutId="wordsSubTabPill"
                    className="apply-subtab-pill"
                    transition={{ type: 'spring', stiffness: 520, damping: 41, mass: 0.8 }}
                    aria-hidden="true"
                  />
                )}
                <span className="apply-subtab-label">التمييز السمعي</span>
              </button>
            </motion.div>

            {wordsSubTab === 'extract' ? (
              wordsSummaryOpen ? (
                <motion.div
                  variants={staggerItemVariants}
                  className="words-summary-card"
                  id="words-extract-summary"
                >
                  <div className="words-summary-icon" aria-hidden="true">
                    <Check className="w-6 h-6" strokeWidth={2.8} />
                  </div>
                  <h3 className="words-summary-title">أحسنت! أتممت تدريب استخراج الحرف</h3>
                  <div className="words-summary-metrics">
                    <div className="words-summary-metric">
                      <span className="words-summary-label">الأمثلة المكتملة</span>
                      <span className="words-summary-value">
                        {toArabicDigits(wordsCompletedSet.size)} / {toArabicDigits(wordsSession.length)}
                      </span>
                    </div>
                    <span className="words-summary-divider" aria-hidden="true" />
                    <div className="words-summary-metric">
                      <span className="words-summary-label">من المحاولة الأولى</span>
                      <span className="words-summary-value">
                        {toArabicDigits(wordsFirstTrySet.size)} / {toArabicDigits(wordsSession.length)}
                      </span>
                    </div>
                  </div>
                  <div className="controls-row words-summary-actions">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setWordsSummaryOpen(false)}
                    >
                      مراجعة الأمثلة
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => startWordsSession()}
                    >
                      أمثلة جديدة
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleWordsSubTabChange('audio')}
                    >
                      جرّب التمييز السمعي
                    </button>
                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => onTabChange?.('apply')}
                    >
                      المرحلة التالية: طبّق في القرآن
                    </button>
                  </div>
                </motion.div>
              ) : (
                <>
                  <motion.div variants={staggerItemVariants} className="words-progress-row" id="words-progress-row">
                    <button
                      type="button"
                      id="words-prev-btn"
                      className="words-step-back-btn"
                      onClick={handleWordsPrev}
                      disabled={wordIdx === 0}
                      aria-label="المثال السابق"
                      title="المثال السابق"
                    >
                      <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>السابق</span>
                    </button>
                    <div
                      className="words-progress-pill"
                      aria-live="polite"
                      aria-label={`المثال ${toArabicDigits(wordIdx + 1)} من ${toArabicDigits(wordsSession.length)}`}
                    >
                      <span className="words-progress-count">
                        المثال {toArabicDigits(wordIdx + 1)} من {toArabicDigits(wordsSession.length)}
                      </span>
                    </div>
                  </motion.div>

                  <motion.div variants={staggerItemVariants} className="words-single-stage" id="words-grid">
                    <div
                      id="word-tile-1"
                      className={`tile-btn word-extract-card ${
                        wordsCompletedSet.has(wordIdx)
                          ? currentWordItem.has
                            ? 'is-solved'
                            : 'is-solved-none'
                          : wordWrongLetterIdx !== null || wordNoneWrong
                          ? 'is-wrong'
                          : ''
                      }`}
                    >
                      <svg className="tile-deco-pattern" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                        <circle cx="100" cy="20" r="52" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.35" />
                        <circle cx="100" cy="20" r="38" stroke="currentColor" strokeWidth="1.2" opacity="0.45" />
                        <circle cx="100" cy="20" r="22" stroke="currentColor" strokeWidth="1" opacity="0.5" />
                        <circle cx="100" cy="20" r="8" fill="currentColor" opacity="0.25" />
                        <rect x="76" y="-4" width="48" height="48" rx="6" transform="rotate(45 100 20)" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                        <rect x="76" y="-4" width="48" height="48" rx="6" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                      </svg>
                      {wordsCompletedSet.has(wordIdx) && currentWordItem.has && (
                        <span className="word-extract-done-badge" aria-label="تم تحديد حرف الغنة المشدد الصحيح">
                          <Check className="w-4 h-4" strokeWidth={2.8} />
                        </span>
                      )}
                      {wordsCompletedSet.has(wordIdx) && !currentWordItem.has && (
                        <span className="word-extract-none-badge" aria-label="الكلمة خالية من النون والميم المشددتين">
                          <Check className="w-3.5 h-3.5" strokeWidth={2.8} />
                          <span>خالية من المشددتين</span>
                        </span>
                      )}
                      {!wordsCompletedSet.has(wordIdx) && (wordWrongLetterIdx !== null || wordNoneWrong) && (
                        <span className="word-extract-wrong-badge" aria-label="إجابة خاطئة">
                          <X className="w-4 h-4" strokeWidth={2.8} />
                        </span>
                      )}
                      {currentWordItem.surah && (
                        <span className="word-extract-source" dir="rtl" title="موضع الكلمة في القرآن الكريم">
                          ﴿ {currentWordItem.surah} ﴾
                        </span>
                      )}
                      <span className="tile-glyph word-extract-glyph" dir="rtl">
                        {currentWordTokens.map((token, tIdx) => {
                          if (token.type === 'space') {
                            return <React.Fragment key={tIdx}> </React.Fragment>;
                          }
                          const isCorrect = wordFoundLetters.has(tIdx);
                          const isRevealed = wordRevealed && token.isTarget && !isCorrect;
                          const isWrong = wordWrongLetterIdx === tIdx;

                          return (
                            <span
                              key={`${wordIdx}-${tIdx}`}
                              id={`word-letter-${tIdx}`}
                              role="button"
                              tabIndex={0}
                              aria-label={`حرف ${token.base}`}
                              className={`word-extract-letter ${isCorrect ? 'correct' : ''} ${
                                isRevealed ? 'revealed' : ''
                              } ${isWrong ? 'wrong' : ''}`}
                              onClick={() => handleWordLetterTap(token.isTarget, tIdx)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  handleWordLetterTap(token.isTarget, tIdx);
                                }
                              }}
                            >
                              {token.base + token.extra}
                            </span>
                          );
                        })}
                      </span>
                      {(() => {
                        const wordAudioKey = `nm-word:${wordIdx}:${currentWordItem.w}`;
                        const isWordLoading =
                          husaryAudioState.activeKey === wordAudioKey && husaryAudioState.status === 'loading';
                        const isWordPlaying =
                          husaryAudioState.activeKey === wordAudioKey && husaryAudioState.status === 'playing';
                        return (
                          <button
                            type="button"
                            id="word-audio-play-btn"
                            className={`word-extract-audio-btn ${isWordLoading ? 'is-loading' : ''} ${
                              isWordPlaying ? 'is-playing' : ''
                            }`}
                            onClick={(e) => {
                              e.stopPropagation();
                              playHusaryWordAudio(currentWordItem.w, wordAudioKey);
                            }}
                            aria-pressed={isWordLoading || isWordPlaying}
                            title={`استمع إلى نطق الكلمة منفردة (${currentWordItem.surah})`}
                          >
                            {isWordLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                            ) : (
                              <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            )}
                            <span>
                              {isWordLoading
                                ? 'جارٍ التحميل...'
                                : isWordPlaying
                                ? 'جارٍ النطق...'
                                : 'استمع لنطق الكلمة'}
                            </span>
                          </button>
                        );
                      })()}
                    </div>
                  </motion.div>

                  <motion.div
                    variants={staggerItemVariants}
                    className="controls-row words-unified-controls"
                    id="words-controls"
                  >
                    <button
                      type="button"
                      id="words-none-btn"
                      className={`word-none-choice-btn ${wordNoneCorrect ? 'correct' : ''} ${
                        wordRevealed && !currentWordItem.has && !wordNoneCorrect ? 'revealed' : ''
                      } ${wordNoneWrong ? 'wrong' : ''}`}
                      onClick={handleWordNoneClick}
                    >
                      <span>لا يوجد حرف غنة مشدد</span>
                    </button>
                    <span className="words-controls-sep" aria-hidden="true" />
                    <button
                      type="button"
                      className="btn"
                      id="words-reveal"
                      onClick={() => {
                        if (!wordsCompletedSet.has(wordIdx)) {
                          setWordsHadMistakeSet((prev) => {
                            const next = new Set(prev);
                            next.add(wordIdx);
                            return next;
                          });
                        }
                        setWordRevealed(true);
                      }}
                    >
                      إظهار الحل
                    </button>
                    <button
                      type="button"
                      className="btn primary"
                      id="words-next"
                      onClick={handleWordsNext}
                    >
                      {wordIdx < wordsSession.length - 1
                        ? 'المثال التالي'
                        : wordsCompletedSet.size === wordsSession.length
                        ? 'عرض النتيجة'
                        : 'أمثلة جديدة'}
                    </button>
                  </motion.div>
                </>
              )
            ) : audioQuizSummaryOpen ? (
              <motion.div
                variants={staggerItemVariants}
                className="words-summary-card"
                id="audio-quiz-summary"
              >
                <div className="words-summary-icon" aria-hidden="true">
                  <Check className="w-6 h-6" strokeWidth={2.8} />
                </div>
                <h3 className="words-summary-title">أتممت اختبار التمييز السمعي</h3>
                <div className="words-summary-metrics">
                  <div className="words-summary-metric">
                    <span className="words-summary-label">النتيجة الإجمالية</span>
                    <span className="words-summary-value">
                      {toArabicDigits(audioQuizCorrectCount)} / {toArabicDigits(audioQuizSession.length)}
                    </span>
                  </div>
                  {(['نّ', 'مّ'] as const).map((letter) => {
                    const group = audioQuizSession
                      .map((q, i) => ({ q, i }))
                      .filter(({ q }) => q.targetLetter === letter);
                    const groupCorrect = group.filter(
                      ({ q, i }) => audioQuizAnswers[i] === q.spokenWord
                    ).length;
                    const pairLabel = letter === 'نّ' ? 'نّ / ن' : 'مّ / م';
                    return (
                      <React.Fragment key={letter}>
                        <span className="words-summary-divider" aria-hidden="true" />
                        <div className="words-summary-metric">
                          <span className="words-summary-label">{pairLabel}</span>
                          <span className="words-summary-value">
                            {toArabicDigits(groupCorrect)} / {toArabicDigits(group.length)}
                          </span>
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
                <div className="controls-row words-summary-actions">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setAudioQuizSummaryOpen(false)}
                  >
                    مراجعة الإجابات
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => handleWordsSubTabChange('extract')}
                  >
                    العودة لاستخراج الحرف
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => startAudioQuizSession()}
                  >
                    جولة سمعية جديدة
                  </button>
                </div>
              </motion.div>
            ) : (
              <>
                <motion.div variants={staggerItemVariants} className="words-progress-row" id="audio-quiz-progress-row">
                  <button
                    type="button"
                    id="audio-quiz-prev-btn"
                    className="words-step-back-btn"
                    onClick={handleAudioQuizPrev}
                    disabled={audioQuizIdx === 0}
                    aria-label="السؤال السابق"
                    title="السؤال السابق"
                  >
                    <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>السابق</span>
                  </button>
                  <div
                    className="words-progress-pill"
                    aria-live="polite"
                    aria-label={`السؤال ${toArabicDigits(audioQuizIdx + 1)} من ${toArabicDigits(audioQuizSession.length)}`}
                  >
                    <span className="words-progress-count">
                      السؤال {toArabicDigits(audioQuizIdx + 1)} من {toArabicDigits(audioQuizSession.length)}
                    </span>
                  </div>
                  <span className="audio-quiz-score-readout" aria-live="polite">
                    الصحيح: {toArabicDigits(audioQuizCorrectCount)}
                  </span>
                </motion.div>

                <motion.div variants={staggerItemVariants} className="audio-quiz-stage" id="audio-quiz-stage">
                  <div className="audio-quiz-prompt-card">
                    <p className="audio-quiz-prompt-text">
                      استمع إلى الكلمة ثم اختر الكلمة الصحيحة التي سمعتها
                    </p>
                    {(() => {
                      const promptAudioKey = `nm-audio-quiz:prompt:${audioQuizIdx}:${currentAudioQuizItem.spokenWord}`;
                      const isPromptLoading =
                        husaryAudioState.activeKey === promptAudioKey && husaryAudioState.status === 'loading';
                      const isPromptPlaying =
                        husaryAudioState.activeKey === promptAudioKey && husaryAudioState.status === 'playing';
                      return (
                        <button
                          type="button"
                          id="audio-quiz-play-btn"
                          className={`word-extract-audio-btn audio-quiz-main-play ${isPromptLoading ? 'is-loading' : ''} ${
                            isPromptPlaying ? 'is-playing' : ''
                          }`}
                          onClick={() => playHusaryWordAudio(currentAudioQuizItem.spokenWord, promptAudioKey)}
                          aria-pressed={isPromptLoading || isPromptPlaying}
                        >
                          {isPromptLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
                          ) : (
                            <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {isPromptLoading
                              ? 'جارٍ التحميل...'
                              : isPromptPlaying
                              ? 'جارٍ النطق...'
                              : 'استمع للكلمة'}
                          </span>
                        </button>
                      );
                    })()}
                  </div>

                  <div className="audio-quiz-options" role="group" aria-label="خيارات الكلمة">
                    {currentAudioQuizItem.options.map((opt, optIdx) => {
                      const isSelected = selectedAudioAnswer === opt.word;
                      const isRightChoice = opt.word === currentAudioQuizItem.spokenWord;
                      const isOptionCorrect = isAudioQuizAnswered && isRightChoice;
                      const isOptionWrong = isAudioQuizAnswered && isSelected && !isRightChoice;
                      const replayKey = `nm-audio-quiz:opt:${audioQuizIdx}:${opt.word}`;
                      const isOptLoading =
                        husaryAudioState.activeKey === replayKey && husaryAudioState.status === 'loading';
                      const isOptPlaying =
                        husaryAudioState.activeKey === replayKey && husaryAudioState.status === 'playing';

                      return (
                        <div
                          key={`${audioQuizIdx}-${opt.word}`}
                          id={`audio-choice-${optIdx}`}
                          role="button"
                          tabIndex={0}
                          aria-pressed={isSelected}
                          className={`tile-btn audio-quiz-choice-card ${isOptionCorrect ? 'is-correct' : ''} ${
                            isOptionWrong ? 'is-wrong' : ''
                          } ${isAudioQuizAnswered ? 'is-answered' : ''}`}
                          onClick={() => {
                            if (!isAudioQuizAnswered) {
                              handleAudioQuizSelect(opt.word);
                            } else {
                              playHusaryWordAudio(opt.word, replayKey);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              if (!isAudioQuizAnswered) {
                                handleAudioQuizSelect(opt.word);
                              } else {
                                playHusaryWordAudio(opt.word, replayKey);
                              }
                            }
                          }}
                        >
                          {isOptionCorrect && (
                            <span className="word-extract-done-badge" aria-label="الإجابة الصحيحة">
                              <Check className="w-4 h-4" strokeWidth={2.8} />
                            </span>
                          )}
                          {isOptionWrong && (
                            <span className="word-extract-wrong-badge" aria-label="اختيار خاطئ">
                              <X className="w-4 h-4" strokeWidth={2.8} />
                            </span>
                          )}
                          {isAudioQuizAnswered && (
                            <span className="word-extract-source" dir="rtl">
                              ﴿ {opt.surah} ﴾
                            </span>
                          )}
                          <span className="audio-quiz-choice-word" dir="rtl">
                            {opt.word}
                          </span>
                          <span
                            className={`audio-quiz-choice-compare ${isAudioQuizAnswered ? '' : 'is-placeholder'}`}
                            aria-hidden={!isAudioQuizAnswered}
                          >
                            {isOptLoading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            )}
                            <span>{isOptPlaying ? 'جارٍ النطق...' : 'اسمع للمقارنة'}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div
                    className={`audio-quiz-note ${isAudioQuizAnswered ? 'is-visible' : 'is-empty'}`}
                    role="status"
                    aria-live="polite"
                    aria-hidden={!isAudioQuizAnswered}
                  >
                    {isAudioQuizAnswered
                      ? currentAudioQuizItem.spokenHasTarget
                        ? `الكلمة المنطوقة «${currentAudioQuizItem.spokenWord}» تحتوي على حرف غنة مشدد (${currentAudioQuizItem.targetLetter}) بمقدار حركتين، بخلاف «${currentAudioQuizItem.contrastWord}» (${currentAudioQuizItem.contrastLetter} غير مشددة).`
                        : `الكلمة المنطوقة «${currentAudioQuizItem.spokenWord}» بحرف (${currentAudioQuizItem.contrastLetter}) غير مشددة دون غنة طويلة، بخلاف «${currentAudioQuizItem.contrastWord}» (${currentAudioQuizItem.targetLetter} مشددة بغنة).`
                      : ''}
                  </div>
                </motion.div>

                <motion.div
                  variants={staggerItemVariants}
                  className="controls-row words-unified-controls"
                  id="audio-quiz-controls"
                >
                  <button
                    type="button"
                    className="btn"
                    id="audio-quiz-restart"
                    onClick={() => startAudioQuizSession()}
                  >
                    جولة جديدة
                  </button>
                  <button
                    type="button"
                    className="btn primary"
                    id="audio-quiz-next"
                    disabled={!isAudioQuizAnswered}
                    onClick={handleAudioQuizNext}
                  >
                    {audioQuizIdx < audioQuizSession.length - 1
                      ? 'السؤال التالي'
                      : audioQuizAnsweredCount === audioQuizSession.length
                      ? 'عرض النتيجة'
                      : 'إكمال الأسئلة'}
                  </button>
                </motion.div>
              </>
            )}
          </div>
        </motion.section>
      )}

      {/* TAB 4: LEVEL 3 - APPLY IN QURAN */}
      {activeTab === 'apply' && (
        <motion.section
          key="apply"
          className="panel active"
          id="panel-apply"
          custom={tabDirection}
          variants={panelVariants}
          initial="enter"
          animate="center"
          exit="exit"
        >
          <div className="card" id="card-level3-apply">
            <svg className="card-level1-deco" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <circle cx="100" cy="20" r="52" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.35" />
              <circle cx="100" cy="20" r="38" stroke="currentColor" strokeWidth="1.2" opacity="0.45" />
              <circle cx="100" cy="20" r="22" stroke="currentColor" strokeWidth="1" opacity="0.5" />
              <rect x="76" y="-4" width="48" height="48" rx="6" transform="rotate(45 100 20)" stroke="currentColor" strokeWidth="1" opacity="0.4" />
              <rect x="76" y="-4" width="48" height="48" rx="6" stroke="currentColor" strokeWidth="1" opacity="0.4" />
            </svg>
            <motion.h2 variants={staggerItemVariants} className="intro-heading">
              <span className="ih-row">
                <span className="ih-line"></span>
                <span className="ih-diamond"></span>
                <span className="ih-badge badge-quran" aria-hidden="true">
                  <BookOpen className="ih-badge-icon" />
                </span>
                <span className="ih-text">طبّق داخل القرآن الكريم</span>
                <span className="ih-diamond"></span>
                <span className="ih-line ih-line-r"></span>
              </span>
            </motion.h2>

            <motion.div
              variants={staggerItemVariants}
              className="sub-tabs apply-segmented-group"
              id="apply-sub-tabs"
              role="tablist"
              aria-label="اختر طريقة التطبيق"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeSubTab === 'surah'}
                id="sub-tab-btn-surah"
                className={`sub-tab-btn ${activeSubTab === 'surah' ? 'active' : ''}`}
                onClick={() => setActiveSubTab('surah')}
              >
                {activeSubTab === 'surah' && (
                  <motion.span
                    layoutId="applySubTabPill"
                    className="apply-subtab-pill"
                    transition={{ type: 'spring', stiffness: 520, damping: 41, mass: 0.8 }}
                    aria-hidden="true"
                  />
                )}
                <span className="apply-subtab-label">المصحف الشريف</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeSubTab === 'free'}
                id="sub-tab-btn-free"
                className={`sub-tab-btn ${activeSubTab === 'free' ? 'active' : ''}`}
                onClick={() => setActiveSubTab('free')}
              >
                {activeSubTab === 'free' && (
                  <motion.span
                    layoutId="applySubTabPill"
                    className="apply-subtab-pill"
                    transition={{ type: 'spring', stiffness: 520, damping: 41, mass: 0.8 }}
                    aria-hidden="true"
                  />
                )}
                <span className="apply-subtab-label">آية من اختيارك</span>
              </button>
            </motion.div>

            {activeSubTab === 'surah' && (
              <MushafProgram
                variant="embedded"
                isActive={isActive && activeTab === 'apply' && activeSubTab === 'surah'}
                initialTajweed={true}
                practiceConfig={{
                  targetLetters: ['ن', 'م'],
                  targetMode: 'noon_meem_shaddah',
                  targetLabel: 'النون والميم المشددتين',
                  hitMessage: 'أحسنت! هذا حرف غنة مشدد ✓',
                  missMessage: 'حاول مرة أخرى، هذا ليس نونًا أو ميمًا مشددة',
                  completeSingleMessage: 'ممتاز! وجدت كل النون والميم المشددتين في هذه الصفحة ✓',
                }}
                onPlayChime={playChime}
                onTriggerConfetti={triggerConfetti}
              />
            )}

            <div className={`sub-panel ${activeSubTab === 'free' ? 'active' : ''}`} id="sub-free">
              <motion.div variants={staggerItemVariants} className="apply-free-input-wrap">
                <label className="field-label" htmlFor="free-input">
                  الصق أو اكتب أي آية من القرآن الكريم:
                </label>
                <textarea
                  id="free-input"
                  rows={3}
                  value={freeText}
                  onChange={(e) => setFreeText(e.target.value)}
                  placeholder="مثال: ثُمَّ لَتُسْأَلُنَّ يَوْمَئِذٍ عَنِ النَّعِيمِ"
                ></textarea>
              </motion.div>

              <motion.div variants={staggerItemVariants} className="controls-row" id="free-apply-row">
                <button
                  type="button"
                  className="btn primary"
                  id="free-apply"
                  onClick={() => {
                    const trimmed = freeText.trim();
                    if (!trimmed) {
                      setFreeStatus({ msg: 'اكتب أو الصق آية أولًا', kind: 'bad' });
                      setAppliedFreeText('');
                      setFreeCorrectSet(new Set());
                      return;
                    }
                    setAppliedFreeText(trimmed);
                    setFreeCorrectSet(new Set());
                    setFreeRevealed(false);
                    setFreeStatus({ msg: '', kind: null });
                  }}
                >
                  تطبيق
                </button>
              </motion.div>

              {!appliedFreeText && freeStatus.msg && (
                <motion.div
                  variants={staggerItemVariants}
                  role="status"
                  aria-live="polite"
                  className={`status-line word-extract-feedback ${
                    freeStatus.kind === 'bad' ? 'is-wrong' : 'is-correct-letter'
                  }`}
                  id="free-status"
                >
                  {freeStatus.kind === 'bad' ? (
                    <X className="w-4 h-4 shrink-0" strokeWidth={2.6} />
                  ) : (
                    <Check className="w-4 h-4 shrink-0" strokeWidth={2.6} />
                  )}
                  <span>{freeStatus.msg}</span>
                </motion.div>
              )}

              {appliedFreeText && (
                <>
                  <motion.div variants={staggerItemVariants} className="apply-toolbar-row" id="free-toolbar-row">
                    <div className="instruction">
                      اضغط على <span className="apply-instruction-accent">النون والميم المشددتين</span> في النص
                    </div>

                    <div
                      className={`counter-pill ${
                        freeTotalTargets > 0 && freeCorrectSet.size === freeTotalTargets ? 'is-complete' : ''
                      }`}
                      id="free-counter"
                      aria-live="polite"
                    >
                      وجدت {toArabicDigits(freeCorrectSet.size)} من {toArabicDigits(freeTotalTargets)}
                    </div>
                  </motion.div>

                  <motion.div
                    variants={staggerItemVariants}
                    className={`quran-frame ${
                      freeTotalTargets > 0 && freeCorrectSet.size === freeTotalTargets ? 'is-solved' : ''
                    }`}
                    id="free-frame"
                  >
                    <svg className="tile-deco-pattern" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <circle cx="100" cy="20" r="52" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.35" />
                      <circle cx="100" cy="20" r="38" stroke="currentColor" strokeWidth="1.2" opacity="0.45" />
                      <circle cx="100" cy="20" r="22" stroke="currentColor" strokeWidth="1" opacity="0.5" />
                      <circle cx="100" cy="20" r="8" fill="currentColor" opacity="0.25" />
                      <rect x="76" y="-4" width="48" height="48" rx="6" transform="rotate(45 100 20)" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                      <rect x="76" y="-4" width="48" height="48" rx="6" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                    </svg>
                    <div className="quran-frame-content">
                      <div className="ayah">
                        {freeTokens.map((token, idx) => {
                          if (token.type === 'space') {
                            return <React.Fragment key={idx}> </React.Fragment>;
                          }
                          if (token.type === 'symbol') {
                            return (
                              <span key={idx} className="mushaf-symbol" aria-hidden="true">
                                {token.base + token.extra}
                              </span>
                            );
                          }
                          const isCorrect = freeCorrectSet.has(idx);
                          const isRevealed = freeRevealed && token.isTarget && !isCorrect;
                          const isWrong = freeWrongIdx === idx;

                          return (
                            <span
                              key={idx}
                              id={`free-letter-${idx}`}
                              className={`letter-unit ${isCorrect ? 'correct' : ''} ${
                                isRevealed ? 'revealed' : ''
                              } ${isWrong ? 'wrong' : ''}`}
                              onClick={() => handleFreeLetterClick(token, idx)}
                            >
                              {token.base + token.extra}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>

                  {freeStatus.msg && (
                    <motion.div
                      variants={staggerItemVariants}
                      role="status"
                      aria-live="polite"
                      className={`status-line word-extract-feedback ${
                        freeStatus.kind === 'bad' ? 'is-wrong' : 'is-correct-letter'
                      }`}
                      id="free-status"
                    >
                      {freeStatus.kind === 'bad' ? (
                        <X className="w-4 h-4 shrink-0" strokeWidth={2.6} />
                      ) : (
                        <Check className="w-4 h-4 shrink-0" strokeWidth={2.6} />
                      )}
                      <span>{freeStatus.msg}</span>
                    </motion.div>
                  )}

                  <motion.div variants={staggerItemVariants} className="controls-row" id="free-controls">
                    <button
                      type="button"
                      className="btn"
                      id="free-reveal"
                      onClick={() => setFreeRevealed(true)}
                    >
                      إظهار الحل
                    </button>
                  </motion.div>
                </>
              )}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
};
