import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useEscape from '../hooks/useEscape';
import { JOB_OPENINGS } from '../config/careersConfig';
import {
  fetchCareers,
  fetchPlatforms,
  fetchPublishedPopupTemplate,
  getCachedPublishedPopupTemplate,
} from '../services/api';
import { buildPopupSrcDoc, isSafeNavigationPath } from '../utils/popupSandbox';

const DEFAULT_AUTO_DISMISS_MS = 5000;
const IFRAME_READY_TIMEOUT_MS = 2000;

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

function getTemplateSignature(tpl) {
  if (!tpl) return '';
  return `${tpl.id || tpl.templateId || ''}:${tpl.version || 0}:${tpl.publishedAt || ''}:${tpl.updatedAt || ''}`;
}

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
        fill="#2564eb00"
        fillOpacity="0.22"
      />
      <polygon
        points="152,120 202,149 202,207 152,236 102,207 102,149"
        fill="#17264000"
        fillOpacity="0.9"
        stroke="rgba(255, 255, 255, 0)"
        strokeWidth="1"
      />
      <polygon
        points="266,128 298,146 298,183 266,201 234,183 234,146"
        fill="#2564eb00"
        fillOpacity="0.48"
      />
    </svg>
  );
}

function FallbackPopupContent({ dismiss, onOpenEnquiry, navigate }) {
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
      onOpenEnquiry();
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
      className="relative w-[min(850px,92vw)] max-h-[88vh] flex flex-col rounded-[28px] bg-[#0B1426] border border-[rgba(255,255,255,0.10)] shadow-[0_28px_80px_rgba(0,0,0,0.65)] overflow-hidden"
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
          className="popup-fade-in py-4"
        >
          {active === 'launch' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-3.5">
              {LAUNCH_CARDS.map((title) => (
                <div
                  key={title}
                  className="bg-[#15243D] border border-[rgba(255,255,255,0.10)] rounded-[12px] px-4 py-4 min-h-[70px] flex items-center text-[#FFFFFF] font-semibold text-[14.5px] sm:text-[15px] leading-[1.35]"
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
  const initialCached = useMemo(() => getCachedPublishedPopupTemplate(), []);

  const [visible, setVisible] = useState(true);
  const [mode, setMode] = useState(initialCached ? 'dynamic' : 'loading');
  const [template, setTemplate] = useState(initialCached);
  const [iframeReady, setIframeReady] = useState(false);
  const [popupDims, setPopupDims] = useState({ width: 0, height: 0 });
  const [viewportRelativeWidth, setViewportRelativeWidth] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const dismissed = useRef(false);
  const autoTimerRef = useRef(null);
  const readyTimeoutRef = useRef(null);
  const iframeRef = useRef(null);
  const onDoneRef = useRef(onDone);
  const onOpenEnquiryRef = useRef(onOpenEnquiry);
  const templateRef = useRef(template);
  const iframeReadyRef = useRef(iframeReady);
  const popupDimsRef = useRef(popupDims);
  const viewportRef = useRef(viewport);
  const lastAttemptedWidthRef = useRef(null);
  const resizeBurstRef = useRef({ count: 0, windowStart: 0 });
  const viewportRelativeRef = useRef(false);

  const instanceId = useMemo(
    () => `aparaitech-live-${Math.random().toString(36).slice(2, 10)}`,
    []
  );

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    onOpenEnquiryRef.current = onOpenEnquiry;
  }, [onOpenEnquiry]);

  useEffect(() => {
    templateRef.current = template;
  }, [template]);

  useEffect(() => {
    iframeReadyRef.current = iframeReady;
  }, [iframeReady]);

  useEffect(() => {
    popupDimsRef.current = popupDims;
  }, [popupDims]);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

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
    setVisible(false);
    if (onDoneRef.current) onDoneRef.current();
  }, [clearAutoTimer]);

  const dismissRef = useRef(dismiss);
  useEffect(() => {
    dismissRef.current = dismiss;
  }, [dismiss]);

  // Track window viewport resizes so vw/%/responsive popups re-measure cleanly
  useEffect(() => {
    const onResize = () => {
      if (dismissed.current) return;
      const nextVp = { w: window.innerWidth, h: window.innerHeight };
      setViewport(nextVp);
      viewportRelativeRef.current = false;
      setViewportRelativeWidth(false);
      lastAttemptedWidthRef.current = null;
      if (iframeReadyRef.current) {
        setPopupDims({ width: 0, height: 0 });
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Fetch published template (instant stale-while-revalidate when cached; fast timeout when uncached)
  useEffect(() => {
    let active = true;
    const timeoutMs = templateRef.current ? 4000 : 1500;

    fetchPublishedPopupTemplate(timeoutMs).then((result) => {
      if (!active || dismissed.current) return;

      if (
        result.status === 'ok' &&
        result.template &&
        result.template.sourceFormat === 'html-css-js' &&
        result.template.htmlCode?.trim()
      ) {
        const nextSig = getTemplateSignature(result.template);
        const curSig = getTemplateSignature(templateRef.current);
        if (nextSig !== curSig || !templateRef.current) {
          viewportRelativeRef.current = false;
          setViewportRelativeWidth(false);
          lastAttemptedWidthRef.current = null;
          setIframeReady(false);
          setPopupDims({ width: 0, height: 0 });
          setTemplate(result.template);
          setMode('dynamic');
        }
      } else {
        if (result.status === 'error' || result.status === 'invalid') {
          console.warn('[Popup] Falling back to built-in popup:', result.error);
        }
        // Only switch to fallback if we do not already have a valid template or backend confirmed missing
        if (!templateRef.current || result.status === 'missing') {
          setTemplate(null);
          setMode('fallback');
        }
      }
    });

    return () => {
      active = false;
    };
  }, []);

  // Start auto-dismiss timer ONLY once the popup is actually visible to the user
  useEffect(() => {
    if (!visible || mode === 'loading') return undefined;
    if (mode === 'dynamic' && (!iframeReady || popupDims.width <= 0 || popupDims.height <= 0)) {
      return undefined;
    }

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
  }, [visible, mode, iframeReady, popupDims.width, popupDims.height, template, dismiss, clearAutoTimer]);

  // Safety timeout if dynamic iframe fails to report READY
  useEffect(() => {
    if (!visible || mode !== 'dynamic' || iframeReady) return undefined;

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
  }, [visible, mode, iframeReady]);

  useEffect(() => {
    return () => {
      if (readyTimeoutRef.current) window.clearTimeout(readyTimeoutRef.current);
      clearAutoTimer();
    };
  }, [clearAutoTimer]);

  // Lock page scroll only while an active popup UI is visibly rendered
  useEffect(() => {
    if (!visible || mode === 'loading') return undefined;
    if (mode === 'dynamic' && (!iframeReady || popupDims.width <= 0 || popupDims.height <= 0)) {
      return undefined;
    }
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
  }, [visible, mode, iframeReady, popupDims.width, popupDims.height, template]);

  // Stable restricted postMessage listener (never torn down on iframeReady updates)
  useEffect(() => {
    if (mode !== 'dynamic') return undefined;

    const applyMeasuredDimensions = (rawW, rawH, isInitialReady) => {
      const nextW = Math.max(0, Math.ceil(Number(rawW) || 0));
      const nextH = Math.max(0, Math.ceil(Number(rawH) || 0));
      if (nextW <= 0 || nextH <= 0) return;

      const now = performance.now();
      if (now - resizeBurstRef.current.windowStart > 500) {
        resizeBurstRef.current = { count: 1, windowStart: now };
      } else {
        resizeBurstRef.current.count += 1;
        if (resizeBurstRef.current.count > 12) return;
      }

      if (isInitialReady) {
        lastAttemptedWidthRef.current = {
          target: nextW,
          prev: viewportRef.current.w,
          at: now,
        };
        setPopupDims({ width: nextW, height: nextH });
        return;
      }

      const attempt = lastAttemptedWidthRef.current;
      if (
        !viewportRelativeRef.current &&
        attempt &&
        now - attempt.at < 350 &&
        attempt.prev > attempt.target &&
        nextW < attempt.target - 2
      ) {
        // Content width shrunk when iframe narrowed -> CSS width uses vw / %.
        // Keep wrapper tightly fitted to attempt.target while keeping iframe width at viewport.w.
        viewportRelativeRef.current = true;
        setViewportRelativeWidth(true);
        setPopupDims({ width: attempt.target, height: nextH });
        return;
      }

      const cur = popupDimsRef.current;
      if (viewportRelativeRef.current) {
        if (Math.abs(nextH - cur.height) > 1) {
          setPopupDims((prev) => ({ ...prev, height: nextH }));
        }
        return;
      }

      if (Math.abs(nextW - cur.width) > 1 || Math.abs(nextH - cur.height) > 1) {
        lastAttemptedWidthRef.current = {
          target: nextW,
          prev: cur.width || viewportRef.current.w,
          at: now,
        };
        setPopupDims({ width: nextW, height: nextH });
      }
    };

    const handleMessage = (event) => {
      if (dismissed.current) return;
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
          applyMeasuredDimensions(msg.payload?.width, msg.payload?.height, true);
          break;
        case 'DIMENSIONS':
          applyMeasuredDimensions(msg.payload?.width, msg.payload?.height, false);
          break;
        case 'INTERACTION':
          clearAutoTimer();
          break;
        case 'BACKDROP_CLICK':
          if (templateRef.current?.settings?.closeOnBackdrop !== false) {
            dismissRef.current();
          }
          break;
        case 'CLOSE':
          dismissRef.current();
          break;
        case 'NAVIGATE': {
          const target = msg.payload?.path;
          if (isSafeNavigationPath(target)) {
            dismissRef.current();
            navigate(target);
          }
          break;
        }
        case 'OPEN_ENQUIRY':
          dismissRef.current();
          if (onOpenEnquiryRef.current) {
            onOpenEnquiryRef.current();
          } else {
            navigate('/about#contact-details');
          }
          break;
        case 'ERROR':
          console.error('[Popup] Runtime error in published template:', msg.payload?.message);
          if (!iframeReadyRef.current) {
            setMode('fallback');
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [mode, instanceId, navigate, clearAutoTimer]);

  const allowEscape = mode !== 'dynamic' || template?.settings?.closeOnEscape !== false;
  useEscape(dismiss, visible && mode !== 'loading' && allowEscape);

  const parentColorScheme =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
      ? 'dark'
      : 'light';

  const dynamicSrcDoc = useMemo(() => {
    if (!visible || mode !== 'dynamic' || !template) return '';
    return buildPopupSrcDoc({
      htmlCode: template.htmlCode || '',
      cssCode: template.cssCode || '',
      jsCode: template.jsCode || '',
      securityPolicy: template.securityPolicy || {},
      instanceId,
      colorScheme: parentColorScheme,
    });
  }, [visible, mode, template, instanceId, parentColorScheme]);

  const templateKey = useMemo(() => {
    if (!template) return instanceId;
    return `${instanceId}:${getTemplateSignature(template)}`;
  }, [template, instanceId]);

  if (!visible || mode === 'loading') return null;

  const allowBackdropClose = mode !== 'dynamic' || template?.settings?.closeOnBackdrop !== false;
  const showHostClose = template?.settings?.showHostCloseButton !== false;

  const hasMeasured = popupDims.width > 0 && popupDims.height > 0;
  const wrapperW = hasMeasured ? popupDims.width : viewport.w;
  const wrapperH = hasMeasured ? popupDims.height : viewport.h;

  const iframeW = hasMeasured && !viewportRelativeWidth ? popupDims.width : viewport.w;
  const iframeH = hasMeasured ? popupDims.height : viewport.h;

  return (
    <div
      id="announcement-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Aparaitech Announcement"
      data-popup-mode={mode}
      data-popup-width={popupDims.width || undefined}
      data-popup-height={popupDims.height || undefined}
      style={
        mode === 'dynamic'
          ? {
              background: 'transparent',
              backgroundImage: 'none',
              border: 'none',
              borderRadius: 0,
              boxShadow: 'none',
              padding: 0,
              margin: 0,
              ...(!iframeReady || !hasMeasured ? { opacity: 0, pointerEvents: 'none' } : {}),
            }
          : undefined
      }
      onClick={(e) => {
        if (e.target === e.currentTarget && allowBackdropClose) dismiss();
      }}
      className={
        mode === 'dynamic'
          ? 'fixed inset-0 z-50 flex overflow-auto bg-transparent'
          : 'fixed inset-0 z-50 flex overflow-auto bg-[#060D1E]/75 backdrop-blur-md'
      }
    >
      {mode === 'dynamic' && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: `${wrapperW}px`,
            height: `${wrapperH}px`,
            margin: 'auto',
            padding: 0,
            background: 'transparent',
            backgroundImage: 'none',
            border: 'none',
            borderRadius: 0,
            boxShadow: 'none',
            overflow: viewportRelativeWidth ? 'hidden' : 'visible',
            opacity: iframeReady && hasMeasured ? 1 : 0,
            pointerEvents: iframeReady && hasMeasured ? 'auto' : 'none',
          }}
          className="relative shrink-0"
        >
          {showHostClose && iframeReady && hasMeasured && (
            <button
              id="close-modal-btn"
              type="button"
              aria-label="Close popup"
              onClick={dismiss}
              className="absolute top-2.5 right-2.5 z-20 w-9 h-9 rounded-full bg-[#172640]/90 hover:bg-[#1E3256] border border-[rgba(255,255,255,0.20)] text-[#FFFFFF] shadow-md flex items-center justify-center transition-transform duration-150 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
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
            key={templateKey}
            title={template?.name || 'Aparaitech Popup'}
            sandbox="allow-scripts allow-forms"
            srcDoc={dynamicSrcDoc}
            style={{
              width: `${iframeW}px`,
              height: `${iframeH}px`,
              maxWidth: 'none',
              background: 'transparent',
              border: 'none',
              borderRadius: 0,
              boxShadow: 'none',
              marginLeft: viewportRelativeWidth && hasMeasured ? `${Math.round((wrapperW - iframeW) / 2)}px` : undefined,
            }}
            className="block border-0 bg-transparent"
          />
        </div>
      )}

      {mode === 'fallback' && (
        <div className="m-auto p-3">
          <FallbackPopupContent
            dismiss={dismiss}
            onOpenEnquiry={onOpenEnquiry}
            navigate={navigate}
          />
        </div>
      )}
    </div>
  );
}
