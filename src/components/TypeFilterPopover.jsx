import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';

const TypeFilterPopover = ({
  isOpen,
  onClose,
  subcategories,
  selectedSubcategories,
  onApply,
  onClear,
  loading = false,
  buttonRef = null,
  isPerfumesCategory = false,
  selectedSeason = null,
  onSeasonChange = null,
}) => {
  const [localSelected, setLocalSelected] = useState([]);
  const [localSeason, setLocalSeason] = useState(null);
  const popoverRef = useRef(null);

  const seasons = [
    { id: 'summer', label: '🌿 صيفي', value: 'summer' },
    { id: 'winter', label: '🔥 شتوي', value: 'winter' },
    { id: 'autumn', label: '🍂 خريفي', value: 'autumn' },
    { id: 'spring', label: '🌸 ربيعي', value: 'spring' },
  ];

  useEffect(() => {
    setLocalSelected(selectedSubcategories);
    setLocalSeason(selectedSeason);
  }, [isOpen, selectedSubcategories, selectedSeason]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target) &&
        buttonRef?.current &&
        !buttonRef.current.contains(e.target)
      ) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose, buttonRef]);

  const handleToggleSubcategory = (subcategoryId) => {
    setLocalSelected((prev) => {
      const index = prev.indexOf(subcategoryId);
      if (index > -1) {
        return prev.filter((id) => id !== subcategoryId);
      } else {
        return [...prev, subcategoryId];
      }
    });
  };

  const handleApply = () => {
    onApply(localSelected);
    if (isPerfumesCategory && onSeasonChange) {
      onSeasonChange(localSeason);
    }
    onClose();
  };

  const handleClear = () => {
    setLocalSelected([]);
    if (isPerfumesCategory && onSeasonChange) {
      onSeasonChange(null);
    }
    onClear();
    onClose();
  };

  const handleSeasonClick = (seasonValue) => {
    // Toggle: if clicking the same season, deselect it
    if (localSeason === seasonValue) {
      setLocalSeason(null);
    } else {
      setLocalSeason(seasonValue);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={popoverRef}
          initial={{ opacity: 0, scale: 0.95, y: -8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -8 }}
          transition={{ type: 'spring', damping: 20, stiffness: 300 }}
          className="type-filter-popover"
        >
          {/* Popover Header */}
          <div className="type-filter-popover-header">
            <h3 className="type-filter-popover-title">تصفية حسب النوع</h3>
          </div>

          {/* Popover Content */}
          <div className="type-filter-popover-content">
            {loading ? (
              <div className="type-filter-popover-loading">
                <div className="inline-block w-6 h-6 rounded-full border-2 border-pink-200 border-t-pink-500 animate-spin"></div>
              </div>
            ) : (
              <>
                {/* Subcategories or Perfume Types */}
                {subcategories.length > 0 ? (
                  <div className="type-filter-popover-chips-grid">
                    {subcategories.map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => handleToggleSubcategory(sub.id)}
                        className={`type-filter-popover-chip ${
                          localSelected.includes(sub.id)
                            ? 'type-filter-popover-chip-selected'
                            : ''
                        }`}
                      >
                        {sub.name_ar || sub.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="type-filter-popover-empty">
                    لا توجد أنواع متاحة
                  </div>
                )}

                {/* Season Filter - Only for Perfumes */}
                {isPerfumesCategory && (
                  <div className="mt-4 pt-4 border-t border-pink-200">
                    <h3 className="text-xs font-semibold mb-2" style={{ color: 'rgb(255, 182, 217)' }}>اختيار الموسم</h3>
                    <div className="flex gap-2 flex-wrap">
                      {seasons.map(season => (
                        <button
                          key={season.id}
                          onClick={() => handleSeasonClick(season.value)}
                          className={`text-xs ${
                            localSeason === season.value
                              ? 'gradient-bg text-white font-bold rounded-full px-2 py-1'
                              : 'border border-[#FF2F92]/30 text-[#5A3E55] hover:bg-[#FF2F92]/10 hover:border-[#FF2F92]/60 rounded-full px-2 py-1 font-semibold'
                          }`}
                          style={localSeason !== season.value && (season.value === 'autumn' || season.value === 'spring') ? { color: 'rgb(255, 182, 217)' } : {}}
                        >
                          {season.value === 'summer' && localSeason !== season.value ? (
                            <span style={{ color: 'rgb(255, 182, 217)' }}>🌿 صيفي</span>
                          ) : season.value === 'winter' && localSeason !== season.value ? (
                            <>
                              🔥 <span style={{ color: 'rgb(255, 182, 217)' }}>شتوي</span>
                            </>
                          ) : (
                            season.label
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Popover Footer */}
          <div className="type-filter-popover-footer">
            <Button
              onClick={handleClear}
              variant="outline"
              className="type-filter-popover-clear-btn"
            >
              ❌ مسح
            </Button>
            <Button
              onClick={handleApply}
              disabled={loading}
              className="type-filter-popover-apply-btn"
            >
              ✅ تطبيق
            </Button>
          </div>

          {/* Arrow */}
          <div className="type-filter-popover-arrow" />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default TypeFilterPopover;
