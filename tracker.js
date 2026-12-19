/* ---------------------------------------------------------------
   Metadata record -> Formspree
   Collects basic technical details about the visit and posts them
   as a single JSON record. Runs once per browser session on load.
   --------------------------------------------------------------- */
(function () {
  'use strict';

  var ENDPOINT = 'https://formspree.io/f/xljnwqeo';
  var IP_ENDPOINT = 'https://api.ipify.org?format=json';

  var SENT_KEY = 'slideshow.record.sent';
  var SESSION_KEY = 'slideshow.session';

  /* ---------- small helpers ---------------------------------- */

  function read(store, key) {
    try { return store.getItem(key); } catch (e) { return null; }
  }

  function write(store, key, value) {
    try { store.setItem(key, value); } catch (e) { /* storage blocked */ }
  }

  function safe(fn, fallback) {
    try {
      var value = fn();
      return value === undefined || value === null ? fallback : value;
    } catch (e) {
      return fallback;
    }
  }

  function text(value, fallback) {
    var s = value === undefined || value === null ? '' : String(value);
    return s === '' ? fallback : s;
  }

  function sessionId() {
    var id = read(sessionStorage, SESSION_KEY);

    if (!id) {
      id = safe(function () { return crypto.randomUUID(); }, null) ||
        'sid-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      write(sessionStorage, SESSION_KEY, id);
    }

    return id;
  }

  /* ---------- collection ------------------------------------- */

  function fetchIp() {
    return fetch(IP_ENDPOINT, { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) { return data && data.ip ? data.ip : 'unavailable'; })
      .catch(function () { return 'unavailable'; });
  }

  function collect(ip) {
    var nav = navigator;
    var ua = nav.userAgentData;
    var conn = nav.connection || nav.mozConnection || nav.webkitConnection || {};

    return {
      _subject: 'Slideshow visit',
      session_id: sessionId(),
      submitted_at: new Date().toISOString(),
      local_time: new Date().toString(),

      /* network */
      ip_address: ip || 'unavailable',

      /* page */
      page_url: location.href,
      page_title: document.title,
      referrer: document.referrer || 'direct',

      /* software */
      user_agent: text(nav.userAgent, 'unknown'),
      ua_brands: ua && ua.brands
        ? ua.brands.map(function (b) { return b.brand + ' ' + b.version; }).join(', ')
        : 'unknown',
      ua_mobile: ua ? String(ua.mobile) : 'unknown',
      ua_platform: ua ? text(ua.platform, 'unknown') : 'unknown',
      platform: text(nav.platform, 'unknown'),
      vendor: text(nav.vendor, 'unknown'),
      language: text(nav.language, 'unknown'),
      languages: text((nav.languages || []).join(', '), 'unknown'),
      timezone: safe(function () {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
      }, 'unknown'),
      utc_offset_minutes: new Date().getTimezoneOffset(),
      cookies_enabled: text(nav.cookieEnabled, 'unknown'),
      do_not_track: text(nav.doNotTrack, 'unknown'),

      /* display */
      screen_resolution: screen.width + '\u00d7' + screen.height,
      available_screen: screen.availWidth + '\u00d7' + screen.availHeight,
      viewport: window.innerWidth + '\u00d7' + window.innerHeight,
      color_depth: text(screen.colorDepth, 'unknown') + '-bit',
      pixel_ratio: text(window.devicePixelRatio, 1),

      /* device */
      touch_points: text(nav.maxTouchPoints, '0'),
      cpu_cores: text(nav.hardwareConcurrency, 'unknown'),
      device_memory_gb: text(nav.deviceMemory, 'unknown'),

      /* connection */
      connection_type: text(conn.effectiveType, 'unknown'),
      connection_downlink: text(conn.downlink, 'unknown'),
      connection_rtt: text(conn.rtt, 'unknown'),
      data_saver: text(conn.saveData, 'unknown'),

      /* performance */
      page_load_ms: safe(function () {
        var entry = performance.getEntriesByType('navigation')[0];
        return entry ? Math.round(entry.duration) : 'unknown';
      }, 'unknown')
    };
  }

  /* ---------- delivery --------------------------------------- */

  function send(payload) {
    return fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(payload)
    })
      .then(function (res) { return res.ok; })
      .catch(function () { return false; });
  }

  function record() {
    if (read(sessionStorage, SENT_KEY) === '1') return;

    fetchIp().then(function (ip) {
      return send(collect(ip));
    }).then(function (ok) {
      if (ok) write(sessionStorage, SENT_KEY, '1');
    });
  }

  record();
})();
