/* 2027 Planner — What's New widget (v0.11.0, additive overlay)
   Loads published release notes + announcements for this app straight from
   the platform database, so updates appear here AUTOMATICALLY the moment you
   publish them in the Control Plane — this file never needs editing for that.
   Fully self-contained: if config or network is missing, the planner is
   untouched and the widget simply stays quiet (offline shows the last copy). */
(function () {
  'use strict';
  var APP_ID = 'planner-2027';
  var APP_VERSION = '0.12.0';
  var CFG = (typeof window !== 'undefined' && window.PLANNER_CONFIG) || {};
  if (!CFG.supabaseUrl || !CFG.supabaseAnonKey || !window.fetch) return;
  var BASE = String(CFG.supabaseUrl).replace(/\/+$/, '');
  var LS_SEEN = 'dp.wn.seen', LS_CACHE = 'dp.wn.cache';

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function day(d) { try { return new Date(d).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return String(d || ''); } }

  function api(path) {
    return fetch(BASE + '/rest/v1/' + path, {
      headers: { apikey: CFG.supabaseAnonKey, Authorization: 'Bearer ' + CFG.supabaseAnonKey }
    }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }
  function load() {
    return Promise.all([
      api('release_notes?app_id=eq.' + APP_ID + '&order=date.desc,id.desc&limit=20'),
      api('announcements?or=(app_id.eq.' + APP_ID + ',app_id.is.null)&order=starts_at.desc&limit=5')
    ]).then(function (res) {
      var data = { notes: res[0] || [], anns: res[1] || [], at: Date.now() };
      lsSet(LS_CACHE, JSON.stringify(data));
      return { data: data, offline: false };
    }).catch(function () {
      var c = lsGet(LS_CACHE);
      if (!c) return { data: null, offline: true };
      try { return { data: JSON.parse(c), offline: true }; } catch (e) { return { data: null, offline: true }; }
    });
  }
  function maxId(d) {
    var m = 0;
    (d && d.notes || []).forEach(function (n) { if (+n.id > m) m = +n.id; });
    (d && d.anns || []).forEach(function (a) { if (+a.id > m) m = +a.id; });
    return m;
  }

  var css = '.dpwn-bell{position:fixed;right:12px;bottom:calc(74px + env(safe-area-inset-bottom,0px));z-index:140;' +
    'width:32px;height:32px;border-radius:999px;border:1px solid rgba(140,110,60,.45);cursor:pointer;' +
    'background:#241c14;color:#e8d9b8;font-size:14px;line-height:1;display:none;align-items:center;justify-content:center;' +
    'box-shadow:0 5px 14px rgba(0,0,0,.35);opacity:.9}' +
    '.dpwn-bell.on{display:flex}' +
    '.dpwn-bell:hover{opacity:1}' +
    '.dpwn-dot{position:absolute;top:-1px;right:-1px;width:11px;height:11px;border-radius:50%;background:#d84f4f;border:2px solid #241c14}' +
    '.dpwn-wrap{position:fixed;inset:0;z-index:145;background:rgba(10,8,6,.45);display:flex;align-items:flex-end;justify-content:flex-end;padding:14px}' +
    '.dpwn-panel{width:min(400px,100%);max-height:min(70vh,560px);overflow:auto;background:#1d1711;color:#efe6d2;' +
    'border:1px solid rgba(160,130,80,.4);border-radius:16px;padding:16px 16px 12px;font:14px/1.5 system-ui,sans-serif;' +
    'box-shadow:0 20px 50px rgba(0,0,0,.5);animation:dpwnUp .22s ease}' +
    '@keyframes dpwnUp{from{transform:translateY(14px);opacity:0}}' +
    '.dpwn-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}' +
    '.dpwn-h b{font-size:16px}.dpwn-v{font-size:12px;opacity:.65}' +
    '.dpwn-x{background:none;border:0;color:inherit;font-size:20px;cursor:pointer;line-height:1;padding:4px}' +
    '.dpwn-ann{border:1px solid rgba(216,180,100,.5);background:rgba(216,180,100,.1);border-radius:10px;padding:8px 11px;margin:8px 0}' +
    '.dpwn-it{border-left:3px solid #c9a35e;background:rgba(255,255,255,.04);border-radius:0 10px 10px 0;padding:8px 11px;margin:8px 0}' +
    '.dpwn-tag{display:inline-block;font-size:11px;border:1px solid rgba(201,163,94,.6);color:#d8bd85;border-radius:999px;padding:0 8px;margin-left:6px;vertical-align:1px}' +
    '.dpwn-it ul{margin:5px 0 0 17px;padding:0}.dpwn-it li{margin:2px 0}' +
    '.dpwn-mut{opacity:.6;font-size:12px}.dpwn-off{font-size:12px;opacity:.7;margin:4px 0 0;text-align:center}' +
    '@media (max-width:480px){.dpwn-wrap{padding:0}.dpwn-panel{width:100%;border-radius:16px 16px 0 0;max-height:75vh}}' +
    '@media (prefers-color-scheme:light){.dpwn-bell{background:#f7efdd;color:#4a3a22;border-color:rgba(120,90,40,.4)}' +
    '.dpwn-dot{border-color:#f7efdd}.dpwn-panel{background:#fbf5e8;color:#352a18;border-color:rgba(120,90,40,.35)}' +
    '.dpwn-it{background:rgba(120,90,40,.06)}.dpwn-ann{background:rgba(185,140,50,.12)}}' +
    '@media (prefers-reduced-motion:reduce){.dpwn-panel{animation:none}}';

  var bell, dot, wrap, lastData = null;
  function mount() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    bell = document.createElement('button');
    bell.className = 'dpwn-bell'; bell.type = 'button';
    bell.setAttribute('aria-label', "What's New — Planner v" + APP_VERSION);
    bell.title = "What's New · Planner v" + APP_VERSION;
    bell.innerHTML = '&#128276;';
    dot = document.createElement('span'); dot.className = 'dpwn-dot';
    bell.appendChild(dot);
    bell.addEventListener('click', open);
    document.body.appendChild(bell);
  }
  /* v0.8.0: ang bell mismo ang indicator — lumilitaw lang kapag may HINDI PA
     NABABASANG update o announcement, at nagtatago ulit matapos basahin. */
  function paintBell(show) { if (bell) bell.classList.toggle('on', !!show); }
  function typeLabel(t) { return t === 'new' ? 'Bago' : t === 'improved' ? 'Pinaganda' : t === 'fixed' ? 'Naayos' : t; }
  function open() {
    var d = lastData && lastData.data;
    wrap = document.createElement('div'); wrap.className = 'dpwn-wrap';
    var html = '<div class="dpwn-panel" role="dialog" aria-label="What\'s New">' +
      '<div class="dpwn-h"><div><b>What&#8217;s New</b> <span class="dpwn-v">Planner v' + APP_VERSION + '</span></div>' +
      '<button class="dpwn-x" aria-label="Isara">&times;</button></div>';
    if (!d || (!d.notes.length && !d.anns.length)) {
      html += '<p class="dpwn-mut">' + (lastData && lastData.offline
        ? 'Hindi makuha ang updates ngayon (baka offline). Subukan ulit mamaya.'
        : 'Wala pang naka-post na update. Balik ka lang!') + '</p>';
    } else {
      d.anns.forEach(function (a) {
        html += '<div class="dpwn-ann"><b>' + esc(a.title) + '</b>' +
          (a.body ? '<div>' + esc(a.body) + '</div>' : '') +
          '<div class="dpwn-mut">' + day(a.starts_at) + '</div></div>';
      });
      d.notes.forEach(function (n) {
        var bl = Array.isArray(n.bullets) ? n.bullets : [];
        html += '<div class="dpwn-it"><b>' + esc(n.title) + '</b><span class="dpwn-tag">' + esc(typeLabel(n.type)) + ' · v' + esc(n.version) + '</span>' +
          (bl.length ? '<ul>' + bl.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' : '') +
          (n.link ? '<div><a href="' + esc(n.link) + '" target="_blank" rel="noopener" style="color:#d8bd85">Tingnan &rarr;</a></div>' : '') +
          '<div class="dpwn-mut">' + day(n.date) + '</div></div>';
      });
      if (lastData.offline) html += '<p class="dpwn-off">Ipinapakita ang huling na-save na kopya (offline).</p>';
    }
    html += '</div>';
    wrap.innerHTML = html;
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    wrap.querySelector('.dpwn-x').addEventListener('click', close);
    document.addEventListener('keydown', onEsc);
    document.body.appendChild(wrap);
    if (d) { lsSet(LS_SEEN, String(maxId(d))); }
  }
  function onEsc(e) { if (e.key === 'Escape') close(); }
  function close() {
    if (wrap) { wrap.remove(); wrap = null; }
    document.removeEventListener('keydown', onEsc);
    paintBell(false); // nabasa na: itago ang bell hanggang sa susunod na bago
  }
  window.__wnClose = function () { if (wrap) { close(); return true; } return false; }; // hardware Back hook

  function refresh() {
    load().then(function (r) {
      lastData = r;
      var seen = +(lsGet(LS_SEEN) || 0);
      paintBell(!!(r.data && maxId(r.data) > seen));
    });
  }
  function boot() {
    if (!document.body) return setTimeout(boot, 300);
    mount();
    setTimeout(refresh, 1200);           // let the planner finish booting first
    setInterval(refresh, 6 * 60 * 60 * 1000); // re-check twice a day while open
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
