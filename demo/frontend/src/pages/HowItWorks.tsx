import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, RotateCcw } from 'lucide-react';
import { SLIDES } from '../components/how-it-works/slidesData';
import {
  Slide1Visual,
  Slide2Visual,
  Slide3Visual,
} from '../components/how-it-works/SlideDeckVisualsA';
import { SlideRangeLookupVisual } from '../components/how-it-works/SlideRangeLookupVisual';
import { SlideModulusClockVisual } from '../components/how-it-works/SlideModulusClockVisual';
import { SlideBoundaryGuardVisual } from '../components/how-it-works/SlideBoundaryGuardVisual';
import { Slide6Visual } from '../components/how-it-works/SlideDeckVisualsB';

gsap.registerPlugin(useGSAP);

const TOTAL_SLIDES = SLIDES.length;

function parseSlideFromHash(hash: string): number {
  const match = /^#slide-(\d+)$/.exec(hash.trim());
  if (!match) return 0;
  const num = Number(match[1]);
  if (Number.isInteger(num) && num >= 1 && num <= TOTAL_SLIDES) {
    return num - 1;
  }
  return 0;
}

export function HowItWorks() {
  const [currentSlide, setCurrentSlide] = useState<number>(() =>
    parseSlideFromHash(typeof window !== 'undefined' ? window.location.hash : ''),
  );
  const [replayCount, setReplayCount] = useState<number>(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const slide = SLIDES[currentSlide] ?? SLIDES[0];

  const goToSlide = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_SLIDES - 1, index));
    setCurrentSlide(clamped);
  }, []);

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => Math.min(TOTAL_SLIDES - 1, prev + 1));
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => Math.max(0, prev - 1));
  }, []);

  // Sync URL hash with current slide
  useEffect(() => {
    const targetHash = `#slide-${currentSlide + 1}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
  }, [currentSlide]);

  // Listen to browser hashchange
  useEffect(() => {
    const onHashChange = () => {
      setCurrentSlide(parseSlideFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const isInteractive =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (isInteractive) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextSlide();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevSlide();
      } else if (e.key === ' ') {
        if (!target?.closest('button, a')) {
          e.preventDefault();
          nextSlide();
        }
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSlide(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSlide(TOTAL_SLIDES - 1);
      } else if (e.key >= '1' && e.key <= '7') {
        e.preventDefault();
        goToSlide(Number(e.key) - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToSlide, nextSlide, prevSlide]);

  // Animate editorial text column on slide change
  useGSAP(
    () => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.deck-text-reveal',
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.06 },
      );

      if (reduce) {
        tl.progress(1);
      }
    },
    { scope: stageRef, dependencies: [currentSlide], revertOnUpdate: true },
  );

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const endY = e.changedTouches[0]?.clientY ?? touchStartY.current;
    const dx = endX - touchStartX.current;
    const dy = endY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    }
  };

  const renderVisual = () => {
    switch (slide.id) {
      case 1:
        return <Slide1Visual replayCount={replayCount} />;
      case 2:
        return <Slide2Visual replayCount={replayCount} />;
      case 3:
        return <SlideRangeLookupVisual key={`s3-${replayCount}`} replayCount={replayCount} />;
      case 4:
        return <Slide3Visual replayCount={replayCount} />;
      case 5:
        return <SlideModulusClockVisual key={`s5-${replayCount}`} replayCount={replayCount} />;
      case 6:
        return <SlideBoundaryGuardVisual key={`s6-${replayCount}`} replayCount={replayCount} />;
      case 7:
        return <Slide6Visual replayCount={replayCount} />;
      default:
        return null;
    }
  };

  const slideNumStr = String(currentSlide + 1).padStart(2, '0');
  const totalStr = String(TOTAL_SLIDES).padStart(2, '0');

  return (
    <div
      lang="id"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden flex flex-col bg-[#F6F4EF] text-[#111110]"
    >
      {/* Top Bar */}
      <header className="shrink-0 border-b border-[#E4DFD3] bg-[#FDFCF9]/90 backdrop-blur-sm px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <a
            href="/"
            className="font-editorial text-xl tracking-tight text-[#111110] hover:text-[#9A6B2F] transition-colors shrink-0"
          >
            BATIK PVDM
          </a>
          <span className="hidden sm:inline-block h-4 w-px bg-[#E4DFD3]" aria-hidden="true" />
          <div className="font-mono-tabular text-xs text-[#6B665C] truncate">
            <span className="font-semibold text-[#111110]">
              {slideNumStr} / {totalStr}
            </span>
            <span className="mx-1.5">·</span>
            <span>{slide.chapter}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setReplayCount((c) => c + 1)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E4DFD3] bg-[#F6F4EF] hover:border-[#9A6B2F] hover:text-[#9A6B2F] px-3 py-1.5 text-xs font-medium text-[#111110] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Ulangi Animasi</span>
          </button>

          <a
            href="/"
            className="inline-flex items-center gap-1 rounded-full bg-[#111110] hover:bg-[#9A6B2F] text-[#FDFCF9] px-3.5 py-1.5 text-xs font-medium transition-colors"
          >
            <span>Buka Converter</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      {/* Main Visual-First Split Stage (~37% left, ~63% right on desktop) */}
      <main
        ref={stageRef}
        className="flex-1 min-h-0 max-w-7xl w-full mx-auto px-4 sm:px-8 py-5 lg:py-6 grid grid-cols-1 lg:grid-cols-[minmax(0,37fr)_minmax(0,63fr)] gap-6 lg:gap-8 items-center"
      >
        {/* Left Concise Explanation Column */}
        <section
          aria-live="polite"
          className="flex flex-col justify-center gap-4 min-w-0"
        >
          <div className="deck-text-reveal inline-flex items-center gap-2 self-start rounded-full border border-[#9A6B2F]/30 bg-[#9A6B2F]/8 px-3 py-1 text-[11px] font-mono-tabular uppercase tracking-wider text-[#9A6B2F] font-semibold">
            <span>Langkah {slideNumStr}</span>
            <span>·</span>
            <span>{slide.chapter}</span>
          </div>

          <h1 className="deck-text-reveal font-editorial text-3xl sm:text-4xl lg:text-[40px] leading-[1.08] tracking-tight text-[#111110]">
            {slide.title}
          </h1>

          <p className="deck-text-reveal text-sm sm:text-[15px] leading-relaxed text-[#6B665C]">
            {slide.lead}
          </p>

          <div className="deck-text-reveal rounded-2xl border border-[#E4DFD3] bg-[#FDFCF9] px-4 py-3 shadow-2xs">
            <div className="text-[10.5px] font-mono-tabular uppercase tracking-wider text-[#9A6B2F] font-semibold mb-1">
              {slide.formulaLabel}
            </div>
            <div className="font-mono-tabular text-xs sm:text-[13px] text-[#111110] font-semibold">
              {slide.formula}
            </div>
          </div>
        </section>

        {/* Right Hero Visual Stage (~63%) */}
        <section
          aria-label={`Visualisasi interaktif ${slide.chapter}`}
          className="w-full h-full min-h-[340px] lg:max-h-[calc(100dvh-160px)] rounded-3xl border border-[#E4DFD3] bg-[#FDFCF9]/70 p-4 sm:p-6 shadow-xs flex items-center justify-center overflow-y-auto gallery-scroll"
        >
          {renderVisual()}
        </section>
      </main>

      {/* Bottom Control Dock */}
      <footer className="shrink-0 border-t border-[#E4DFD3] bg-[#FDFCF9]/90 backdrop-blur-sm px-4 sm:px-8 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={prevSlide}
          disabled={currentSlide === 0}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E4DFD3] bg-[#F6F4EF] px-3.5 py-1.5 text-xs font-medium text-[#111110] hover:border-[#9A6B2F] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sebelumnya</span>
        </button>

        {/* Progress Dots & Keyboard Hint */}
        <div className="flex items-center gap-3">
          <nav aria-label="Navigasi slide" className="flex items-center gap-1.5">
            {SLIDES.map((s, idx) => {
              const active = idx === currentSlide;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  title={`${String(idx + 1).padStart(2, '0')} · ${s.chapter}`}
                  aria-label={`Slide ${idx + 1}: ${s.chapter}`}
                  aria-current={active ? 'step' : undefined}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    active
                      ? 'w-7 bg-[#9A6B2F]'
                      : 'w-2.5 bg-[#E4DFD3] hover:bg-[#9A6B2F]/50'
                  }`}
                />
              );
            })}
          </nav>

          <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono-tabular text-[#6B665C] pl-2 border-l border-[#E4DFD3]">
            <kbd className="px-1.5 py-0.5 rounded bg-[#F6F4EF] border border-[#E4DFD3] text-[10px]">
              ←
            </kbd>
            <kbd className="px-1.5 py-0.5 rounded bg-[#F6F4EF] border border-[#E4DFD3] text-[10px]">
              →
            </kbd>
            <kbd className="px-1.5 py-0.5 rounded bg-[#F6F4EF] border border-[#E4DFD3] text-[10px]">
              Space
            </kbd>
          </span>
        </div>

        {currentSlide < TOTAL_SLIDES - 1 ? (
          <button
            type="button"
            onClick={nextSlide}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#111110] hover:bg-[#9A6B2F] text-[#FDFCF9] px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer"
          >
            <span className="hidden sm:inline">Berikutnya</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <a
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] hover:bg-[#166534] text-white px-4 py-1.5 text-xs font-semibold transition-colors"
          >
            <span>Coba Langsung di Converter</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        )}
      </footer>
    </div>
  );
}
