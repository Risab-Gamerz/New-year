import { motion } from 'framer-motion';
import { NAV_ITEMS } from '../../lib/constants';

export default function TopBar({ phase, onNavigate }) {
  return (
    <motion.header
      className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 pb-2 sm:px-7"
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.85rem)' }}
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    >
      <button
        type="button"
        onClick={() => onNavigate('story')}
        className="pointer-events-auto flex items-center gap-2 rounded-full px-1 py-1 font-cinzel text-[0.72rem] tracking-[0.26em] text-[#ffe2cb] transition-colors hover:text-white sm:text-sm"
        aria-label="Risab and Chenu, go to the start of our story"
      >
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#ff9fbd] shadow-[0_0_12px_rgba(255,140,175,0.9)]" />
        R &amp; C
      </button>

      <nav aria-label="Chapters of our universe" className="pointer-events-auto flex items-center gap-0.5 sm:gap-1">
        {NAV_ITEMS.map((item) => {
          const active = phase === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-label={`Go to ${item.label}`}
              aria-current={active ? 'step' : undefined}
              title={item.label}
              className="group flex h-8 w-6 items-center justify-center rounded-full sm:w-8"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-500 ${
                  active
                    ? 'w-5 bg-gradient-to-r from-[#ffd08a] to-[#ff8fb2] shadow-[0_0_12px_rgba(255,130,170,0.9)]'
                    : 'w-1.5 bg-[#ffe2d2]/35 group-hover:bg-[#ffe2d2]/75'
                }`}
              />
            </button>
          );
        })}
      </nav>

      <span className="hidden font-cinzel text-[0.6rem] uppercase tracking-[0.28em] text-[#ffe2cb]/55 sm:inline-block">
        New Year 2027
      </span>
    </motion.header>
  );
}
