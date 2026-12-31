import { motion } from 'framer-motion';

/** A soft cinematic veil that hides scene changes. */
export default function TransitionVeil() {
  return (
    <motion.div
      className="fixed inset-0 z-[90] flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.38, ease: 'easeInOut' }}
      aria-hidden="true"
      style={{
        background:
          'radial-gradient(circle at 50% 50%, rgba(255, 170, 190, 0.22) 0%, rgba(22, 8, 48, 0.97) 34%, #03010c 74%)',
      }}
    >
      <motion.div
        className="flex flex-col items-center gap-3"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.12 }}
      >
        <span className="font-cinzel text-xl tracking-[0.3em] text-[#ffe3c8]">R &amp; C</span>
        <span className="h-px w-20 bg-gradient-to-r from-transparent via-[#ffcf9a] to-transparent" />
        <span className="heart-beat text-lg" aria-hidden="true">
          ❤
        </span>
      </motion.div>
    </motion.div>
  );
}
