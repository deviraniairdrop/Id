import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { SCHOOL_PROFILE } from '../data/schoolData';

interface HeaderProps {
  onOpenDesk: (tab: 'chat' | 'voice') => void;
}

const NAV_LINKS = [
  { href: '#about', label: 'About' },
  { href: '#academics', label: 'Academics' },
  { href: '#campus', label: 'Campus' },
  { href: '#admissions', label: 'Admissions' },
  { href: '#contact', label: 'Contact' },
];

export function Header({ onOpenDesk }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#FAFAF8]/95 backdrop-blur-sm border-b border-[#E2E0D8]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 lg:h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Single clean brand wordmark */}
        <a
          href="#top"
          className="font-serif text-xl font-semibold tracking-tight text-[#162B49] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#162B49]"
        >
          {SCHOOL_PROFILE.name}
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#565A64]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-[#181A1F] transition-colors duration-150 whitespace-nowrap shrink-0 underline-offset-8 hover:underline decoration-[#9A7434]/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#162B49]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenDesk('chat')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-[#162B49] hover:bg-[#0F1F36] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#162B49]"
          >
            Admissions Desk
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-[#181A1F] hover:bg-[#F2F1EC] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E2E0D8] bg-[#FAFAF8] px-6 py-4 space-y-2">
          <nav aria-label="Mobile navigation" className="flex flex-col">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-base font-medium text-[#181A1F] border-b border-[#E2E0D8]/70 last:border-b-0"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="pt-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenDesk('chat');
              }}
              className="w-full py-3 px-4 text-sm font-medium text-white bg-[#162B49] rounded-md"
            >
              Chat with AI Advisor
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenDesk('voice');
              }}
              className="w-full py-3 px-4 text-sm font-medium text-[#162B49] bg-[#F2F1EC] rounded-md border border-[#E2E0D8]"
            >
              Start Live Voice Call
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
