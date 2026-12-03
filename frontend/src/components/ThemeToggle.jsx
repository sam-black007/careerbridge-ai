import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/**
 * Accessible dark/light mode pill switch with subtle thumb slide and icon rotation.
 */
export default function ThemeToggle({ className = '' }) {
  const { isLight, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      onClick={toggleTheme}
      className={`group relative inline-flex h-9 w-[60px] shrink-0 cursor-pointer items-center rounded-full border border-cb-border bg-cb-canvas p-1 transition-colors duration-200 hover:border-cb-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cb-primary focus-visible:ring-offset-2 focus-visible:ring-offset-cb-canvas ${className}`}
    >
      <span className="sr-only">
        {isLight ? 'Light mode enabled' : 'Dark mode enabled'}
      </span>

      {/* Background track icons */}
      <span className="flex w-full items-center justify-between px-1" aria-hidden="true">
        <Moon
          className={`h-3.5 w-3.5 transition-opacity duration-200 ${
            isLight ? 'text-cb-muted opacity-50' : 'opacity-0'
          }`}
        />
        <Sun
          className={`h-3.5 w-3.5 transition-opacity duration-200 ${
            isLight ? 'opacity-0' : 'text-cb-muted opacity-55'
          }`}
        />
      </span>

      {/* Sliding thumb with subtle icon rotation */}
      <span
        aria-hidden="true"
        className={`absolute left-1 flex h-7 w-7 items-center justify-center rounded-full border border-cb-border-strong bg-cb-surface shadow-sm transition-transform duration-200 ease-out ${
          isLight ? 'translate-x-6' : 'translate-x-0'
        }`}
      >
        <Moon
          className={`absolute h-3.5 w-3.5 text-cb-link transition-all duration-200 ${
            isLight
              ? 'rotate-90 scale-0 opacity-0'
              : 'rotate-0 scale-100 opacity-100'
          }`}
        />
        <Sun
          className={`absolute h-3.5 w-3.5 text-cb-highlight transition-all duration-200 ${
            isLight
              ? 'rotate-0 scale-100 opacity-100'
              : '-rotate-90 scale-0 opacity-0'
          }`}
        />
      </span>
    </button>
  );
}
