import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadIntoSandbox(filePath, extraGlobals = {}) {
  const storage = new Map();
  const sessStorage = new Map();
  const makeStore = (m) => ({
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k)
  });
  const doc = {
    body: { appendChild: () => {}, classList: { contains: () => false, add: () => {}, remove: () => {} } },
    head: { appendChild: () => {} },
    documentElement: { setAttribute: () => {} },
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => ({ style: {}, classList: { add: () => {}, remove: () => {} }, appendChild: () => {}, setAttribute: () => {}, addEventListener: () => {} }),
    addEventListener: () => {}
  };
  const base = Object.assign({
    location: { pathname: '/baihoc.html', search: '', hash: '', href: 'https://vatlyxuantruong.io.vn/baihoc.html', replace: (u) => { base._redirectedTo = u; } },
    navigator: { userAgent: 'Mozilla/5.0 Chrome/130' },
    innerWidth: 1440,
    innerHeight: 900,
    addEventListener: () => {},
    localStorage: makeStore(storage),
    sessionStorage: makeStore(sessStorage)
  }, {
    document: doc,
    console,
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {},
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve({}) })
  }, extraGlobals);
  if (extraGlobals.document) Object.assign(doc, extraGlobals.document);
  if (extraGlobals.addEventListener) base.addEventListener = extraGlobals.addEventListener;
  base.window = base;
  const ctx = vm.createContext(base);
  const code = fs.readFileSync(filePath, 'utf8');
  vm.runInContext(code, ctx, { filename: filePath });
  return { win: ctx, storage, sessStorage };
}

// ─── Test 1: VLXT_CAMPAIGN & Early Access Windows + Account Tiers ───
{
  const SIM_NOW = Date.parse('2026-11-26T10:00:00+07:00');
  const RealDate = Date;
  class MockDate extends RealDate {
    constructor(...args) { super(...(args.length ? args : [SIM_NOW])); }
    static now() { return SIM_NOW; }
  }
  const { win } = loadIntoSandbox('vlxt-telemetry.js', { Date: MockDate });
  const C = win.VLXT_CAMPAIGN;
  const T = win.VLXT_TELEMETRY;
  assert(C, 'VLXT_CAMPAIGN must be defined');
  assert(T, 'VLXT_TELEMETRY must be defined');

  // Early Access new free student
  const eaFreeUser = { sdt: '0911111111', hoten: 'Nguyen EA Free', loaiTK: 'free', lop: '12' };
  // Early Access student created with GAS 7-day registerUser trial
  const eaGasTrialUser = { sdt: '0922222222', hoten: 'Nguyen EA Trial', loaiTK: 'vip', trialExpiry: SIM_NOW + 7 * 86400000 };
  // Legacy student registered BEFORE 2026-11-24T15:00:00+07:00
  const legacyTrialUser = { sdt: '0933333333', hoten: 'Nguyen Legacy', loaiTK: 'vip', trialExpiry: Date.parse('2026-11-20T10:00:00+07:00') + 7 * 86400000 };
  // Paid Pro/VIP student (>8d or isPaid:true or pro/premium)
  const paidProUser = { sdt: '0944444444', hoten: 'Nguyen Paid', loaiTK: 'pro', isPaid: true, proExpiry: SIM_NOW + 30 * 86400000 };
  const paidVipYear = { sdt: '0955555555', hoten: 'Nguyen Year', loaiTK: 'vip', trialExpiry: SIM_NOW + 365 * 86400000 };

  assert.strictEqual(C.hasFullAccess(eaFreeUser), false, 'EA Free must NOT have full access');
  assert.strictEqual(C.hasFullAccess(eaGasTrialUser), false, 'New GAS 7d user must follow Early Access cap (not full Pro)');
  assert.strictEqual(C.hasFullAccess(legacyTrialUser), true, 'Pre-campaign legacy account MUST keep existing full access');
  assert.strictEqual(C.hasFullAccess(paidProUser), true, 'Paid Pro MUST have full access');
  assert.strictEqual(C.hasFullAccess(paidVipYear), true, 'VIP > 8d MUST have full access');

  // Knowledge Gates for Early Access student
  const gd1Name = 'CHUYÊN ĐỀ LÝ THUYẾT GĐ1 - Vật Lý 12';
  const gd2Name = 'GIAI ĐOẠN 2 - TỔNG ÔN CHUYÊN SÂU';
  const layGocName = '5 NGÀY LẤY GỐC VẬT LÍ ( NÊN HỌC ⭐) - Vật Lý 12';

  assert.strictEqual(C.canAccessCourseChapter(gd1Name, 'Chương 1: Vật lý nhiệt', eaFreeUser), true, 'GĐ1 Chương 1 unlocked');
  assert.strictEqual(C.canAccessCourseChapter(gd1Name, 'Chương 2: Khí lí tưởng', eaFreeUser), true, 'GĐ1 Chương 2 unlocked');
  assert.strictEqual(C.canAccessCourseChapter(gd1Name, 'Chương 3: Từ trường', eaFreeUser), false, 'GĐ1 Chương 3 locked for EA');
  assert.strictEqual(C.canAccessCourseChapter(gd1Name, 'Chương 4: Vật lý hạt nhân', eaFreeUser), false, 'GĐ1 Chương 4 locked for EA');
  assert.strictEqual(C.isAdvancedStageCourseName(gd2Name), true, 'GĐ2 detected as advanced locked stage');
  assert.strictEqual(C.canAccessCourseChapter(gd2Name, 'Chương 1: Dao động', eaFreeUser), false, 'GĐ2 locked for EA');
  assert.strictEqual(C.canAccessCourseChapter(gd2Name, 'Chương 1: Dao động', legacyTrialUser), true, 'GĐ2 unlocked for Legacy user');
  assert.strictEqual(C.canAccessCourseChapter(gd2Name, 'Chương 1: Dao động', paidProUser), true, 'GĐ2 unlocked for Paid Pro user');

  // Lấy Gốc Ngày 1 & Ngày 2 mở miễn phí; Ngày 3-5 khóa mặc định
  assert.strictEqual(C.canAccessLayGocLesson(layGocName, 0, { TenBai: 'Ngày 1: Lý thuyết cơ bản', ThuTuBai: 1 }, eaFreeUser), true, 'Lấy Gốc Bài 1 unlocked');
  assert.strictEqual(C.canAccessLayGocLesson(layGocName, 1, { TenBai: 'Ngày 2: Bài tập vận dụng', ThuTuBai: 2 }, eaFreeUser), true, 'Lấy Gốc Bài 2 unlocked by default');
  assert.strictEqual(C.canAccessLayGocLesson(layGocName, 2, { TenBai: 'Ngày 3: Tổng hợp', ThuTuBai: 3 }, eaFreeUser), false, 'Lấy Gốc Bài 3 locked initially');
  assert.strictEqual(C.canAccessLayGocLesson(layGocName, 4, { TenBai: 'Ngày 5', ThuTuBai: null }, eaFreeUser), false, 'Lấy Gốc Bài 5 locked');
  assert.strictEqual(C.canAccessLayGocLesson(layGocName, 2, { TenBai: 'Ngày 3', ThuTuBai: 3 }, paidProUser), true, 'Paid Pro unlocks Bài 3 Lấy Gốc');

  // DGNL 5/50
  assert.strictEqual(C.canAccessDgnlExam(1, eaFreeUser), true, 'ĐGNL Đề 1 unlocked');
  assert.strictEqual(C.canAccessDgnlExam(5, eaFreeUser), true, 'ĐGNL Đề 5 unlocked');
  assert.strictEqual(C.canAccessDgnlExam(6, eaFreeUser), false, 'ĐGNL Đề 6 locked for EA');
  assert.strictEqual(C.canAccessDgnlExam(50, eaFreeUser), false, 'ĐGNL Đề 50 locked for EA');
  assert.strictEqual(C.canAccessDgnlExam(6, legacyTrialUser), true, 'Legacy user keeps full ĐGNL');
  assert.strictEqual(C.canAccessDgnlExam(6, paidProUser), true, 'Paid Pro keeps full ĐGNL');

  // Phong thi thu
  assert.strictEqual(C.canAccessPhongThiThu(null), false, 'Guest blocked from Phong Thi Thu');
  assert.strictEqual(C.canAccessPhongThiThu({ sdt: 'FREE' }), false, 'Dummy FREE blocked from Phong Thi Thu');
  assert.strictEqual(C.canAccessPhongThiThu(eaFreeUser), true, 'Logged-in EA user allowed in Phong Thi Thu');

  // Auth redirect enforcement (returns user if logged in, null & redirects if guest)
  assert.strictEqual(C.requireAuthOrRedirect('test_trigger'), null, 'Guest triggers requireAuthOrRedirect and returns null');
  assert(win._redirectedTo && win._redirectedTo.includes('login.html?from='), 'Redirects guest to login.html');

  // Telemetry config constants
  assert.strictEqual(C.DEFAULT_CONFIG.durationDays, 3);
  assert.strictEqual(C.DEFAULT_CONFIG.zaloGroupUrl, 'https://zalo.me/g/str1pllhp4uxa3rtvnou');
  assert.strictEqual(C.DEFAULT_CONFIG.zaloTeacherPhone, '0964.885.920');

  console.log('✓ Test 1: Early Access access matrix, legacy account preservation, & auth redirect passed.');
}

// ─── Test 2: FreemiumFlow isPaidUser & Zalo Phone Sync ───
{
  const { win } = loadIntoSandbox('freemium-flow.js');
  const F = win.FreemiumFlow;
  assert(F, 'FreemiumFlow loaded');
  win.localStorage.setItem('vlxt_user_v2', JSON.stringify({ sdt: '0911222333', loaiTK: 'vip', trialExpiry: Date.now() + 7 * 86400000 }));
  assert.strictEqual(F.isPaidUser(), false, '7-day GAS trial is not full Paid Pro');
  win.localStorage.setItem('vlxt_user_v2', JSON.stringify({ sdt: '0911222333', loaiTK: 'pro', isPaid: true, proExpiry: Date.now() + 30 * 86400000 }));
  assert.strictEqual(F.isPaidUser(), true, 'Paid Pro user passes isPaidUser');
  assert.strictEqual(fs.readFileSync('freemium-flow.js', 'utf8').includes('0987.654.321'), false, 'No stale phone in freemium-flow.js');
  assert(fs.readFileSync('freemium-flow.js', 'utf8').includes('0964.885.920'), 'Thầy Zalo 0964.885.920 present');
  console.log('✓ Test 2: FreemiumFlow tier & Zalo 0964.885.920 check passed.');
}

// ─── Test 3: Student HTML Integration Contracts ───
{
  const baihoc = fs.readFileSync('baihoc.html', 'utf8');
  assert(!baihoc.includes("sdt: 'FREE'"), 'baihoc.html must NOT auto-create dummy FREE user');
  assert(baihoc.includes('lay_goc_locked'), 'baihoc.html handles Lấy Gốc Bài 2-5 lock');
  assert(baihoc.includes('vlxt-feedback-hub.js'), 'baihoc.html loads global feedback hub');

  const dgnl = fs.readFileSync('danh-gia-nang-luc.html', 'utf8');
  assert(dgnl.includes('isExamUnlockedForUser'), 'danh-gia-nang-luc.html gates exams via helper');
  assert(dgnl.includes('dgnl-boot-grace'), 'danh-gia-nang-luc.html preserves 10s boot grace');
  assert(dgnl.includes('exam_question_view'), 'danh-gia-nang-luc.html tracks per-question telemetry');

  const ptt = fs.readFileSync('phong-thi-thu.html', 'utf8');
  assert(ptt.includes('data-theme="light"'), 'phong-thi-thu.html preserves Light CBT UI');
  assert(!ptt.includes("sdt: 'HS-THITHU2026'"), 'phong-thi-thu.html no longer auto-logs in fake candidate');

  const goihoc = fs.readFileSync('goi-hoc.html', 'utf8');
  assert(goihoc.includes('openReserveVipModal'), 'goi-hoc.html includes Reserve VIP slot modal');
  assert(goihoc.includes('https://zalo.me/g/gvouiqoazlguvnvyoo22'), 'goi-hoc.html includes Zalo group link');
  assert(goihoc.includes('0964.885.920'), 'goi-hoc.html includes Zalo 0964.885.920');

  const liveRec = fs.readFileSync('live-record.html', 'utf8');
  assert(!liveRec.includes('vlxtRequireAuth'), 'live-record.html preserves 100% Guest Access');

  console.log('✓ Test 3: Student HTML integration & preservation contracts passed.');
}

// ─── Test 4: Google OAuth Client ID Integrity & Gmail Account Telemetry ───
{
  const loginHtml = fs.readFileSync('login.html', 'utf8');
  const dgnlHtml = fs.readFileSync('danh-gia-nang-luc.html', 'utf8');
  const validClientId = '1022891995284-miquu1f7rlpie7ug9884sgagf21nputc.apps.googleusercontent.com';

  assert(!loginHtml.includes('912620759392'), 'login.html must never contain broken placeholder client ID');
  assert(!dgnlHtml.includes('912620759392'), 'danh-gia-nang-luc.html must never contain broken 401 invalid_client ID');
  assert(loginHtml.includes(validClientId), 'login.html must use real Google Client ID');
  assert(dgnlHtml.includes(validClientId), 'danh-gia-nang-luc.html must sync real Google Client ID');
  assert(dgnlHtml.includes("action: 'logingoogle'"), 'danh-gia-nang-luc.html must verify Google token with GAS');
  assert(loginHtml.includes('onGoogleLibraryLoad') && loginHtml.includes('login-inapp-google-note'), 'login.html handles slow GSI load & In-App WebViews');

  const gmailUser = {
    sdt: 'minhvu20999@gmail.com',
    hoten: 'Minh Vu',
    lop: '12',
    loaiTK: 'vip',
    trialExpiry: Date.now() + 7 * 86400000
  };
  const { win, storage } = loadIntoSandbox('vlxt-telemetry.js');
  win.localStorage.setItem('vlxt_user_v2', JSON.stringify(gmailUser));
  const C = win.VLXT_CAMPAIGN;
  const T = win.VLXT_TELEMETRY;
  const authed = C.requireAuthOrRedirect('gmail_test');
  assert(authed && authed.sdt === 'minhvu20999@gmail.com', 'Gmail user must pass auth guard without redirect');
  assert.strictEqual(T.getActorInfo().sdt, 'minhvu20999@gmail.com', 'Telemetry normSdt must preserve full email (not strip to digits)');
  assert.strictEqual(C.canAccessCourseChapter('CHUYÊN ĐỀ LÝ THUYẾT GĐ1 - Vật Lý 12', 'Chương 1: Vật lý nhiệt', gmailUser), true);
  assert.strictEqual(C.canAccessLayGocLesson('5 NGÀY LẤY GỐC VẬT LÍ', 0, {}, gmailUser), true);
  assert.strictEqual(C.canAccessDgnlExam(5, gmailUser), true);
  assert.strictEqual(C.canAccessDgnlExam(6, gmailUser), false);
  assert.strictEqual(C.canAccessPhongThiThu(gmailUser), true);
  assert(storage.size >= 0);

  console.log('✓ Test 4: Google OAuth 401 invalid_client fix & Gmail Early Access flow passed.');
}

// ─── Test 5: Legacy GAS loghoatdong, 9-digit phone zero-pad, & page_leave dedup ───
{
  const fetchCalls = [];
  const docListeners = {};
  const winListeners = {};
  const mockDoc = {
    visibilityState: 'hidden',
    readyState: 'complete',
    title: 'Test Page',
    addEventListener: (ev, fn) => { (docListeners[ev] = docListeners[ev] || []).push(fn); }
  };
  const { win } = loadIntoSandbox('vlxt-telemetry.js', {
    document: mockDoc,
    addEventListener: (ev, fn) => { (winListeners[ev] = winListeners[ev] || []).push(fn); },
    fetch: (url, opts) => {
      fetchCalls.push({ url, opts: opts || {} });
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }) });
    }
  });

  // 9-digit phone stripped by Google Sheets must normalize to 10 digits with leading 0
  win.localStorage.setItem('vlxt_user_v2', JSON.stringify({ sdt: '378973700', hoten: 'Nhân deptrai', lop: '12/1' }));
  assert.strictEqual(win.VLXT_TELEMETRY.getActorInfo().sdt, '0378973700', '9-digit phone normalized with leading 0');
  assert.strictEqual(win.VLXT_TELEMETRY.getActorInfo().actorKey, 'hs_0378973700', 'actorKey unified with leading 0');

  win.localStorage.setItem('vlxt_user_v2', JSON.stringify({ sdt: '0378973700', hoten: 'Nhân deptrai', lop: '12/1' }));
  assert.strictEqual(win.VLXT_TELEMETRY.getActorInfo().sdt, '0378973700', '10-digit phone preserved');

  // vlxtLog must POST action=loghoatdong to GAS even when vlxt_logok is absent
  win.vlxtLog('Đăng nhập', 'Test');
  const gasPosts = fetchCalls.filter(c => String(c.url).includes('script.google.com') && c.opts.method === 'POST');
  assert.strictEqual(gasPosts.length, 1, 'vlxtLog must POST to GAS without requiring vlxt_logok');
  const body = JSON.parse(gasPosts[0].opts.body);
  assert.strictEqual(body.action, 'loghoatdong');
  assert.strictEqual(body.sdt, '0378973700');
  assert.strictEqual(body.hanhdong, 'Đăng nhập');

  // page_leave dedup: visibilitychange + pagehide firing immediately must only flush 1 page_leave
  fetchCalls.length = 0;
  (docListeners.visibilitychange || []).forEach(fn => fn());
  (winListeners.pagehide || []).forEach(fn => fn());
  const eventPatches = fetchCalls.filter(c => String(c.url).includes('/events/') && c.opts.method === 'PATCH');
  let leaveCount = 0;
  eventPatches.forEach(c => {
    const payload = JSON.parse(c.opts.body);
    Object.values(payload).forEach(ev => { if (ev.type === 'page_leave') leaveCount++; });
  });
  assert.strictEqual(leaveCount, 1, 'page_leave must deduplicate rapid visibilitychange + pagehide');

  console.log('✓ Test 5: 9-digit phone norm, GAS loghoatdong without vlxt_logok, & page_leave dedup passed.');
}

// ─── Test 6: 200-Exam Access Matrix (4 tracks x 50) & Autoplay Onboarding Video ───
{
  const { win } = loadIntoSandbox('vlxt-telemetry.js');
  const C = win.VLXT_CAMPAIGN;
  const eaFreeUser = {
    sdt: '0988776655',
    hoten: 'Hoc Sinh Moi',
    lop: '12',
    loaiTK: 'vip',
    trialExpiry: Date.now() + 7 * 86400000,
    earlyAccessStartedAt: Date.now()
  };
  const paidProUser = {
    sdt: '0911222333',
    hoten: 'Pro User',
    lop: '12',
    loaiTK: 'pro',
    isPaid: true,
    proExpiry: Date.now() + 30 * 86400000
  };

  [1, 5, 51, 55, 101, 105, 151, 155].forEach((n) => {
    assert.strictEqual(C.canAccessDgnlExam(n, eaFreeUser), true, `Track exam ${n} unlocked for free`);
  });
  [6, 50, 56, 100, 106, 150, 156, 200, 201].forEach((n) => {
    assert.strictEqual(C.canAccessDgnlExam(n, eaFreeUser), false, `Exam ${n} locked for EA free`);
  });
  assert.strictEqual(C.canAccessDgnlExam(200, paidProUser), true, 'Paid Pro unlocks exam 200');
  assert.strictEqual(C.canAccessDgnlExam(201, paidProUser), true, 'Paid Pro passes hasFullAccess');

  const vtSrc = fs.readFileSync('vlxt-telemetry.js', 'utf8');
  assert(vtSrc.includes('id="vlxt-onboarding-video-el" controls autoplay playsinline preload="auto"'), 'Onboarding video has autoplay & preload=auto');
  assert(vtSrc.includes('id="vlxt-ov-unmute-btn"'), 'Onboarding video includes fallback unmute button');
  assert(vtSrc.includes('vlxt:onboarding-video-closed'), 'Onboarding video dispatches close event');
  console.log('✓ Test 6: 200-exam unlock matrix & onboarding video autoplay contract passed.');
}

// ─── Test 7: 3-Layer Source Attribution (First-Touch, No Internal Overwrite, Self-Report) ───
{
  // Step A: Land on index.html?src=tiktok_live&camp=1912
  const sharedLocal = new Map();
  const sharedSess = new Map();
  const makeStore = (m) => ({
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k)
  });
  const s1 = loadIntoSandbox('vlxt-telemetry.js', {
    URLSearchParams,
    location: {
      pathname: '/index.html',
      search: '?src=tiktok_live&camp=1912',
      hash: '',
      host: 'vatlyxuantruong.io.vn',
      href: 'https://vatlyxuantruong.io.vn/index.html?src=tiktok_live&camp=1912'
    },
    document: { referrer: 'https://www.tiktok.com/', readyState: 'complete', title: 'Home', addEventListener: () => {} },
    localStorage: makeStore(sharedLocal),
    sessionStorage: makeStore(sharedSess)
  });
  const T1 = s1.win.VLXT_TELEMETRY;
  assert.strictEqual(T1.normalizeSourceChannel('live'), 'tiktok_live');
  assert.strictEqual(T1.normalizeSourceChannel('tiktok_video'), 'tiktok_video');
  assert.strictEqual(T1.normalizeSourceChannel('VLABC123'), 'friend_referral');
  assert.strictEqual(T1.normalizeSourceChannel('qr_pdf'), 'pdf_doc');
  assert.strictEqual(T1.normalizeSourceChannel('fb_group'), 'fb_group');
  assert.strictEqual(T1.normalizeSourceChannel('fanpage'), 'fb_page');
  assert.strictEqual(T1.normalizeSourceChannel('zalo'), 'zalo_group');
  assert.strictEqual(T1.getAttribution().firstSource, 'tiktok_live');
  assert.strictEqual(T1.getAttribution().firstCampaign, '1912');

  // Step B: Navigate internally to lichlive.html — MUST keep tiktok_live, NEVER become 'internal'
  const fetchCalls = [];
  const s2 = loadIntoSandbox('vlxt-telemetry.js', {
    URLSearchParams,
    location: {
      pathname: '/lichlive.html',
      search: '',
      hash: '',
      host: 'vatlyxuantruong.io.vn',
      href: 'https://vatlyxuantruong.io.vn/lichlive.html'
    },
    document: { referrer: 'https://vatlyxuantruong.io.vn/index.html', readyState: 'complete', title: 'Live', addEventListener: () => {} },
    localStorage: makeStore(sharedLocal),
    sessionStorage: makeStore(sharedSess),
    fetch: (url, opts) => {
      fetchCalls.push({ url, opts: opts || {} });
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    }
  });
  const T2 = s2.win.VLXT_TELEMETRY;
  assert.strictEqual(T2.getAttribution().firstSource, 'tiktok_live', 'Internal nav must preserve firstSource');
  assert.strictEqual(T2.getAttribution().effectiveSource, 'tiktok_live', 'Internal nav must preserve effectiveSource');

  // Step C: Direct visitor self-reports from login.html — upgrades 'direct' -> 'pdf_doc' & PATCHes journey
  const directFetch = [];
  const s3 = loadIntoSandbox('vlxt-telemetry.js', {
    URLSearchParams,
    location: {
      pathname: '/login.html',
      search: '',
      hash: '',
      host: 'vatlyxuantruong.io.vn',
      href: 'https://vatlyxuantruong.io.vn/login.html'
    },
    document: { referrer: '', readyState: 'complete', title: 'Login', addEventListener: () => {} },
    fetch: (url, opts) => {
      directFetch.push({ url, opts: opts || {} });
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    }
  });
  const T3 = s3.win.VLXT_TELEMETRY;
  assert.strictEqual(T3.getAttribution().firstSource, 'direct');
  const updated = T3.setSelfReportedSource('pdf_doc', 'login_register');
  assert.strictEqual(updated.selfReportedSource, 'pdf_doc');
  assert.strictEqual(updated.firstSource, 'pdf_doc', 'Direct firstSource upgraded to selfReportedSource');
  assert.strictEqual(updated.effectiveSource, 'pdf_doc');
  const journeyPatch = directFetch.find(c => String(c.url).includes('/user_journeys/') && c.opts.method === 'PATCH');
  assert(journeyPatch, 'setSelfReportedSource must PATCH user_journeys');
  const jBody = JSON.parse(journeyPatch.opts.body);
  assert.strictEqual(jBody.selfReportedSource, 'pdf_doc');
  console.log('✓ Test 7: 3-layer source attribution (first-touch, no internal overwrite, self-report) passed.');
}
