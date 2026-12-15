import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import {
  READING_DROPDOWN_STAGES,
  getReadingUnitById,
} from '../../data/platformCurriculum';
import { normalizeArabicQuery } from '../../data/programCatalog';
import { playTabSwitch } from '../../utils/feedbackEffects';

interface ReadingUnitsDropdownProps {
  currentUnitId: string;
  currentSubTab?: string;
  currentFilterType?: string;
  onSelectUnit: (unitId: string, subTab: string, filterType?: string) => void;
}

export const ReadingUnitsDropdown: React.FC<ReadingUnitsDropdownProps> = ({
  currentUnitId,
  onSelectUnit,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [query, setQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const normalizedUnitId = getReadingUnitById(currentUnitId).id;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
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
    if (!dropdownOpen) {
      setQuery('');
    }
  }, [dropdownOpen]);

  const filteredStages = useMemo(() => {
    const normalizedQuery = normalizeArabicQuery(query);
    if (!normalizedQuery) return READING_DROPDOWN_STAGES;

    return READING_DROPDOWN_STAGES.map((stage) => {
      const items = stage.items.filter((item) => {
        const haystack = normalizeArabicQuery(
          `${item.shortTitle} ${item.subtitle} ${item.symbol} ${stage.title}`
        );
        return haystack.includes(normalizedQuery);
      });
      return { ...stage, items };
    }).filter((stage) => stage.items.length > 0);
  }, [query]);

  return (
    <div className="topic-switcher-container" ref={dropdownRef}>
      <button
        type="button"
        id="reading-units-selector-btn"
        className={`topic-switcher-btn ${dropdownOpen ? 'is-open' : ''}`}
        onClick={() => setDropdownOpen((prev) => !prev)}
        aria-expanded={dropdownOpen}
        aria-haspopup="menu"
        aria-label="قائمة الأقسام الرئيسية"
      >
        <span className="topic-switcher-text">الأقسام الرئيسية</span>
        <ChevronDown
          className={`topic-switcher-chevron ${dropdownOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {dropdownOpen && (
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
            className="topic-dropdown-wrapper header-sections-dropdown-wrapper reading-units-dropdown-wrapper"
            role="menu"
            aria-label="فهرس التدريبات ومنهج نور البيان"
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
                  placeholder="ابحث في التدريبات أو منهج نور البيان..."
                  aria-label="ابحث في التدريبات أو منهج نور البيان"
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

              <div className="header-sections-groups reading-units-stages-scroll">
                {filteredStages.length === 0 ? (
                  <p className="header-sections-empty">لا توجد وحدات أو تدريبات مطابقة لبحثك</p>
                ) : (
                  filteredStages.map((stage, stageIndex) => {
                    const gridColsClass = stage.items.length === 1 ? 'is-cols-1' : 'is-cols-2';
                    return (
                      <section
                        key={stage.id}
                        className={`header-sections-group reading-dropdown-stage-group is-${stage.id} ${stageIndex > 0 ? 'has-divider' : ''}`}
                        aria-label={stage.title}
                      >
                        <header className="header-sections-group-header reading-dropdown-stage-header">
                          <span className="header-sections-group-title reading-dropdown-stage-title">
                            {stage.title}
                          </span>
                          <span className="reading-dropdown-stage-count">{stage.badge}</span>
                        </header>

                        <div className={`header-sections-grid ${gridColsClass} reading-units-dropdown-list`}>
                          {stage.items.map((item) => {
                            const isSelected = item.unitId === normalizedUnitId;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                role="menuitem"
                                aria-current={isSelected ? 'page' : undefined}
                                className={`header-sections-grid-item reading-unit-dropdown-item ${isSelected ? 'is-active' : ''}`}
                                onClick={() => {
                                  onSelectUnit(item.unitId, item.subTab, item.filterType);
                                  setDropdownOpen(false);
                                  playTabSwitch();
                                }}
                              >
                                <span className="header-sections-item-main reading-unit-item-main">
                                  <span className="reading-unit-item-symbol" aria-hidden="true">
                                    {item.symbol}
                                  </span>
                                  <span className="reading-unit-item-copy">
                                    <span className="header-sections-item-title truncate">
                                      {item.shortTitle}
                                    </span>
                                    <span className="reading-unit-item-order">{item.subtitle}</span>
                                  </span>
                                </span>
                                {isSelected && (
                                  <Check
                                    className="header-sections-item-check"
                                    aria-label="القسم الحالي"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </section>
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

export default ReadingUnitsDropdown;
