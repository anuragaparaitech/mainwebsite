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

export function buildPopupSrcDoc({
  htmlCode = '',
  cssCode = '',
  jsCode = '',
  securityPolicy = {},
  instanceId = 'live-popup',
}) {
  const csp = buildCspPolicy(securityPolicy);
  const safeHtml = sanitizeHtmlFragment(htmlCode);
  const safeCss = escapeClosingTag(cssCode, 'style');
  const safeJs = escapeClosingTag(jsCode, 'script');
  const serializedId = JSON.stringify(String(instanceId));

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="${csp.replace(/"/g, '&quot;')}" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    body {
      overflow-x: hidden;
      overflow-y: auto;
    }
  </style>
  <style id="aparaitech-custom-css">
${safeCss}
  </style>
  <script>
    (function () {
      var INSTANCE_ID = ${serializedId};
      var CHANNEL = 'aparaitech-popup';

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

      var hadBootError = false;
      var domReady = false;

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

      window.AparaitechPopup = Object.freeze({
        close: function () { emit('CLOSE', {}); },
        navigate: function (path) { emit('NAVIGATE', { path: String(path || '/') }); },
        openEnquiry: function () { emit('OPEN_ENQUIRY', {}); },
        pauseAutoDismiss: function () { emit('INTERACTION', {}); },
        reportError: function (message) { emit('ERROR', { message: String(message || 'Custom error') }); }
      });

      window.addEventListener('DOMContentLoaded', function () {
        domReady = true;
        if (hadBootError) return;
        emit('READY', {
          scrollHeight: document.body ? document.body.scrollHeight : 0
        });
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
