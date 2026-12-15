import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { TAJWEED_TOPICS } from './tajweedConfig';
import { playTabSwitch } from '../../utils/feedbackEffects';
import { prefetchTajweedTopic } from '../../utils/programPrefetch';
import { toArabicDigits } from '../../utils/mushafData';

interface TajweedTopicDropdownProps {
  currentTopic: string;
  onSelectTopic: (topicId: string) => void;
}

const TAJWEED_TOPIC_HINTS: Record<string, string> = {
  lathawiya: 'ث · ذ · ظ — المخارج والنطق',
  noon_meem: 'نّ · مّ — الغنة بمقدار حركتين',
  qalqalah: 'ق · ط · ب · ج · د — الصغرى والكبرى',
  noon_sakinah: 'إظهار · إدغام · إقلاب · إخفاء',
};

export const TajweedTopicDropdown: React.FC<TajweedTopicDropdownProps> = ({
  currentTopic,
  onSelectTopic,
}) => {
  const [topicDropdownOpen, setTopicDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setTopicDropdownOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setTopicDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <div className="topic-switcher-container" ref={dropdownRef}>
      <button
        type="button"
        id="topic-selector-btn"
        className={`topic-switcher-btn ${topicDropdownOpen ? 'is-open' : ''}`}
        onClick={() => setTopicDropdownOpen((prev) => !prev)}
        aria-expanded={topicDropdownOpen}
        aria-haspopup="menu"
        aria-label="قائمة أبواب التجويد"
      >
        <span className="topic-switcher-text">أبواب التجويد</span>
        <ChevronDown
          className={`topic-switcher-chevron ${topicDropdownOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {topicDropdownOpen && (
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
            className="topic-dropdown-wrapper header-sections-dropdown-wrapper tajweed-topic-dropdown-wrapper"
            role="menu"
            aria-label="فهرس أبواب التجويد"
          >
            <span className="topic-dropdown-caret" aria-hidden="true" />

            <div className="topic-dropdown-menu">
              <div className="header-sections-groups">
                <section
                  className="header-sections-group"
                  aria-label="أبواب التجويد التفاعلية"
                >
                  <header className="header-sections-group-header tajweed-dropdown-header">
                    <span className="header-sections-group-title">أبواب التجويد</span>
                    <span className="reading-dropdown-stage-count">٤ أبواب</span>
                  </header>

                  <div className="header-sections-grid is-cols-2 tajweed-dropdown-grid">
                    {TAJWEED_TOPICS.map((topic, index) => {
                      const isSelected = topic.id === currentTopic;
                      const hint = TAJWEED_TOPIC_HINTS[topic.id] ?? topic.lessonNum;
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          role="menuitem"
                          aria-current={isSelected ? 'page' : undefined}
                          className={`header-sections-grid-item reading-unit-dropdown-item tajweed-dropdown-item ${isSelected ? 'is-active' : ''}`}
                          onMouseEnter={() => prefetchTajweedTopic(topic.id)}
                          onFocus={() => prefetchTajweedTopic(topic.id)}
                          onPointerDown={() => prefetchTajweedTopic(topic.id)}
                          onClick={() => {
                            onSelectTopic(topic.id);
                            setTopicDropdownOpen(false);
                            playTabSwitch();
                          }}
                        >
                          <span className="header-sections-item-main reading-unit-item-main">
                            <span className="tajweed-topic-num-badge" aria-hidden="true">
                              {toArabicDigits(index + 1)}
                            </span>
                            <span className="reading-unit-item-copy">
                              <span className="header-sections-item-title truncate">
                                {topic.title}
                              </span>
                              <span className="reading-unit-item-order">{hint}</span>
                            </span>
                          </span>
                          {isSelected && (
                            <Check
                              className="header-sections-item-check"
                              aria-label="الدرس الحالي"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
