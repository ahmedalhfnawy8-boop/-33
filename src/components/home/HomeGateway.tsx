import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CalendarDays,
  ClipboardCheck,
  Gamepad2,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  normalizeArabicQuery,
  PROGRAM_CATALOG,
  PROGRAM_CATEGORIES,
  type AcademyProgramView,
  type ProgramCategoryId,
} from '../../data/programCatalog';
import { INITIAL_MUSHAF_SURAHS, toArabicDigits, TOTAL_MUSHAF_PAGES } from '../../utils/mushafData';
import { prefetchProgram } from '../../utils/programPrefetch';
import { ProgramEmblem } from '../ProgramEmblem';
import { getCachedBooksSummary } from '../books/booksStorage';
import {
  getTodayDayId,
  timeToMinutes,
  useWeeklySchedule,
  type ScheduleSession,
} from '../schedule/scheduleStore';
import { getConnect4GamesSummary } from '../games/ConnectFourGame';
import { useStudentsDirectory } from '../students/studentStore';
import { hasSubstantiveReportContent, useSessionReport } from '../reports/reportStore';

import whiteboardStudioArt from '../../assets/images/card_studio_whiteboard_1797333726473.jpg';
import gamesStudioArt from '../../assets/images/card_studio_games_1797333726332.jpg';

export type { AcademyProgramView } from '../../data/programCatalog';

interface HomeGatewayProps {
  onNavigate: (view: AcademyProgramView) => void;
  onPrewarmView?: (view: AcademyProgramView) => void;
  resetSignal?: number;
}

type HomeFilterCategory = 'all' | ProgramCategoryId;

const MUSHAF_LAST_PAGE_KEY = 'talakah_mushaf_last_page_v1';

const BAND_GRID_CLASS: Record<ProgramCategoryId, string> = {
  learning: 'is-cols-auto-4',
  spaces: 'is-cols-2 is-featured',
  management: 'is-cols-auto-3',
};

const FEATURED_STUDIO_ARTWORK: Partial<Record<AcademyProgramView, { src: string; alt: string }>> = {
  whiteboard: {
    src: whiteboardStudioArt,
    alt: 'السبورة التفاعلية الزجاجية مع القلم الذكي والمسطرة',
  },
  games: {
    src: gamesStudioArt,
    alt: 'لوح لعبة التحدي الذهني أربعة في صف',
  },
};

function formatTimeArabic12(hhmm: string): string {
  const [hStr, mStr] = (hhmm || '16:00').split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const period = h >= 12 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const minPadded = String(m).padStart(2, '0');
  return `${toArabicDigits(h12)}:${toArabicDigits(minPadded)} ${period}`;
}

function getSavedMushafPosition(): { pageNum: number; surahName: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MUSHAF_LAST_PAGE_KEY);
    if (!raw) return null;
    const pageNum = Number.parseInt(raw, 10);
    if (!Number.isFinite(pageNum) || pageNum < 1 || pageNum > TOTAL_MUSHAF_PAGES) {
      return null;
    }
    let surahName = INITIAL_MUSHAF_SURAHS[0]?.name || 'الفاتحة';
    for (const s of INITIAL_MUSHAF_SURAHS) {
      if (s.startPage <= pageNum) {
        surahName = s.name;
      } else {
        break;
      }
    }
    return { pageNum, surahName };
  } catch {
    return null;
  }
}

export const HomeGateway: React.FC<HomeGatewayProps> = ({
  onNavigate,
  onPrewarmView,
  resetSignal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<HomeFilterCategory>('all');
  const [failedMedia, setFailedMedia] = useState<Partial<Record<AcademyProgramView, boolean>>>({});

  useEffect(() => {
    setSearchQuery('');
    setActiveCategory('all');
  }, [resetSignal]);

  const scheduleSessions = useWeeklySchedule();
  const studentsDirectory = useStudentsDirectory();
  const { draft: reportDraft, history: reportHistory } = useSessionReport();

  const savedMushafPos = getSavedMushafPosition();
  const booksSummary = getCachedBooksSummary();
  const gamesSummary = getConnect4GamesSummary();

  const scheduleSummary = useMemo(() => {
    if (scheduleSessions.length === 0) {
      return { totalCount: 0, todayCount: 0, upcoming: null as ScheduleSession | null };
    }
    const todayId = getTodayDayId();
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const todaySessions = scheduleSessions
      .filter((s) => s.day === todayId)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    const upcoming =
      todaySessions.find(
        (s) => s.status === 'scheduled' && timeToMinutes(s.startTime) + s.durationMin >= nowMins
      ) ?? null;

    return {
      totalCount: scheduleSessions.length,
      todayCount: todaySessions.length,
      upcoming,
    };
  }, [scheduleSessions]);

  const hasDraftReportContent = useMemo(
    () => hasSubstantiveReportContent(reportDraft),
    [reportDraft]
  );

  const visibleBands = useMemo(() => {
    const normalizedQuery = normalizeArabicQuery(searchQuery);

    return PROGRAM_CATEGORIES.filter(
      (cat) => activeCategory === 'all' || cat.id === activeCategory
    )
      .map((category) => {
        const items = PROGRAM_CATALOG.filter((item) => {
          if (item.category !== category.id) return false;
          if (!normalizedQuery) return true;
          const haystack = normalizeArabicQuery(
            `${item.label} ${item.description} ${item.keywords} ${category.label}`
          );
          return haystack.includes(normalizedQuery);
        });
        return { category, items };
      })
      .filter((band) => band.items.length > 0);
  }, [activeCategory, searchQuery]);

  const prewarmCard = (view: AcademyProgramView) => {
    prefetchProgram(view);
    onPrewarmView?.(view);
  };

  const handleMediaError = (id: AcademyProgramView) => {
    setFailedMedia((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const renderInlineMeta = (id: AcademyProgramView) => {
    if (id === 'mushaf' && savedMushafPos) {
      return (
        <span className="home-card-meta">
          <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {savedMushafPos.pageNum > 1
              ? `أكمل من سورة ${savedMushafPos.surahName} · ص ${toArabicDigits(savedMushafPos.pageNum)}`
              : `آخر موضع: سورة ${savedMushafPos.surahName} · ص ${toArabicDigits(savedMushafPos.pageNum)}`}
          </span>
        </span>
      );
    }

    if (id === 'books' && booksSummary && booksSummary.count > 0 && booksSummary.lastBookTitle) {
      return (
        <span className="home-card-meta">
          <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {booksSummary.lastBookTitle}
            {booksSummary.lastBookPage ? ` · ص ${toArabicDigits(booksSummary.lastBookPage)}` : ''}
          </span>
        </span>
      );
    }

    if (id === 'schedule' && scheduleSummary.totalCount > 0) {
      return (
        <span className="home-card-meta">
          <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {scheduleSummary.upcoming
              ? `اليوم ${toArabicDigits(scheduleSummary.todayCount)} · القادمة: ${scheduleSummary.upcoming.studentName} (${formatTimeArabic12(scheduleSummary.upcoming.startTime)})`
              : scheduleSummary.todayCount > 0
                ? `اليوم ${toArabicDigits(scheduleSummary.todayCount)} · إجمالي ${toArabicDigits(scheduleSummary.totalCount)} حصة`
                : `${toArabicDigits(scheduleSummary.totalCount)} حصة أسبوعياً`}
          </span>
        </span>
      );
    }

    if (id === 'students' && studentsDirectory.length > 0) {
      const latestStudent = studentsDirectory[0]?.name;
      return (
        <span className="home-card-meta">
          <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {`${toArabicDigits(studentsDirectory.length)} ${studentsDirectory.length === 1 ? 'طالب' : 'طلاب'}`}
            {latestStudent ? ` · آخر متابعة: ${latestStudent}` : ''}
          </span>
        </span>
      );
    }

    if (id === 'reports') {
      if (hasDraftReportContent && reportHistory.length > 0) {
        const draftLabel = reportDraft.studentName.trim() || 'حصة حالية';
        return (
          <span className="home-card-meta">
            <ClipboardCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{`مسودة: ${draftLabel} · ${toArabicDigits(reportHistory.length)} محفوظ`}</span>
          </span>
        );
      }
      if (hasDraftReportContent) {
        const draftLabel = reportDraft.studentName.trim();
        return (
          <span className="home-card-meta">
            <ClipboardCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{draftLabel ? `مسودة نشطة: ${draftLabel}` : 'مسودة تقرير قيد التوثيق'}</span>
          </span>
        );
      }
      if (reportHistory.length > 0) {
        const latestStudent = reportHistory[0]?.studentName?.trim();
        return (
          <span className="home-card-meta">
            <ClipboardCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {`${toArabicDigits(reportHistory.length)} ${reportHistory.length === 1 ? 'تقرير محفوظ' : 'تقارير محفوظة'}`}
              {latestStudent ? ` · ${latestStudent}` : ''}
            </span>
          </span>
        );
      }
    }

    if (id === 'games' && gamesSummary.totalGames > 0) {
      return (
        <span className="home-card-meta">
          <Gamepad2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {`مكتمل ${toArabicDigits(gamesSummary.totalGames)} جولة · فوز الأزرق ${toArabicDigits(gamesSummary.p1Wins)}`}
          </span>
        </span>
      );
    }

    return null;
  };

  return (
    <main id="platform-home">
      <section className="home-hero">
        <h1 className="home-hero-title">اختر البرنامج للبدء</h1>

        <div className="home-toolbar" role="region" aria-label="تصفية والبحث عن البرامج">
          <div className="home-search-field">
            <Search className="home-search-icon" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن برنامج..."
              aria-label="ابحث عن برنامج"
              className="home-search-input"
            />
            {searchQuery.trim().length > 0 && (
              <button
                type="button"
                className="home-search-clear"
                aria-label="مسح البحث"
                onClick={() => setSearchQuery('')}
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="home-filter-tabs" role="tablist" aria-label="تصفية حسب القسم">
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              className={`home-filter-tab ${activeCategory === 'all' ? 'is-active' : ''}`}
              onClick={() => setActiveCategory('all')}
            >
              الكل
            </button>
            {PROGRAM_CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === category.id}
                className={`home-filter-tab ${activeCategory === category.id ? 'is-active' : ''}`}
                onClick={() => setActiveCategory(category.id)}
              >
                {category.shortLabel}
              </button>
            ))}
          </div>
        </div>
      </section>

      {visibleBands.length === 0 ? (
        <div className="home-empty-state">
          <p className="home-empty-text">لا توجد برامج مطابقة للبحث الحالي</p>
          <button
            type="button"
            className="home-empty-reset-btn"
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('all');
            }}
          >
            إظهار جميع البرامج
          </button>
        </div>
      ) : (
        <div className="home-bands-stack">
          {visibleBands.map(({ category, items }) => {
            const isFeaturedRow = category.id === 'spaces';

            return (
              <section
                key={category.id}
                id={`gateway-portal-${category.id}`}
                className="home-band"
                aria-labelledby={`band-title-${category.id}`}
              >
                <header className="home-band-header">
                  <h2 id={`band-title-${category.id}`} className="home-band-title">
                    {category.label}
                  </h2>
                  <span className="home-band-sep" aria-hidden="true">
                    ·
                  </span>
                  <p className="home-band-desc">{category.description}</p>
                </header>

                <div className={`home-band-grid ${BAND_GRID_CLASS[category.id]}`}>
                  {items.map((item) => {
                    const featuredArtwork = isFeaturedRow
                      ? FEATURED_STUDIO_ARTWORK[item.id]
                      : undefined;
                    const imageFailed = Boolean(failedMedia[item.id]);

                    return (
                      <button
                        key={item.id}
                        type="button"
                        id={item.cardDomId}
                        className={`home-card ${item.cardThemeClass} ${
                          featuredArtwork ? 'is-featured-card is-featured-split' : ''
                        }`.trim()}
                        onMouseEnter={() => prewarmCard(item.id)}
                        onFocus={() => prewarmCard(item.id)}
                        onPointerDown={() => prewarmCard(item.id)}
                        onClick={() => onNavigate(item.id)}
                      >
                        <div className="home-card-body">
                          <div className="home-card-head">
                            <span className="home-card-emblem" aria-hidden="true">
                              <ProgramEmblem
                                programId={item.id}
                                size={featuredArtwork ? 44 : 48}
                              />
                            </span>
                            <span className="home-card-title">{item.label}</span>
                            <ArrowLeft
                              className="home-card-arrow"
                              strokeWidth={2.2}
                              aria-hidden="true"
                            />
                          </div>

                          <p className="home-card-desc">{item.description}</p>

                          {renderInlineMeta(item.id)}
                        </div>

                        {featuredArtwork && (
                          <div className="home-card-side-media">
                            {!imageFailed ? (
                              <img
                                src={featuredArtwork.src}
                                alt={featuredArtwork.alt}
                                loading="eager"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className="home-card-media-img"
                                onError={() => handleMediaError(item.id)}
                              />
                            ) : (
                              <div className="home-card-media-fallback" aria-hidden="true">
                                <ProgramEmblem programId={item.id} size={56} />
                              </div>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
};

export default HomeGateway;
