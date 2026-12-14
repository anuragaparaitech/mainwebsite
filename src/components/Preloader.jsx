import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useEscape from '../hooks/useEscape';
import { JOB_OPENINGS } from '../config/careersConfig';
import { fetchCareers, fetchPlatforms } from '../services/api';

const FADE_MS = 250;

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
  },
  careers: {
    key: 'careers',
    label: 'Careers',
    heading: 'We’re hiring',
    subtitle: 'Choose a role to see the details.',
  },
  consultation: {
    key: 'consultation',
    label: 'Consultation',
    heading: 'Let’s talk',
    subtitle: 'Get expert advice for your project.',
  },
};

const TAB_ORDER = ['launch', 'careers', 'consultation'];

function HeaderHexagons() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 220"
      fill="none"
      className="pointer-events-none select-none absolute right-0 top-0 h-full w-[210px] sm:w-[320px] opacity-35 sm:opacity-100"
      preserveAspectRatio="xMaxYMid slice"
    >
      {/* Large top-right translucent blue hexagon */}
      <polygon
        points="246,-36 328,11 328,105 246,152 164,105 164,11"
        fill="#3277F9"
        fillOpacity="0.58"
      />
      {/* Medium deep-blue hexagon at bottom-left of cluster */}
      <polygon
        points="152,120 202,149 202,207 152,236 102,207 102,149"
        fill="#083BA4"
        fillOpacity="0.72"
      />
      {/* Small bright cyan hexagon at bottom-right */}
      <polygon
        points="266,128 298,146 298,183 266,201 234,183 234,146"
        fill="#57DCF6"
        fillOpacity="0.96"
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

  const handleNavigate = (path) => {
    dismiss();
    navigate(path);
  };

  const handleSelectRole = (job) => {
    dismiss();
    navigate(`/careers?job=${encodeURIComponent(String(job.id))}`);
  };

  const handleBookConsultation = () => {
    dismiss();
    if (onOpenEnquiry) {
      window.setTimeout(() => onOpenEnquiry(), FADE_MS);
    } else {
      navigate('/about#contact-details');
    }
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
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#070D1B]/90 backdrop-blur-[2px] overflow-y-auto transition-opacity duration-300 ${
        closing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-[780px] max-h-[92vh] flex flex-col rounded-[30px] bg-[#ffffff] shadow-[0_32px_90px_rgba(0,0,0,0.6)] overflow-hidden transition-transform duration-300 ${
          closing ? 'scale-95' : 'scale-100'
        }`}
      >
        {/* Blue Header */}
        <header className="relative shrink-0 bg-gradient-to-br from-[#0656F2] via-[#044BE0] to-[#023EC9] px-6 sm:px-10 pt-6 sm:pt-8 pb-7 sm:pb-8 text-[#ffffff] overflow-hidden">
          <HeaderHexagons />

          <div className="relative z-10 flex items-center justify-between gap-4">
            <span className="text-[14px] sm:text-[15px] font-semibold tracking-tight text-[#ffffff]">
              Aparaitech
            </span>
            <button
              id="close-modal-btn"
              type="button"
              aria-label="Close popup"
              onClick={dismiss}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#ffffff] text-[#0B1528] hover:bg-[#F1F5F9] shadow-md flex items-center justify-center transition-transform duration-150 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer shrink-0"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <path d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5" />
              </svg>
            </button>
          </div>

          <div key={`header-${active}`} className="relative z-10 mt-5 sm:mt-6 pr-12 sm:pr-40 popup-fade-in">
            <h2
              id="popup-heading"
              className="text-[26px] sm:text-[36px] font-extrabold tracking-[-0.025em] leading-[1.15] text-[#ffffff]"
            >
              {currentTab.heading}
            </h2>
            <p
              id="popup-subtitle"
              className="text-[14px] sm:text-[15.5px] font-normal text-[#ffffff]/90 mt-2"
            >
              {active === 'launch' ? launchSubtitle : currentTab.subtitle}
            </p>
          </div>
        </header>

        {/* White Content Section */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-10 pt-6 sm:pt-7 pb-7 sm:pb-8 bg-[#ffffff]">
          {/* Navigation Tabs */}
          <div
            role="tablist"
            aria-label="Popup navigation"
            className="grid grid-cols-3 bg-[#EEF3FB] p-1.5 rounded-[14px] gap-1"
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
                  className={`py-2.5 sm:py-3 px-2 sm:px-4 rounded-[10px] text-[13px] sm:text-[14.5px] font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0452EB] cursor-pointer truncate ${
                    isSelected
                      ? 'bg-[#0B1528] text-[#ffffff] shadow-sm'
                      : 'text-[#475569] hover:text-[#0B1528]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Launch Tab Panel */}
          {active === 'launch' && (
            <div
              key="panel-launch"
              id="content-launch"
              role="tabpanel"
              aria-labelledby="tab-launch"
              className="popup-fade-in mt-6 sm:mt-7"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
                {LAUNCH_CARDS.map((title) => (
                  <div
                    key={title}
                    className="bg-[#F4F7FC] rounded-[14px] px-5 py-5 min-h-[76px] md:min-h-[96px] flex items-start text-[#0F1E36] font-semibold text-[15px] sm:text-[16px] leading-[1.35]"
                  >
                    {title}
                  </div>
                ))}
              </div>

              <div className="mt-7 sm:mt-8 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => handleNavigate('/platforms')}
                  className="px-6 py-3.5 rounded-[12px] bg-[#0452EB] hover:bg-[#0040C1] text-[#ffffff] font-semibold text-[14px] sm:text-[15px] shadow-sm transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0452EB] focus-visible:ring-offset-2"
                >
                  Explore platforms
                </button>
                <button
                  type="button"
                  onClick={dismiss}
                  className="px-3 py-2 rounded-[10px] text-[#475569] hover:text-[#0F1E36] font-semibold text-[14px] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0452EB]"
                >
                  Not now
                </button>
              </div>
            </div>
          )}

          {/* Careers Tab Panel */}
          {active === 'careers' && (
            <div
              key="panel-careers"
              id="content-careers"
              role="tabpanel"
              aria-labelledby="tab-careers"
              className="popup-fade-in mt-6 sm:mt-7"
            >
              <div className="space-y-3">
                {visibleJobs.length > 0 ? (
                  visibleJobs.map((job) => (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => handleSelectRole(job)}
                      className="w-full flex items-center justify-between gap-4 bg-[#F4F7FC] hover:bg-[#E7EFFC] rounded-[14px] px-5 py-4 text-left transition-colors duration-150 group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0452EB]"
                    >
                      <span className="text-[#0F1E36] font-semibold text-[15px] sm:text-[16px] leading-snug">
                        {job.title}
                      </span>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        className="w-4 h-4 text-[#0452EB] shrink-0 transition-transform duration-150 group-hover:translate-x-1"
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
                  <p className="text-[#475569] text-[15px] py-4">
                    Explore open engineering and AI roles on our Careers page.
                  </p>
                )}
              </div>

              <div className="mt-7 sm:mt-8 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => handleNavigate('/careers')}
                  className="px-6 py-3.5 rounded-[12px] bg-[#0452EB] hover:bg-[#0040C1] text-[#ffffff] font-semibold text-[14px] sm:text-[15px] shadow-sm transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0452EB] focus-visible:ring-offset-2"
                >
                  View all openings
                </button>
                <button
                  type="button"
                  onClick={dismiss}
                  className="px-3 py-2 rounded-[10px] text-[#475569] hover:text-[#0F1E36] font-semibold text-[14px] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0452EB]"
                >
                  Not now
                </button>
              </div>
            </div>
          )}

          {/* Consultation Tab Panel */}
          {active === 'consultation' && (
            <div
              key="panel-consultation"
              id="content-consultation"
              role="tabpanel"
              aria-labelledby="tab-consultation"
              className="popup-fade-in mt-6 sm:mt-7"
            >
              <div className="min-h-[84px] flex items-center">
                <p className="text-[#1E293B] text-[15.5px] sm:text-[17px] leading-[1.6] max-w-[540px]">
                  Tell us what you want to build. Our team will help you choose the right platform or plan a custom one.
                </p>
              </div>

              <div className="mt-7 sm:mt-8 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handleBookConsultation}
                  className="px-6 py-3.5 rounded-[12px] bg-[#0452EB] hover:bg-[#0040C1] text-[#ffffff] font-semibold text-[14px] sm:text-[15px] shadow-sm transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0452EB] focus-visible:ring-offset-2"
                >
                  Book a consultation
                </button>
                <button
                  type="button"
                  onClick={dismiss}
                  className="px-3 py-2 rounded-[10px] text-[#475569] hover:text-[#0F1E36] font-semibold text-[14px] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0452EB]"
                >
                  Not now
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
