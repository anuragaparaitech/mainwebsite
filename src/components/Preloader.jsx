import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useEscape from '../hooks/useEscape';
import { JOB_OPENINGS } from '../config/careersConfig';
import { fetchCareers, fetchPlatforms, fetchPublishedPopupTemplate } from '../services/api';
import { buildPopupSrcDoc, isSafeNavigationPath } from '../utils/popupSandbox';

const FADE_MS = 220;
const DEFAULT_AUTO_DISMISS_MS = 5000;
const IFRAME_READY_TIMEOUT_MS = 2500;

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
      <polygon
        points="246,-36 328,11 328,105 246,152 164,105 164,11"
        fill="#2563EB"
        fillOpacity="0.22"
      />
      <polygon
        points="152,120 202,149 202,207 152,236 102,207 102,149"
        fill="#172640"
        fillOpacity="0.9"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="1"
      />
      <polygon
        points="266,128 298,146 298,183 266,201 234,183 234,146"
        fill="#2563EB"
        fillOpacity="0.48"
      />
    </svg>
  );
}

function FallbackPopupContent({
  closing,
  dismiss,
  onOpenEnquiry,
  navigate,
}) {
  const [active, setActive] = useState('launch');
  const [careerJobs, setCareerJobs] = useState(() => JOB_OPENINGS);
  const [platformCount, setPlatformCount] = useState(null);
  const tabRefs = useRef({});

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
      onClick={(e) => e.stopPropagation()}
      className={`relative w-[min(850px,90vw)] md:h-[500px] max-h-[85vh] flex flex-col rounded-[28px] bg-[#0B1426] border border-[rgba(255,255,255,0.10)] shadow-[0_28px_80px_rgba(0,0,0,0.65)] overflow-hidden transition-transform duration-200 ${
        closing ? 'scale-95' : 'scale-100'
      }`}
    >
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

      <div className="flex-1 flex flex-col justify-between overflow-y-auto px-6 sm:px-8 py-5 sm:py-6 bg-[#0B1426] min-h-0">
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
  );
}

export default function Preloader({ onDone, onOpenEnquiry }) {
  const navigate = useNavigate();
  const [closing, setClosing] = useState(false);
  const [visible, setVisible] = useState(true);
  const [mode, setMode] = useState('loading'); // loading | dynamic | fallback
  const [template, setTemplate] = useState(null);
  const [iframeReady, setIframeReady] = useState(false);

  const dismissed = useRef(false);
  const closeTimerRef = useRef(null);
  const autoTimerRef = useRef(null);
  const readyTimeoutRef = useRef(null);
  const iframeRef = useRef(null);
  const onDoneRef = useRef(onDone);
  const instanceId = useMemo(
    () => `aparaitech-live-${Math.random().toString(36).slice(2, 10)}`,
    []
  );

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  const clearAutoTimer = useCallback(() => {
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  const dismiss = useCallback(() => {
    if (dismissed.current) return;
    dismissed.current = true;
    clearAutoTimer();
    if (readyTimeoutRef.current) {
      window.clearTimeout(readyTimeoutRef.current);
      readyTimeoutRef.current = null;
    }
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      if (onDoneRef.current) onDoneRef.current();
    }, FADE_MS);
  }, [clearAutoTimer]);

  // Fetch published popup template on mount; fall back safely on missing/error/unsupported
  useEffect(() => {
    let active = true;
    fetchPublishedPopupTemplate(3000).then((result) => {
      if (!active) return;
      if (
        result.status === 'ok' &&
        result.template &&
        result.template.sourceFormat === 'html-css-js' &&
        result.template.htmlCode?.trim()
      ) {
        setTemplate(result.template);
        setMode('dynamic');
      } else {
        if (result.status === 'error' || result.status === 'invalid') {
          console.warn('[Popup] Falling back to built-in popup:', result.error);
        }
        setMode('fallback');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Configure auto-dismiss timer once mode resolves
  useEffect(() => {
    if (!visible || mode === 'loading') return undefined;
    const ms =
      mode === 'dynamic'
        ? Number(template?.settings?.autoDismissMs ?? DEFAULT_AUTO_DISMISS_MS)
        : DEFAULT_AUTO_DISMISS_MS;

    if (!Number.isFinite(ms) || ms <= 0) return undefined;

    autoTimerRef.current = window.setTimeout(() => {
      dismiss();
    }, ms);

    return () => {
      clearAutoTimer();
    };
  }, [visible, mode, template, dismiss, clearAutoTimer]);

  // Guard against broken dynamic template that never reaches READY
  useEffect(() => {
    if (mode !== 'dynamic' || iframeReady) return undefined;
    readyTimeoutRef.current = window.setTimeout(() => {
      console.warn('[Popup] Sandboxed template did not initialize in time; using safe fallback.');
      setMode('fallback');
    }, IFRAME_READY_TIMEOUT_MS);

    return () => {
      if (readyTimeoutRef.current) {
        window.clearTimeout(readyTimeoutRef.current);
        readyTimeoutRef.current = null;
      }
    };
  }, [mode, iframeReady]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (readyTimeoutRef.current) window.clearTimeout(readyTimeoutRef.current);
      clearAutoTimer();
    };
  }, [clearAutoTimer]);

  // Lock page scroll while popup is open (respecting template setting)
  useEffect(() => {
    if (!visible) return undefined;
    const shouldLock = mode !== 'dynamic' || template?.settings?.lockScroll !== false;
    if (!shouldLock) return undefined;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [visible, mode, template]);

  // Restricted postMessage communication with sandboxed iframe
  useEffect(() => {
    if (mode !== 'dynamic') return undefined;

    const handleMessage = (event) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      const msg = event.data;
      if (!msg || msg.channel !== 'aparaitech-popup' || msg.instanceId !== instanceId) return;

      switch (msg.type) {
        case 'READY':
          setIframeReady(true);
          if (readyTimeoutRef.current) {
            window.clearTimeout(readyTimeoutRef.current);
            readyTimeoutRef.current = null;
          }
          break;
        case 'INTERACTION':
          clearAutoTimer();
          break;
        case 'CLOSE':
          dismiss();
          break;
        case 'NAVIGATE': {
          const target = msg.payload?.path;
          if (isSafeNavigationPath(target)) {
            dismiss();
            navigate(target);
          }
          break;
        }
        case 'OPEN_ENQUIRY':
          dismiss();
          if (onOpenEnquiry) {
            window.setTimeout(() => onOpenEnquiry(), FADE_MS);
          } else {
            navigate('/about#contact-details');
          }
          break;
        case 'ERROR':
          console.error('[Popup] Runtime error in published template:', msg.payload?.message);
          if (!iframeReady) {
            setMode('fallback');
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [mode, instanceId, iframeReady, dismiss, navigate, onOpenEnquiry, clearAutoTimer]);

  const allowEscape = mode !== 'dynamic' || template?.settings?.closeOnEscape !== false;
  useEscape(dismiss, visible && allowEscape);

  const dynamicSrcDoc = useMemo(() => {
    if (mode !== 'dynamic' || !template) return '';
    return buildPopupSrcDoc({
      htmlCode: template.htmlCode || '',
      cssCode: template.cssCode || '',
      jsCode: template.jsCode || '',
      securityPolicy: template.securityPolicy || {},
      instanceId,
    });
  }, [mode, template, instanceId]);

  if (!visible) return null;

  const allowBackdropClose = mode !== 'dynamic' || template?.settings?.closeOnBackdrop !== false;
  const containerWidth = template?.settings?.containerWidth || '850px';
  const containerHeight = template?.settings?.containerHeight || '500px';
  const showHostClose = template?.settings?.showHostCloseButton !== false;

  return (
    <div
      id="announcement-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Aparaitech Announcement"
      onClick={(e) => {
        if (e.target === e.currentTarget && allowBackdropClose) dismiss();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#060D1E]/75 backdrop-blur-md transition-opacity duration-200 ${
        closing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {mode === 'loading' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-[min(850px,90vw)] h-[240px] rounded-[28px] bg-[#0B1426] border border-[rgba(255,255,255,0.10)] shadow-[0_28px_80px_rgba(0,0,0,0.65)] flex items-center justify-center"
        >
          <div className="w-8 h-8 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin" />
        </div>
      )}

      {mode === 'dynamic' && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: `min(${containerWidth}, 92vw)`,
            height: `min(${containerHeight}, 88vh)`,
          }}
          className={`relative flex flex-col rounded-[28px] bg-[#0B1426] border border-[rgba(255,255,255,0.10)] shadow-[0_28px_80px_rgba(0,0,0,0.65)] overflow-hidden transition-transform duration-200 ${
            closing ? 'scale-95' : 'scale-100'
          }`}
        >
          {showHostClose && (
            <button
              id="close-modal-btn"
              type="button"
              aria-label="Close popup"
              onClick={dismiss}
              className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-[#172640]/90 hover:bg-[#1E3256] border border-[rgba(255,255,255,0.16)] text-[#FFFFFF] shadow-sm flex items-center justify-center transition-all duration-150 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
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
          )}
          <iframe
            ref={iframeRef}
            key={instanceId}
            title={template?.name || 'Aparaitech Popup'}
            sandbox="allow-scripts allow-forms"
            srcDoc={dynamicSrcDoc}
            className="w-full h-full border-0 bg-transparent"
          />
        </div>
      )}

      {mode === 'fallback' && (
        <FallbackPopupContent
          closing={closing}
          dismiss={dismiss}
          onOpenEnquiry={onOpenEnquiry}
          navigate={navigate}
        />
      )}
    </div>
  );
}
