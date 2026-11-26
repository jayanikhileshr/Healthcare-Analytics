import React from 'react';
import { Presentation } from 'lucide-react';

interface TopNavProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  onOpenPresenter: () => void;
}

const NAV_ITEMS = [
  { id: 'executive-brief', label: 'Executive Brief' },
  { id: 'cross-domain-evidence', label: 'Evidence' },
  { id: 'data-explorer', label: 'Data Explorer' },
  { id: 'governance-privacy', label: 'Governance' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeSection,
  onNavigate,
  onOpenPresenter,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#executive-brief"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('executive-brief');
          }}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0D9488]"
        >
          Healthcare Analytics Decision Brief
        </a>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav
          aria-label="Briefing sections"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                }}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  isActive
                    ? 'text-[#0F172A] border-[#0D9488]'
                    : 'text-slate-600 border-transparent hover:text-[#0F172A] hover:border-slate-300'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenPresenter}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
          >
            <Presentation className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>3-Min Briefing</span>
          </button>
        </div>
      </div>
    </header>
  );
};
