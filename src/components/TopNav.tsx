import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { Language } from '../types/archive';
import { UI_STRINGS } from '../lib/i18n';

export type ActiveSection = 'atlas' | 'centuries' | 'database' | 'debates' | 'completeness' | 'archive';

interface TopNavProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  onOpenSubmit: () => void;
  lang: Language;
}

export function TopNav({
  activeSection,
  onSelectSection,
  onOpenSubmit,
  lang,
}: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = UI_STRINGS[lang];

  const navItems: { id: ActiveSection; label: string }[] = [
    { id: 'atlas', label: t.navAtlas },
    { id: 'centuries', label: t.navCenturies },
    { id: 'database', label: t.navDatabase },
    { id: 'debates', label: t.navDebates },
    { id: 'completeness', label: t.navCompleteness },
    { id: 'archive', label: t.navArchive },
  ];

  const handleNav = (id: ActiveSection) => {
    onSelectSection(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#F8F6F1]/95 backdrop-blur-sm border-b border-[#DDD7CB]">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('atlas')}
          className="font-serif text-lg sm:text-xl lg:text-2xl font-semibold tracking-tight text-[#1C1917] hover:text-[#7C2D12] transition-colors whitespace-nowrap truncate max-w-[195px] sm:max-w-none shrink text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
        >
          {t.brand}
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] ${
                  active
                    ? 'text-[#1C1917] border-[#7C2D12]'
                    : 'text-[#57534E] border-transparent hover:text-[#1C1917] hover:border-[#D6CEBE]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu trigger */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSubmit}
            className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-[#F8F6F1] bg-[#7C2D12] hover:bg-[#9A3412] rounded transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            {t.ctaSubmit}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 text-[#1C1917] hover:bg-[#EFECE4] rounded transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#DDD7CB] bg-[#F8F6F1] px-4 py-3 flex flex-col gap-1"
        >
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`text-left px-3 py-2.5 text-sm font-medium rounded min-h-[44px] ${
                  active
                    ? 'bg-[#EFECE4] text-[#7C2D12]'
                    : 'text-[#44403C] hover:bg-[#EFECE4]/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
