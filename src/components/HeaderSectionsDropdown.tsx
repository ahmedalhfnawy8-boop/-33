import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, LayoutGrid, Search, X, type LucideIcon } from 'lucide-react';
import type { AppView } from '../App';
import {
  normalizeArabicQuery,
  PROGRAM_CATEGORIES,
  type ProgramCategoryId,
} from '../data/programCatalog';
import { prefetchProgram } from '../utils/programPrefetch';
import { ProgramEmblem } from './ProgramEmblem';

export interface PlatformSectionItem {
  id: AppView;
  category: ProgramCategoryId;
  domId: string;
  label: string;
  keywords?: string;
  icon: LucideIcon;
}

interface HeaderSectionsDropdownProps {
  currentView: AppView;
  sections: ReadonlyArray<PlatformSectionItem>;
  onSelectView: (view: AppView) => void;
  onPrewarmView?: (view: AppView) => void;
}

export const HeaderSectionsDropdown: React.FC<HeaderSectionsDropdownProps> = ({
  currentView,
  sections,
  onSelectView,
  onPrewarmView,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery('');
    }
  }, [open]);

  const groupedSections = useMemo(() => {
    const normalizedQuery = normalizeArabicQuery(query);
    return PROGRAM_CATEGORIES.map((category) => {
      const items = sections.filter((section) => {
        if (section.category !== category.id) return false;
        if (!normalizedQuery) return true;
        const haystack = normalizeArabicQuery(`${section.label} ${section.keywords || ''}`);
        return haystack.includes(normalizedQuery);
      });
      return { category, items };
    }).filter((group) => group.items.length > 0);
  }, [query, sections]);

  return (
    <div className="header-sections-dropdown-container" ref={dropdownRef}>
      <button
        type="button"
        id="header-sections-btn"
        className={`header-nav-btn header-sections-trigger ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="قائمة الأقسام"
      >
        <LayoutGrid className="header-nav-icon w-4 h-4" strokeWidth={2.1} aria-hidden="true" />
        <span className="header-nav-label">الأقسام</span>
        <ChevronDown
          className={`header-sections-chevron ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial="closed"
            animate="open"
            exit="closed"
            variants={{
              closed: {
                opacity: 0,
                y: -12,
                scale: 0.94,
                transition: {
                  duration: 0.14,
                  ease: [0.4, 0, 1, 1],
                },
              },
              open: {
                opacity: 1,
                y: 0,
                scale: 1,
                transition: {
                  type: 'spring',
                  stiffness: 430,
                  damping: 28,
                  mass: 0.78,
                },
              },
            }}
            className="topic-dropdown-wrapper header-sections-dropdown-wrapper"
            role="menu"
            aria-label="أقسام المنصة"
          >
            <span className="topic-dropdown-caret" aria-hidden="true" />

            <div className="topic-dropdown-menu">
              <div className="header-sections-search-wrap">
                <Search className="header-sections-search-icon" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="search"
                  className="header-sections-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث عن برنامج أو قسم..."
                  aria-label="ابحث عن برنامج أو قسم"
                />
                {query.trim().length > 0 && (
                  <button
                    type="button"
                    className="header-sections-search-clear"
                    aria-label="مسح البحث"
                    onClick={() => {
                      setQuery('');
                      searchInputRef.current?.focus();
                    }}
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="header-sections-groups">
                {groupedSections.length === 0 ? (
                  <p className="header-sections-empty">لا توجد أقسام مطابقة لبحثك</p>
                ) : (
                  groupedSections.map(({ category, items }, groupIndex) => {
                    const gridColsClass =
                      items.length === 1
                        ? 'is-cols-1'
                        : items.length === 3
                          ? 'is-cols-3'
                          : 'is-cols-2';

                    return (
                      <div
                        key={category.id}
                        className={`header-sections-group ${groupIndex > 0 ? 'has-divider' : ''}`}
                        role="group"
                        aria-label={category.label}
                      >
                        <div className="header-sections-group-header">
                          <span className="header-sections-group-title">{category.label}</span>
                        </div>

                        <div className={`header-sections-grid ${gridColsClass}`}>
                          {items.map((section) => {
                            const Icon = section.icon;
                            const isActive = currentView === section.id;
                            return (
                              <button
                                key={section.id}
                                type="button"
                                id={section.domId}
                                role="menuitem"
                                aria-current={isActive ? 'page' : undefined}
                                className={`header-sections-grid-item ${isActive ? 'is-active' : ''}`}
                                onMouseEnter={() => {
                                  prefetchProgram(section.id);
                                  onPrewarmView?.(section.id);
                                }}
                                onFocus={() => {
                                  prefetchProgram(section.id);
                                  onPrewarmView?.(section.id);
                                }}
                                onPointerDown={() => {
                                  prefetchProgram(section.id);
                                  onPrewarmView?.(section.id);
                                }}
                                onClick={() => {
                                  setOpen(false);
                                  onSelectView(section.id);
                                }}
                              >
                                <span className="header-sections-item-main">
                                  <span className="header-sections-item-icon is-emblem" aria-hidden="true">
                                    {section.id !== 'home' ? (
                                      <ProgramEmblem programId={section.id} size={28} />
                                    ) : (
                                      <Icon className="w-4 h-4" strokeWidth={isActive ? 2.25 : 2} />
                                    )}
                                  </span>
                                  <span className="header-sections-item-title truncate">
                                    {section.label}
                                  </span>
                                </span>
                                {isActive && (
                                  <Check className="header-sections-item-check" aria-label="القسم الحالي" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
