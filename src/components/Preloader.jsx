import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useEscape from '../hooks/useEscape';
import { JOB_OPENINGS } from '../config/careersConfig';
import { fetchCareers, fetchPlatforms } from '../services/api';

const FADE_MS = 220;
const AUTO_DISMISS_MS = 5000;

const LAUNCH_CARDS = [
  'Communication platforms',
  'AI solutions',
  'Custom enterprise platforms',
];

const TAB_CONFIG = {
  launch: {
    key: 'launch',
    label: 'Launch',
    heading: 'Explore our platforms',
    subtitle: '9+ live platforms, built for business.',
    ctaLabel: 'Explore platforms',
  },
  careers: {
    key: 'careers',
    label: 'Careers',
    heading: 'We’re hiring',
    subtitle: 'Choose a role to see the details.',
    ctaLabel: 'View all openings',
  },
  consultation: {
    key: 'consultation',
    label: 'Consultation',
    heading: 'Let’s talk',
    subtitle: 'Get expert advice for your project.',
    ctaLabel: 'Book a consultation',
  },
};

const TAB_ORDER = ['launch', 'careers', 'consultation'];

function HeaderHexagons() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 220"
      fill="none"
      className="pointer-events-none select-none absolute right-0 top-0 h-full w-[190px] sm:w-[290px] opacity-60 sm:opacity-100"
      preserveAspectRatio="xMaxYMid slice"
    >
      {/* Large top-right hexagon */}
      <polygon
        points="246,-36 328,11 328,105 246,152 164,105 164,11"
        fill="#2563EB"
        fillOpacity="0.22"
      />
      {/* Medium bottom-left hexagon */}
      <polygon
        points="152,120 202,149 202,207 152,236 102,207 102,149"
        fill="#172640"
        fillOpacity="0.9"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="1"
      />
      {/* Small accent hexagon */}
      <polygon
        points="266,128 298,146 298,183 266,201 234,183 234,146"
        fill="#2563EB"
        fillOpacity="0.48"
      />
    </svg>
  );
}

export default function Preloader({ onDone, onOpenEnquiry }) {
  const navigate = useNavigate();
  const [active, setActive] = useState('launch');
  const [closing, setClosing] = useState(false);
  const [visible, setVisible] = useState(true);
  const [careerJobs, setCareerJobs] = useState(() => JOB_OPENINGS);
  const [platformCount, setPlatformCount] = useState(null);
  const dismissed = useRef(false);
  const tabRefs = useRef({});
  const closeTimerRef = useRef(null);
  const autoTimerRef = useRef(null);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  const dismiss = useCallback(() => {
    if (dismissed.current) return;
    dismissed.current = true;
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      if (onDoneRef.current) onDoneRef.current();
    }, FADE_MS);
  }, []);

  useEffect(() => {
    if (!visible) return undefined;
    autoTimerRef.current = window.setTimeout(() => {
      dismiss();
    }, AUTO_DISMISS_MS);
    return () => {
      if (autoTimerRef.current) {
        window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    };
  }, [visible, dismiss]);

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

    fetchPlatforms().then((data) => {
      if (!mounted || !Array.isArray(data) || data.length === 0) return;
      setPlatformCount(data.length);
    });

    return () => {
      mounted = false;
    };
  }, []);

  useEscape(dismiss, visible);

  if (!visible) return null;

  const currentTab = TAB_CONFIG[active] || TAB_CONFIG.launch;
  const launchSubtitle =
    platformCount && platformCount >= 9
      ? `${platformCount}+ live platforms, built for business.`
      : TAB_CONFIG.launch.subtitle;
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
      aria-describedby="popup-subtitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060D1E]/75 backdrop-blur-md transition-opacity duration-200 ${
        closing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-[min(850px,90vw)] md:h-[500px] max-h-[85vh] flex flex-col rounded-[28px] bg-[#0B1426] border border-[rgba(255,255,255,0.10)] shadow-[0_28px_80px_rgba(0,0,0,0.65)] overflow-hidden transition-transform duration-200 ${
          closing ? 'scale-95' : 'scale-100'
        }`}
      >
        {/* Header Section */}
        <header className="relative shrink-0 bg-[#102344] border-b border-[rgba(255,255,255,0.10)] px-6 sm:px-8 pt-5 sm:pt-6 pb-5 text-[#FFFFFF] overflow-hidden">
          <HeaderHexagons />

          <div className="relative z-10 flex items-center justify-between gap-4">
            <span className="text-[14px] font-semibold tracking-tight text-[#FFFFFF]">
              Aparaitech
            </span>
            <button
              id="close-modal-btn"
              type="button"
              aria-label="Close popup"
              onClick={dismiss}
              className="w-9 h-9 rounded-full bg-[#172640] hover:bg-[#1E3256] border border-[rgba(255,255,255,0.10)] text-[#FFFFFF] shadow-sm flex items-center justify-center transition-all duration-150 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer shrink-0"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
              >
                <path d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5" />
              </svg>
            </button>
          </div>

          <div key={`header-${active}`} className="relative z-10 mt-3 pr-12 sm:pr-40 popup-fade-in">
            <h2
              id="popup-heading"
              className="text-[22px] sm:text-[28px] font-extrabold tracking-[-0.02em] leading-[1.15] text-[#FFFFFF]"
            >
              {currentTab.heading}
            </h2>
            <p
              id="popup-subtitle"
              className="text-[13.5px] sm:text-[14.5px] font-normal text-[#CBD5E1] mt-1.5"
            >
              {active === 'launch' ? launchSubtitle : currentTab.subtitle}
            </p>
          </div>
        </header>

        {/* Main Content Section */}
        <div className="flex-1 flex flex-col justify-between overflow-y-auto px-6 sm:px-8 py-5 sm:py-6 bg-[#0B1426] min-h-0">
          {/* Navigation Section */}
          <div
            role="tablist"
            aria-label="Popup navigation"
            className="grid grid-cols-3 bg-[#172640] border border-[rgba(255,255,255,0.10)] p-1.5 rounded-[12px] gap-1 shrink-0"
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
                  className={`py-2 px-2 sm:px-4 rounded-[9px] text-[13px] sm:text-[14px] font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer truncate ${
                    isSelected
                      ? 'bg-[#1D4ED8] text-[#FFFFFF] shadow-sm'
                      : 'text-[#A8B5C9] hover:text-[#FFFFFF]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Dynamic Tab Body */}
          <div
            key={`panel-${active}`}
            id={`content-${active}`}
            role="tabpanel"
            aria-labelledby={`tab-${active}`}
            className="popup-fade-in my-auto py-4"
          >
            {active === 'launch' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-3.5">
                {LAUNCH_CARDS.map((title) => (
                  <div
                    key={title}
                    className="bg-[#15243D] border border-[rgba(255,255,255,0.10)] rounded-[12px] px-4 py-4 min-h-[70px] md:min-h-[92px] flex items-start text-[#FFFFFF] font-semibold text-[14.5px] sm:text-[15px] leading-[1.35]"
                  >
                    {title}
                  </div>
                ))}
              </div>
            )}

            {active === 'careers' && (
              <div className="space-y-2.5">
                {visibleJobs.length > 0 ? (
                  visibleJobs.map((job) => (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => handleSelectRole(job)}
                      className="w-full flex items-center justify-between gap-4 bg-[#15243D] hover:bg-[#1B2E4E] border border-[rgba(255,255,255,0.10)] hover:border-[#2563EB]/70 rounded-[12px] px-4 py-3 text-left transition-colors duration-150 group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                    >
                      <span className="text-[#FFFFFF] font-semibold text-[14px] sm:text-[15px] leading-snug truncate">
                        {job.title}
                      </span>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        className="w-4 h-4 text-[#2563EB] shrink-0 transition-transform duration-150 group-hover:translate-x-1"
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
                  <p className="text-[#CBD5E1] text-[14.5px] py-3">
                    Explore open engineering and AI roles on our Careers page.
                  </p>
                )}
              </div>
            )}

            {active === 'consultation' && (
              <div className="bg-[#15243D] border border-[rgba(255,255,255,0.10)] rounded-[12px] px-5 py-4 sm:py-5">
                <p className="text-[#CBD5E1] text-[14.5px] sm:text-[15.5px] leading-[1.6] max-w-[640px]">
                  Tell us what you want to build. Our team will help you choose the right platform or plan a custom one.
                </p>
              </div>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-4 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="px-5 py-2.5 rounded-[10px] bg-[#2563EB] hover:bg-[#1D4ED8] text-[#FFFFFF] font-semibold text-[14px] shadow-sm transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1426]"
            >
              {currentTab.ctaLabel}
            </button>

            <button
              type="button"
              onClick={dismiss}
              className="px-3 py-2 rounded-[10px] text-[#A8B5C9] hover:text-[#FFFFFF] font-semibold text-[14px] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              Not now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
