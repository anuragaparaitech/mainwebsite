import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useEscape from '../hooks/useEscape';
import { JOB_OPENINGS } from '../config/careersConfig';
import { fetchCareers } from '../services/api';

const FADE_MS = 220;

const TAB_CONFIG = {
  launch: {
    key: 'launch',
    label: 'Launch',
    dispatchLabel: 'DISPATCH 2026.Q2',
    sideLabel: 'Product launch',
    sideFooter: 'PRODUCT BRIEFS',
    title: 'Aparaitech platform catalogue',
    description:
      'Explore Aparaitech product and solution briefs, including communication, AI and custom enterprise platform capabilities.',
    ctaLabel: 'Explore platforms',
  },
  careers: {
    key: 'careers',
    label: 'Careers',
    dispatchLabel: 'DISPATCH 2026.Q2',
    sideLabel: 'Now hiring',
    sideFooter: 'CAREER OPENINGS',
    title: 'Engineering & AI openings',
    description: 'Select an active role to view full details and requirements.',
    ctaLabel: 'View all openings',
  },
  consultation: {
    key: 'consultation',
    label: 'Consultation',
    dispatchLabel: 'DISPATCH 2026.Q2',
    sideLabel: 'Consultation',
    sideFooter: 'PROJECT ADVISORY',
    title: "Let's talk",
    description:
      'Get expert advice for your project. Tell us what you want to build and our team will help you choose the right solution.',
    ctaLabel: 'Book a consultation',
  },
};

const TAB_ORDER = ['launch', 'careers', 'consultation'];

function SideIcon({ active }) {
  if (active === 'careers') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }
  if (active === 'consultation') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
        <path d="M9 16l2 2 4-4" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
      <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
      <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
    </svg>
  );
}

export default function Preloader({ onDone, onOpenEnquiry }) {
  const navigate = useNavigate();
  const [active, setActive] = useState('launch');
  const [closing, setClosing] = useState(false);
  const [visible, setVisible] = useState(true);
  const [careerJobs, setCareerJobs] = useState(() => JOB_OPENINGS);
  const dismissed = useRef(false);
  const tabRefs = useRef({});
  const closeTimerRef = useRef(null);

  const dismiss = useCallback(() => {
    if (dismissed.current) return;
    dismissed.current = true;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      if (onDone) onDone();
    }, FADE_MS);
  }, [onDone]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!visible) return undefined;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [visible]);

  useEffect(() => {
    let mounted = true;
    fetchCareers().then((data) => {
      if (!mounted || !Array.isArray(data) || data.length === 0) return;
      setCareerJobs(
        data.map((item) => ({
          id: item._id || item.title,
          title: item.title,
          department: item.department,
          location: item.location,
        }))
      );
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEscape(dismiss, visible);

  if (!visible) return null;

  const currentTab = TAB_CONFIG[active] || TAB_CONFIG.launch;
  const visibleJobs = careerJobs.slice(0, 3);

  const handleTabKeyDown = (e, idx) => {
    let nextIndex = null;
    if (e.key === 'ArrowRight') nextIndex = (idx + 1) % TAB_ORDER.length;
    else if (e.key === 'ArrowLeft') nextIndex = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = TAB_ORDER.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      const nextKey = TAB_ORDER[nextIndex];
      setActive(nextKey);
      tabRefs.current[nextKey]?.focus();
    }
  };

  const handlePrimaryAction = () => {
    if (active === 'launch') {
      dismiss();
      navigate('/platforms');
      return;
    }
    if (active === 'careers') {
      dismiss();
      navigate('/careers');
      return;
    }
    dismiss();
    if (onOpenEnquiry) {
      window.setTimeout(() => onOpenEnquiry(), FADE_MS);
    } else {
      navigate('/about#contact-details');
    }
  };

  const handleSelectRole = (job) => {
    dismiss();
    navigate(`/careers?job=${encodeURIComponent(String(job.id))}`);
  };

  return (
    <div
      id="announcement-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="popup-heading"
      aria-describedby="popup-description"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060D1E]/70 backdrop-blur-md transition-opacity duration-200 ${
        closing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-[900px] max-w-[90vw] md:h-[450px] max-h-[85vh] rounded-xl bg-[#0B1830] border border-white/10 shadow-[0_24px_70px_rgba(0,0,0,0.6)] overflow-hidden grid grid-cols-1 md:grid-cols-[270px_1fr] transition-transform duration-200 ${
          closing ? 'scale-95' : 'scale-100'
        }`}
      >
        {/* Left Dark Navy Column */}
        <aside className="bg-[#0B1830] border-b md:border-b-0 md:border-r border-white/10 px-5 py-4 md:p-8 flex flex-row md:flex-col items-center md:items-start justify-between gap-4 shrink-0">
          <div className="inline-flex items-center gap-2 font-mono-tag text-[11px] uppercase tracking-[0.14em] text-[#98A8C0]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#60A5FA]" />
            <span>{currentTab.dispatchLabel}</span>
          </div>

          <div key={`side-${active}`} className="flex flex-row md:flex-col items-center md:items-start gap-3.5 popup-fade-in">
            <span className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-[#131F36] border border-white/10 text-[#60A5FA] flex items-center justify-center shrink-0">
              <SideIcon active={active} />
            </span>
            <p className="text-[15px] md:text-[17px] font-semibold text-[#F5F7FC] leading-snug">
              {currentTab.sideLabel}
            </p>
          </div>

          <span className="hidden md:block font-mono-tag text-[11px] uppercase tracking-[0.14em] text-[#98A8C0]/80">
            {currentTab.sideFooter}
          </span>
        </aside>

        {/* Right Content Column */}
        <div className="relative bg-[#0D1930] px-5 py-5 md:px-9 md:py-8 flex flex-col min-w-0 min-h-0 overflow-y-auto">
          {/* Close Button */}
          <button
            id="close-modal-btn"
            type="button"
            aria-label="Close popup"
            onClick={dismiss}
            className="absolute top-4 right-4 md:top-6 md:right-6 w-8 h-8 rounded-full flex items-center justify-center text-[#98A8C0] hover:text-[#F5F7FC] hover:bg-[#131F36] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1769E8] cursor-pointer"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            >
              <path d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5" />
            </svg>
          </button>

          {/* Navigation Tabs */}
          <div
            role="tablist"
            aria-label="Popup sections"
            className="flex items-center gap-6 border-b border-white/10 pr-10 shrink-0"
          >
            {TAB_ORDER.map((key, idx) => {
              const tab = TAB_CONFIG[key];
              const isSelected = active === key;
              return (
                <button
                  key={key}
                  ref={(el) => {
                    tabRefs.current[key] = el;
                  }}
                  id={`tab-${key}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`content-${key}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActive(key)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`pb-2.5 -mb-px border-b-2 text-[13.5px] sm:text-[14px] font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1769E8] cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'border-[#1769E8] text-[#F5F7FC]'
                      : 'border-transparent text-[#98A8C0] hover:text-[#F5F7FC]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Dynamic Tab Content */}
          <div
            key={`panel-${active}`}
            id={`content-${active}`}
            role="tabpanel"
            aria-labelledby={`tab-${active}`}
            className="flex-1 pt-6 pb-4 flex flex-col justify-start min-h-[190px] popup-fade-in"
          >
            <div>
              <h2
                id="popup-heading"
                className="text-[20px] sm:text-[22px] font-bold text-[#F5F7FC] tracking-tight leading-snug"
              >
                {currentTab.title}
              </h2>
              <p
                id="popup-description"
                className="text-[13.5px] sm:text-[14px] text-[#98A8C0] leading-relaxed mt-2 max-w-[500px]"
              >
                {currentTab.description}
              </p>
            </div>

            {active === 'careers' && (
              <div className="mt-4 space-y-2">
                {visibleJobs.length > 0 ? (
                  visibleJobs.map((job) => (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => handleSelectRole(job)}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#131F36] hover:bg-[#192845] border border-white/10 hover:border-[#1769E8]/60 text-left transition-colors group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1769E8]"
                    >
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-[#F5F7FC] truncate">
                          {job.title}
                        </p>
                        {(job.department || job.location) && (
                          <p className="text-[11.5px] text-[#98A8C0] truncate">
                            {[job.department, job.location].filter(Boolean).join(' • ')}
                          </p>
                        )}
                      </div>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        className="w-4 h-4 text-[#1769E8] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M6 3.5L10.5 8L6 12.5" />
                      </svg>
                    </button>
                  ))
                ) : (
                  <p className="text-[13.5px] text-[#98A8C0] py-2">
                    View all current openings on the Careers page.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[6px] bg-[#1769E8] hover:bg-[#1458C5] text-[#F5F7FC] text-[13.5px] font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1769E8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D1930]"
            >
              <span>{currentTab.ctaLabel}</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </button>

            <button
              type="button"
              onClick={dismiss}
              className="px-3 py-2 rounded-[6px] text-[13.5px] font-medium text-[#98A8C0] hover:text-[#F5F7FC] hover:bg-[#131F36] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1769E8]"
            >
              Acknowledge
            </button>
          </div>
        </div>

        {/* Bottom Accent Line matching reference */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[3px] bg-[#1769E8]"
        />
      </div>
    </div>
  );
}
