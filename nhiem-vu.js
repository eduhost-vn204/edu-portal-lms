/* ═══════════════════════════════════════════════════════════
   NHIỆM VỤ HỌC MỖI NGÀY — Vật Lý Xuân Trường  v1.0
   Tự động khởi động khi trang load xong và học sinh đã đăng nhập.
═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var GAS = 'https://script.google.com/macros/s/AKfycbwF8whuCRmJtodfusehx6CWYS04yRlsVvQWNp0X2dBTCfZF-AmqmJ_KR0MIVLekVFqW/exec';
  var EXAM_DATE = new Date('2027-06-05'); // Mốc thi THPT QG 2027 (ước tính)
  var MISSION_RECHECK_MS = 5 * 60 * 1000; // 5 phút — tần suất tự kiểm tra lại nhiệm vụ trong lúc trang vẫn mở (chỉnh số này nếu muốn nhanh/chậm hơn)

  // ─── State toàn cục ───────────────────────────────────────
  var _state = null; // { nv, xps, user }
  var _selectedNhip = 0;
  var _pollStarted = false; // đảm bảo chỉ setInterval 1 lần dù init() có thể gọi lại

  // ─── Tiện ích ─────────────────────────────────────────────
  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  function daysLeft() {
    return Math.max(1, Math.ceil((EXAM_DATE - new Date()) / 86400000));
  }

  function gasPost(body) {
    return fetch(GAS, { method: 'POST', body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false }; });
  }

  // ─── Tiến độ THẬT (đồng bộ với baihoc.html) ────────────────
  // conTro không còn là bộ đếm tự bấm — được tính lại từ dữ liệu
  // "đã xem/đã làm bài đạt" thật sự (GAS type=tiendo), y hệt nguồn
  // dùng để vẽ % trên thẻ khoá học ở baihoc.html.
  function normKey(s) {
    return (s == null ? '' : s).toString().toLowerCase().normalize('NFD')
      .replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
  }

  
  // ─── Format chuẩn cho Chương và Tên Bài (Sentence case, chống lặp từ) ───
  function formatChapterClean(ch) {
    if (!ch) return '';
    var s = String(ch).trim();
    s = s.replace(/^(chương|chuong)\s*/i, '').trim();
    return 'Chương ' + s;
  }

  function toCleanSentenceCase(str) {
    if (!str) return '';
    var s = String(str).trim();
    var m = s.match(/^([A-Za-z0-9]+[\.\:]\s*)(.*)$/);
    if (m) {
      var prefix = m[1].toUpperCase();
      var rest = m[2];
      return prefix + rest.charAt(0).toUpperCase() + rest.slice(1).toLowerCase();
    }
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  }

  function fieldOf(row, names) {
    for (var k in row) {
      var nk = normKey(k);
      for (var i = 0; i < names.length; i++) {
        if (nk === normKey(names[i])) return row[k];
      }
    }
    return '';
  }

  function fetchWatchedSet(sdt) {
    var watched = new Set();
    try {
      (JSON.parse(localStorage.getItem('vlxt_watched_' + sdt) || '[]')).forEach(function (k) { watched.add(k); });
    } catch (e) {}
    return cachedFetch(GAS + '?type=tiendo&hs=' + encodeURIComponent(sdt))
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var arr = Array.isArray(data) ? data : (data.tiendo || data.data || []);
        arr.forEach(function (it) {
          var k = (typeof it === 'string') ? it : fieldOf(it, ['lesson', 'bai', 'key']);
          if (k) watched.add(k.toString());
        });
        return watched;
      })
      .catch(function () { return watched; });
  }

  // FIX 14/8: 2 loại "key" khác nhau cho 2 mục đích khác nhau — trước đây chỉ có 1 hàm
  // keyOf() dùng key ghép chuỗi cũ (Khoa|||Chuong|||TenBai) cho MỌI việc, nên sau khi
  // baihoc.html chuyển sang dùng MaBai (mã định danh ổn định, xem migration 6/8/2026),
  // nhiem-vu.js không còn khớp được với dữ liệu tiến độ thật (TienDo.lesson lưu MaBai) →
  // "Em học đến bài" luôn báo sai (kẹt ở bài rất cũ), % tiến độ sai, nút "Học ngay" mở
  // link hỏng ("Không tìm thấy bài học") vì gửi key ghép chuỗi mà baihoc.html không nhận ra.
  function normTeachingKey(k) {
    return (k === null || k === undefined) ? '' : String(k).trim().normalize('NFC');
  }

  // Key GHÉP CHUỖI CŨ (Khoa|||Chuong|||TenBai)
  function legacyKeyOf(l) {
    return (l.KhoaHoc || '') + '|||' + (l.Chuong || '') + '|||' + (l.TenBai || '');
  }
  // Key ỔN ĐỊNH — PHẢI khớp chính xác cách baihoc.html tính l.key (ưu tiên MaBai)
  function stableKeyOf(l) {
    var mb = (fieldOf(l, ['mabai']) || '').toString().trim();
    return mb || legacyKeyOf(l);
  }

  // Vị trí trong XPS mà thầy đang dạy tới — hỗ trợ cả stable key (MaBai) lẫn legacy key (Khoa|||Chuong|||Ten)
  function findTeacherIdx(xps, teachingKey) {
    if (!teachingKey) return -1;
    var target = normTeachingKey(teachingKey);
    if (!target) return -1;
    for (var i = 0; i < xps.length; i++) {
      var l = xps[i];
      var mb = normTeachingKey(fieldOf(l, ['mabai']));
      var sk = normTeachingKey(stableKeyOf(l));
      var lk = normTeachingKey(legacyKeyOf(l));
      if ((mb && mb === target) || sk === target || lk === target) return i;
    }
    return -1;
  }

  // Vị trí bài ĐẦU TIÊN trong lộ trình XPS mà học sinh CHƯA hoàn thành thật
  // teacherIdx = vị trí bài thầy đang dạy tới (từ findTeacherIdx), -1 nếu chưa rõ.
  function computeRealConTro(xps, watched, teacherIdx) {
    // "Đang nợ buổi" khi: (a) bài ĐÃ CÓ VIDEO mà chưa xem — chặn như cũ; hoặc
    // (b) bài CHƯA có video nhưng đã nằm trong phạm vi thầy ĐÃ DẠY TỚI (i <=
    // teacherIdx) — học sinh thực sự chưa học nội dung này, chỉ là thầy chưa
    // kịp up video, KHÔNG được coi là "đã xong" (bug cũ: học sinh mới toanh
    // cũng bị đẩy thẳng Đấu Hạng nếu cả khoá chưa có video nào).
    // Bài chưa có video mà thầy CHƯA dạy tới (i > teacherIdx, nội dung tương
    // lai chưa sẵn sàng) thì vẫn bỏ qua, không chặn tiến độ.
    for (var i = 0; i < xps.length; i++) {
      var l = xps[i];
      var key = stableKeyOf(l);
      var hasVideo = !!(l.Video || l.video || l.link);
      if (!watched.has(key)) {
        if (hasVideo) return i;
        if (teacherIdx >= 0 && i <= teacherIdx) return i;
      }
    }
    return xps.length; // đã xem hết mọi bài đã sẵn sàng (có video hoặc thầy đã dạy tới) → bắt kịp tiến độ
  }

  // ─── CSS một lần ─────────────────────────────────────────
  // ─── CSS một lần ─────────────────────────────────────────
  function injectCSS() {
    if (document.getElementById('vlxt-nv-css')) return;
    var s = document.createElement('style');
    s.id = 'vlxt-nv-css';
    s.textContent = [
      /* Khóa cuộn trang nền khi mở popup */
      'body.vlxt-nv-open{overflow:hidden!important;}',

      /* Overlay / popup container — vùng cuộn duy nhất */
      '#vlxt-nv-overlay{display:none;position:fixed;inset:0;z-index:999990;',
      'background:rgba(0,0,20,.85);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);',
      'overflow-y:auto;-webkit-overflow-scrolling:touch;',
      'padding:clamp(12px,3vh,32px) clamp(12px,3vw,24px);box-sizing:border-box;}',
      '#vlxt-nv-overlay.open{display:flex;align-items:center;justify-content:center;}',

      /* Thẻ nội dung popup */
      '#vlxt-nv-card{position:relative;background:linear-gradient(135deg,#0d1117,#0d1b2a);',
      'border:1.5px solid rgba(0,240,255,.3);border-radius:20px;',
      'padding:clamp(22px,3.6vh,36px) clamp(20px,3.2vw,40px);max-width:760px;width:100%;',
      'box-sizing:border-box;box-shadow:0 20px 60px rgba(0,114,255,.3);',
      'animation:nvCardIn .22s cubic-bezier(.16,1,.3,1);margin:auto;flex-shrink:0;}',
      '@keyframes nvCardIn{from{opacity:0;transform:translateY(-12px) scale(.98)}to{opacity:1;transform:none}}',

      /* Nút đóng góc phải */
      '.nv-close-btn{position:absolute;top:clamp(12px,2vh,18px);right:clamp(12px,2vw,18px);',
      'width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.08);color:#8b949e;',
      'border:1px solid rgba(255,255,255,.12);cursor:pointer;display:inline-flex;',
      'align-items:center;justify-content:center;font-size:15px;line-height:1;',
      'transition:all .15s ease;z-index:2;}',
      '.nv-close-btn:hover{background:rgba(255,255,255,.16);color:#fff;border-color:rgba(0,240,255,.4);transform:scale(1.05);}',

      /* Tiêu đề & phụ đề */
      '.nv-title{font-size:clamp(20px,2.2vw,26px);font-weight:800;color:#00f0ff;margin-bottom:4px;padding-right:36px;line-height:1.3;}',
      '.nv-sub{font-size:clamp(13px,1.15vw,15px);color:#8b949e;margin-bottom:clamp(12px,2vh,18px);line-height:1.45;}',

      /* Khối bài học thầy đang dạy & bài em đang học */
      
      '.nv-head-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:4px;padding-right:36px;}',
      '.nv-badge-header{font-size:12px;font-weight:700;padding:3px 10px;border-radius:20px;letter-spacing:.3px;white-space:nowrap;}',
      '.nv-badge-header.warn{background:rgba(245,158,11,.15);color:#fbbf24;border:1px solid rgba(245,158,11,.35);}',
      '.nv-badge-header.ok{background:rgba(16,185,129,.15);color:#34d399;border:1px solid rgba(16,185,129,.35);}',
      '.nv-clean-card{border-radius:14px;padding:14px 18px;margin-bottom:12px;transition:all .15s ease;}',
      '.nv-clean-card.my-lesson{background:rgba(0,240,255,.05);border:1.5px solid rgba(0,240,255,.25);}',
      '.nv-clean-card.teacher-lesson{background:rgba(245,158,11,.05);border:1px solid rgba(245,158,11,.2);}',
      '.nv-card-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;}',
      '.nv-card-tag{font-size:11px;font-weight:800;letter-spacing:.05em;}',
      '.nv-card-tag.cyan{color:#00f0ff;}',
      '.nv-card-tag.amber{color:#fbbf24;}',
      '.nv-lesson-meta-tag{font-size:11.5px;color:#8b949e;font-weight:600;}',
      '.nv-card-name{font-size:15.5px;font-weight:700;color:#f1f5f9;line-height:1.4;margin-bottom:3px;}',
      '.nv-card-sub{font-size:12.5px;color:#94a3b8;margin-bottom:10px;}',
      '.btn-nv-action-play{display:inline-flex;align-items:center;gap:6px;background:linear-gradient(135deg,#0b84f3,#00f0ff);color:#04101e;font-size:13px;font-weight:700;padding:6px 14px;border-radius:8px;border:none;cursor:pointer;transition:transform .15s;}',
      '.btn-nv-action-play:hover{transform:translateY(-1px);}',
      '#vlxt-mission-banner{bottom:20px !important;right:24px !important;padding:9px 16px !important;height:auto !important;line-height:1.4 !important;}',
    
      '.nv-teacher-card{background:rgba(245,158,11,.08);border:1px solid rgba(245,158,11,.25);',
      'border-radius:12px;padding:clamp(10px,1.6vh,14px) clamp(12px,1.8vw,18px);margin-bottom:clamp(8px,1.4vh,12px);}',
      '.nv-teacher-tag{font-size:11px;color:#f59e0b;font-weight:700;letter-spacing:.05em;margin-bottom:4px;}',
      '.nv-teacher-name{font-size:clamp(15px,1.3vw,17px);font-weight:700;color:#e6edf3;margin-bottom:2px;line-height:1.35;}',
      '.nv-teacher-meta{font-size:clamp(12px,1.05vw,13px);color:#8b949e;margin-bottom:8px;}',
      '.nv-teacher-strategy{font-size:clamp(12.5px,1.1vw,13.5px);color:#e6edf3;line-height:1.45;}',

      '.nv-lesson-card{background:rgba(0,240,255,.06);border:1px solid rgba(0,240,255,.22);',
      'border-radius:12px;padding:clamp(10px,1.6vh,14px) clamp(12px,1.8vw,18px);margin-bottom:clamp(8px,1.4vh,12px);}',
      '.nv-lesson-tag{font-size:11px;color:#22d3ee;font-weight:700;letter-spacing:.05em;margin-bottom:4px;}',
      '.nv-lesson-name{font-size:clamp(15px,1.3vw,17px);font-weight:700;color:#e6edf3;margin-bottom:2px;line-height:1.35;}',
      '.nv-lesson-meta{font-size:clamp(12px,1.05vw,13px);color:#8b949e;}',

      /* Huy hiệu / Chips */
      '.nv-chips{display:flex;gap:6px;flex-wrap:wrap;margin:clamp(6px,1.2vh,10px) 0;}',
      '.nv-chip{padding:clamp(4px,.8vh,6px) clamp(10px,1.4vw,14px);border-radius:20px;',
      'font-size:clamp(12px,1.05vw,13.5px);font-weight:700;background:rgba(0,240,255,.1);',
      'color:#00f0ff;border:1px solid rgba(0,240,255,.2);line-height:1.3;}',
      '.nv-chip.warn{background:rgba(251,191,36,.1);color:#fbbf24;border-color:rgba(251,191,36,.3);}',
      '.nv-chip.ok{background:rgba(52,211,153,.1);color:#34d399;border-color:rgba(52,211,153,.3);}',

      /* Thanh tiến độ */
      '.nv-progress-wrap{margin:clamp(6px,1.2vh,10px) 0;}',
      '.nv-progress-label{font-size:clamp(12px,1.05vw,13.5px);color:#8b949e;margin-bottom:6px;',
      'display:flex;justify-content:space-between;}',
      '.nv-progress-bar{height:8px;background:rgba(255,255,255,.08);border-radius:99px;overflow:hidden;}',
      '.nv-progress-fill{height:100%;background:linear-gradient(90deg,#0072ff,#00f0ff);',
      'border-radius:99px;transition:width .6s ease;}',

      /* Hàng nút bấm */
      '.nv-btn-row{display:flex;gap:10px;margin-top:clamp(10px,2vh,16px);}',
      '.nv-btn{flex:1;padding:clamp(10px,1.6vh,14px) clamp(14px,1.8vw,20px);border:none;border-radius:12px;',
      'font-size:clamp(14px,1.25vw,16px);font-weight:700;cursor:pointer;font-family:inherit;',
      'transition:all .15s;display:inline-flex;align-items:center;justify-content:center;text-align:center;}',
      '.nv-btn-primary{background:linear-gradient(135deg,#0072ff,#00c6ff);color:#fff;}',
      '.nv-btn-primary:hover{opacity:.88;transform:translateY(-1px);}',
      '.nv-btn-primary:disabled{opacity:.5;cursor:not-allowed;transform:none;}',
      '.nv-btn-secondary{background:rgba(255,255,255,.06);color:#8b949e;',
      'border:1px solid rgba(255,255,255,.1);}',
      '.nv-btn-secondary:hover{background:rgba(255,255,255,.1);color:#e6edf3;}',

      /* Lưới chọn nhịp học */
      '.nv-nhip-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:clamp(10px,1.8vh,14px) 0;}',
      '.nv-nhip-btn{padding:clamp(12px,2vh,18px) clamp(8px,1.2vw,12px);border:1.5px solid rgba(0,240,255,.2);',
      'border-radius:12px;background:rgba(0,240,255,.05);color:#e6edf3;',
      'font-size:clamp(13px,1.15vw,14.5px);font-weight:700;cursor:pointer;text-align:center;',
      'font-family:inherit;transition:all .15s;line-height:1.4;}',
      '.nv-nhip-btn:hover,.nv-nhip-btn.sel{border-color:#00f0ff;',
      'background:rgba(0,240,255,.15);color:#00f0ff;}',
      '.nv-nhip-sub{font-size:clamp(11.5px,1vw,13px);font-weight:400;color:#8b949e;display:block;}',

      /* Banner sticky */
      '#vlxt-mission-banner{position:fixed;bottom:20px;right:20px;z-index:99980;',
      'background:linear-gradient(135deg,#0d1b2a,#0d1117);',
      'border:1px solid rgba(0,240,255,.35);border-radius:99px;',
      'padding:0 12px 0 12px;height:38px;display:inline-flex;align-items:center;gap:8px;',
      'box-shadow:0 4px 20px rgba(0,114,255,.35);cursor:pointer;',
      'transition:all .15s ease;font-family:\'Inter\',system-ui,sans-serif;',
      'max-width:260px;box-sizing:border-box;animation:nvBanIn .3s ease-out;}',
      '@keyframes nvBanIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}',
      '#vlxt-mission-banner:hover{border-color:#00f0ff;transform:translateY(-2px);box-shadow:0 6px 24px rgba(0,240,255,.4);}',
      '.nvb-icon{font-size:15px;line-height:1;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;transform:translateY(-1px);}',
      '.nvb-text{flex:1;min-width:0;display:inline-flex;align-items:center;transform:translateY(-1px);}',
      '.nvb-title{font-size:13px;font-weight:700;color:#e6edf3;line-height:1;white-space:nowrap;',
      'overflow:hidden;text-overflow:ellipsis;letter-spacing:.01em;}',
      '.nvb-close{width:18px;height:18px;border-radius:50%;background:rgba(255,255,255,.1);',
      'color:#8b949e;border:none;cursor:pointer;font-size:11px;line-height:1;',
      'flex-shrink:0;font-family:inherit;padding:0;display:inline-flex;',
      'align-items:center;justify-content:center;transition:all .15s ease;margin-left:2px;}',
      '.nvb-close:hover{background:rgba(255,255,255,.2);color:#fff;}',

      /* Responsive Media Queries */
      '@media(max-width:480px){',
      '#vlxt-nv-overlay{padding:12px 10px;}',
      '#vlxt-nv-card{padding:20px 16px;}',
      '.nv-title{font-size:19px;}',
      '.nv-btn-row{flex-direction:column;}',
      '.nv-btn{width:100%;}',
      '#vlxt-mission-banner{bottom:12px;right:12px;left:12px;max-width:none;justify-content:space-between;}}',
      '@media(max-height:600px){',
      '#vlxt-nv-overlay{padding:8px;}',
      '#vlxt-nv-card{padding:16px 20px;}',
      '.nv-title{font-size:18px;margin-bottom:2px;}',
      '.nv-sub{font-size:12px;margin-bottom:8px;}}'
    ].join('');
    document.head.appendChild(s);
  }

  // ─── Chỉ tự bật popup lớn ở trang chủ; các trang khác chỉ hiện banner góc phải ──
  function isTrangChu() {
    var p = (location.pathname || '').replace(/\/+$/, '');
    var file = p.substring(p.lastIndexOf('/') + 1);
    return file === '' || file.toLowerCase() === 'index.html';
  }

  // ─── Overlay helpers ──────────────────────────────────────
  function getOrCreateOverlay() {
    var o = document.getElementById('vlxt-nv-overlay');
    if (!o) {
      o = document.createElement('div');
      o.id = 'vlxt-nv-overlay';
      o.setAttribute('role', 'dialog');
      o.setAttribute('aria-modal', 'true');
      o.addEventListener('click', function (e) {
        if (e.target === o) window.vlxtCloseNhiemVu();
      });
      document.body.appendChild(o);
    }
    return o;
  }

  function openOverlay(html) {
    var o = getOrCreateOverlay();
    o.innerHTML =
      '<div id="vlxt-nv-card">' +
        '<button class="nv-close-btn" onclick="vlxtCloseNhiemVu()" aria-label="Đóng popup">✕</button>' +
        html +
      '</div>';
    o.classList.add('open');
    document.body.classList.add('vlxt-nv-open');
  }

  function closeOverlay() {
    var o = document.getElementById('vlxt-nv-overlay');
    if (o) o.classList.remove('open');
    document.body.classList.remove('vlxt-nv-open');
  }

  // Lắng nghe phím Escape để đóng popup tiện lợi
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      var o = document.getElementById('vlxt-nv-overlay');
      if (o && o.classList.contains('open')) {
        window.vlxtCloseNhiemVu();
      }
    }
  });

  // ─── 1. Chọn nhịp học (lần đầu) ─────────────────────────
  function showNhipHocSelector(user) {
    injectCSS();
    openOverlay(
      '<div class="nv-title">📚 Thiết lập lộ trình</div>' +
      '<div class="nv-sub">Chào ' + (user.hoten || '').split(' ').pop() + '!<br>' +
      'Bạn muốn học mấy ngày mỗi tuần để kịp thi THPT 2027?</div>' +
      '<div class="nv-nhip-grid">' +
        '<button class="nv-nhip-btn" onclick="vlxtSelectNhip(this,3)">3 ngày<span class="nv-nhip-sub">Thứ 2·4·6</span></button>' +
        '<button class="nv-nhip-btn" onclick="vlxtSelectNhip(this,5)">5 ngày<span class="nv-nhip-sub">Thứ 2–6</span></button>' +
        '<button class="nv-nhip-btn" onclick="vlxtSelectNhip(this,7)">7 ngày<span class="nv-nhip-sub">Mỗi ngày</span></button>' +
      '</div>' +
      '<div id="nv-nhip-hint" style="font-size:12px;color:#8b949e;text-align:center;min-height:16px;margin-bottom:12px"></div>' +
      '<div class="nv-btn-row">' +
        '<button class="nv-btn nv-btn-secondary" onclick="vlxtCloseNhiemVu()">Để sau</button>' +
        '<button class="nv-btn nv-btn-primary" id="nv-btn-confirm" disabled onclick="vlxtConfirmNhip()">Bắt đầu →</button>' +
      '</div>'
    );
  }

  // ─── 2. Popup nhiệm vụ hằng ngày ────────────────────────
  // teachingKey = "KhoaHoc|||Chuong|||TenBai" từ setting của thầy
  function showMissionPopup(nv, xps, user, teachingKey, streakToday) {
    injectCSS();
    var conTro  = Number(nv.conTro) || 0;
    var total   = xps.length;
    var pct     = total > 0 ? Math.round(conTro / total * 100) : 0;
    var lesson  = xps[conTro] || null;
    var dlDays  = daysLeft();

    var teacherIdx = -1;
    if (teachingKey) {
      for (var ti = 0; ti < xps.length; ti++) {
        var tKey = (xps[ti].KhoaHoc || '') + '|||' + (xps[ti].Chuong || '') + '|||' + (xps[ti].TenBai || '');
        if (tKey === teachingKey) { teacherIdx = ti; break; }
      }
    }

    var nhip      = Number(nv.nhipHoc) || 5;
    var startD    = nv.startDate || today();
    var daysPast  = Math.max(0, Math.floor((new Date() - new Date(startD)) / 86400000));
    var paceCap   = teacherIdx >= 0 ? teacherIdx : total;
    var expected  = Math.min(Math.floor(daysPast / 7 * nhip), total, paceCap);
    var cham      = Math.max(0, expected - conTro);

    // Badge duy nhất trên header
    var headerBadge = '';
    if (teacherIdx >= 0) {
      var diff = conTro - teacherIdx;
      if (diff < 0) {
        headerBadge = '<span class="nv-badge-header warn">⏰ Chậm ' + (-diff) + ' buổi</span>';
      } else if (diff === 0) {
        headerBadge = '<span class="nv-badge-header ok">✅ Đúng tiến độ</span>';
      } else {
        headerBadge = '<span class="nv-badge-header ok">🚀 Nhanh hơn ' + diff + ' buổi</span>';
      }
    } else if (cham > 0) {
      headerBadge = '<span class="nv-badge-header warn">⏰ Chậm ' + cham + ' buổi</span>';
    } else {
      headerBadge = '<span class="nv-badge-header ok">✅ Đúng tiến độ</span>';
    }

    // THẺ 1: BÀI HỌC TIẾP THEO CỦA EM
    var lessonCardHtml = '';
    if (lesson) {
      var chapClean = formatChapterClean(lesson.Chuong);
      var nameClean = toCleanSentenceCase(lesson.TenBai);
      lessonCardHtml = 
        '<div class="nv-clean-card my-lesson">' +
          '<div class="nv-card-head">' +
            '<span class="nv-card-tag cyan">📌 BÀI HỌC TIẾP THEO CỦA EM</span>' +
            '<span class="nv-lesson-meta-tag">Buổi ' + (conTro + 1) + '/' + total + '</span>' +
          '</div>' +
          '<div class="nv-card-name">' + nameClean + '</div>' +
          '<div class="nv-card-sub">' + chapClean + '</div>' +
          '<div class="nv-card-action">' +
            '<button type="button" class="btn-nv-action-play" onclick="vlxtGoStudy()"><i class="fa-solid fa-play"></i> Học ngay bài này</button>' +
          '</div>' +
        '</div>';
    } else {
      lessonCardHtml = 
        '<div class="nv-clean-card my-lesson">' +
          '<div class="nv-card-name" style="color:#34d399">🎉 Chúc mừng em đã hoàn thành toàn bộ lộ trình!</div>' +
        '</div>';
    }

    // THẺ 2: TIẾN ĐỘ LỚP CỦA THẦY
    var teacherCardHtml = '';
    if (teacherIdx >= 0) {
      var tLesson = xps[teacherIdx];
      var tChapClean = formatChapterClean(tLesson.Chuong);
      var tNameClean = toCleanSentenceCase(tLesson.TenBai);
      teacherCardHtml = 
        '<div class="nv-clean-card teacher-lesson">' +
          '<div class="nv-card-head">' +
            '<span class="nv-card-tag amber">📍 TIẾN ĐỘ LỚP CỦA THẦY</span>' +
            '<span class="nv-lesson-meta-tag">Buổi ' + (teacherIdx + 1) + '/' + total + '</span>' +
          '</div>' +
          '<div class="nv-card-name">' + tNameClean + '</div>' +
          '<div class="nv-card-sub">' + tChapClean + '</div>' +
        '</div>';
    }

    openOverlay(
      '<div class="nv-head-row">' +
        '<div class="nv-title">Nhiệm Vụ Hôm Nay</div>' +
        headerBadge +
      '</div>' +
      '<div class="nv-sub">Lộ trình XPS 2k9 · Còn ' + dlDays + ' ngày nữa đến kỳ thi tốt nghiệp</div>' +
      lessonCardHtml +
      teacherCardHtml +
      '<div class="nv-progress-wrap">' +
        '<div class="nv-progress-label"><span>Tiến độ hoàn thành của em</span><span style="color:#00f0ff;font-weight:700">' + pct + '%</span></div>' +
        '<div class="nv-progress-bar"><div class="nv-progress-fill" style="width:' + pct + '%"></div></div>' +
      '</div>' +
      '<div class="nv-btn-row">' +
        '<button class="nv-btn nv-btn-secondary" onclick="vlxtCloseNhiemVu()">Đóng</button>' +
        '<button class="nv-btn nv-btn-primary" onclick="vlxtGoStudy()"><i class="fa-solid fa-play"></i> Bắt đầu học ngay</button>' +
      '</div>'
    );
  }

  // ─── 3. Đấu Hạng đã mở khoá ───────────────────────────────
  function showDuaTopUnlocked(nv, user) {
    injectCSS();
    openOverlay(
      '<div style="text-align:center">' +
        '<div style="font-size:clamp(36px,5vh,48px);margin-bottom:8px">🏆</div>' +
        '<div class="nv-title" style="justify-content:center;padding-right:0">Đấu Hạng đã mở khoá!</div>' +
        '<div class="nv-sub" style="text-align:center">Em đã hoàn thành tốt nhiệm vụ hôm nay,<br>giờ là lúc leo Bảng Vàng!</div>' +
        '<div class="nv-chips" style="justify-content:center">' +
          '<span class="nv-chip ok">Tổng điểm Đấu Hạng: ' + (nv.tongDiemDuaTop || 0) + ' LP</span>' +
          (nv.chuoiDung ? '<span class="nv-chip">' + (typeof vlxtStreakFireHTML === 'function' ? vlxtStreakFireHTML(Number(nv.chuoiDung)) : ('🔥 Chuỗi ' + Number(nv.chuoiDung) + ' ngày')) + '</span>' : '') +
        '</div>' +
        '<div class="nv-btn-row" style="margin-top:16px">' +
          '<button class="nv-btn nv-btn-secondary" onclick="vlxtCloseNhiemVu()">Để sau</button>' +
          '<button class="nv-btn nv-btn-primary" onclick="window.location.href=\'dua-top.html\'">Vào Đấu Hạng 🚀</button>' +
        '</div>' +
      '</div>'
    );
  }

  // ─── Banner sticky (sau khi tắt popup) ──────────────────
  function showMissionBanner(nv, xps) {
    // FIX 14/8: trước đây chỉ "nếu đã có thì bỏ qua" — có tình huống hiếm bị tạo trùng
    // (2 banner giống hệt nhau chồng lên nhau ở góc phải). Giờ luôn dọn sạch banner cũ
    // trước khi tạo mới (idempotent) để đảm bảo tối đa 1 banner tồn tại trên trang.
    document.querySelectorAll('#vlxt-mission-banner').forEach(function (el) { el.remove(); });
    injectCSS();
    var conTro  = Number(nv.conTro) || 0;
    var total   = xps ? xps.length : 0;
    var isDone  = total > 0 && conTro >= total;
    var lesson  = (xps && !isDone) ? xps[conTro] : null;
    var title   = isDone ? 'Chế độ Đấu Hạng' : 'Nhiệm vụ hôm nay';
    var sub     = isDone ? 'Leo Bảng Vàng ngay!' : (lesson ? lesson.TenBai : 'Buổi ' + (conTro + 1) + '/' + total);

    var ban = document.createElement('div');
    ban.id  = 'vlxt-mission-banner';
    // Bỏ dòng phụ đề (tên bài học) — chữ quá bé, hay tràn lem ra ngoài khung, nhìn rối mắt.
    ban.innerHTML =
      '<span class="nvb-icon">' + (isDone ? '🏆' : '📋') + '</span>' +
      '<span class="nvb-text">' +
        '<span class="nvb-title">' + title + '</span>' +
      '</span>' +
      '<button class="nvb-close" title="Ẩn" onclick="event.stopPropagation();this.closest(\'#vlxt-mission-banner\').remove()">×</button>';
    ban.addEventListener('click', function () {
      // Overlay có thể chưa từng được tạo (trường hợp popup không hiện lại trong
      // ngày, chỉ có banner) → build lại popup đầy đủ từ _state thay vì chỉ toggle
      // class của 1 overlay có thể không tồn tại.
      if (_state) {
        var _realConTro = Number(_state.nv.conTro) || 0;
        var _total = _state.xps ? _state.xps.length : 0;
        if (_total > 0 && _realConTro >= _total) {
          showDuaTopUnlocked(_state.nv, _state.user);
        } else {
          showMissionPopup(_state.nv, _state.xps, _state.user, _state.teachingKey);
        }
      } else {
        var o = document.getElementById('vlxt-nv-overlay');
        if (o) {
          o.classList.add('open');
          document.body.classList.add('vlxt-nv-open');
        }
      }
    });
    document.body.appendChild(ban);
  }

  // ─── Tải lại dữ liệu tiến độ + lộ trình (dùng chung cho init() và tự kiểm tra định kỳ) ──
  async function loadProgressData(user) {
    var fetches = await Promise.all([
      cachedFetch(GAS + '?type=baihoc').then(function (r) { return r.json(); }).catch(function () { return []; }),
      cachedFetch(GAS + '?type=settings').then(function (r) { return r.json(); }).catch(function () { return {}; }),
      cachedFetch(GAS + '?type=khoaconfig').then(function (r) { return r.json(); }).catch(function () { return []; }),
      fetchWatchedSet(user.sdt)
    ]);
    var allL        = Array.isArray(fetches[0]) ? fetches[0] : [];
    var settings    = (fetches[1] && fetches[1].ok) ? (fetches[1].data || {}) : {};
    var khoaRaw     = Array.isArray(fetches[2]) ? fetches[2] : (fetches[2].data || []);
    var watchedSet  = fetches[3];
    var teachingKey = settings.currentTeachingLesson || '';

    // Tạo map khoaHoc → config (thuTu, daKhaiGiang)
    var khoaMap = {};
    khoaRaw.forEach(function (k) { khoaMap[k.khoaHoc] = k; });

    // Hạng tài khoản của học sinh — dùng để lọc các khoá giới hạn đối tượng
    // (loaiTK) y hệt cách baihoc.html quyết định canAccess(), để 1 khoá chỉ
    // dành cho Premium thì cũng chỉ được thêm vào lộ trình Nhiệm vụ của các
    // tài khoản Premium, KHÔNG tính vào nhiệm vụ của tài khoản free/vip.
    var goiHoc = String((user && (user.goiHoc || user.planCode)) || '').trim().toUpperCase();
    var rawLoai = String((user && user.loaiTK) || 'free').trim().toLowerCase();
    var isMeet475 = Boolean(user && user.sdt && user.sdt !== 'FREE' && (goiHoc === 'MEET475K' || goiHoc.indexOf('MEET') >= 0 || rawLoai === 'meet475k' || rawLoai === 'meet'));
    var myTier = isMeet475 ? 'meet475k' : 'free';
    function courseAllowsTier(khoaHoc) {
      if (isMeet475) return true;
      var cfg = khoaMap[khoaHoc || ''];
      var allowed = ((cfg && cfg.loaiTK) || 'free,vip,premium').split(',').map(function (s) { return s.trim().toLowerCase(); });
      return allowed.indexOf('free') !== -1;
    }

    // XPS = bài từ TẤT CẢ khoá đã khai giảng (daKhaiGiang=true) MÀ học sinh
    // có quyền học (đúng hạng tài khoản), xếp theo thuTu → chương → thứ tự sheet
    var xps = allL
      .filter(function (l) {
        var cfg = khoaMap[l.KhoaHoc || ''];
        if (!cfg || !(cfg.daKhaiGiang === true || String(cfg.daKhaiGiang) === 'true')) return false;
        return courseAllowsTier(l.KhoaHoc);
      })
      .sort(function (a, b) {
        var cfgA = khoaMap[a.KhoaHoc] || {}, cfgB = khoaMap[b.KhoaHoc] || {};
        var ta = parseInt(cfgA.thuTu) || 999, tb = parseInt(cfgB.thuTu) || 999;
        if (ta !== tb) return ta - tb;                          // Khoá khác nhau → theo thuTu
        var ma = (a.Chuong || '').match(/\d+/), mb = (b.Chuong || '').match(/\d+/);
        var ca = ma ? parseInt(ma[0]) : 0, cb = mb ? parseInt(mb[0]) : 0;
        if (ca !== cb) return ca - cb;                                         // Cùng khoá -> theo chương (TUẦN N)
        // Cùng chương -> theo ThuTuBai
        var tba = parseInt(a.ThuTuBai); if (isNaN(tba)) tba = 999999;
        var tbb = parseInt(b.ThuTuBai); if (isNaN(tbb)) tbb = 999999;
        if (tba !== tbb) return tba - tbb;
        // Giữ nguyên thứ tự sheet nếu cùng ThuTuBai
        var idxA = parseInt(a._rowIndex) || 0;
        var idxB = parseInt(b._rowIndex) || 0;
        return idxA - idxB;
      });

    return { xps: xps, watchedSet: watchedSet, teachingKey: teachingKey };
  }

  // ─── Tự kiểm tra lại định kỳ (MISSION_RECHECK_MS) trong lúc trang vẫn mở ────
  // Mục đích: nếu thầy vừa dạy/cập nhật bài mới, hoặc học sinh vẫn chưa xong
  // nhiệm vụ, học sinh sẽ được nhắc lại SỚM (vài phút) thay vì phải đợi qua
  // ngày hôm sau hoặc tải lại trang mới thấy đúng trạng thái.
  function startPolling() {
    if (_pollStarted) return;
    _pollStarted = true;
    setInterval(refreshMissionState, MISSION_RECHECK_MS);
  }

  async function refreshMissionState() {
    if (!_state || !_state.user) return;
    try {
      var pd = await loadProgressData(_state.user);
      var teacherIdxR = findTeacherIdx(pd.xps, pd.teachingKey);
      var newConTro = computeRealConTro(pd.xps, pd.watchedSet, teacherIdxR);
      var oldConTro = Number(_state.nv.conTro) || 0;

      _state.xps = pd.xps;
      _state.teachingKey = pd.teachingKey;
      if (newConTro !== oldConTro) {
        gasPost({ action: 'savenhiemvu', sdt: _state.user.sdt, conTro: newConTro });
      }
      _state.nv.conTro = newConTro;

      var overlayEl = document.getElementById('vlxt-nv-overlay');
      if (overlayEl && overlayEl.classList.contains('open')) return; // đang xem popup — không chen ngang

      var caughtUp  = newConTro >= pd.xps.length;
      var oldBanner = document.getElementById('vlxt-mission-banner');

      if (!caughtUp) {
        // Vẫn CHƯA xong nhiệm vụ → đẩy lại nhắc nhở (popup đầy đủ CHỈ ở trang chủ,
        // trang khác chỉ banner góc phải theo yêu cầu của thầy)
        if (oldBanner) oldBanner.remove();
        if (isTrangChu()) showMissionPopup(_state.nv, _state.xps, _state.user, _state.teachingKey, false);
        else showMissionBanner(_state.nv, _state.xps);
      } else if (oldBanner) {
        // Vừa bắt kịp tiến độ → cập nhật lại banner (vd chuyển sang "Chế độ Đấu Hạng")
        oldBanner.remove();
        showMissionBanner(_state.nv, _state.xps);
      }
    } catch (e) {
      console.warn('[NhiemVu] refresh lỗi', e);
    }
  }

  // ─── Main init ────────────────────────────────────────────
  async function init() {
    var user = (typeof vlxtGetUser === 'function') ? vlxtGetUser() : null;
    if (!user || !user.sdt) return;

    try {
      var resp = await cachedFetch(GAS + '?type=nhiemvu&hs=' + encodeURIComponent(user.sdt));
      var data = await resp.json();
      var nv   = (data && data.ok) ? data.data : null;

      // Chưa setup — hỏi nhịp học (chỉ hỏi ở trang chủ, trang khác im lặng bỏ qua)
      if (!nv || !nv.nhipHoc) {
        if (isTrangChu()) showNhipHocSelector(user);
        return;
      }

      // Tải danh sách bài học + settings + tiến độ THẬT song song (dùng chung với refreshMissionState)
      var pd0         = await loadProgressData(user);
      var xps         = pd0.xps;
      var watchedSet  = pd0.watchedSet;
      var teachingKey = pd0.teachingKey;

      // conTro = vị trí bài chưa hoàn thành đầu tiên, tính từ tiến độ THẬT
      // (không dùng số tự bấm nữa) → luôn khớp với % trên thẻ khoá học.
      var teacherIdx0 = findTeacherIdx(xps, teachingKey);
      var realConTro  = computeRealConTro(xps, watchedSet, teacherIdx0);
      var todayS     = today();
      var prevConTro = Number(nv.conTro) || 0; // tiến độ đã lưu TRƯỚC khi ghi đè — dùng để tính chuỗi ngày

      // Đồng bộ lại sheet nếu số đã lưu bị lệch so với tiến độ thật (không chặn UI)
      if (realConTro !== prevConTro) {
        gasPost({ action: 'savenhiemvu', sdt: user.sdt, conTro: realConTro });
      }
      nv.conTro = realConTro;

      // Lưu state để các callback dùng (kèm teachingKey để banner có thể mở lại popup đầy đủ)
      _state = { nv: nv, xps: xps, user: user, teachingKey: teachingKey };
      startPolling(); // bắt đầu tự kiểm tra lại mỗi MISSION_RECHECK_MS trong lúc trang còn mở

      // Đã hiện popup hôm nay rồi (tính streak) — nhưng nếu học sinh VẪN CHƯA xong
      // nhiệm vụ thì tiếp tục đẩy lại popup đầy đủ mỗi lần vào trang (không chỉ
      // banner nhỏ nữa), để nhắc học ngay; chỉ khi đã bắt kịp mới dùng banner nhẹ.
      // (kiểm tra cả localStorage vì gasPost là fire-and-forget: nếu học sinh
      //  chuyển trang ngay sau khi tắt popup, request lưu lastMissionDate lên
      //  Sheet có thể bị huỷ giữa chừng → cờ localStorage đảm bảo không tính
      //  lại streak trong cùng ngày dù server chưa kịp lưu.)
      var localShownKey = 'vlxt_missionShown_' + user.sdt + '_' + todayS;
      var localShown = false;
      try { localShown = localStorage.getItem(localShownKey) === '1'; } catch (e) {}

      if (nv.lastMissionDate === todayS || localShown) {
        if (realConTro < xps.length) {
          if (isTrangChu()) {
            if (window.vlxtWaitGravityPopup) {
              window._pendingMissionCall = function() { showMissionPopup(nv, xps, user, teachingKey, false); };
            } else {
              showMissionPopup(nv, xps, user, teachingKey, false);
            }
          }
          else showMissionBanner(nv, xps);
        } else {
          showMissionBanner(nv, xps);
        }
        return;
      }

      // ─── Chuỗi ngày liên tục (chuoiDung) ─────────────────────
      // Đấu Hạng là ĐỀ XUẤT THEO NGÀY, không phải mở khoá vĩnh viễn:
      // mỗi ngày quay lại, nếu học sinh đã tiến bộ (xem xong bài được giao)
      // kể từ lần ghé thăm gần nhất → tăng chuỗi +1 và hiện đề xuất Đấu Hạng
      // hôm đó. Bỏ lỡ (không tiến bộ trong ngày liền trước, hoặc bỏ cách
      // ≥1 ngày không vào) → reset chuỗi về 0.
      var prevDateStr = nv.lastMissionDate || '';
      var daysSince = prevDateStr ? Math.round((new Date(todayS) - new Date(prevDateStr)) / 86400000) : null;
      var advanced  = realConTro > prevConTro;
      var newStreak;
      if (daysSince === null)      newStreak = Number(nv.chuoiDung) || 0; // lần đầu — chưa đủ dữ liệu để tính chuỗi
      else if (daysSince === 1 && advanced) newStreak = (Number(nv.chuoiDung) || 0) + 1;
      else                          newStreak = 0; // bỏ lỡ hôm qua, hoặc cách ≥1 ngày không vào
      var streakToday = advanced && (daysSince === 1 || daysSince === null);

      // Đánh dấu đã hiện nhiệm vụ hôm nay — lưu local NGAY LẬP TỨC (đồng bộ)
      // rồi mới gửi lên server (không chặn UI).
      try { localStorage.setItem(localShownKey, '1'); } catch (e) {}
      gasPost({ action: 'savenhiemvu', sdt: user.sdt, lastMissionDate: todayS, chuoiDung: newStreak });
      nv.lastMissionDate = todayS;
      nv.chuoiDung = newStreak;

      // Hiện popup — Đấu Hạng chỉ bật màn hình chúc mừng vào đúng ngày vừa
      // hoàn thành nhiệm vụ VÀ đã xem hết mọi bài hiện có; nếu đã ở trạng
      // thái "hết bài" từ trước (không có gì mới hôm nay) thì chỉ hiện banner
      // nhắc nhẹ, tránh lặp lại popup ăn mừng mỗi ngày.
      if (realConTro >= xps.length && streakToday) {
        if (isTrangChu()) showDuaTopUnlocked(nv, user);
        else showMissionBanner(nv, xps);
      } else if (realConTro >= xps.length) {
        showMissionBanner(nv, xps);
      } else {
        if (isTrangChu()) {
            if (window.vlxtWaitGravityPopup) {
              window._pendingMissionCall = function() { showMissionPopup(nv, xps, user, teachingKey, streakToday); };
            } else {
              showMissionPopup(nv, xps, user, teachingKey, streakToday);
            }
          }
        else showMissionBanner(nv, xps);
      }

    } catch (e) {
      console.warn('[NhiemVu]', e);
    }
  }

  // ─── Callbacks (phải là global để onclick="..." hoạt động) ──

  window.vlxtSelectNhip = function (btn, nhip) {
    _selectedNhip = nhip;
    document.querySelectorAll('.nv-nhip-btn').forEach(function (b) { b.classList.remove('sel'); });
    btn.classList.add('sel');
    var hints = { 3: '~2 buổi/ngày học', 5: '1 buổi/ngày học', 7: '1 buổi/ngày mỗi ngày' };
    var el = document.getElementById('nv-nhip-hint');
    if (el) el.textContent = hints[nhip] || '';
    var confirm = document.getElementById('nv-btn-confirm');
    if (confirm) confirm.disabled = false;
  };

  window.vlxtConfirmNhip = function () {
    var user = (typeof vlxtGetUser === 'function') ? vlxtGetUser() : null;
    if (!user || !_selectedNhip) return;
    var btn = document.getElementById('nv-btn-confirm');
    if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu...'; }
    gasPost({ action: 'savenhiemvu', sdt: user.sdt, nhipHoc: _selectedNhip, conTro: 0, startDate: today(), lastMissionDate: '' })
      .then(function () {
        if (typeof window.clearVlxtCache === 'function') window.clearVlxtCache();
        location.reload(); 
      });
  };

  window.vlxtCloseNhiemVu = function () {
    closeOverlay();
    if (_state && !document.getElementById('vlxt-mission-banner')) {
      showMissionBanner(_state.nv, _state.xps);
    }
  };

  window.vlxtOpenNhiemVu = function () {
    if (_state) {
      var _realConTro = Number(_state.nv.conTro) || 0;
      var _total = _state.xps ? _state.xps.length : 0;
      if (!_state.nv.nhipHoc) {
        showNhipHocSelector(_state.user);
      } else if (_total > 0 && _realConTro >= _total) {
        showDuaTopUnlocked(_state.nv, _state.user);
      } else {
        showMissionPopup(_state.nv, _state.xps, _state.user, _state.teachingKey, _state.streakToday);
      }
    } else {
      var o = document.getElementById('vlxt-nv-overlay');
      if (o) {
        o.classList.add('open');
        document.body.classList.add('vlxt-nv-open');
      } else if (typeof init === 'function') {
        init();
      }
    }
  };

  window.vlxtGoStudy = function () {
    if (!_state) return;
    var lesson = _state.xps[Number(_state.nv.conTro) || 0];
    if (!lesson) return;
    closeOverlay();
    // Dùng key ỔN ĐỊNH (ưu tiên MaBai) — khớp đúng với l.key trong baihoc.html, tránh
    // lỗi "Không tìm thấy bài học" khi gửi key ghép chuỗi cũ mà bài đã có MaBai mới.
    var key = encodeURIComponent(stableKeyOf(lesson));
    window.location.href = 'baihoc.html?openLesson=' + key;
  };

  // Auto-init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    setTimeout(init, 500); // đợi auth.js render xong
  }

  window.vlxtNhiemVuInit = init;

})();
