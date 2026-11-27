import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { BrandMark } from './BrandMark';

export const TopBar: React.FC = () => {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Projects', to: '/projects' },
    { label: 'Services', to: '/services' },
    { label: 'About', to: '/about' },
    { label: 'Contact', to: '/contact' },
  ];

  const isActive = (path: string) =>
    location.pathname === path || (path === '/projects' && location.pathname.startsWith('/projects/'));

  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-40 bg-[#FAF6F6]/90 dark:bg-[#170000]/90 backdrop-blur-md border-b border-[#690000]/15 dark:border-[#AA0000]/25 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Lockup (Logo + Temple Sylvester + small Twinstamedia) */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="hover:opacity-95 transition-opacity shrink-0"
        >
          <BrandMark size="sm" />
        </Link>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#6E4A4A] dark:text-[#C5AAAA]"
        >
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`whitespace-nowrap shrink-0 transition-colors duration-150 relative py-1 ${
                isActive(item.to)
                  ? 'text-[#170000] dark:text-[#F7F2F2]'
                  : 'hover:text-[#690000] dark:hover:text-[#F7F2F2]'
              }`}
            >
              {item.label}
              {isActive(item.to) && (
                <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#AA0000]" />
              )}
            </Link>
          ))}
        </nav>

        {/* Zone 3: Theme Toggle + Primary CTA */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="h-10 px-3 inline-flex items-center gap-2 rounded-lg border border-[#690000]/20 dark:border-[#AA0000]/35 bg-white dark:bg-[#240202] hover:border-[#AA0000] text-[#170000] dark:text-[#F7F2F2] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-[#E84848]" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#690000]" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          <Link
            to="/contact"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold tracking-wide text-white bg-[#690000] hover:bg-[#AA0000] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Start a Project
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#690000]/20 dark:border-[#AA0000]/35 text-[#170000] dark:text-[#F7F2F2] hover:bg-[#690000]/10 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white dark:bg-[#170000] border-b border-[#690000]/15 dark:border-[#AA0000]/25 px-6 py-5 space-y-3">
          {navItems.map((item, idx) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between py-2.5 text-base font-medium border-b border-[#690000]/10 dark:border-[#AA0000]/15 ${
                isActive(item.to)
                  ? 'text-[#AA0000] dark:text-[#E84848]'
                  : 'text-[#170000] dark:text-[#F7F2F2]'
              }`}
            >
              <span>{item.label}</span>
              <span className="font-mono-tabular text-xs text-[#6E4A4A] dark:text-[#B09494]">
                0{idx + 1}
              </span>
            </Link>
          ))}
          <Link
            to="/contact"
            onClick={() => setMobileOpen(false)}
            className="mt-3 w-full inline-flex items-center justify-center px-4 py-3 text-sm font-semibold text-white bg-[#690000] hover:bg-[#AA0000] rounded-lg transition-colors"
          >
            Start a Project
          </Link>
        </div>
      )}
    </header>
  );
};
