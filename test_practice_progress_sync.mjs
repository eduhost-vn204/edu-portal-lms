import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

console.log('=== TEST SUITE: PRACTICE PROGRESS SYNC & TELEMETRY ===\n');

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
    _map: map
  };
}

const fetchCalls = [];
const storage = createMockStorage();
const sessStorage = createMockStorage();

globalThis.window = globalThis;
globalThis.localStorage = storage;
globalThis.sessionStorage = sessStorage;
Object.defineProperty(globalThis, 'navigator', {
  value: { userAgent: 'Mozilla/5.0 NodeTest', onLine: true },
  configurable: true
});
globalThis.location = { pathname: '/baihoc.html', href: 'https://vatlyxuantruong.io.vn/baihoc.html', search: '' };
globalThis.document = {
  readyState: 'complete',
  visibilityState: 'visible',
  title: 'Khóa học | Vật Lý Xuân Trường',
  documentElement: { scrollTop: 0, scrollHeight: 1000 },
  addEventListener: () => {}
};
globalThis.innerWidth = 1440;
globalThis.innerHeight = 900;
globalThis.fetch = async (url, opts = {}) => {
  fetchCalls.push({ url: String(url), method: opts.method || 'GET', body: opts.body || null, keepalive: !!opts.keepalive });
  return { ok: true, status: 200, json: async () => null };
};

const Store = require(path.resolve('practice-progress-store.js'));
const TelemetryPkg = require(path.resolve('vlxt-telemetry.js'));
const Telemetry = TelemetryPkg.VLXT_TELEMETRY;

const sampleQsSmall = [
  {
    type: 'mc',
    question: 'Câu 1: Nhiệt dung riêng <img src="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ=="> đơn vị là gì?',
    A: 'J/(kg.K)',
    B: 'J/kg',
    C: 'J/K',
    D: 'W/K',
    correct: 'A'
  },
  {
    type: 'tf',
    question: 'Câu 2: Chọn Đúng/Sai cho quá trình đẳng nhiệt ($pV = \\text{const}$):',
    A: 'Nhiệt độ tuyệt đối không đổi.',
    B: 'Áp suất tỉ lệ thuận với thể tích.',
    C: 'Đồ thị $(p, V)$ là đường hypebol.',
    D: 'Nội năng khí lí tưởng tăng khi nén đẳng nhiệt.',
    correct: 'ĐSĐS'
  },
  {
    type: 'short',
    question: 'Câu 3: Một bình kín chứa $3,01.10^{23}$ phân tử khí helium ($M = 4$ g/mol). Tính khối lượng (g).',
    correct: '2'
  }
];

let passed = 0;
let total = 0;
async function it(name, fn) {
  total++;
  try {
    await fn();
    passed++;
    console.log('  ✅ PASS: ' + name);
  } catch (e) {
    console.error('  ❌ FAIL: ' + name);
    console.error('     ' + e.stack);
    process.exitCode = 1;
  }
}

await it('1. Chuẩn hóa SĐT 9/10 số, cô lập tài khoản & chặn cloud đối với Guest', async () => {
  assert.equal(Store.normalizeAccountKey('378973700'), '0378973700');
  assert.equal(Store.normalizeAccountKey('0378973700'), '0378973700');
  assert.equal(Store.normalizeAccountKey('HS.Test@Gmail.com'), 'hs_test@gmail_com');
  assert.equal(Store.normalizeAccountKey('FREE'), 'guest');
  assert.equal(Store.normalizeAccountKey(''), 'guest');
  assert.equal(Store.isCloudSyncAllowed('guest'), false);
  assert.equal(Store.isCloudSyncAllowed('0378973700'), true);

  fetchCalls.length = 0;
  Store.saveDraft({ lessonKey: 'B1.2#a', lessonName: 'Bài 1', courseName: 'GĐ1' }, sampleQsSmall, { 0: 'A' }, 'guest');
  const cloudPushGuest = await Store.pushToCloud('guest');
  const cloudPullGuest = await Store.syncFromCloud('guest');
  assert.equal(cloudPushGuest, false);
  assert.equal(cloudPullGuest.synced, false);
  assert.equal(fetchCalls.length, 0, 'Guest không được phát sinh bất kỳ request cloud nào');

  Store.saveDraft({ lessonKey: 'B1.2#a', lessonName: 'Bài 1', courseName: 'GĐ1' }, sampleQsSmall, { 0: 'B' }, '0911111111');
  const stGuest = Store.getLessonState('B1.2#a', sampleQsSmall, 'guest');
  const stOther = Store.getLessonState('B1.2#a', sampleQsSmall, '0911111111');
  const stThird = Store.getLessonState('B1.2#a', sampleQsSmall, '0922222222');
  assert.equal(stGuest.draft.answers['0'], 'A');
  assert.equal(stOther.draft.answers['0'], 'B');
  assert.equal(stThird.mode, 'none');
});

await it('2. Lưu nháp cho bài <= 20 câu (MC/TF/Short) & strip sạch ảnh base64', () => {
  const entry = Store.saveDraft(
    { lessonKey: 'B04e20f0ec67d', lessonName: 'Bài 2. Chuyển thể', courseName: 'Vật lí nhiệt' },
    sampleQsSmall,
    { 0: 'A', 1: { A: 'Đ', B: 'Đ', C: 'Đ', D: 'S' }, 2: ' 2 ' },
    '0378973700'
  );
  assert.equal(entry.status, 'in_progress');
  assert.equal(entry.totalQuestions, 3);
  assert.equal(entry.draft.answeredCount, 3);
  assert.equal(entry.draft.correctCount, 2);
  assert.deepEqual(entry.draft.wrongQuestionNumbers, [2]);
  const rawStored = storage.getItem(Store.STORAGE_PREFIX + '0378973700');
  assert.ok(!rawStored.includes('data:image/jpeg;base64'), 'Không được lưu base64 ảnh vào localStorage/RTDB');
  assert.ok(rawStored.includes('[Hình ảnh]'), 'Phải thay img bằng [Hình ảnh]');
});

await it('3. Nộp bài (recordSubmission) lưu latestSubmission + history + chống trùng 4s', () => {
  fetchCalls.length = 0;
  const meta = { lessonKey: 'B1036d251af19', lessonName: 'Bài 1. Cấu trúc chất', courseName: 'GĐ1' };
  const res1 = Store.recordSubmission(
    meta,
    sampleQsSmall,
    { 0: 'B', 1: { A: 'Đ', B: 'S', C: 'Đ', D: 'S' }, 2: '2' },
    { correct: 2, answered: 3, total: 3, passed: false, wrongNumbers: [1] },
    '0378973700'
  );
  assert.equal(res1.isDuplicate, false);
  assert.equal(res1.submission.attemptNo, 1);
  assert.equal(res1.submission.correctCount, 2);
  assert.deepEqual(res1.submission.wrongQuestionNumbers, [1]);
  assert.equal(res1.entry.draft, null);
  assert.equal(res1.entry.history.length, 1);
  assert.ok(fetchCalls.some((c) => c.method === 'PUT' && c.url.includes('/profiles/0378973700/practiceProgress.json')));

  const resDup = Store.recordSubmission(
    meta,
    sampleQsSmall,
    { 0: 'B', 1: { A: 'Đ', B: 'S', C: 'Đ', D: 'S' }, 2: '2' },
    { correct: 2, answered: 3, total: 3, passed: false, wrongNumbers: [1] },
    '0378973700'
  );
  assert.equal(resDup.isDuplicate, true, 'Nộp trùng trong <4s phải bị chặn');
});

await it('4. Bấm Làm lại (markRetryReset) xóa chế độ hiển thị HS nhưng giữ nguyên history cho Admin', () => {
  const before = Store.getLessonState('B1036d251af19', sampleQsSmall, '0378973700');
  assert.equal(before.mode, 'submitted');

  const afterReset = Store.markRetryReset('B1036d251af19', '0378973700');
  assert.equal(afterReset.status, 'retry');
  assert.equal(afterReset.draft, null);
  assert.ok(afterReset.latestSubmission, 'Admin vẫn phải xem được latestSubmission');
  assert.equal(afterReset.history.length, 1, 'Admin vẫn phải giữ lịch sử nộp');

  const hsView = Store.getLessonState('B1036d251af19', sampleQsSmall, '0378973700');
  assert.equal(hsView.mode, 'none', 'Phía HS sau khi bấm Làm lại phải thấy đề trống');
});

await it('5. Hợp nhất đa thiết bị (mergeStoreData) giữa Điện thoại & Máy tính', () => {
  const phoneSnap = {
    version: 1,
    updatedAt: 1000,
    lessons: {
      B99: {
        lessonKey: 'B99',
        safeKey: 'B99',
        lessonName: 'Bài 99',
        totalQuestions: 3,
        status: 'in_progress',
        updatedAt: 1000,
        draft: { answers: { 0: 'A' }, answeredCount: 1, updatedAt: 1000 },
        latestSubmission: null,
        history: [],
        attemptsCount: 0,
        bestScore10: 0,
        bestCorrectCount: 0,
        resetAfterSubmitAt: 0
      }
    }
  };
  const pcSnap = {
    version: 1,
    updatedAt: 2000,
    lessons: {
      B99: {
        lessonKey: 'B99',
        safeKey: 'B99',
        lessonName: 'Bài 99',
        totalQuestions: 3,
        status: 'submitted',
        updatedAt: 2000,
        draft: null,
        latestSubmission: { submittedAt: 2000, attemptNo: 1, answeredCount: 3, correctCount: 3, wrongCount: 0, totalQuestions: 3, score10: 10, passed: true, wrongQuestionNumbers: [], answers: { 0: 'A', 1: { A: 'Đ' }, 2: '2' }, items: [] },
        history: [{ submittedAt: 2000, attemptNo: 1, answeredCount: 3, correctCount: 3, wrongCount: 0, totalQuestions: 3, score10: 10, passed: true, wrongQuestionNumbers: [] }],
        attemptsCount: 1,
        bestScore10: 10,
        bestCorrectCount: 3,
        resetAfterSubmitAt: 0
      }
    }
  };

  const mergedOnPhone = Store.mergeStoreData(phoneSnap, pcSnap);
  assert.equal(Store.getLessonDisplayMode(mergedOnPhone.lessons.B99), 'submitted');
  assert.equal(mergedOnPhone.lessons.B99.draft, null);

  const phoneResetSnap = {
    version: 1,
    updatedAt: 3000,
    lessons: {
      B99: Object.assign({}, mergedOnPhone.lessons.B99, {
        status: 'retry',
        updatedAt: 3000,
        resetAfterSubmitAt: 3000
      })
    }
  };
  const mergedAfterReset = Store.mergeStoreData(pcSnap, phoneResetSnap);
  assert.equal(Store.getLessonDisplayMode(mergedAfterReset.lessons.B99), 'none');
  assert.equal(mergedAfterReset.lessons.B99.latestSubmission.score10, 10);
});

await it('6. VLXT_TELEMETRY.logPracticeSubmit gửi đúng event RTDB & GAS Telegram (không gửi khi draft)', async () => {
  fetchCalls.length = 0;
  storage.setItem('vlxt_user_v2', JSON.stringify({ sdt: '0378973700', ten: 'Nguyễn Minh Anh', lop: '12A1' }));
  const ok = Telemetry.logPracticeSubmit({
    sdt: '0378973700',
    ten: 'Nguyễn Minh Anh',
    lop: '12A1',
    lessonKey: 'B1036d251af19',
    lessonName: 'Bài 1. Cấu trúc chất',
    courseName: 'GĐ1 - Vật lí nhiệt',
    source: 'baihoc',
    answeredCount: 30,
    correctCount: 27,
    wrongCount: 3,
    totalQuestions: 30,
    score10: 9,
    passed: true,
    attemptNo: 1,
    wrongQuestionNumbers: [5, 19, 29]
  });
  assert.equal(ok, true);
  await Telemetry.flush(false);

  const gasCall = fetchCalls.find((c) => c.url.includes('script.google.com') && c.body && c.body.includes('loghoatdong'));
  assert.ok(gasCall, 'Phải gọi GAS loghoatdong khi nộp bài');
  const gasBody = JSON.parse(gasCall.body);
  assert.equal(gasBody.hanhdong, 'Nộp luyện tập');
  assert.ok(gasBody.teleDetail.includes('Nguyễn Minh Anh'));
  assert.ok(gasBody.teleDetail.includes('Câu 5, 19, 29'));

  const rtdbEventCall = fetchCalls.find((c) => c.url.includes('/events/') && c.body && c.body.includes('practice_submit'));
  assert.ok(rtdbEventCall, 'Phải ghi practice_submit lên RTDB events để Admin Dashboard nhận ngay');
});

await it('7. Nộp bài khi còn câu bỏ trống tính đúng Đúng / Sai / Bỏ trống và ghi vào Telegram', async () => {
  fetchCalls.length = 0;
  const meta = { lessonKey: 'B_SKIP_TEST', lessonName: 'Bài Bỏ Trống', courseName: 'GĐ1' };
  const sub = Store.recordSubmission(
    meta,
    sampleQsSmall,
    { 0: 'A', 1: { A: 'Đ', B: 'Đ', C: 'Đ', D: 'S' } }, // Câu 1 đúng, Câu 2 sai, Câu 3 bỏ trống
    undefined,
    '0378973700'
  );
  assert.equal(sub.submission.correctCount, 1);
  assert.equal(sub.submission.wrongCount, 1);
  assert.equal(sub.submission.unansweredCount, 1);
  assert.deepEqual(sub.submission.wrongQuestionNumbers, [2]);
  assert.deepEqual(sub.submission.unansweredQuestionNumbers, [3]);

  Telemetry.logPracticeSubmit({
    sdt: '0378973700',
    ten: 'Phạm Ngọc Anh',
    lop: '12A1',
    lessonKey: 'B_SKIP_TEST',
    lessonName: 'Bài Bỏ Trống',
    courseName: 'GĐ1',
    answeredCount: 2,
    correctCount: 1,
    wrongCount: 1,
    unansweredCount: 1,
    totalQuestions: 3,
    score10: 3.33,
    passed: false,
    attemptNo: 1,
    wrongQuestionNumbers: [2],
    unansweredQuestionNumbers: [3]
  });
  await Telemetry.flush(false);
  const gasCall = fetchCalls.find((c) => c.url.includes('script.google.com') && c.body && c.body.includes('Bỏ Trống'));
  assert.ok(gasCall);
  const gasBody = JSON.parse(gasCall.body);
  assert.ok(gasBody.teleDetail.includes('Câu bỏ trống (1): Câu 3'));
});

console.log(`\n=== TỔNG KẾT: ${passed}/${total} TESTS PASSED ===\n`);
