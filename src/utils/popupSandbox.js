export function buildCspPolicy(securityPolicy = {}) {
  const scriptOrigins = Array.isArray(securityPolicy.allowedScriptOrigins)
    ? securityPolicy.allowedScriptOrigins.filter((o) => /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(o))
    : [];
  const styleOrigins = Array.isArray(securityPolicy.allowedStyleOrigins)
    ? securityPolicy.allowedStyleOrigins.filter((o) => /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(o))
    : [];
  const connectOrigins = Array.isArray(securityPolicy.allowedConnectOrigins)
    ? securityPolicy.allowedConnectOrigins.filter((o) => /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(o))
    : [];

  const scriptSrc = securityPolicy.allowExternalScripts && scriptOrigins.length
    ? `'unsafe-inline' ${scriptOrigins.join(' ')}`
    : `'unsafe-inline'`;

  const styleSrc = securityPolicy.allowExternalStyles && styleOrigins.length
    ? `'unsafe-inline' ${styleOrigins.join(' ')}`
    : `'unsafe-inline'`;

  const imgSrc = securityPolicy.allowExternalImages !== false
    ? `'self' data: blob: https:`
    : `'self' data: blob:`;

  const fontSrc = securityPolicy.allowExternalStyles
    ? `data: https://fonts.gstatic.com`
    : `data:`;

  const connectSrc = securityPolicy.allowNetworkRequests && connectOrigins.length
    ? connectOrigins.join(' ')
    : `'none'`;

  return [
    "default-src 'none'",
    `script-src ${scriptSrc}`,
    `style-src ${styleSrc}`,
    `img-src ${imgSrc}`,
    `font-src ${fontSrc}`,
    `connect-src ${connectSrc}`,
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
}

function sanitizeHtmlFragment(html = '') {
  return String(html || '')
    .replace(/<meta[^>]+http-equiv\s*=\s*['"]?content-security-policy[^>]*>/gi, '')
    .replace(/<base\b[^>]*>/gi, '');
}

function escapeClosingTag(code = '', tagName = 'script') {
  const re = new RegExp(`</(${tagName})`, 'gi');
  return String(code || '').replace(re, '<\\/$1');
}

export function isSafeNavigationPath(path) {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//');
}

/**
 * Generates an isolated HTML document for sandboxed iframe rendering (`srcDoc`).
 * Zero padding/min-height wrapper constraints: measures exact rendered content
 * bounds and communicates dimensions safely via postMessage.
 */
export function buildPopupSrcDoc({
  htmlCode = '',
  cssCode = '',
  jsCode = '',
  securityPolicy = {},
  instanceId = 'live-popup',
  colorScheme = 'light',
}) {
  const csp = buildCspPolicy(securityPolicy);
  const safeHtml = sanitizeHtmlFragment(htmlCode);
  const safeCss = escapeClosingTag(cssCode, 'style');
  const safeJs = escapeClosingTag(jsCode, 'script');
  const serializedId = JSON.stringify(String(instanceId));
  const safeScheme = colorScheme === 'dark' ? 'dark' : 'light';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="${safeScheme}" />
  <meta http-equiv="Content-Security-Policy" content="${csp.replace(/"/g, '&quot;')}" />
  <style id="aparaitech-stage-base">
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: transparent;
      color-scheme: ${safeScheme};
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    body {
      width: 100%;
      height: auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      overflow: visible;
    }
  </style>
  <style id="aparaitech-custom-css">
${safeCss}
  </style>
  <script>
    (function () {
      var INSTANCE_ID = ${serializedId};
      var CHANNEL = 'aparaitech-popup';
      var hadBootError = false;
      var domReady = false;
      var hadVisibleRender = false;
      var lastW = -1;
      var lastH = -1;

      function emit(type, payload) {
        try {
          window.parent.postMessage({
            channel: CHANNEL,
            instanceId: INSTANCE_ID,
            type: type,
            payload: payload || {}
          }, '*');
        } catch (_) {}
      }

      function isElementHidden(el, cs) {
        if (cs.display === 'none' || cs.visibility === 'hidden') return true;
        if (hadVisibleRender && el.getAttribute('aria-hidden') === 'true') return true;
        if (Number(cs.opacity) === 0) {
          var dur = parseFloat(cs.transitionDuration || '0');
          if (!dur || hadVisibleRender) return true;
        }
        return false;
      }

      function measurePopupBounds() {
        var body = document.body;
        if (!body) return { width: 0, height: 0 };
        var elements = [];
        for (var i = 0; i < body.children.length; i++) {
          var child = body.children[i];
          var tag = child.tagName;
          if (tag !== 'SCRIPT' && tag !== 'STYLE' && tag !== 'LINK') {
            elements.push(child);
          }
        }
        if (!elements.length) {
          return { width: 0, height: 0 };
        }
        var minL = Infinity, minT = Infinity, maxR = -Infinity, maxB = -Infinity;
        for (var j = 0; j < elements.length; j++) {
          var el = elements[j];
          var cs = window.getComputedStyle(el);
          if (isElementHidden(el, cs)) continue;
          var r = el.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) continue;
          if (r.left < minL) minL = r.left;
          if (r.top < minT) minT = r.top;
          if (r.right > maxR) maxR = r.right;
          if (r.bottom > maxB) maxB = r.bottom;
        }
        if (!isFinite(minL)) {
          return { width: 0, height: 0 };
        }
        return {
          width: Math.ceil(maxR - minL),
          height: Math.ceil(maxB - minT)
        };
      }

      var closeEmitSent = false;
      function emitCloseOnce(reason) {
        if (closeEmitSent) return;
        closeEmitSent = true;
        emit('CLOSE', { reason: reason || 'close' });
      }

      function checkAndEmitDimensions(force) {
        var dims = measurePopupBounds();
        if (dims.width > 0 && dims.height > 0) {
          hadVisibleRender = true;
        } else if (hadVisibleRender) {
          emitCloseOnce('content-hidden');
          return;
        }
        if (force || Math.abs(dims.width - lastW) > 1 || Math.abs(dims.height - lastH) > 1) {
          lastW = dims.width;
          lastH = dims.height;
          emit('DIMENSIONS', dims);
        }
      }

      window.__aparaitechReportError = function (err) {
        if (!domReady) hadBootError = true;
        var msg = (err && err.message) ? err.message : String(err || 'Unknown popup script error');
        emit('ERROR', { message: msg });
      };

      window.addEventListener('error', function (event) {
        if (!domReady) hadBootError = true;
        emit('ERROR', {
          message: event.message || 'Runtime script error',
          line: event.lineno || 0
        });
      });

      window.addEventListener('unhandledrejection', function (event) {
        if (!domReady) hadBootError = true;
        var reason = event.reason;
        emit('ERROR', {
          message: (reason && reason.message) ? reason.message : String(reason || 'Unhandled promise rejection')
        });
      });

      var interactionSent = false;
      function notifyInteraction() {
        if (!interactionSent) {
          interactionSent = true;
          emit('INTERACTION', {});
        }
      }
      window.addEventListener('pointerdown', notifyInteraction, { passive: true });
      window.addEventListener('keydown', notifyInteraction, { passive: true });

      try {
        window.close = function () { emitCloseOnce('window-close'); };
      } catch (_) {}

      window.AparaitechPopup = Object.freeze({
        close: function () { emitCloseOnce('bridge-close'); },
        navigate: function (path) { emit('NAVIGATE', { path: String(path || '/') }); },
        openEnquiry: function () { emit('OPEN_ENQUIRY', {}); },
        pauseAutoDismiss: function () { emit('INTERACTION', {}); },
        reportError: function (message) { emit('ERROR', { message: String(message || 'Custom error') }); }
      });

      window.addEventListener('DOMContentLoaded', function () {
        domReady = true;
        if (hadBootError) return;
        var dims = measurePopupBounds();
        if (dims.width > 0 && dims.height > 0) {
          hadVisibleRender = true;
        }
        lastW = dims.width;
        lastH = dims.height;
        emit('READY', dims);

        if (typeof ResizeObserver === 'function' && document.body) {
          var ro = new ResizeObserver(function () {
            checkAndEmitDimensions(false);
          });
          ro.observe(document.body);
          for (var i = 0; i < document.body.children.length; i++) {
            var ch = document.body.children[i];
            if (ch.tagName !== 'SCRIPT' && ch.tagName !== 'STYLE') {
              ro.observe(ch);
            }
          }
        }

        var postMutationTimer = null;
        if (typeof MutationObserver === 'function' && document.body) {
          var mo = new MutationObserver(function () {
            window.requestAnimationFrame(function () {
              checkAndEmitDimensions(false);
            });
            if (postMutationTimer) window.clearTimeout(postMutationTimer);
            postMutationTimer = window.setTimeout(function () {
              checkAndEmitDimensions(false);
            }, 420);
          });
          mo.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class', 'hidden', 'aria-hidden']
          });
        }

        window.addEventListener('resize', function () {
          checkAndEmitDimensions(false);
        });
        document.addEventListener('transitionend', function () {
          checkAndEmitDimensions(false);
        }, true);
        document.addEventListener('animationend', function () {
          checkAndEmitDimensions(false);
        }, true);
      });
    })();
  </script>
</head>
<body>
${safeHtml}
<script>
${safeJs}
</script>
</body>
</html>`;
}
