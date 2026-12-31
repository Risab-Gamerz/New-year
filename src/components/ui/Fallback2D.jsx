import { useRef } from 'react';
import { CHAPTERS, LETTER, PHOTOS } from '../../lib/constants';
import MusicPlayer from './MusicPlayer';

function SectionTitle({ kicker, title, script = false }) {
  return (
    <div className="mb-6 text-center">
      <p className="kicker">{kicker}</p>
      <h2
        className={`mt-2 ${
          script
            ? 'font-script text-[clamp(2.6rem,7vw,4.6rem)] leading-[1.3] script-gradient'
            : 'font-display text-[clamp(1.9rem,4.6vw,3.2rem)] font-semibold leading-tight title-gradient'
        }`}
      >
        {title}
      </h2>
    </div>
  );
}

/**
 * Complete 2D version of the story for browsers without WebGL.
 * The same photos, song, letter and finale text are included.
 */
export default function Fallback2D({ audio }) {
  const rootRef = useRef(null);

  const scrollTo = (selector) => {
    rootRef.current?.querySelector(selector)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const replay = () => {
    audio?.pause?.();
    rootRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      ref={rootRef}
      className="fallback-starscape fixed inset-0 z-0 overflow-y-auto overflow-x-hidden text-[#f9f0ff]"
      data-testid="fallback-2d"
    >
      <div className="relative mx-auto w-full max-w-5xl px-5 pb-44 pt-16 sm:px-8 sm:pt-24">
        {/* Opening */}
        <section className="flex min-h-[86dvh] flex-col items-center justify-center text-center">
          <p className="kicker">A little universe for Chenu</p>
          <h1 className="mt-5 font-script text-[clamp(3.3rem,12vw,7rem)] leading-[1.3] script-gradient drop-shadow-[0_12px_40px_rgba(255,80,145,0.35)]">
            Hey Chenu...
          </h1>
          <p className="mt-5 max-w-2xl font-display text-[clamp(1.35rem,3.6vw,2.3rem)] italic leading-snug text-[#fff0e8]/95">
            Some stories are too beautiful to be ordinary...
          </p>
          <p className="mt-2 max-w-xl font-display text-[clamp(1.15rem,2.8vw,1.7rem)] leading-snug text-[#ffe1d6]/85">
            And this one is about two people. Someone made something special for you.
          </p>
          <span className="heart-beat mt-8 text-4xl" aria-hidden="true">
            ❤
          </span>
          <button
            type="button"
            className="btn-primary mt-7"
            onClick={() => {
              audio?.play?.();
              scrollTo('#f-story');
            }}
          >
            Enter our little universe ✨
          </button>
          <p className="mt-8 max-w-md text-[0.68rem] uppercase tracking-[0.2em] text-[#ffe1d4]/50">
            Your device is showing our calm 2D story, because 3D graphics are not available here.
          </p>
        </section>

        {/* Story */}
        <section id="f-story" className="scroll-mt-8 py-16 sm:py-24">
          <SectionTitle kicker="Our Story" title="Where everything began" />
          <div className="grid gap-5 sm:grid-cols-2">
            {CHAPTERS.map((chapter) => (
              <article key={chapter.date} className="glass-panel rounded-3xl p-6 text-center sm:p-8">
                <p className="kicker">
                  {chapter.kicker} · {chapter.date}
                </p>
                <h3 className="mt-3 font-display text-[clamp(1.5rem,3.4vw,2.2rem)] font-semibold leading-tight title-gradient">
                  {chapter.title}
                </h3>
                <p className="mt-3 font-display text-[1.08rem] italic leading-relaxed text-[#ffe9e3]/88">{chapter.text}</p>
              </article>
            ))}
          </div>
          <p className="mt-9 text-center font-cinzel text-[clamp(1.6rem,5vw,3.4rem)] font-bold tracking-[0.06em] title-gradient">
            Risab &amp; Chandrani
          </p>
        </section>

        {/* Memories */}
        <section id="f-memories" className="py-16 sm:py-24">
          <SectionTitle kicker="Our Memories" title="Every picture, a piece of us" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PHOTOS.map((photo, index) => (
              <figure
                key={photo.src}
                className="m-0 rounded-2xl bg-gradient-to-br from-[#ffe4c0]/85 via-[#ff9fba]/75 to-[#c78d5c]/85 p-[2px] shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
              >
                <div className="flex justify-center overflow-hidden rounded-[0.95rem] bg-[#080312]">
                  <img
                    src={photo.src}
                    alt={photo.caption}
                    loading="lazy"
                    decoding="async"
                    className="block h-auto max-h-[70vh] w-auto max-w-full object-contain"
                  />
                  <figcaption className="px-4 py-4 text-center font-display text-[1.08rem] italic leading-snug text-[#fff0e6]">
                    {photo.caption}
                    <span className="mt-1 block font-cinzel text-[0.55rem] uppercase not-italic tracking-[0.3em] text-[#ffd0b2]/55">
                      Memory {String(index + 1).padStart(2, '0')}
                    </span>
                  </figcaption>
                </div>
              </figure>
            ))}
          </div>
        </section>

        {/* Music */}
        <section id="f-music" className="py-16 sm:py-24">
          <div className="glass-panel flex flex-col items-center rounded-3xl px-6 py-10 text-center sm:px-10">
            <p className="kicker">Our Song</p>
            <h2 className="mt-2 font-display text-[clamp(2.6rem,7vw,4.8rem)] font-semibold leading-none title-gradient">Perfect</h2>
            <p className="mt-3 font-cinzel text-[0.78rem] uppercase tracking-[0.34em] text-[#ffd4b5]">Ed Sheeran</p>
            <p className="mt-4 max-w-xl font-display text-[1.15rem] italic leading-relaxed text-[#ffe9e3]/88">
              Some songs just sound like us. Press play in the player at the bottom of the screen, and let this one
              hold us for a while.
            </p>
            <button type="button" className="btn-primary mt-6" onClick={() => (audio?.error ? audio?.retry?.() : audio?.toggle?.())}>
              {audio?.error ? 'Try again' : audio?.playing ? 'Pause our song' : 'Play our song'}
            </button>
          </div>
        </section>

        {/* Letter */}
        <section id="f-letter" className="py-16 sm:py-24">
          <SectionTitle kicker="Sealed with love" title="A letter for my Chenu..." script />
          <article className="letter-paper relative mx-auto max-w-2xl overflow-hidden rounded-[1.35rem] px-6 py-9 sm:px-12 sm:py-12">
            <p className="font-cinzel text-[0.6rem] uppercase tracking-[0.3em] text-[#a85a3d]">From Risab, with all my heart</p>
            <p className="mt-6 font-hand text-[2.1rem] font-semibold leading-tight text-[#5a1f38]">{LETTER.salutation}</p>
            <div className="mt-4 flex flex-col gap-4">
              {LETTER.body.map((paragraph, index) => (
                <p
                  key={index}
                  className={`font-hand text-[1.34rem] font-medium leading-[1.55] ${
                    paragraph === 'Happy New Year 2027.' ? 'font-semibold text-[#a1224e]' : 'text-[#3c2230]'
                  }`}
                >
                  {paragraph}
                </p>
              ))}
            </div>
            <div className="mt-7">
              <p className="font-hand text-[1.34rem] font-medium text-[#3c2230]">{LETTER.closing}</p>
              <p className="font-script text-[3rem] leading-tight text-[#a1224e]">{LETTER.signature}</p>
            </div>
          </article>
        </section>

        {/* Date night */}
        <section className="py-16 sm:py-24">
          <SectionTitle kicker="A date with me" title="Fireworks by the sea" script />
          <div className="glass-panel mx-auto max-w-2xl rounded-3xl px-6 py-9 text-center sm:px-10">
            <p className="font-display text-[clamp(1.1rem,2.6vw,1.45rem)] italic leading-relaxed text-[#ffe9e3]/90">
              Take my hand, Chenu. Let us walk by the water on a lantern-lit pier, far from the noise, where the sky is ours.
              Then look up, and we will watch the fireworks welcome 2027 together.
            </p>
            <p className="mt-5 font-script text-[clamp(2rem,5vw,3rem)] leading-[1.3] script-gradient">
              Just you, me, and the sky <span aria-hidden="true">❤</span>
            </p>
          </div>
        </section>

        {/* Finale */}
        <section className="flex min-h-[80dvh] flex-col items-center justify-center py-16 text-center">
          <p className="font-cinzel text-[clamp(1.5rem,5.2vw,4rem)] font-extrabold leading-tight tracking-[0.06em] title-gradient drop-shadow-[0_10px_28px_rgba(255,62,128,0.5)]">
            RISAB <span className="heart-beat inline-block text-[0.72em]">❤️</span> CHANDRANI
          </p>
          <p className="finale-newyear">HAPPY NEW YEAR 2027</p>
          <p className="finale-love">I LOVE YOU, CHENU.</p>
        </section>

        {/* Secret final message */}
        <section className="flex min-h-[80dvh] flex-col items-center justify-center py-16 text-center">
          <p className="kicker">One last thing, Chenu...</p>
          <p className="mt-5 max-w-3xl font-display text-[clamp(1.4rem,3.4vw,2.4rem)] font-medium leading-snug text-[#fff2ec]">
            No matter how many new years come and go, I hope we keep creating beautiful reasons to smile together.
          </p>
          <p className="mt-5 font-script text-[clamp(2.2rem,5vw,3.4rem)] leading-[1.3] script-gradient">
            You&apos;re one of my favourite chapters.
          </p>
          <p className="mt-5 font-display text-[1.05rem] italic text-[#ffe3d8]/85">Forever yours,</p>
          <p className="flex items-center gap-2 font-script text-[clamp(2.3rem,5vw,3.2rem)] leading-[1.3] script-gradient">
            Risab <span className="heart-beat text-[0.8em]">❤</span>
          </p>
          <button type="button" className="btn-quiet mt-8" onClick={replay}>
            Replay our universe ↺
          </button>
        </section>
      </div>

      {audio && <MusicPlayer audio={audio} />}
    </div>
  );
}
