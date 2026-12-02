/* ═══════════════════════════════════════════════════════════
   BẠN BÈ — Vật Lý Xuân Trường  v2.0
   Hồ sơ cá nhân hoá (ảnh đại diện phóng to + bio + cấp bậc tài khoản)
   + kết bạn + hồ sơ công khai đầy đủ (LP, xếp hạng, điểm cao nhất,
   thành tích, tương tác) + nhắn tin realtime 1-1 + chuỗi ngày.
   Dùng chung Firebase Realtime DB với ho-tro-chat.js.
   Yêu cầu: firebase-app-compat.js + firebase-database-compat.js
   phải được nhúng TRƯỚC file này. Cần thẻ:
     <div class="avatar-big" id="vlxt-avatar-slot">...</div>
     <div id="vlxt-bio-slot"></div>   (đặt trong .profile-info)
     <div id="tab-banbe"></div>       (nội dung tab "Bạn bè")
═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyBCwxhKlvJXrms7AdKfI1NyzOXQ3onbdH0",
    authDomain: "edu-portal-live.firebaseapp.com",
    databaseURL: "https://edu-portal-live-default-rtdb.firebaseio.com",
    projectId: "edu-portal-live",
    storageBucket: "edu-portal-live.firebasestorage.app",
    messagingSenderId: "49980372137",
    appId: "1:49980372137:web:ab7483591b9dcabca865b8"
  };

  var db = null;
  var me = null;          // { sdt, hoten, lop }
  var mySdt = '';         // normalized digits/email dùng làm key
  var friendsCache = {};  // sdtKey -> {name, lop, since}
  var activeThread = null; // sdtKey đang chat
  var searchCache = null;  // toàn bộ profiles_public, load 1 lần
  var avatarCache = {};    // key -> dataUrl | ''
  var publicMetaCache = {}; // key -> profiles_public obj
  var growthCache = {};     // key -> growth_profiles obj

  function normKey(s) {
    s = String(s || '').trim();
    if (!s) return '';
    if (s.indexOf('@') > -1) return s.toLowerCase().replace(/[.#$\[\]\/]/g, '_'); // key Firebase hợp lệ
    return s.replace(/\D/g, '');
  }
  function canonPhoneKey(s) {
    var k = normKey(s);
    if (/^\d{9}$/.test(k)) return '0' + k;
    return k;
  }
  function altPhoneKeys(key) {
    var k = String(key || '').trim();
    var out = [];
    if (!k) return out;
    out.push(k);
    if (/^\d{9}$/.test(k)) out.push('0' + k);
    else if (/^0\d{9}$/.test(k)) out.push(k.slice(1));
    return out;
  }
  function escHtml(s) {
    return (s == null ? '' : s).toString()
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtTime(ts) {
    try { return new Date(ts).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return ''; }
  }
  function fmtDate(ts) {
    if (!ts) return '';
    try { return new Date(ts).toLocaleDateString('vi-VN'); }
    catch (e) { return ''; }
  }
  function fmtScore(val) {
    var n = Number(val);
    if (!Number.isFinite(n) || n < 0) return '—';
    return (n % 1 === 0) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
  }
  function todayStr(ts) {
    var d = ts ? new Date(ts) : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function daysBetween(dateStrA, dateStrB) {
    var a = new Date(dateStrA + 'T00:00:00');
    var b = new Date(dateStrB + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }
  function threadIdFor(a, b) {
    var arr = [normKey(a), normKey(b)].sort();
    return arr[0] + '__' + arr[1];
  }

  function resolveTierInfo(rawTier, trialExpiry, isPaid) {
    var t = String(rawTier || '').trim().toLowerCase();
    var exp = Number(trialExpiry) || 0;
    if (t === 'premium') {
      return { code: 'PREMIUM', label: '💎 PREMIUM', cls: 'tier-premium' };
    }
    if (t === 'pro' || isPaid === true) {
      return { code: 'PRO', label: '👑 PRO', cls: 'tier-pro' };
    }
    if (t === 'vip' || t === 'early_access' || t === 'legacy_vip') {
      if (t === 'vip' && exp > 0 && Date.now() > exp) {
        return { code: 'FREE', label: '🆓 FREE', cls: 'tier-free' };
      }
      return { code: 'VIP', label: '⭐ VIP', cls: 'tier-vip' };
    }
    return { code: 'FREE', label: '🆓 FREE', cls: 'tier-free' };
  }

  function tierBadgeHtml(tierInfo) {
    if (!tierInfo) tierInfo = resolveTierInfo('free');
    return '<span class="vlxt-tier-pill ' + tierInfo.cls + '">' + escHtml(tierInfo.label) + '</span>';
  }

  function getLpRankInfo(lp) {
    var val = Number(lp) || 0;
    if (window.VLXT_RANKS && typeof window.VLXT_RANKS.getRank === 'function') {
      var r = window.VLXT_RANKS.getRank(val);
      var sub = typeof window.VLXT_RANKS.subRank === 'function' ? window.VLXT_RANKS.subRank(val) : '';
      return { name: r.name + (sub ? ' ' + sub : ''), baseName: r.name, color: r.color || '#38bdf8' };
    }
    if (val >= 1000) return { name: '👑 Kim Cương', baseName: '👑 Kim Cương', color: '#5b21b6' };
    if (val >= 600) return { name: '💎 Bạch Kim', baseName: '💎 Bạch Kim', color: '#065f46' };
    if (val >= 300) return { name: '🥇 Vàng', baseName: '🥇 Vàng', color: '#b45309' };
    if (val >= 150) return { name: '🥈 Bạc', baseName: '🥈 Bạc', color: '#334155' };
    if (val >= 50) return { name: '🥉 Đồng', baseName: '🥉 Đồng', color: '#92400e' };
    return { name: '🔩 Sắt', baseName: '🔩 Sắt', color: '#475569' };
  }

  function findLeaderboardEntry(hoten, lop, key) {
    var rows = Array.isArray(window._vlxtCurrentLbRows) ? window._vlxtCurrentLbRows : [];
    if (!rows.length) return null;
    var nKey = normKey(key);
    var nName = String(hoten || '').trim().toLowerCase();
    var nLop = String(lop || '').trim().toLowerCase();
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (nKey && r.sdt && normKey(r.sdt) === nKey) {
        return { rank: i + 1, lpTotal: Number(r.lpTotal) || 0, diemGame: Number(r.diemGame) || 0 };
      }
      if (nName && String(r.hoten || '').trim().toLowerCase() === nName &&
          (!nLop || String(r.lop || '').trim().toLowerCase() === nLop)) {
        return { rank: i + 1, lpTotal: Number(r.lpTotal) || 0, diemGame: Number(r.diemGame) || 0 };
      }
    }
    return null;
  }

  function initFirebase() {
    try {
      if (typeof firebase === 'undefined') return false;
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      db = firebase.database();
      return true;
    } catch (e) { return false; }
  }

  function injectCSS() {
    if (document.getElementById('vlxt-bb-css')) return;
    var s = document.createElement('style');
    s.id = 'vlxt-bb-css';
    s.textContent = [
      '#vlxt-avatar-slot{position:relative;overflow:visible;}',
      '#vlxt-avatar-slot img.vlxt-bb-avatar-img{width:100%;height:100%;border-radius:50%;object-fit:cover;cursor:zoom-in;}',
      '.vlxt-bb-cam{position:absolute;bottom:-2px;right:-2px;width:24px;height:24px;border-radius:50%;',
      'background:#fff;border:2px solid var(--blue);color:var(--blue);font-size:11px;cursor:pointer;',
      'display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.2);}',
      'body.dark .vlxt-bb-cam{background:#161b22;}',
      '.vlxt-bb-bio{font-size:13px;color:var(--gray2);margin-top:4px;cursor:pointer;font-style:italic;}',
      '.vlxt-bb-bio:hover{color:var(--blue);}',
      '.vlxt-bb-bio.empty{opacity:.6;}',
      '.vlxt-bb-bio-edit{display:flex;gap:6px;margin-top:6px;align-items:center;}',
      '.vlxt-bb-bio-edit textarea{flex:1;font-size:13px;padding:6px 8px;border-radius:8px;',
      'border:1px solid var(--border);background:var(--bg,#fff);color:inherit;font-family:inherit;resize:none;height:34px;}',
      '.vlxt-bb-bio-edit button{padding:6px 10px;border:none;border-radius:8px;background:var(--blue);color:#fff;',
      'font-size:12px;font-weight:700;cursor:pointer;}',

      '.vlxt-bb-wrap{display:flex;gap:16px;align-items:flex-start;}',
      '.vlxt-bb-col{flex:1;min-width:0;}',
      '.vlxt-bb-search{display:flex;gap:8px;margin-bottom:12px;}',
      '.vlxt-bb-search input{flex:1;padding:9px 12px;border-radius:9px;border:1px solid var(--border);',
      'background:var(--bg,#fff);color:inherit;font-size:13px;font-family:inherit;}',
      '.vlxt-bb-search button{padding:9px 14px;border:none;border-radius:9px;background:var(--blue);color:#fff;',
      'font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;}',

      '.vlxt-bb-row{display:flex;align-items:center;gap:11px;padding:11px 13px;border-bottom:1px solid var(--border);}',
      '.vlxt-bb-row.profile-link{cursor:pointer;transition:background .15s;}',
      '.vlxt-bb-row.profile-link:hover{background:rgba(11,132,243,.07);}',
      '.vlxt-bb-row:last-child{border-bottom:none;}',
      '.vlxt-bb-av{width:42px;height:42px;border-radius:50%;background:var(--blue);color:#fff;',
      'display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;flex-shrink:0;overflow:hidden;border:1.5px solid rgba(148,163,184,.28);}',
      '.vlxt-bb-av img{width:100%;height:100%;object-fit:cover;display:block;}',
      '.vlxt-bb-info{flex:1;min-width:0;}',
      '.vlxt-bb-name{font-weight:700;font-size:13.5px;display:flex;align-items:center;gap:7px;flex-wrap:wrap;}',
      '.vlxt-bb-sub{font-size:11.5px;color:var(--gray2);margin-top:2px;}',
      '.vlxt-bb-streak{font-size:11.5px;color:#d97706;font-weight:700;}',

      '.vlxt-tier-pill{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:800;letter-spacing:.03em;line-height:1.35;white-space:nowrap;border:1px solid transparent;}',
      '.vlxt-tier-pill.tier-pro{background:rgba(16,185,129,.14);color:#34d399;border-color:rgba(16,185,129,.35);}',
      '.vlxt-tier-pill.tier-vip{background:rgba(245,158,11,.14);color:#fbbf24;border-color:rgba(245,158,11,.35);}',
      '.vlxt-tier-pill.tier-premium{background:rgba(168,85,247,.16);color:#c084fc;border-color:rgba(168,85,247,.38);}',
      '.vlxt-tier-pill.tier-free{background:rgba(148,163,184,.12);color:#94a3b8;border-color:rgba(148,163,184,.28);}',
      'body:not(.dark) .vlxt-tier-pill.tier-pro{color:#059669;}',
      'body:not(.dark) .vlxt-tier-pill.tier-vip{color:#b45309;}',
      'body:not(.dark) .vlxt-tier-pill.tier-premium{color:#7e22ce;}',
      'body:not(.dark) .vlxt-tier-pill.tier-free{color:#475569;}',

      '.vlxt-bb-btn{padding:6px 11px;border:none;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;flex-shrink:0;}',
      '.vlxt-bb-btn.add{background:var(--blue);color:#fff;}',
      '.vlxt-bb-btn.ok{background:var(--green);color:#fff;}',
      '.vlxt-bb-btn.no{background:transparent;border:1px solid var(--border);color:var(--gray2);}',
      '.vlxt-bb-btn.pending{background:transparent;border:1px solid var(--border);color:var(--gray2);cursor:default;}',
      '.vlxt-bb-btn[disabled]{opacity:.55;cursor:default;}',

      '.vlxt-profile-overlay{position:fixed;inset:0;z-index:10050;background:var(--bg,#f7f8fa);color:var(--text,#111827);overflow-y:auto;}',
      'body.dark .vlxt-profile-overlay{background:#0d1117;color:#f0f6fc;}',
      '.vlxt-profile-pagebar{height:64px;position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:14px;padding:0 max(20px,calc((100% - 848px)/2));background:var(--nav-bg,#fff);border-bottom:1px solid var(--border);}',
      'body.dark .vlxt-profile-pagebar{background:#0d1117;}',
      '.vlxt-profile-pagebar b{font-size:15px;}',
      '.vlxt-profile-close{width:auto;height:36px;padding:0 13px;border:1px solid var(--border);border-radius:10px;background:transparent;color:inherit;font-size:13px;font-weight:700;cursor:pointer;}',
      '.vlxt-profile-shell{width:min(848px,calc(100% - 32px));margin:24px auto 60px;}',
      '.vlxt-profile-card{width:100%;background:var(--card,#fff);color:var(--text,#111827);border:1px solid var(--border);border-radius:18px;overflow:hidden;}',
      'body.dark .vlxt-profile-card{background:#161b22;color:#f0f6fc;}',
      '.vlxt-profile-body{padding:28px;display:grid;grid-template-columns:88px minmax(0,1fr) auto;gap:6px 18px;align-items:center;}',
      '.vlxt-profile-avatar{position:relative;width:80px;height:80px;grid-row:1/4;border-radius:50%;background:var(--blue);color:#fff;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900;overflow:visible;border:2px solid rgba(148,163,184,.3);}',
      '.vlxt-profile-avatar.zoomable{cursor:zoom-in;}',
      '.vlxt-profile-avatar img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;}',
      '.vlxt-profile-avatar-zoom-hint{position:absolute;bottom:-2px;right:-2px;width:24px;height:24px;border-radius:50%;background:#0f172a;color:#e2e8f0;border:1.5px solid rgba(148,163,184,.45);display:flex;align-items:center;justify-content:center;font-size:11px;pointer-events:none;box-shadow:0 2px 6px rgba(0,0,0,.35);}',
      '.vlxt-profile-name{font-size:21px;font-weight:850;display:flex;align-items:center;gap:9px;flex-wrap:wrap;}',
      '.vlxt-profile-class{color:var(--gray2);font-size:13px;}',
      '.vlxt-profile-bio{font-size:13px;line-height:1.5;color:var(--gray2);font-style:italic;}',
      '.vlxt-profile-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:20px 0;}',
      '.vlxt-profile-stat{min-height:92px;padding:16px 12px;border:1px solid var(--border);border-radius:14px;background:var(--card,#fff);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;}',
      'body.dark .vlxt-profile-stat{background:#161b22;}',
      '.vlxt-profile-stat b{display:block;color:var(--blue);font-size:22px;line-height:1.2;}',
      '.vlxt-profile-stat span{margin-top:5px;font-size:12px;color:var(--gray2);}',
      '.vlxt-profile-stat small{margin-top:3px;font-size:11px;color:var(--gray2);opacity:.85;}',
      '.vlxt-profile-actions{grid-column:3;grid-row:1/4;display:flex;gap:9px;justify-content:center;}',
      '.vlxt-profile-actions .vlxt-bb-btn{padding:9px 16px;}',
      '.vlxt-profile-section{background:var(--card,#fff);border:1px solid var(--border);border-radius:14px;overflow:hidden;}',
      'body.dark .vlxt-profile-section{background:#161b22;}',
      '.vlxt-profile-tabs{display:flex;border-bottom:1px solid var(--border);}',
      '.vlxt-profile-tab{flex:1;text-align:center;padding:13px 10px;font-size:13px;font-weight:700;background:transparent;border:none;color:var(--gray2);cursor:pointer;font-family:inherit;transition:color .15s,background .15s;}',
      '.vlxt-profile-tab:hover{background:rgba(148,163,184,.06);}',
      '.vlxt-profile-tab.active{color:var(--blue);box-shadow:inset 0 -3px var(--blue);}',
      '.vlxt-profile-tab-body{padding:20px 22px;}',
      '.vlxt-profile-info-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}',
      '.vlxt-profile-kv{padding:12px 14px;border:1px solid var(--border);border-radius:11px;background:rgba(148,163,184,.04);}',
      '.vlxt-profile-kv-lbl{font-size:11.5px;color:var(--gray2);margin-bottom:4px;}',
      '.vlxt-profile-kv-val{font-size:14px;font-weight:700;}',
      '.vlxt-profile-ach-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}',
      '.vlxt-profile-ach-card{display:flex;align-items:center;gap:11px;padding:12px 14px;border:1px solid var(--border);border-radius:11px;background:rgba(148,163,184,.04);}',
      '.vlxt-profile-ach-ico{width:36px;height:36px;border-radius:10px;background:rgba(56,189,248,.12);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;}',
      '.vlxt-profile-ach-title{font-size:13px;font-weight:700;}',
      '.vlxt-profile-ach-sub{font-size:11.5px;color:var(--gray2);margin-top:2px;}',
      '.vlxt-profile-scores-mini{margin-top:16px;padding-top:14px;border-top:1px solid var(--border);}',
      '.vlxt-profile-scores-title{font-size:12px;font-weight:800;color:var(--gray2);text-transform:uppercase;letter-spacing:.04em;margin-bottom:9px;}',
      '.vlxt-profile-score-pill{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;margin:0 8px 8px 0;border:1px solid var(--border);border-radius:9px;font-size:12.5px;font-weight:600;background:rgba(148,163,184,.05);}',
      '.vlxt-profile-note{padding:20px;text-align:center;color:var(--gray2);font-size:13px;}',

      '.vlxt-avatar-lightbox{position:fixed;inset:0;z-index:10120;background:rgba(2,6,23,.86);display:flex;align-items:center;justify-content:center;padding:20px;}',
      '.vlxt-avatar-lb-box{position:relative;width:min(440px,92vw);background:var(--card,#161b22);color:var(--text,#f0f6fc);border:1px solid var(--border,rgba(148,163,184,.25));border-radius:18px;padding:16px;box-shadow:0 18px 48px rgba(0,0,0,.55);text-align:center;}',
      '.vlxt-avatar-lb-img{width:100%;aspect-ratio:1/1;max-height:70vh;object-fit:cover;border-radius:14px;display:block;background:#0b1220;}',
      '.vlxt-avatar-lb-meta{margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
      '.vlxt-avatar-lb-name{font-size:15px;font-weight:800;display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
      '.vlxt-avatar-lb-close{padding:7px 13px;border:1px solid var(--border);border-radius:9px;background:transparent;color:inherit;font-size:12.5px;font-weight:700;cursor:pointer;}',

      '.vlxt-bb-badge{background:#ef4444;color:#fff;font-size:10px;font-weight:800;border-radius:10px;',
      'padding:1px 6px;margin-left:4px;}',
      '.vlxt-bb-empty{padding:24px 12px;text-align:center;color:var(--gray2);font-size:13px;}',
      '.vlxt-bb-head{font-size:13px;font-weight:800;color:var(--gray2);text-transform:uppercase;',
      'letter-spacing:.4px;padding:10px 12px 4px;}',

      '.vlxt-bb-chatbox{border:1px solid var(--border);border-radius:14px;overflow:hidden;',
      'display:flex;flex-direction:column;height:420px;}',
      '.vlxt-bb-chat-head{padding:11px 14px;border-bottom:1px solid var(--border);',
      'display:flex;align-items:center;gap:10px;font-weight:700;font-size:13.5px;}',
      '.vlxt-bb-chat-body{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;}',
      '.vlxt-bb-msg{max-width:78%;padding:8px 12px;border-radius:12px;font-size:13px;line-height:1.45;',
      'word-wrap:break-word;white-space:pre-wrap;}',
      '.vlxt-bb-msg.me{align-self:flex-end;background:linear-gradient(135deg,#0072ff,#00c6ff);color:#fff;',
      'border-bottom-right-radius:4px;}',
      '.vlxt-bb-msg.them{align-self:flex-start;background:rgba(120,120,120,.14);border-bottom-left-radius:4px;}',
      'body.dark .vlxt-bb-msg.them{background:rgba(255,255,255,.08);}',
      '.vlxt-bb-msg-time{font-size:9.5px;opacity:.65;margin-top:3px;}',
      '.vlxt-bb-chat-foot{padding:10px;border-top:1px solid var(--border);display:flex;gap:8px;}',
      '.vlxt-bb-chat-foot textarea{flex:1;resize:none;padding:9px 11px;border-radius:10px;',
      'border:1px solid var(--border);background:var(--bg,#fff);color:inherit;font-size:13px;',
      'font-family:inherit;height:38px;line-height:1.3;}',
      '.vlxt-bb-chat-foot button{width:38px;height:38px;flex-shrink:0;border:none;border-radius:10px;',
      'background:var(--blue);color:#fff;font-size:15px;cursor:pointer;}',
      '@media(max-width:700px){.vlxt-bb-wrap{flex-direction:column;} .vlxt-bb-chatbox{height:360px;}',
      '.vlxt-profile-body{grid-template-columns:72px 1fr;padding:22px 18px}.vlxt-profile-avatar{width:68px;height:68px;}',
      '.vlxt-profile-actions{grid-column:1/3;grid-row:auto;margin-top:14px}.vlxt-profile-stats{gap:8px}.vlxt-profile-stat{min-height:80px}.vlxt-profile-stat b{font-size:18px;}',
      '.vlxt-profile-info-grid,.vlxt-profile-ach-grid{grid-template-columns:1fr;}}'
    ].join('');
    document.head.appendChild(s);
  }

  /* ── Lightbox phóng to ảnh đại diện ─────────────────────── */

  function openAvatarLightbox(src, name, tierInfo) {
    if (!src) return;
    var old = document.getElementById('vlxt-avatar-lightbox');
    if (old) old.remove();
    var lb = document.createElement('div');
    lb.id = 'vlxt-avatar-lightbox';
    lb.className = 'vlxt-avatar-lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Ảnh đại diện phóng to');
    lb.innerHTML =
      '<div class="vlxt-avatar-lb-box">' +
        '<img class="vlxt-avatar-lb-img" alt="Ảnh đại diện phóng to">' +
        '<div class="vlxt-avatar-lb-note" style="display:none;margin-top:8px;font-size:11.5px;color:var(--gray2,#94a3b8);"></div>' +
        '<div class="vlxt-avatar-lb-meta">' +
          '<div class="vlxt-avatar-lb-name">' + escHtml(name || 'Học sinh') + ' ' + (tierInfo ? tierBadgeHtml(tierInfo) : '') + '</div>' +
          '<button type="button" class="vlxt-avatar-lb-close">Đóng ✕</button>' +
        '</div>' +
      '</div>';
    var imgEl = lb.querySelector('img');
    var boxEl = lb.querySelector('.vlxt-avatar-lb-box');
    var noteEl = lb.querySelector('.vlxt-avatar-lb-note');
    imgEl.onload = function () {
      var nw = imgEl.naturalWidth || 0;
      if (nw > 0 && nw <= 220) {
        var cap = Math.min(260, Math.max(180, Math.round(nw * 1.5)));
        boxEl.style.width = 'min(' + (cap + 32) + 'px, 92vw)';
        imgEl.style.maxWidth = cap + 'px';
        imgEl.style.margin = '0 auto';
        noteEl.textContent = 'Ảnh cũ (' + nw + '×' + (imgEl.naturalHeight || nw) + 'px) — đổi ảnh mới để xem phóng to sắc nét hơn.';
        noteEl.style.display = 'block';
      }
    };
    imgEl.src = src;
    var closeFn = function () {
      if (lb.parentNode) lb.remove();
      document.removeEventListener('keydown', onEsc);
    };
    var onEsc = function (e) { if (e.key === 'Escape') closeFn(); };
    lb.querySelector('.vlxt-avatar-lb-close').onclick = closeFn;
    lb.addEventListener('click', function (e) { if (e.target === lb) closeFn(); });
    document.addEventListener('keydown', onEsc);
    document.body.appendChild(lb);
  }

  /* ── Tải dữ liệu phụ trợ (Avatar, Public Meta, Growth) ──── */

  function fetchFirstExisting(paths) {
    if (!db || !paths.length) return Promise.resolve(null);
    var idx = 0;
    function next() {
      if (idx >= paths.length) return Promise.resolve(null);
      var p = paths[idx++];
      return db.ref(p).once('value').then(function (snap) {
        var v = snap.val();
        if (v !== null && v !== undefined && v !== '') return v;
        return next();
      }).catch(function () { return next(); });
    }
    return next();
  }

  function loadAvatar(key) {
    var k = normKey(key);
    if (!k) return Promise.resolve('');
    if (Object.prototype.hasOwnProperty.call(avatarCache, k)) return Promise.resolve(avatarCache[k]);
    var paths = altPhoneKeys(k).map(function (ak) { return 'profiles/' + ak + '/avatar'; });
    return fetchFirstExisting(paths).then(function (av) {
      var val = av || '';
      avatarCache[k] = val;
      return val;
    });
  }

  function loadProfileDetail(key) {
    var k = normKey(key);
    if (!k || !db) return Promise.resolve({});
    var keys = altPhoneKeys(k);
    return Promise.all(keys.map(function (ak) {
      return db.ref('profiles/' + ak).once('value').then(function (s) { return s.val() || null; }).catch(function () { return null; });
    })).then(function (vals) {
      var merged = {};
      vals.forEach(function (v) {
        if (!v || typeof v !== 'object') return;
        if (!merged.avatar && v.avatar) merged.avatar = v.avatar;
        if (!merged.bio && v.bio) merged.bio = v.bio;
        if (!merged.dgnlProgress && v.dgnlProgress) merged.dgnlProgress = v.dgnlProgress;
      });
      if (merged.avatar) avatarCache[k] = merged.avatar;
      return merged;
    });
  }

  function loadPublicMeta(key) {
    var k = normKey(key);
    if (!k || !db) return Promise.resolve({});
    if (publicMetaCache[k]) return Promise.resolve(publicMetaCache[k]);
    if (searchCache && searchCache[k]) {
      publicMetaCache[k] = searchCache[k];
      return Promise.resolve(searchCache[k]);
    }
    var paths = altPhoneKeys(k).map(function (ak) { return 'profiles_public/' + ak; });
    return fetchFirstExisting(paths).then(function (val) {
      var obj = (val && typeof val === 'object') ? val : {};
      publicMetaCache[k] = obj;
      return obj;
    });
  }

  function loadGrowthProfile(key) {
    var k = normKey(key);
    if (!k || !db) return Promise.resolve({});
    if (growthCache[k]) return Promise.resolve(growthCache[k]);
    var paths = altPhoneKeys(k).map(function (ak) { return 'growth_profiles/hs_' + ak; });
    return fetchFirstExisting(paths).then(function (val) {
      var obj = (val && typeof val === 'object') ? val : {};
      growthCache[k] = obj;
      return obj;
    });
  }

  function hydrateRowAvatarAndTier(key, avEl, tierSlotEl, initialPub) {
    loadAvatar(key).then(function (av) {
      if (av && avEl && document.body.contains(avEl)) {
        avEl.innerHTML = '<img alt="Ảnh đại diện">';
        avEl.querySelector('img').src = av;
      }
    });
    if (!tierSlotEl) return;
    var applyTier = function (pub, gp) {
      if (!document.body.contains(tierSlotEl)) return;
      var raw = (pub && (pub.tier || pub.loaiTK)) || (gp && gp.tier) || '';
      var exp = pub && pub.trialExpiry;
      if (!raw) return;
      tierSlotEl.innerHTML = tierBadgeHtml(resolveTierInfo(raw, exp, raw === 'pro' || raw === 'premium'));
    };
    if (initialPub && (initialPub.tier || initialPub.loaiTK)) {
      applyTier(initialPub, null);
      return;
    }
    Promise.all([loadPublicMeta(key), loadGrowthProfile(key)]).then(function (res) {
      if (res[0] && (res[0].tier || res[0].loaiTK)) {
        applyTier(res[0], null);
      } else if (res[1] && res[1].tier) {
        applyTier(null, res[1]);
      }
    });
  }

  /* ── Ảnh đại diện + bio + đồng bộ hồ sơ công khai ────────── */

  function getMyTierCode() {
    if (!me) return 'free';
    var loaiTK = String(me.loaiTK || 'free').trim().toLowerCase();
    var exp = Number(me.trialExpiry) || 0;
    var isPaid = Boolean(
      me.isPaid || loaiTK === 'pro' || loaiTK === 'premium' ||
      (loaiTK === 'vip' && exp > Date.now() + 8 * 86400000)
    );
    return resolveTierInfo(loaiTK, exp, isPaid).code.toLowerCase();
  }

  function ensurePublicProfile() {
    if (!db || !mySdt) return;
    var payload = {
      hoten: me.hoten || '',
      lop: me.lop || '',
      loaiTK: me.loaiTK || 'free',
      tier: getMyTierCode(),
      trialExpiry: Number(me.trialExpiry) || 0,
      lpTotal: Number(me.lpTotal) || 0,
      updatedAt: Date.now()
    };
    db.ref('profiles_public/' + mySdt).update(payload);
    db.ref('profiles/' + mySdt).once('value').then(function (snap) {
      if (!snap.exists()) db.ref('profiles/' + mySdt).set({ avatar: '', bio: '', updatedAt: Date.now() });
    });
  }

  function syncPublicSummary(summary) {
    if (!db || !mySdt || !summary || typeof summary !== 'object') return;
    var payload = {
      hoten: summary.hoten || (me && me.hoten) || '',
      lop: summary.lop || (me && me.lop) || '',
      loaiTK: summary.loaiTK || (me && me.loaiTK) || 'free',
      tier: summary.tier || getMyTierCode(),
      trialExpiry: Number(summary.trialExpiry) || 0,
      lpTotal: Number(summary.lpTotal) || 0,
      bestScore: Number(summary.bestScore) || 0,
      examCount: Number(summary.examCount) || 0,
      lessonCount: Number(summary.lessonCount) || 0,
      rankPos: summary.rankPos ? Number(summary.rankPos) : null,
      streak: Number(summary.streak) || 0,
      masteredWrong: Number(summary.masteredWrong) || 0,
      updatedAt: Date.now()
    };
    publicMetaCache[mySdt] = Object.assign({}, publicMetaCache[mySdt] || {}, payload);
    db.ref('profiles_public/' + mySdt).update(payload);
  }

  function resizeToBase64(file, cb) {
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var size = 800;
        var canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        var ctx = canvas.getContext('2d');
        var scale = Math.max(size / img.width, size / img.height);
        var w = img.width * scale, h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        var q = 0.86, out = canvas.toDataURL('image/jpeg', q);
        while (out.length > 240000 && q > 0.5) { q -= 0.08; out = canvas.toDataURL('image/jpeg', q); }
        cb(out);
      };
      img.onerror = function () { cb(null); };
      img.src = e.target.result;
    };
    reader.onerror = function () { cb(null); };
    reader.readAsDataURL(file);
  }

  function renderAvatarSlot() {
    var slot = document.getElementById('vlxt-avatar-slot');
    if (!slot || !db || !mySdt) return;
    db.ref('profiles/' + mySdt).once('value').then(function (snap) {
      var data = snap.val() || {};
      if (data.avatar) {
        avatarCache[mySdt] = data.avatar;
        slot.innerHTML = '<img class="vlxt-bb-avatar-img" src="' + data.avatar + '" title="Bấm để xem ảnh phóng to">';
        var imgEl = slot.querySelector('img.vlxt-bb-avatar-img');
        if (imgEl) {
          imgEl.onclick = function (e) {
            e.stopPropagation();
            openAvatarLightbox(data.avatar, me.hoten || 'Học sinh', resolveTierInfo(getMyTierCode(), me.trialExpiry, getMyTierCode() === 'pro' || getMyTierCode() === 'premium'));
          };
        }
      } else {
        var initials = (me.hoten || 'HS').split(' ').map(function (w) { return w[0]; }).slice(-2).join('').toUpperCase();
        slot.textContent = initials;
      }
      var cam = document.createElement('label');
      cam.className = 'vlxt-bb-cam';
      cam.title = 'Đổi ảnh đại diện';
      cam.innerHTML = '📷<input type="file" accept="image/*" style="display:none">';
      cam.onclick = function (e) { e.stopPropagation(); };
      cam.querySelector('input').onchange = function (e) {
        var f = e.target.files[0];
        if (!f) return;
        cam.innerHTML = '⏳';
        resizeToBase64(f, function (dataUrl) {
          if (!dataUrl) { renderAvatarSlot(); return; }
          avatarCache[mySdt] = dataUrl;
          db.ref('profiles/' + mySdt).update({ avatar: dataUrl, updatedAt: Date.now() }).then(renderAvatarSlot);
        });
      };
      slot.appendChild(cam);

      renderBioSlot(data.bio || '');
    });
  }

  function renderBioSlot(bio) {
    var slot = document.getElementById('vlxt-bio-slot');
    if (!slot) return;
    slot.innerHTML = '';
    var p = document.createElement('div');
    p.className = 'vlxt-bb-bio' + (bio ? '' : ' empty');
    p.textContent = bio ? bio : '✏️ Viết vài dòng giới thiệu bản thân...';
    p.onclick = function () {
      slot.innerHTML = '<div class="vlxt-bb-bio-edit">' +
        '<textarea maxlength="150" placeholder="Giới thiệu ngắn về bạn...">' + escHtml(bio) + '</textarea>' +
        '<button>Lưu</button></div>';
      var ta = slot.querySelector('textarea');
      ta.focus();
      slot.querySelector('button').onclick = function () {
        var v = ta.value.trim();
        db.ref('profiles/' + mySdt).update({ bio: v, updatedAt: Date.now() }).then(function () { renderBioSlot(v); });
      };
    };
    slot.appendChild(p);
  }

  /* ── Tìm bạn + kết bạn ─────────────────────────────────── */

  function loadSearchCache() {
    if (searchCache) return Promise.resolve(searchCache);
    return db.ref('profiles_public').once('value').then(function (snap) {
      searchCache = snap.val() || {};
      return searchCache;
    });
  }

  function searchProfilesGAS(term) {
    if (typeof VLXT_GAS === 'undefined') return Promise.resolve([]);
    var url = VLXT_GAS + '?type=searchprofiles&hs=' + encodeURIComponent(me.sdt) +
      '&q=' + encodeURIComponent(term) + '&t=' + Date.now();
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (d) {
      if (!d || d.ok !== true || !Array.isArray(d.data)) return [];
      return d.data;
    });
  }

  function friendState(targetKey, requestsIn, requestsOut) {
    if (friendsCache[targetKey]) return 'friend';
    if (requestsOut && requestsOut[targetKey]) return 'sent';
    if (requestsIn && requestsIn[targetKey]) return 'incoming';
    return 'none';
  }

  function doSearch(term, resultsEl) {
    term = term.trim().toLowerCase();
    if (!term) { resultsEl.innerHTML = ''; return; }
    resultsEl.innerHTML = '<div class="vlxt-bb-empty">Đang tìm...</div>';
    Promise.all([
      loadSearchCache(),
      db.ref('friend_requests/' + mySdt).once('value').then(function (s) { return s.val() || {}; }),
      db.ref('friend_outgoing/' + mySdt).once('value').then(function (s) { return s.val() || {}; }),
      searchProfilesGAS(term)
    ]).then(function (r) {
      var all = r[0], reqIn = r[1], reqOut = r[2];
      var termDigits = term.replace(/\D/g, '');
      var myCanon = canonPhoneKey(mySdt);
      var byCanon = {};
      var matches = [];
      function upsertMatch(rawKey, hoten, lop, pubObj) {
        var k = normKey(rawKey);
        var ck = canonPhoneKey(k);
        if (!ck || ck === myCanon) return;
        if (byCanon[ck]) {
          var ex = byCanon[ck];
          if (!ex.hoten && hoten) ex.hoten = hoten;
          if (!ex.lop && lop) ex.lop = lop;
          if (pubObj) ex.pub = Object.assign({}, ex.pub || {}, pubObj);
          // Ưu tiên key chuẩn 10 số có số 0 đầu nếu có
          if (/^0\d{9}$/.test(k)) ex.key = k;
          return;
        }
        var item = { key: k, canonKey: ck, hoten: hoten || '', lop: lop || '', pub: pubObj || null };
        byCanon[ck] = item;
        matches.push(item);
      }
      Object.keys(all).forEach(function (k) {
        if (canonPhoneKey(k) === myCanon) return;
        var p = all[k];
        var nameMatch = (p.hoten || '').toLowerCase().indexOf(term) > -1;
        var sdtMatch = termDigits.length >= 4 && k.indexOf(termDigits) > -1;
        if (nameMatch || sdtMatch) upsertMatch(k, p.hoten, p.lop, p);
      });
      // API GAS bổ sung các học sinh chưa từng mở tab Bạn bè/Firebase + cập nhật loaiTK/lpTotal chuẩn từ Google Sheets.
      (r[3] || []).forEach(function (p) {
        var key = normKey(p.key);
        if (!key || canonPhoneKey(key) === myCanon) return;
        var gasPub = (p.loaiTK || p.tier || p.lpTotal != null) ? {
          loaiTK: p.loaiTK || p.tier || '',
          tier: p.tier || p.loaiTK || '',
          trialExpiry: Number(p.trialExpiry) || 0,
          lpTotal: p.lpTotal != null ? Number(p.lpTotal) : undefined
        } : null;
        var fbPub = all[key] || all[canonPhoneKey(key)] || null;
        var mergedPub = (fbPub || gasPub) ? Object.assign({}, fbPub || {}, gasPub || {}) : null;
        upsertMatch(key, p.hoten || '', p.lop || '', mergedPub);
      });
      matches = matches.slice(0, 20);
      if (!matches.length) { resultsEl.innerHTML = '<div class="vlxt-bb-empty">Không tìm thấy học sinh nào.</div>'; return; }
      resultsEl.innerHTML = '';
      matches.forEach(function (m) {
        var st = friendState(m.key, reqIn, reqOut);
        var row = document.createElement('div');
        row.className = 'vlxt-bb-row profile-link';
        row.onclick = function () {
          openPublicProfile({
            key: m.key,
            hoten: m.hoten,
            lop: m.lop,
            loaiTK: m.pub && (m.pub.tier || m.pub.loaiTK),
            trialExpiry: m.pub && m.pub.trialExpiry,
            lpTotal: m.pub && m.pub.lpTotal
          });
        };
        row.innerHTML = '<div class="vlxt-bb-av">' + escHtml((m.hoten || 'HS').charAt(0).toUpperCase()) + '</div>' +
          '<div class="vlxt-bb-info"><div class="vlxt-bb-name"><span>' + escHtml(m.hoten) + '</span><span class="vlxt-bb-tier-slot"></span></div>' +
          '<div class="vlxt-bb-sub">Lớp ' + escHtml(m.lop || '') + '</div></div>';
        var btn = document.createElement('button');
        if (st === 'friend') { btn.className = 'vlxt-bb-btn pending'; btn.textContent = '✓ Bạn bè'; btn.disabled = true; }
        else if (st === 'sent') { btn.className = 'vlxt-bb-btn pending'; btn.textContent = 'Đã gửi lời mời'; btn.disabled = true; }
        else if (st === 'incoming') { btn.className = 'vlxt-bb-btn pending'; btn.textContent = 'Xem lời mời ⬇'; btn.disabled = true; }
        else {
          btn.className = 'vlxt-bb-btn add'; btn.textContent = '+ Kết bạn';
          btn.onclick = function (e) { e.stopPropagation(); sendFriendRequest(m.key, m.hoten, m.lop, btn); };
        }
        row.appendChild(btn);
        resultsEl.appendChild(row);
        hydrateRowAvatarAndTier(m.key, row.querySelector('.vlxt-bb-av'), row.querySelector('.vlxt-bb-tier-slot'), m.pub);
      });
    }).catch(function () {
      resultsEl.innerHTML = '<div class="vlxt-bb-empty">Không tải được danh sách bạn. Vui lòng thử lại.</div>';
    });
  }

  function sendFriendRequest(targetKey, targetName, targetLop, btn) {
    btn.disabled = true; btn.textContent = 'Đang gửi...';
    var now = Date.now();
    Promise.all([
      db.ref('friend_requests/' + targetKey + '/' + mySdt).set({ fromName: me.hoten, fromLop: me.lop, time: now }),
      db.ref('friend_outgoing/' + mySdt + '/' + targetKey).set({ toName: targetName, toLop: targetLop, time: now })
    ]).then(function () {
      btn.className = 'vlxt-bb-btn pending'; btn.textContent = 'Đã gửi lời mời';
    });
  }

  /* ── Hồ sơ công khai ───────────────────────────────────── */

  function profileInitials(name) {
    return (name || 'HS').trim().split(/\s+/).map(function (w) { return w.charAt(0); }).slice(-2).join('').toUpperCase();
  }
  function closePublicProfile() {
    var old = document.getElementById('vlxt-profile-overlay');
    if (old) old.remove();
  }
  function resolveProfileKey(seed) {
    var key = normKey(seed.key);
    if (key) return Promise.resolve(key);
    if (!seed.hoten) return Promise.resolve('');
    return searchProfilesGAS(seed.hoten).then(function (rows) {
      var wantedName = String(seed.hoten || '').trim().toLowerCase();
      var wantedClass = String(seed.lop || '').trim().toLowerCase();
      var exact = rows.find(function (p) {
        return String(p.hoten || '').trim().toLowerCase() === wantedName &&
          (!wantedClass || String(p.lop || '').trim().toLowerCase() === wantedClass);
      });
      return exact ? normKey(exact.key) : '';
    }).catch(function () { return ''; });
  }

  function extractDgnlBestAndTop(dgnlProgress) {
    var hist = (dgnlProgress && dgnlProgress.history && typeof dgnlProgress.history === 'object') ? dgnlProgress.history : {};
    var best = 0;
    var count = 0;
    var items = [];
    Object.keys(hist).forEach(function (k) {
      var h = hist[k];
      if (!h || typeof h !== 'object') return;
      var sc = Number(h.bestScore);
      if (!Number.isFinite(sc)) sc = Number(h.lastScore) || 0;
      if (sc > best) best = sc;
      count += Math.max(1, Number(h.attemptCount) || 1);
      items.push({ id: k, title: h.examTitle || k.replace('_', ' '), score: sc });
    });
    items.sort(function (a, b) { return b.score - a.score; });
    return { bestScore: best, examCount: count, topExams: items.slice(0, 3) };
  }

  function fetchPublicProfileGAS(targetKey) {
    if (typeof VLXT_GAS === 'undefined' || !me || !me.sdt || !targetKey) return Promise.resolve(null);
    var url = VLXT_GAS + '?type=publicprofile&hs=' + encodeURIComponent(me.sdt) +
      '&target=' + encodeURIComponent(targetKey) + '&t=' + Date.now();
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) return null;
      return r.json();
    }).then(function (d) {
      return (d && d.ok === true && d.data) ? d.data : null;
    }).catch(function () { return null; });
  }

  function openPublicProfile(seed) {
    seed = seed || {};
    var lbHit = findLeaderboardEntry(seed.hoten, seed.lop, seed.key);
    if (lbHit) {
      if (seed.rank == null) seed.rank = lbHit.rank;
      if (seed.lpTotal == null) seed.lpTotal = lbHit.lpTotal;
    }
    closePublicProfile();
    var overlay = document.createElement('div');
    overlay.id = 'vlxt-profile-overlay';
    overlay.className = 'vlxt-profile-overlay';
    overlay.innerHTML =
      '<div class="vlxt-profile-pagebar"><button type="button" class="vlxt-profile-close" aria-label="Quay lại">← Quay lại</button><b>Hồ sơ học sinh</b></div>' +
      '<main class="vlxt-profile-shell">' +
        '<div class="vlxt-profile-card" role="region" aria-label="Hồ sơ học sinh">' +
          '<div class="vlxt-profile-body">' +
            '<div class="vlxt-profile-avatar">' + escHtml(profileInitials(seed.hoten)) + '</div>' +
            '<div class="vlxt-profile-name"><span class="vlxt-profile-name-text">' + escHtml(seed.hoten || 'Học sinh') + '</span><span class="vlxt-profile-tier-slot"></span></div>' +
            '<div class="vlxt-profile-class">' + (seed.lop ? 'Lớp ' + escHtml(seed.lop) : 'Đang tải thông tin...') + '</div>' +
            '<div class="vlxt-profile-bio">Đang tải giới thiệu...</div>' +
            '<div class="vlxt-profile-actions"></div>' +
          '</div>' +
        '</div>' +
        '<div class="vlxt-profile-stats"></div>' +
        '<div class="vlxt-profile-section">' +
          '<div class="vlxt-profile-tabs" role="tablist">' +
            '<button type="button" class="vlxt-profile-tab active" role="tab" aria-selected="true" data-ptab="info">👤 Hồ sơ</button>' +
            '<button type="button" class="vlxt-profile-tab" role="tab" aria-selected="false" data-ptab="ach">🏆 Thành tích</button>' +
            '<button type="button" class="vlxt-profile-tab" role="tab" aria-selected="false" data-ptab="social">🤝 Tương tác</button>' +
          '</div>' +
          '<div class="vlxt-profile-tab-body"><div class="vlxt-profile-note">Đang tải thông tin chi tiết...</div></div>' +
        '</div>' +
      '</main>';
    document.body.appendChild(overlay);
    overlay.querySelector('.vlxt-profile-close').onclick = closePublicProfile;

    var statsEl = overlay.querySelector('.vlxt-profile-stats');
    var tabBodyEl = overlay.querySelector('.vlxt-profile-tab-body');
    var tabBtns = Array.prototype.slice.call(overlay.querySelectorAll('.vlxt-profile-tab'));

    function renderStatsBar(lpVal, rankPos, bestScoreVal) {
      var lpRank = getLpRankInfo(lpVal || 0);
      var rankDisplay = rankPos ? ('#' + escHtml(rankPos)) : lpRank.baseName;
      var rankSub = rankPos ? (lpRank.name + ' · 🏆 Xếp hạng') : '🏆 Hạng năng lực LP';
      var bestDisplay = (bestScoreVal != null && bestScoreVal > 0) ? fmtScore(bestScoreVal) : '—';
      statsEl.innerHTML =
        '<div class="vlxt-profile-stat"><b>' + (lpVal != null ? escHtml(lpVal) : '—') + '</b><span>⚡ Tổng LP</span></div>' +
        '<div class="vlxt-profile-stat"><b>' + rankDisplay + '</b><span>' + escHtml(rankSub) + '</span></div>' +
        '<div class="vlxt-profile-stat"><b>' + escHtml(bestDisplay) + '</b><span>🏅 Điểm cao nhất</span></div>';
    }
    renderStatsBar(seed.lpTotal != null ? seed.lpTotal : null, seed.rank || null, null);

    var profileModel = null;
    var currentTab = 'info';

    function renderActiveTab() {
      if (!profileModel) return;
      var m = profileModel;
      if (currentTab === 'info') {
        tabBodyEl.innerHTML =
          '<div class="vlxt-profile-info-grid">' +
            '<div class="vlxt-profile-kv"><div class="vlxt-profile-kv-lbl">Cấp bậc tài khoản</div><div class="vlxt-profile-kv-val">' + (m.tierInfo ? tierBadgeHtml(m.tierInfo) : 'Chưa đồng bộ') + '</div></div>' +
            '<div class="vlxt-profile-kv"><div class="vlxt-profile-kv-lbl">Hạng LP hiện tại</div><div class="vlxt-profile-kv-val">' + escHtml(m.lpRank.name) + ' (' + escHtml(m.lpTotal) + ' LP)</div></div>' +
            '<div class="vlxt-profile-kv"><div class="vlxt-profile-kv-lbl">Lớp học</div><div class="vlxt-profile-kv-val">' + (m.lop ? 'Lớp ' + escHtml(m.lop) : 'Chưa cập nhật') + '</div></div>' +
            '<div class="vlxt-profile-kv"><div class="vlxt-profile-kv-lbl">Điểm thi thử cao nhất</div><div class="vlxt-profile-kv-val">' + (m.bestScore > 0 ? escHtml(fmtScore(m.bestScore)) + ' / 10 điểm' : 'Chưa có bài thi') + '</div></div>' +
            '<div class="vlxt-profile-kv"><div class="vlxt-profile-kv-lbl">Số lượt luyện đề</div><div class="vlxt-profile-kv-val">' + escHtml(m.examCount) + ' lượt</div></div>' +
            '<div class="vlxt-profile-kv"><div class="vlxt-profile-kv-lbl">Bài giảng đã hoàn thành</div><div class="vlxt-profile-kv-val">' + escHtml(m.lessonCount) + ' bài</div></div>' +
          '</div>' +
          '<div class="vlxt-profile-kv" style="margin-top:12px;"><div class="vlxt-profile-kv-lbl">Giới thiệu bản thân</div><div class="vlxt-profile-kv-val" style="font-weight:500;font-style:italic;color:var(--gray2);">' + escHtml(m.bio) + '</div></div>';
        return;
      }
      if (currentTab === 'ach') {
        var badges = [];
        if (m.rankPos && m.rankPos <= 50) {
          badges.push({ ico: m.rankPos <= 3 ? '🥇' : '🏆', title: 'Bảng Vàng Top ' + m.rankPos, sub: 'Xếp hạng #' + m.rankPos + ' toàn khóa theo điểm LP' });
        }
        if (m.bestScore >= 8) {
          badges.push({ ico: '🎯', title: 'Mốc Điểm ' + fmtScore(m.bestScore) + '+', sub: 'Đạt thành tích cao trong bài thi THPTQG' });
        } else if (m.bestScore > 0) {
          badges.push({ ico: '📝', title: 'Đã Tham Gia Khảo Sát', sub: 'Điểm cao nhất hiện tại: ' + fmtScore(m.bestScore) + '/10' });
        }
        if (m.lpTotal >= 50) {
          badges.push({ ico: '⚡', title: m.lpRank.name, sub: 'Tích lũy ' + m.lpTotal + ' LP học tập' });
        }
        if (m.streak >= 3) {
          badges.push({ ico: '🔥', title: 'Chuỗi Học Tập ' + m.streak + ' Ngày', sub: 'Duy trì thói quen học Vật Lý đều đặn' });
        }
        if (m.isClassLeader) {
          badges.push({ ico: '👑', title: 'Thủ Lĩnh Học Tập Lớp', sub: 'Lan tỏa tinh thần học tập đến bạn bè' });
        }
        if (m.examCount >= 3 || m.lessonCount >= 5) {
          badges.push({ ico: '📚', title: 'Chiến Binh Chăm Chỉ', sub: m.lessonCount + ' bài học · ' + m.examCount + ' lượt thi' });
        }
        var achHtml = badges.length
          ? '<div class="vlxt-profile-ach-grid">' + badges.map(function (b) {
              return '<div class="vlxt-profile-ach-card"><div class="vlxt-profile-ach-ico">' + b.ico + '</div><div><div class="vlxt-profile-ach-title">' + escHtml(b.title) + '</div><div class="vlxt-profile-ach-sub">' + escHtml(b.sub) + '</div></div></div>';
            }).join('') + '</div>'
          : '<div class="vlxt-profile-note">Học sinh đang trên hành trình chinh phục thành tích đầu tiên 🚀</div>';
        if (m.topExams && m.topExams.length) {
          achHtml += '<div class="vlxt-profile-scores-mini"><div class="vlxt-profile-scores-title">📊 Điểm thi nổi bật gần đây</div>' +
            m.topExams.map(function (ex) {
              return '<span class="vlxt-profile-score-pill">📄 ' + escHtml(ex.title) + ': <b>' + escHtml(fmtScore(ex.score)) + 'đ</b></span>';
            }).join('') + '</div>';
        }
        tabBodyEl.innerHTML = achHtml;
        return;
      }
      // Tab Tương tác
      var relLabel = m.key === mySdt ? 'Đây là hồ sơ của bạn'
        : m.state === 'friend' ? ('✓ Đã kết bạn' + (m.friendSince ? ' (từ ' + fmtDate(m.friendSince) + ')' : ''))
        : m.state === 'sent' ? '⏳ Đã gửi lời mời kết bạn'
        : m.state === 'incoming' ? '📩 Đang chờ bạn đồng ý kết bạn'
        : 'Chưa kết bạn';
      var dmStreakHtml = m.dmStreak > 0
        ? '🔥 ' + m.dmStreak + ' ngày liên tiếp'
        : 'Chưa có chuỗi nhắn tin';
      tabBodyEl.innerHTML =
        '<div class="vlxt-profile-info-grid">' +
          '<div class="vlxt-profile-kv"><div class="vlxt-profile-kv-lbl">Trạng thái kết nối</div><div class="vlxt-profile-kv-val">' + escHtml(relLabel) + '</div></div>' +
          '<div class="vlxt-profile-kv"><div class="vlxt-profile-kv-lbl">Chuỗi nhắn tin giữa hai bạn</div><div class="vlxt-profile-kv-val">' + escHtml(dmStreakHtml) + '</div></div>' +
          '<div class="vlxt-profile-kv"><div class="vlxt-profile-kv-lbl">Bạn bè trên hệ thống</div><div class="vlxt-profile-kv-val">' + escHtml(m.friendCount) + ' bạn bè</div></div>' +
          '<div class="vlxt-profile-kv"><div class="vlxt-profile-kv-lbl">Tin nhắn gần nhất</div><div class="vlxt-profile-kv-val">' + (m.lastDmTime ? escHtml(fmtDate(m.lastDmTime) + ' · ' + fmtTime(m.lastDmTime)) : 'Chưa nhắn tin') + '</div></div>' +
        '</div>' +
        (m.key !== mySdt && m.state === 'friend'
          ? '<div style="margin-top:16px;"><button type="button" class="vlxt-bb-btn add" id="vlxt-profile-quick-chat">💬 Nhắn tin ngay với ' + escHtml(m.name) + '</button></div>'
          : '');
      var quickBtn = tabBodyEl.querySelector('#vlxt-profile-quick-chat');
      if (quickBtn) {
        quickBtn.onclick = function () {
          closePublicProfile();
          if (typeof window.switchTab === 'function') window.switchTab('banbe');
          openChat(m.key, m.name);
        };
      }
    }

    tabBtns.forEach(function (tb) {
      tb.onclick = function () {
        tabBtns.forEach(function (b) { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        tb.classList.add('active');
        tb.setAttribute('aria-selected', 'true');
        currentTab = tb.dataset.ptab || 'info';
        renderActiveTab();
      };
    });

    resolveProfileKey(seed).then(function (key) {
      if (!document.body.contains(overlay)) return;
      if (!key) {
        overlay.querySelector('.vlxt-profile-bio').textContent = 'Học sinh chưa cập nhật phần giới thiệu.';
        tabBodyEl.innerHTML = '<div class="vlxt-profile-note">Không tìm thấy mã định danh hồ sơ chi tiết của học sinh này.</div>';
        return;
      }
      var tid = mySdt ? threadIdFor(mySdt, key) : '';
      Promise.all([
        loadPublicMeta(key),
        loadProfileDetail(key),
        loadGrowthProfile(key),
        db.ref('friend_requests/' + mySdt + '/' + key).once('value').catch(function () { return { exists: function () { return false; } }; }),
        db.ref('friend_outgoing/' + mySdt + '/' + key).once('value').catch(function () { return { exists: function () { return false; } }; }),
        db.ref('friends/' + key).once('value').then(function (s) { return s.val() || {}; }).catch(function () { return {}; }),
        tid ? db.ref('dm_threads/' + tid + '/meta').once('value').then(function (s) { return s.val() || {}; }).catch(function () { return {}; }) : Promise.resolve({}),
        fetchPublicProfileGAS(key)
      ]).then(function (r) {
        if (!document.body.contains(overlay)) return;
        var gasPub = r[7] || {};
        var pub = Object.assign({}, r[0] || {}, gasPub);
        var detail = r[1] || {};
        var gp = r[2] || {};
        var friendMap = r[5] || {};
        var dmMeta = r[6] || {};

        var name = pub.hoten || seed.hoten || 'Học sinh';
        var lop = pub.lop || seed.lop || '';
        var bio = detail.bio || 'Học sinh chưa cập nhật phần giới thiệu.';
        var rawTier = pub.tier || pub.loaiTK || gp.tier || seed.loaiTK || '';
        var expVal = pub.trialExpiry || seed.trialExpiry || 0;
        var tierInfo = rawTier ? resolveTierInfo(rawTier, expVal, rawTier === 'pro' || rawTier === 'premium') : null;

        overlay.querySelector('.vlxt-profile-name-text').textContent = name;
        overlay.querySelector('.vlxt-profile-tier-slot').innerHTML = tierInfo ? tierBadgeHtml(tierInfo) : '';
        overlay.querySelector('.vlxt-profile-class').textContent = lop ? 'Lớp ' + lop : '';
        overlay.querySelector('.vlxt-profile-bio').textContent = bio;

        var avBox = overlay.querySelector('.vlxt-profile-avatar');
        if (detail.avatar) {
          avBox.classList.add('zoomable');
          avBox.title = 'Bấm để xem ảnh đại diện phóng to';
          avBox.innerHTML = '<img alt="Ảnh đại diện"><span class="vlxt-profile-avatar-zoom-hint" title="Phóng to">🔍</span>';
          avBox.querySelector('img').src = detail.avatar;
          avBox.onclick = function () { openAvatarLightbox(detail.avatar, name, tierInfo); };
        }

        var dgnlStats = extractDgnlBestAndTop(detail.dgnlProgress);
        var gpBest = gp.firstExamSummary && Number(gp.firstExamSummary.finalScore) ? Number(gp.firstExamSummary.finalScore) : 0;
        var pubBest = Number(pub.bestScore) || 0;
        var bestScore = Math.max(pubBest, dgnlStats.bestScore, gpBest);

        var lbInfo = findLeaderboardEntry(name, lop, key);
        var lpTotal = seed.lpTotal != null ? Number(seed.lpTotal)
          : (lbInfo ? lbInfo.lpTotal : (pub.lpTotal != null ? Number(pub.lpTotal) : 0));
        var rankPos = seed.rank || (lbInfo ? lbInfo.rank : (pub.rankPos ? Number(pub.rankPos) : null));
        var examCount = Math.max(Number(pub.examCount) || 0, dgnlStats.examCount, gp.firstExamSummary ? 1 : 0);
        var lessonCount = Number(pub.lessonCount) || 0;
        var streak = Number(pub.streak) || 0;

        renderStatsBar(lpTotal, rankPos, bestScore > 0 ? bestScore : null);

        var state = friendsCache[key] ? 'friend' : (r[4].exists() ? 'sent' : (r[3].exists() ? 'incoming' : 'none'));
        var actions = overlay.querySelector('.vlxt-profile-actions');
        if (key !== mySdt) {
          var btn = document.createElement('button');
          if (state === 'friend') {
            btn.className = 'vlxt-bb-btn add'; btn.textContent = '💬 Nhắn tin';
            btn.onclick = function () {
              closePublicProfile();
              if (typeof window.switchTab === 'function') window.switchTab('banbe');
              openChat(key, name);
            };
          } else if (state === 'none') {
            btn.className = 'vlxt-bb-btn add'; btn.textContent = '+ Kết bạn';
            btn.onclick = function () { sendFriendRequest(key, name, lop, btn); };
          } else {
            btn.className = 'vlxt-bb-btn pending'; btn.disabled = true;
            btn.textContent = state === 'sent' ? 'Đã gửi lời mời' : 'Đang chờ bạn xác nhận';
          }
          actions.appendChild(btn);
        }

        profileModel = {
          key: key,
          name: name,
          lop: lop,
          bio: bio,
          tierInfo: tierInfo,
          lpTotal: lpTotal,
          lpRank: getLpRankInfo(lpTotal),
          rankPos: rankPos,
          bestScore: bestScore,
          examCount: examCount,
          lessonCount: lessonCount,
          streak: streak,
          isClassLeader: Boolean(gp.isClassLeader),
          topExams: dgnlStats.topExams,
          state: state,
          friendSince: friendsCache[key] && friendsCache[key].since ? friendsCache[key].since : 0,
          friendCount: Object.keys(friendMap).length,
          dmStreak: (dmMeta.streak && dmMeta.streak.count) || 0,
          lastDmTime: dmMeta.lastTime || 0
        };
        renderActiveTab();
      });
    });
  }

  function acceptRequest(fromKey, fromName, fromLop) {
    var now = Date.now();
    return Promise.all([
      db.ref('friends/' + mySdt + '/' + fromKey).set({ name: fromName, lop: fromLop, since: now }),
      db.ref('friends/' + fromKey + '/' + mySdt).set({ name: me.hoten, lop: me.lop, since: now }),
      db.ref('friend_requests/' + mySdt + '/' + fromKey).remove(),
      db.ref('friend_outgoing/' + fromKey + '/' + mySdt).remove()
    ]);
  }

  function declineRequest(fromKey) {
    return Promise.all([
      db.ref('friend_requests/' + mySdt + '/' + fromKey).remove(),
      db.ref('friend_outgoing/' + fromKey + '/' + mySdt).remove()
    ]);
  }

  /* ── Danh sách lời mời + bạn bè ────────────────────────── */

  function renderRequestsAndFriends(reqEl, friendsEl) {
    db.ref('friend_requests/' + mySdt).on('value', function (snap) {
      var data = snap.val() || {};
      var keys = Object.keys(data);
      if (!keys.length) { reqEl.innerHTML = ''; return; }
      reqEl.innerHTML = '<div class="vlxt-bb-head">Lời mời kết bạn (' + keys.length + ')</div>';
      keys.forEach(function (k) {
        var r = data[k];
        var row = document.createElement('div');
        row.className = 'vlxt-bb-row profile-link';
        row.onclick = function () { openPublicProfile({ key: k, hoten: r.fromName, lop: r.fromLop }); };
        row.innerHTML = '<div class="vlxt-bb-av">' + escHtml((r.fromName || 'HS').charAt(0).toUpperCase()) + '</div>' +
          '<div class="vlxt-bb-info"><div class="vlxt-bb-name"><span>' + escHtml(r.fromName) + '</span><span class="vlxt-bb-tier-slot"></span></div>' +
          '<div class="vlxt-bb-sub">Lớp ' + escHtml(r.fromLop || '') + '</div></div>';
        var okBtn = document.createElement('button');
        okBtn.className = 'vlxt-bb-btn ok'; okBtn.textContent = 'Đồng ý';
        okBtn.onclick = function (e) { e.stopPropagation(); okBtn.disabled = true; acceptRequest(k, r.fromName, r.fromLop); };
        var noBtn = document.createElement('button');
        noBtn.className = 'vlxt-bb-btn no'; noBtn.textContent = 'Từ chối';
        noBtn.style.marginLeft = '6px';
        noBtn.onclick = function (e) { e.stopPropagation(); declineRequest(k); };
        row.appendChild(okBtn); row.appendChild(noBtn);
        reqEl.appendChild(row);
        hydrateRowAvatarAndTier(k, row.querySelector('.vlxt-bb-av'), row.querySelector('.vlxt-bb-tier-slot'), null);
      });
    });

    db.ref('friends/' + mySdt).on('value', function (snap) {
      var data = snap.val() || {};
      friendsCache = data;
      var keys = Object.keys(data);
      if (!keys.length) {
        friendsEl.innerHTML = '<div class="vlxt-bb-empty">Chưa có bạn bè nào. Tìm bạn học ở ô phía trên nhé! 👆</div>';
        return;
      }
      friendsEl.innerHTML = '';
      keys.forEach(function (k) {
        var f = data[k];
        db.ref('dm_threads/' + threadIdFor(mySdt, k) + '/meta').once('value').then(function (mSnap) {
          var meta = mSnap.val() || {};
          var streak = (meta.streak && meta.streak.count) || 0;
          var row = document.createElement('div');
          row.className = 'vlxt-bb-row profile-link';
          var unread = meta.unread && meta.unread[mySdt];
          row.innerHTML = '<div class="vlxt-bb-av" id="vlxt-bb-fav-' + escHtml(k) + '">' + escHtml((f.name || 'HS').charAt(0).toUpperCase()) + '</div>' +
            '<div class="vlxt-bb-info"><div class="vlxt-bb-name"><span>' + escHtml(f.name) + '</span>' +
            '<span class="vlxt-bb-tier-slot"></span>' +
            (unread ? '<span class="vlxt-bb-badge">mới</span>' : '') + '</div>' +
            '<div class="vlxt-bb-sub">Lớp ' + escHtml(f.lop || '') +
            (streak > 0 ? ' · <span class="vlxt-bb-streak">🔥 ' + streak + ' ngày</span>' : '') + '</div></div>';
          row.onclick = function () { openPublicProfile({ key: k, hoten: f.name, lop: f.lop }); };
          friendsEl.appendChild(row);
          hydrateRowAvatarAndTier(k, row.querySelector('.vlxt-bb-av'), row.querySelector('.vlxt-bb-tier-slot'), null);
        });
      });
    });
  }

  /* ── Chat 1-1 + chuỗi ngày ─────────────────────────────── */

  var chatMsgListener = null, chatMsgRef = null;

  function openChat(friendKey, friendName) {
    activeThread = friendKey;
    var box = document.getElementById('vlxt-bb-chatbox');
    if (!box) return;
    var tid = threadIdFor(mySdt, friendKey);
    box.style.display = 'flex';
    box.innerHTML = '<div class="vlxt-bb-chat-head"><div class="vlxt-bb-av" style="width:28px;height:28px;font-size:12px;" id="vlxt-bb-chat-av">' + escHtml((friendName || 'HS').charAt(0).toUpperCase()) + '</div><span>' + escHtml(friendName) + '</span><span id="vlxt-bb-streak-lbl" style="margin-left:auto;font-size:12px;color:#d97706;font-weight:700;"></span></div>' +
      '<div class="vlxt-bb-chat-body" id="vlxt-bb-chat-body"><div class="vlxt-bb-empty">Nhắn gì đó để bắt đầu trò chuyện nhé! 😊</div></div>' +
      '<div class="vlxt-bb-chat-foot"><textarea id="vlxt-bb-chat-input" maxlength="1000" placeholder="Nhập tin nhắn..."></textarea>' +
      '<button id="vlxt-bb-chat-send">➤</button></div>';

    loadAvatar(friendKey).then(function (av) {
      var avEl = document.getElementById('vlxt-bb-chat-av');
      if (av && avEl) { avEl.innerHTML = '<img alt="">'; avEl.querySelector('img').src = av; }
    });

    if (chatMsgListener && chatMsgRef) chatMsgRef.off('child_added', chatMsgListener);
    var bodyEl = document.getElementById('vlxt-bb-chat-body');
    var emptyNote = bodyEl.querySelector('.vlxt-bb-empty');
    chatMsgRef = db.ref('dm_threads/' + tid + '/messages').limitToLast(100);
    chatMsgListener = function (snap) {
      if (emptyNote) { emptyNote.remove(); emptyNote = null; }
      var m = snap.val();
      var div = document.createElement('div');
      div.className = 'vlxt-bb-msg ' + (m.from === mySdt ? 'me' : 'them');
      div.innerHTML = escHtml(m.text).replace(/\n/g, '<br>') + '<div class="vlxt-bb-msg-time">' + fmtTime(m.time) + '</div>';
      bodyEl.appendChild(div);
      bodyEl.scrollTop = bodyEl.scrollHeight;
    };
    chatMsgRef.on('child_added', chatMsgListener);

    db.ref('dm_threads/' + tid + '/meta/streak/count').once('value').then(function (s) {
      var c = s.val() || 0;
      var lbl = document.getElementById('vlxt-bb-streak-lbl');
      if (lbl && c > 0) lbl.textContent = '🔥 ' + c + ' ngày';
    });
    db.ref('dm_threads/' + tid + '/meta/unread/' + mySdt).set(false);

    var inputEl = document.getElementById('vlxt-bb-chat-input');
    var sendBtn = document.getElementById('vlxt-bb-chat-send');
    var doSend = function () {
      var v = inputEl.value;
      if (!v.trim()) return;
      sendDM(tid, friendKey, v.trim());
      inputEl.value = '';
    };
    sendBtn.onclick = doSend;
    inputEl.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); } });
    setTimeout(function () { inputEl.focus(); }, 100);
  }

  function sendDM(tid, friendKey, text) {
    var now = Date.now();
    db.ref('dm_threads/' + tid + '/messages').push({ from: mySdt, text: text, time: now });
    var metaRef = db.ref('dm_threads/' + tid + '/meta');
    var upd = {}; upd['lastMsg'] = text; upd['lastTime'] = now;
    upd['members/' + mySdt] = true; upd['members/' + friendKey] = true;
    upd['names/' + mySdt] = me.hoten; upd['names/' + friendKey] = friendsCache[friendKey] ? friendsCache[friendKey].name : '';
    upd['unread/' + friendKey] = true; upd['unread/' + mySdt] = false;
    metaRef.update(upd);

    metaRef.child('streak').transaction(function (cur) {
      var today = todayStr(now);
      if (!cur) return { count: 1, lastDate: today };
      if (cur.lastDate === today) return cur;
      var gap = daysBetween(cur.lastDate, today);
      if (gap === 1) return { count: (cur.count || 0) + 1, lastDate: today };
      return { count: 1, lastDate: today };
    }, function (err, committed, snap) {
      if (committed && snap) {
        var v = snap.val();
        var lbl = document.getElementById('vlxt-bb-streak-lbl');
        if (lbl && v && v.count > 0) lbl.textContent = '🔥 ' + v.count + ' ngày';
      }
    });
  }

  /* ── Mount tab "Bạn bè" ────────────────────────────────── */

  function renderTab() {
    if (!db || !mySdt) return; // chưa init xong (trang có thể gọi hàm này sớm trước khi DOMContentLoaded) — an toàn bỏ qua, init() sẽ tự gọi lại
    var host = document.getElementById('tab-banbe');
    if (!host || host.dataset.bbMounted) return;
    host.dataset.bbMounted = '1';
    host.innerHTML =
      '<div class="vlxt-bb-wrap">' +
        '<div class="vlxt-bb-col">' +
          '<div class="vlxt-bb-search"><input id="vlxt-bb-search-input" placeholder="Tìm bạn theo tên hoặc SĐT..."><button id="vlxt-bb-search-btn">Tìm</button></div>' +
          '<div class="section-card"><div id="vlxt-bb-search-results"></div></div>' +
          '<div class="section-card" style="margin-top:14px"><div id="vlxt-bb-requests"></div><div id="vlxt-bb-friends"></div></div>' +
        '</div>' +
        '<div class="vlxt-bb-col">' +
          '<div class="vlxt-bb-chatbox" id="vlxt-bb-chatbox" style="display:none"></div>' +
        '</div>' +
      '</div>';

    var input = document.getElementById('vlxt-bb-search-input');
    var btn = document.getElementById('vlxt-bb-search-btn');
    var resultsEl = document.getElementById('vlxt-bb-search-results');
    btn.onclick = function () { doSearch(input.value, resultsEl); };
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') doSearch(input.value, resultsEl); });

    renderRequestsAndFriends(document.getElementById('vlxt-bb-requests'), document.getElementById('vlxt-bb-friends'));
  }

  function init() {
    injectCSS();
    if (!initFirebase()) return;
    var user = (typeof vlxtGetUser === 'function') ? vlxtGetUser() : null;
    if (!user || !user.sdt) return;
    me = user;
    mySdt = normKey(user.sdt);
    ensurePublicProfile();
    renderAvatarSlot();
    renderTab();
  }

  window.vlxtBanBeRefreshProfileUI = function () { if (db && mySdt) renderAvatarSlot(); };
  window.vlxtBanBeSyncPublicSummary = syncPublicSummary;
  window.vlxtRenderBanBeTab = renderTab;
  window.vlxtOpenPublicProfile = function (seed) { if (db && mySdt) openPublicProfile(seed || {}); };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
