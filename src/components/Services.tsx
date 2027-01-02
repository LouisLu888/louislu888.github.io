import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Copy, Quote, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { WECHAT } from '../config/siteProfile';
import { track } from '../utils/analytics';

const CASE_URL = '/blog/ai-consulting-say-no';
const CASE2_URL = '/blog/build-app-with-ai-fast';
const FERRY_URL = '/blog/fde-ferryman';
const DECK_URL = '/decks/ai-three-mindsets/';
const BIBI_SCREENSHOT = '/images/testimonials/bibi.webp';
const PORTRAIT = '/images/services/portrait.webp';

// One spacing scale for the page: every band uses this padding, every title sits mt-6 above its content.
const BAND = 'py-7 lg:py-8';
const WRAP = 'max-w-5xl mx-auto px-6';
const SLIDE_COUNT = 3;

// Technology, organization, business: one colour each, shared by the two diagrams, the problem tags and the cards.
const TRACK_COLOURS: Record<string, { pill: string; bar: string }> = {
  layer1: { pill: 'bg-amber-600', bar: 'border-l-amber-600' },
  layer2: { pill: 'bg-orange-600', bar: 'border-l-orange-600' },
  layer3: { pill: 'bg-stone-600', bar: 'border-l-stone-600' },
};

const SectionTitle: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <h2 className={`font-display text-[1.75rem] sm:text-[2rem] font-bold leading-snug text-stone-900 ${className}`}>{children}</h2>
);

const TrackPill: React.FC<{ layer: string; children: React.ReactNode }> = ({ layer, children }) => (
  <span className={`shrink-0 inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-bold text-white ${TRACK_COLOURS[layer].pill}`}>{children}</span>
);

// Intro for the people vouching for the work: name, credential chips, one-line bio.
const PersonHighlight: React.FC<{ label?: string; name: string; tags: string; desc?: string; children?: React.ReactNode }> = ({
  label,
  name,
  tags,
  desc,
  children,
}) => (
  <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 border-l-4 border-l-amber-600">
    {label && <p className="mb-1 text-xs font-semibold text-stone-500">{label}</p>}
    <p className="text-base font-bold text-stone-900">{name}</p>
    <div className="mt-2 flex flex-wrap gap-1.5">
      {tags.split('|').map((tag) => (
        <span key={tag} className="px-2.5 py-0.5 rounded-full bg-white text-stone-700 ring-1 ring-stone-200 text-xs font-semibold">
          {tag}
        </span>
      ))}
    </div>
    {desc && <p className="mt-2.5 text-sm text-stone-600 leading-normal">{desc}</p>}
    {children}
  </div>
);

const Services: React.FC = () => {
  const { t, language } = useLanguage();
  const [showSticky, setShowSticky] = useState(false);
  const [copied, setCopied] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [slide, setSlide] = useState(0);
  const [slidePaused, setSlidePaused] = useState(false);
  const [trackHeight, setTrackHeight] = useState<number>();
  const trackRef = useRef<HTMLDivElement>(null);
  const slideRef = useRef(0);
  const qrPressStart = useRef(0);

  // The diagrams carry text, so each language has its own set.
  const imgSuffix = language === 'zh' ? '' : '-en';
  const FERRY = `/images/services/ferry${imgSuffix}.webp`;
  const FERRY_MOBILE = `/images/services/ferry-mobile${imgSuffix}.webp`;
  const VENN = `/images/services/venn${imgSuffix}.webp`;

  // Testimonials sit in a sideways-scrolling track: swipe on a phone, arrows and dots everywhere.
  const scrollToSlide = (i: number) => {
    const el = trackRef.current;
    if (!el) return;
    const child = el.children[(i + SLIDE_COUNT) % SLIDE_COUNT] as HTMLElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: child.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
  };

  const onTrackScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    let best = 0;
    let distance = Infinity;
    Array.from(el.children).forEach((child, i) => {
      const d = Math.abs((child as HTMLElement).offsetLeft - el.scrollLeft);
      if (d < distance) {
        distance = d;
        best = i;
      }
    });
    if (best !== slideRef.current) {
      slideRef.current = best;
      setSlide(best);
    }
  };

  const goSlide = (i: number) => {
    setSlidePaused(true);
    scrollToSlide(i);
    track('CTA Clicked', { cta_id: 'testimonial_carousel', location: 'testimonials' });
  };

  // On wide screens the track turns by itself; hovering, focusing or using the controls stops it.
  // Phones are left alone: the slides differ in height there, and moving content under a thumb is worse than a still page.
  useEffect(() => {
    if (slidePaused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(min-width: 768px)').matches) return;
    const id = setInterval(() => scrollToSlide(slideRef.current + 1), 7000);
    return () => clearInterval(id);
  }, [slidePaused]);

  // Phones: the track takes the height of the slide on screen, so a short slide leaves no blank space.
  // Wide screens: every slide stretches to the tallest, so nothing below moves when the track turns.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const sync = () => {
      if (window.matchMedia('(min-width: 768px)').matches) {
        setTrackHeight(undefined);
        return;
      }
      setTrackHeight((el.children[slide] as HTMLElement).offsetHeight);
    };
    sync();
    const observer = new ResizeObserver(sync);
    Array.from(el.children).forEach((child) => observer.observe(child));
    window.addEventListener('resize', sync);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, [slide]);

  // Funnel depth: one event the first time each key section scrolls into view.
  useEffect(() => {
    const seen = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const section = (entry.target as HTMLElement).dataset.track;
          if (entry.isIntersecting && section && !seen.has(section)) {
            seen.add(section);
            track('Section Viewed', { section });
          }
        });
      },
      // Counts once the section reaches the middle of the screen; a ratio threshold can't fire on sections taller than the viewport.
      { rootMargin: '0px 0px -50% 0px' },
    );
    document.querySelectorAll('[data-track]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const previous = document.title;
    document.title = t('services.pageTitle');
    return () => {
      document.title = previous;
    };
  }, [t]);

  // Mobile booking bar: visible once the hero is scrolled past, hidden from the booking section onward.
  useEffect(() => {
    const book = document.getElementById('book');
    const update = () => {
      const reachedBook = book ? book.getBoundingClientRect().top < window.innerHeight : false;
      setShowSticky(window.scrollY > 600 && !reachedBook);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // In-app browsers (WeChat included) often block the Clipboard API; fall back to execCommand.
      const input = document.createElement('textarea');
      input.value = text;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(input);
      return ok;
    }
  };

  const copyWechatId = async (location = 'book') => {
    const ok = await copyText(WECHAT.id);
    // If both fail, the ID stays visible on the button to copy by hand.
    track('Contact Initiated', { method: 'wechat_id_copy', location, result: ok ? 'success' : 'failed' });
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  // Ordered so each row of the two-column grid is one stretch of the crossing: technology, organization, business.
  const problems = [
    { key: 'problem1', layer: 'layer1' },
    { key: 'problem6', layer: 'layer1' },
    { key: 'problem5', layer: 'layer2' },
    { key: 'problem4', layer: 'layer2' },
    { key: 'problem2', layer: 'layer3' },
    { key: 'problem3', layer: 'layer3' },
  ];
  const layers = ['layer1', 'layer2', 'layer3'];
  const outcomes = ['outcomeItem1', 'outcomeItem2', 'outcomeItem3', 'outcomeItem4'];
  const tiers = ['tier1', 'tier2'];
  const cases = [
    { key: 'caseCardDesc', url: CASE_URL },
    { key: 'case2Desc', url: CASE2_URL },
  ];
  // Add a testimonial: t2Quote / t2Author / t2Meta / t2Note in both locales, then list it here.
  const testimonials = ['t1'];

  const slideBox = 'snap-center shrink-0 w-full rounded-2xl bg-white border border-stone-200';
  const roundButton =
    'w-9 h-9 rounded-full bg-white ring-1 ring-stone-300 hover:ring-stone-500 text-stone-700 flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700';

  return (
    <div className="min-h-screen bg-white text-stone-700">
      {/* Hero */}
      <section className={`${WRAP} pt-24 pb-5 grid lg:grid-cols-12 gap-8 lg:gap-12 items-center`}>
        <div className="lg:col-span-7">
          <p className="text-sm font-semibold text-amber-700">{t('services.eyebrow')}</p>
          <h1 className="mt-5 font-display text-[2.25rem] sm:text-5xl lg:text-[3rem] font-bold leading-[1.2] text-stone-900 whitespace-pre-line [text-wrap:balance]">
            {t('services.heroTitle')}
          </h1>
          <p className="mt-6 text-lg text-stone-600 leading-normal max-w-xl">{t('services.heroSub')}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a
              href="#book"
              onClick={() => track('Booking CTA Clicked', { location: 'hero' })}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-amber-700 text-white font-semibold hover:bg-amber-800 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
            >
              {t('services.ctaBook')}
              <ArrowRight className="w-4 h-4" />
            </a>
            <p className="text-sm text-stone-500 leading-normal">{t('services.heroProof')}</p>
          </div>
        </div>
        <div className="lg:col-span-5 lg:max-w-[22rem] lg:ml-auto w-full">
          <figure className="flex lg:block items-center gap-4">
            <img
              src={PORTRAIT}
              alt={t('services.portraitName')}
              width={720}
              height={900}
              className="w-20 h-20 lg:w-full lg:h-80 shrink-0 rounded-full lg:rounded-2xl object-cover object-top shadow-[0_24px_60px_-28px_rgba(28,25,23,0.35)]"
            />
            <figcaption className="lg:mt-4">
              <p className="font-semibold text-stone-900">{t('services.portraitName')}</p>
              <p className="mt-0.5 text-sm text-stone-500">{t('services.portraitCaption')}</p>
            </figcaption>
          </figure>
        </div>
        {/* The crossing: three stretches between the model and business return. Phones get an upright drawing. */}
        <picture className="lg:col-span-12 lg:-mt-6 block">
          <source media="(max-width: 639px)" srcSet={FERRY_MOBILE} width={1000} height={1650} />
          <img
            src={FERRY}
            alt={t('services.ferryAlt')}
            width={2000}
            height={800}
            decoding="async"
            className="w-full max-w-sm sm:max-w-5xl mx-auto h-auto"
          />
        </picture>
      </section>

      {/* Testimonials: Bibi first, then the private-board talk, then the founder quote */}
      <section data-track="testimonials" className="bg-stone-100">
        <div className={`${WRAP} ${BAND}`}>
          <SectionTitle>{t('services.testimonialsTitle')}</SectionTitle>

          <div
            ref={trackRef}
            onScroll={onTrackScroll}
            onMouseEnter={() => setSlidePaused(true)}
            onMouseLeave={() => setSlidePaused(false)}
            onFocusCapture={() => setSlidePaused(true)}
            onTouchStart={() => setSlidePaused(true)}
            style={{ height: trackHeight }}
            className="relative mt-6 flex items-start md:items-stretch gap-4 overflow-x-auto overflow-y-hidden snap-x snap-mandatory transition-[height] duration-300 motion-reduce:transition-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {/* 1. Bibi: original screenshot beside who wrote it */}
            <figure aria-hidden={slide !== 0} className={`${slideBox} p-6 sm:p-8 grid md:grid-cols-12 gap-6 md:gap-10`}>
              {/* Screenshot fills the column so both sides end level; overflow is the post's tail, cropped from the bottom */}
              <div className="md:col-span-4 order-last md:order-none flex md:flex-col items-center md:items-stretch gap-4 md:gap-3">
                <a
                  href={BIBI_SCREENSHOT}
                  target="_blank"
                  rel="noopener"
                  tabIndex={slide === 0 ? 0 : -1}
                  className="shrink-0 md:relative md:flex-1 md:min-h-[19rem]"
                >
                  <img
                    src={BIBI_SCREENSHOT}
                    alt={t('services.bibiImageAlt')}
                    width={923}
                    height={1593}
                    loading="lazy"
                    className="w-24 md:absolute md:inset-0 md:w-full md:h-full md:object-cover md:object-top rounded-lg md:rounded-xl shadow-xl ring-1 ring-stone-900/10"
                  />
                </a>
                <p className="md:text-center text-xs text-stone-400 leading-normal">
                  {t('services.bibiImageNote')}
                  <span className="md:hidden block">{t('services.bibiImageTap')}</span>
                </p>
              </div>
              <div className="md:col-span-8">
                <p className="text-sm font-semibold text-amber-700">{t('services.bibiLabel')}</p>
                <blockquote className="mt-3 font-display text-xl sm:text-2xl font-bold text-stone-900 leading-normal">
                  “{t('services.bibiQuote')}”
                </blockquote>
                <figcaption className="mt-5">
                  <PersonHighlight name={t('services.bibiAuthor')} tags={t('services.bibiTags')} desc={t('services.bibiBio')} />
                </figcaption>
                <div className="mt-3">
                  <PersonHighlight
                    label={t('services.bibiIntroLabel')}
                    name={t('services.bibiIntro2Name')}
                    tags={t('services.bibiIntro2Tags')}
                    desc={introOpen ? t('services.bibiIntro2Meta') : undefined}
                  >
                    <button
                      type="button"
                      onClick={() => setIntroOpen((open) => !open)}
                      aria-expanded={introOpen}
                      tabIndex={slide === 0 ? 0 : -1}
                      className="mt-2 text-sm font-medium text-amber-700 hover:text-amber-800 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
                    >
                      {introOpen ? t('services.bibiIntroLess') : t('services.bibiIntroMore')}
                    </button>
                  </PersonHighlight>
                </div>
              </div>
            </figure>

            {/* 2. Private-board AI workshop, standalone proof */}
            <a
              href={DECK_URL}
              onClick={() => track('CTA Clicked', { cta_id: 'view_deck', location: 'testimonials', destination_path: DECK_URL })}
              aria-hidden={slide !== 1}
              tabIndex={slide === 1 ? 0 : -1}
              className={`${slideBox} group p-6 sm:p-10 hover:border-stone-400 grid md:grid-cols-2 gap-6 md:gap-10 items-center`}
            >
              <div className="flex flex-col">
                <p className="text-sm font-semibold text-amber-700">{t('services.sisiLabel')}</p>
                <p className="mt-3 font-display text-xl font-bold text-stone-900 leading-snug [text-wrap:balance]">{t('services.sisiTitle')}</p>
                <p className="mt-3 text-stone-600 leading-normal">{t('services.sisiDesc')}</p>
                <p className="mt-2 text-sm text-stone-400">{t('services.sisiMeta')}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 group-hover:text-stone-900">
                  {t('services.sisiLink')}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
              <PersonHighlight
                label={t('services.sisiHostLabel')}
                name={t('services.sisiHostName')}
                tags={t('services.sisiHostTags')}
                desc={t('services.sisiHostDesc')}
              />
            </a>

            {/* 3. Education founder */}
            {testimonials.map((key) => (
              <figure key={key} aria-hidden={slide !== 2} className={`${slideBox} p-6 sm:p-10 flex flex-col justify-center`}>
                <Quote className="w-7 h-7 text-amber-600" />
                <blockquote
                  className={`mt-4 text-[1.0625rem] sm:text-lg text-stone-800 leading-relaxed ${quoteOpen ? '' : 'line-clamp-6 sm:line-clamp-none'}`}
                >
                  {t(`services.${key}Quote`)}
                </blockquote>
                {!quoteOpen && (
                  <button
                    type="button"
                    onClick={() => setQuoteOpen(true)}
                    tabIndex={slide === 2 ? 0 : -1}
                    className="sm:hidden mt-2 self-start text-sm font-medium text-amber-700"
                  >
                    {t('services.readMore')}
                  </button>
                )}
                <figcaption className="mt-5 text-sm">
                  <span className="font-semibold text-stone-900">{t(`services.${key}Author`)}</span>
                  {t(`services.${key}Meta`) && <span className="block mt-1 text-stone-500">{t(`services.${key}Meta`)}</span>}
                  {t(`services.${key}Note`) && <span className="block mt-1 text-xs text-stone-400">{t(`services.${key}Note`)}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-center gap-3">
            <button type="button" onClick={() => goSlide(slide - 1)} aria-label={t('services.carouselPrev')} className={roundButton}>
              <ChevronLeft className="w-4 h-4" />
            </button>
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => goSlide(i)}
                aria-label={`${i + 1} / ${SLIDE_COUNT}`}
                aria-current={slide === i}
                className={`h-2.5 rounded-full transition-all motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 ${
                  slide === i ? 'w-7 bg-amber-700' : 'w-2.5 bg-stone-300 hover:bg-stone-400'
                }`}
              />
            ))}
            <button type="button" onClick={() => goSlide(slide + 1)} aria-label={t('services.carouselNext')} className={roundButton}>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Written-up sessions, one row each */}
          <div className="mt-5 space-y-3">
            {cases.map(({ key, url }) => (
              <Link
                key={key}
                to={url}
                onClick={() => track('CTA Clicked', { cta_id: 'read_case', location: 'testimonials', destination_path: url })}
                className="group p-5 sm:px-8 rounded-2xl ring-1 ring-stone-300 hover:ring-stone-500 transition-shadow flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6"
              >
                <p className="text-sm font-semibold text-amber-700 shrink-0">{t('services.caseCardTitle')}</p>
                <p className="font-display text-lg font-bold text-stone-900 leading-snug">{t(`services.${key}`)}</p>
                <span className="sm:ml-auto shrink-0 inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 group-hover:text-stone-900">
                  {t('services.caseCardLink')}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Problems, each tagged with the stretch of the crossing it belongs to */}
      <section>
        <div className={`${WRAP} ${BAND}`}>
          <SectionTitle>{t('services.problemsTitle')}</SectionTitle>
          <div className="mt-5 grid sm:grid-cols-2 gap-x-12">
            {problems.map(({ key, layer }) => (
              <div key={key} className="py-4 border-t border-stone-300">
                <div className="flex items-start gap-2.5">
                  <span className="mt-1">
                    <TrackPill layer={layer}>{t(`services.${layer}Name`)}</TrackPill>
                  </span>
                  <p className="text-lg font-semibold text-stone-900 leading-snug">{t(`services.${key}Title`)}</p>
                </div>
                <p className="mt-2 text-stone-600 leading-normal">{t(`services.${key}`)}</p>
              </div>
            ))}
          </div>
          <div className="mt-2 pt-5 border-t border-stone-300 flex flex-col md:flex-row md:items-center gap-5 md:gap-10">
            <p className="flex-1 text-lg font-medium text-stone-900 leading-normal">{t('services.problemsOutro')}</p>
            <a
              href="#book"
              onClick={() => track('Booking CTA Clicked', { location: 'problems' })}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-amber-700 text-white font-semibold hover:bg-amber-800 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
            >
              {t('services.problemsCta')}
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Three blockers and my experience in each, tied to the circles by colour */}
      <section data-track="why_me" className="bg-stone-100">
        <div className={`${WRAP} ${BAND}`}>
          <SectionTitle>{t('services.layersTitle')}</SectionTitle>
          <p className="mt-3 text-lg text-stone-600 leading-normal max-w-2xl">{t('services.layersIntro')}</p>
          <div className="mt-6 grid lg:grid-cols-2 gap-6 lg:gap-8 items-center">
            <img
              src={VENN}
              alt={t('services.vennAlt')}
              width={1400}
              height={1288}
              loading="lazy"
              className="mx-auto w-full max-w-lg h-auto rounded-2xl bg-white border border-stone-200"
            />
            <div className="space-y-3">
              {layers.map((key) => (
                <div key={key} className={`p-5 rounded-xl bg-white border border-stone-200 border-l-4 ${TRACK_COLOURS[key].bar}`}>
                  <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <TrackPill layer={key}>{t(`services.${key}Name`)}</TrackPill>
                    <span className="font-display text-lg font-bold text-stone-900">{t(`services.${key}Step`)}</span>
                  </p>
                  <p className="mt-2.5 text-sm text-stone-600 leading-normal">
                    <span className="font-semibold text-stone-900">{t('services.issueLabel')}：</span>
                    {t(`services.${key}Issue`)}
                    {t(`services.${key}Do`)}
                  </p>
                  <p className="mt-2 text-sm text-stone-600 leading-normal">
                    <span className="font-semibold text-stone-900">{t('services.expLabel')}：</span>
                    {t(`services.${key}Exp`)}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-6 pl-4 border-l-4 border-amber-600 text-lg text-stone-900 font-medium leading-normal">
            {t('services.layersOutro')}{' '}
            <Link
              to={FERRY_URL}
              onClick={() => track('CTA Clicked', { cta_id: 'read_ferryman', location: 'why_me', destination_path: FERRY_URL })}
              className="inline-flex items-center gap-1 text-base text-amber-700 underline underline-offset-4 hover:text-amber-800"
            >
              {t('services.ferryLink')}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </p>
        </div>
      </section>

      {/* Booking: the two prices, what the report holds, the refund promise, and how to reach me */}
      <section id="book" data-track="book" className={`${WRAP} ${BAND} scroll-mt-16`}>
        <div className="p-6 sm:p-9 rounded-2xl bg-amber-50 ring-1 ring-amber-200 text-stone-800">
          <h2 className="font-display text-[1.75rem] sm:text-[2rem] font-bold leading-snug text-stone-900">{t('services.finalTitle')}</h2>
          <div className="mt-5 grid lg:grid-cols-[minmax(0,1fr)_15rem] gap-6 lg:gap-8 items-start">
            <div>
              <div className="grid sm:grid-cols-2 gap-3">
                {tiers.map((key) => (
                  <div key={key} className={`p-4 rounded-xl bg-white ${key === 'tier2' ? 'ring-2 ring-amber-600' : 'ring-1 ring-stone-200'}`}>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                      <p className="font-semibold text-stone-900 leading-snug">{t(`services.${key}Name`)}</p>
                      {key === 'tier2' && (
                        <span className="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-xs font-bold">{t('services.tier2Badge')}</span>
                      )}
                    </div>
                    <p className="mt-2 flex items-baseline gap-2">
                      <span className="text-3xl font-bold text-stone-900">{t(`services.${key}Price`)}</span>
                      <span className="text-sm text-stone-500">{t(`services.${key}Duration`)}</span>
                    </p>
                    <p className="mt-2 text-sm text-stone-600 leading-normal">{t(`services.${key}Desc`)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 p-4 rounded-xl bg-white ring-1 ring-stone-200">
                <p className="text-sm font-semibold text-stone-900">{t('services.outcomesIntro')}</p>
                <ul className="mt-2.5 grid sm:grid-cols-2 gap-x-6 gap-y-2">
                  {outcomes.map((item) => (
                    <li key={item} className="flex gap-2 text-sm text-stone-700 leading-normal">
                      <Check className="shrink-0 w-4 h-4 mt-0.5 text-amber-700" />
                      {t(`services.${item}`)}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-3 p-4 rounded-xl bg-white ring-1 ring-stone-200 flex gap-3">
                <ShieldCheck className="shrink-0 w-5 h-5 mt-0.5 text-amber-700" />
                <p className="text-sm text-stone-700 leading-normal">
                  <span className="font-semibold text-stone-900">{t('services.guaranteeTitle')}：</span>
                  {t('services.guarantee')}
                </p>
              </div>
              <p className="mt-4 text-stone-800 leading-normal">{t('services.finalDesc')}</p>
              <p className="mt-1 text-stone-800 leading-normal">{t('services.finalNoSell')}</p>
            </div>
            {/* QR, what to send, and the ID to copy */}
            <div className="w-full max-w-xs mx-auto lg:max-w-none p-4 rounded-2xl bg-white ring-1 ring-stone-200 text-center">
              <img
                onTouchStart={() => {
                  qrPressStart.current = Date.now();
                }}
                onTouchEnd={() => {
                  if (Date.now() - qrPressStart.current > 450) track('Contact Initiated', { method: 'wechat_qr_longpress', location: 'book', result: 'success' });
                }}
                src={WECHAT.qrImage}
                alt={t('wechat.alt')}
                width={160}
                height={160}
                loading="lazy"
                className="mx-auto w-40 h-40 object-contain"
              />
              <p className="mt-3 font-bold text-stone-900">{t('services.heroQrTitle')}</p>
              <p className="mt-1 text-sm text-stone-600 leading-snug">{t('services.heroQrDesc')}</p>
              <p className="mt-2 text-sm font-semibold text-stone-900">{t('services.finalNote')}</p>
              {WECHAT.id && (
                <button
                  type="button"
                  onClick={() => copyWechatId('book')}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-amber-700 hover:text-amber-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 rounded"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? t('services.copiedWechatId') : t('services.copyWechatId')}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile booking bar */}
      <div
        className={`md:hidden fixed inset-x-0 bottom-0 z-40 p-3 bg-white/95 backdrop-blur border-t border-stone-200 transition-transform duration-300 motion-reduce:transition-none ${
          showSticky ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <a
          href="#book"
          onClick={() => track('Booking CTA Clicked', { location: 'sticky_bar' })}
          className="flex items-center justify-center gap-2 w-full py-3 rounded-lg bg-amber-700 text-white font-semibold"
        >
          {t('services.stickyCta')}
          <ArrowRight className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};

export default Services;
