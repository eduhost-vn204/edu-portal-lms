#!/usr/bin/env node
/**
 * Build 150 MC-only DGNL exams (C1: 1-50, C1+2: 51-100, C1+2+3: 101-150)
 * and combine with 50 Full THPTQG exams (151-200) into data/thptqg-50-manifest.js.
 *
 * Each MC-only exam (1..150):
 *  - 20 clean TN questions from ngan-hang-3048-questions.json (chatLuong === 'tinh')
 *  - 25 minutes
 *  - 3 or 4 hard questions (VD/VDC), alternating per exam
 *  - No duplicate question inside an exam; no hard question repeated across adjacent exams
 *  - Visual/image safety check: rejects any question referencing figures/graphs without hinhAnh or modelId
 */

import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function resolveBankPath() {
  const argBank = process.argv.find((a) => a.startsWith('--bank='));
  const candidates = [
    argBank ? path.resolve(argBank.slice('--bank='.length)) : null,
    path.join(ROOT, 'assets', 'ngan-hang-3048-questions.json'),
    path.resolve(ROOT, '..', '..', 'assets', 'ngan-hang-3048-questions.json'),
    'd:\\Work\\Dạy học\\Trang wed\\Xây wed học vật lý\\assets\\ngan-hang-3048-questions.json'
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Cannot locate ngan-hang-3048-questions.json in candidates: ' + candidates.join(', '));
}

function createRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng(arr, rng) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function pad2(n) {
  return n < 10 ? '0' + n : String(n);
}

function mapChapter(raw) {
  const s = String(raw || '');
  if (/C1|Chương 1|Vật lí nhiệt|VẬT LÝ NHIỆT/i.test(s)) return { code: 'C1', topic: 'Vật lí nhiệt' };
  if (/C2|Chương 2|Khí/i.test(s)) return { code: 'C2', topic: 'Khí lí tưởng' };
  if (/C3|Chương 3|Từ/i.test(s)) return { code: 'C3', topic: 'Từ trường' };
  if (/C4|Chương 4|Hạt nhân/i.test(s)) return { code: 'C4', topic: 'Vật lí hạt nhân' };
  return null;
}

const VISUAL_RE = /hình bên|hình vẽ|đồ thị bên|đồ thị dưới|biểu đồ|như hình|xem hình|hình \d|sơ đồ bên|bảng số liệu sau|như vẽ/i;

function loadCleanPools(bankPath) {
  const raw = JSON.parse(fs.readFileSync(bankPath, 'utf8'));
  const list = Array.isArray(raw) ? raw : (raw.questions || raw.data || []);
  const pools = {
    C1: { NB: [], TH: [], VD: [] },
    C2: { NB: [], TH: [], VD: [] },
    C3: { NB: [], TH: [], VD: [] }
  };

  let rejected = 0;
  for (const q of list) {
    if (!q || String(q.loai || '').toUpperCase() !== 'TN') continue;
    if (q.chatLuong !== 'tinh') continue;
    if (q.lyDoCachLy && String(q.lyDoCachLy).trim()) { rejected++; continue; }

    const ch = mapChapter(q.chuong || q.chapterCode || '');
    if (!ch || !pools[ch.code]) continue;

    const opts = [q.optA, q.optB, q.optC, q.optD].map((o) => String(o || '').trim());
    const corr = String(q.correct || '').trim().toUpperCase();
    const ansIdx = ['A', 'B', 'C', 'D'].indexOf(corr);
    if (opts.some((o) => !o) || ansIdx < 0) { rejected++; continue; }
    if (!q.giaiThich || !String(q.giaiThich).trim()) { rejected++; continue; }

    const img = String(q.hinhAnh || '').trim();
    if (img && !fs.existsSync(path.join(ROOT, img))) { rejected++; continue; }

    const slotMatch = String(q.question || '').match(/data-model-id=["']([^"']+)["']/i);
    const modelId = String(q.modelId || (slotMatch ? slotMatch[1] : '') || '').trim();
    const fullTxt = [q.question || '', ...opts].join(' ');
    if (!img && !modelId && VISUAL_RE.test(fullTxt)) { rejected++; continue; }

    const rawLvl = String(q.mucDo || 'TH').toUpperCase();
    const bucket = (rawLvl === 'VD' || rawLvl === 'VDC') ? 'VD' : (rawLvl === 'NB' ? 'NB' : 'TH');
    const levelOut = (rawLvl === 'VDC') ? 'VDC' : bucket;

    pools[ch.code][bucket].push({
      id: String(q.id || '').trim(),
      part: 1,
      type: 'mc',
      topic: ch.topic,
      chapterCode: ch.code,
      subTopic: String(q.subTopic || '').trim(),
      baiHoc: String(q.baiHoc || '').trim(),
      level: levelOut,
      modelId: modelId,
      hinhAnh: img,
      deBaiChung: String(q.deBaiChung || '').trim(),
      question: String(q.question || '').trim(),
      explain: String(q.giaiThich || '').trim(),
      options: opts,
      answer: ansIdx,
      correctLetter: corr
    });
  }

  return { pools, rejected };
}

class DeckSelector {
  constructor(items, seed) {
    this.rng = createRng(seed);
    this.items = shuffleWithRng(items, this.rng);
    this.useCount = new Map(this.items.map((it) => [it.id, 0]));
    this.lastUsedExam = new Map(this.items.map((it) => [it.id, -999]));
  }

  pick(count, examNumber, usedInExam, forbiddenIds = new Set(), preferredExcludeTopics = new Set()) {
    const picked = [];
    for (let k = 0; k < count; k++) {
      // Score candidates: lowest useCount first, furthest examNumber gap, prefer unseen subTopic in this exam
      let best = null;
      let bestKey = null;
      for (const item of this.items) {
        if (usedInExam.has(item.id)) continue;
        if (forbiddenIds.has(item.id)) continue;
        const uses = this.useCount.get(item.id) || 0;
        const lastEx = this.lastUsedExam.get(item.id) || -999;
        const sameSubPenalty = (item.subTopic && preferredExcludeTopics.has(item.subTopic)) ? 1 : 0;
        const tie = this.rng();
        const key = [uses, sameSubPenalty, lastEx, tie];
        if (!bestKey ||
          key[0] < bestKey[0] ||
          (key[0] === bestKey[0] && key[1] < bestKey[1]) ||
          (key[0] === bestKey[0] && key[1] === bestKey[1] && key[2] < bestKey[2]) ||
          (key[0] === bestKey[0] && key[1] === bestKey[1] && key[2] === bestKey[2] && key[3] < bestKey[3])) {
          best = item;
          bestKey = key;
        }
      }
      if (!best) {
        throw new Error(`Not enough items in pool at exam ${examNumber}`);
      }
      usedInExam.add(best.id);
      if (best.subTopic) preferredExcludeTopics.add(best.subTopic);
      this.useCount.set(best.id, (this.useCount.get(best.id) || 0) + 1);
      this.lastUsedExam.set(best.id, examNumber);
      picked.push(best);
    }
    return picked;
  }
}

function getTierMeta(localIdx) {
  if (localIdx <= 5) {
    return {
      purpose: 'KHAO_SAT_FREE',
      purposeLabel: '🎯 Test Điểm Thi THPTQG · Khảo Sát Miễn Phí',
      accessTier: 'free'
    };
  }
  if (localIdx <= 20) {
    return {
      purpose: 'THUC_CHIEN_8PLUS',
      purposeLabel: '🚀 Luyện Đề Thực Chiến Bứt Phá 8+',
      accessTier: 'standard'
    };
  }
  if (localIdx <= 40) {
    return {
      purpose: 'VE_DICH_9PLUS',
      purposeLabel: '🏆 Chiến Dịch Về Đích 9+ THPTQG 2026',
      accessTier: 'vip'
    };
  }
  return {
    purpose: 'TONG_DUYET_2026',
    purposeLabel: '🔥 Tổng Duyệt Sát Ngày Thi Bộ GD&ĐT',
    accessTier: 'vip'
  };
}

function computeStats(questions) {
  const stats = { nb: 0, th: 0, vd: 0, c1: 0, c2: 0, c3: 0, c4: 0, total: questions.length };
  let p1 = 0, p2 = 0, p3 = 0, m1 = 0, m2 = 0, m3 = 0, firstModelId = null;
  for (const q of questions) {
    const lv = String(q.level || 'TH').toUpperCase();
    if (lv === 'NB') stats.nb++;
    else if (lv === 'VD' || lv === 'VDC') stats.vd++;
    else stats.th++;

    const ch = String(q.chapterCode || '').toUpperCase();
    if (ch === 'C1') stats.c1++;
    else if (ch === 'C2') stats.c2++;
    else if (ch === 'C3') stats.c3++;
    else if (ch === 'C4') stats.c4++;

    const p = Number(q.part || 1);
    const hasM = !!(q.modelId && String(q.modelId).trim());
    if (hasM && !firstModelId) firstModelId = String(q.modelId).trim();
    if (p === 2) { p2++; if (hasM) m2++; }
    else if (p === 3) { p3++; if (hasM) m3++; }
    else { p1++; if (hasM) m1++; }
  }
  return { stats, p1, p2, p3, m1, m2, m3, modelCount: m1 + m2 + m3, firstModelId };
}

function writeExamJson(relPath, payload) {
  const fullPath = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
}

function main() {
  const bankPath = resolveBankPath();
  console.log('Using question bank:', bankPath);
  const { pools, rejected } = loadCleanPools(bankPath);
  console.log('Clean pool sizes:', {
    C1: { NB: pools.C1.NB.length, TH: pools.C1.TH.length, VD: pools.C1.VD.length },
    C2: { NB: pools.C2.NB.length, TH: pools.C2.TH.length, VD: pools.C2.VD.length },
    C3: { NB: pools.C3.NB.length, TH: pools.C3.TH.length, VD: pools.C3.VD.length },
    rejected
  });

  // Read existing 50-exam manifest to preserve exact metadata for Full 151..200
  const oldManifestPath = path.join(ROOT, 'data', 'thptqg-50-manifest.js');
  const sb = { window: {} };
  vm.runInNewContext(fs.readFileSync(oldManifestPath, 'utf8'), sb);
  const oldManifest = sb.window.VLXT_THPTQG_50_MANIFEST || [];
  if (oldManifest.length !== 50) {
    throw new Error('Expected 50 entries in existing thptqg-50-manifest.js, got ' + oldManifest.length);
  }

  const decks = {
    C1: {
      NB: new DeckSelector(pools.C1.NB, 1011),
      TH: new DeckSelector(pools.C1.TH, 1012),
      VD: new DeckSelector(pools.C1.VD, 1013)
    },
    C2: {
      NB: new DeckSelector(pools.C2.NB, 2021),
      TH: new DeckSelector(pools.C2.TH, 2022),
      VD: new DeckSelector(pools.C2.VD, 2023)
    },
    C3: {
      NB: new DeckSelector(pools.C3.NB, 3031),
      TH: new DeckSelector(pools.C3.TH, 3032),
      VD: new DeckSelector(pools.C3.VD, 3033)
    }
  };

  const manifest200 = [];
  const preload4 = {};

  // TRACK 1: C1 (Đề 01 - 50)
  let prevHardIds = new Set();
  for (let i = 1; i <= 50; i++) {
    const examNumber = i;
    const isEven = (i % 2 === 0);
    const vdCount = isEven ? 4 : 3;
    const thCount = isEven ? 7 : 8;
    const nbCount = 9;
    const usedIds = new Set();
    const seenSub = new Set();

    const qNb = decks.C1.NB.pick(nbCount, examNumber, usedIds, new Set(), seenSub);
    const qTh = decks.C1.TH.pick(thCount, examNumber, usedIds, new Set(), seenSub);
    const qVd = decks.C1.VD.pick(vdCount, examNumber, usedIds, prevHardIds, seenSub);
    prevHardIds = new Set(qVd.map((q) => q.id));

    const questions = [...qNb, ...qTh, ...qVd].map((q, idx) => ({ ...q, num: idx + 1 }));
    const tier = getTierMeta(i);
    const relPath = `data/thptqg-exams/c1/de-${pad2(examNumber)}.json`;
    const title = `Đề Chương 1 (Vật lí nhiệt) – Đề số ${pad2(examNumber)}`;
    const payload = {
      examNumber,
      trackIndex: i,
      scope: 1,
      track: 'C1',
      examId: `DGNL-C1-DE${pad2(examNumber)}`,
      title,
      purpose: tier.purpose,
      purposeLabel: tier.purposeLabel,
      durationMinutes: 25,
      questions
    };
    writeExamJson(relPath, payload);
    if (examNumber === 1) preload4[1] = payload;

    const st = computeStats(questions);
    manifest200.push({
      examNumber,
      trackIndex: i,
      scope: 1,
      track: 'C1',
      examId: payload.examId,
      tenDe: title,
      purpose: tier.purpose,
      purposeLabel: tier.purposeLabel,
      accessTier: tier.accessTier,
      thoiGian: 25,
      soCau: 20,
      lop: 12,
      trangThai: 'mo',
      hienThi: 'hien',
      campaign: 'DGNL_200_2026',
      p1Count: st.p1,
      p2Count: st.p2,
      p3Count: st.p3,
      modelCount: st.modelCount,
      p1ModelCount: st.m1,
      p2ModelCount: st.m2,
      p3ModelCount: st.m3,
      firstModelId: st.firstModelId,
      stats: st.stats,
      jsonFile: relPath
    });
  }

  // TRACK 2: C1 + C2 (Đề 51 - 100) => 10 C1 + 10 C2
  prevHardIds = new Set();
  for (let i = 1; i <= 50; i++) {
    const examNumber = 50 + i;
    const isEven = (i % 2 === 0);
    // Odd: 3 VD (1 C1 + 2 C2 or 2 C1 + 1 C2 rotating), 8 TH (4+4), 9 NB (5+4 or 4+5)
    // Even: 4 VD (2 C1 + 2 C2), 7 TH (4+3 or 3+4), 9 NB (4+5 or 5+4)
    const c1Vd = isEven ? 2 : (i % 4 === 1 ? 2 : 1);
    const c2Vd = (isEven ? 4 : 3) - c1Vd;
    const c1Th = isEven ? (i % 4 === 0 ? 4 : 3) : 4;
    const c2Th = (isEven ? 7 : 8) - c1Th;
    const c1Nb = 10 - c1Vd - c1Th;
    const c2Nb = 10 - c2Vd - c2Th;

    const usedIds = new Set();
    const seenSub = new Set();
    const qNb = [
      ...decks.C1.NB.pick(c1Nb, examNumber, usedIds, new Set(), seenSub),
      ...decks.C2.NB.pick(c2Nb, examNumber, usedIds, new Set(), seenSub)
    ];
    const qTh = [
      ...decks.C1.TH.pick(c1Th, examNumber, usedIds, new Set(), seenSub),
      ...decks.C2.TH.pick(c2Th, examNumber, usedIds, new Set(), seenSub)
    ];
    const qVd = [
      ...decks.C1.VD.pick(c1Vd, examNumber, usedIds, prevHardIds, seenSub),
      ...decks.C2.VD.pick(c2Vd, examNumber, usedIds, prevHardIds, seenSub)
    ];
    prevHardIds = new Set(qVd.map((q) => q.id));

    const questions = [...qNb, ...qTh, ...qVd].map((q, idx) => ({ ...q, num: idx + 1 }));
    const tier = getTierMeta(i);
    const relPath = `data/thptqg-exams/c12/de-${pad2(examNumber)}.json`;
    const title = `Đề Chương 1–2 (Nhiệt & Khí) – Đề số ${pad2(examNumber)}`;
    const payload = {
      examNumber,
      trackIndex: i,
      scope: 2,
      track: 'C12',
      examId: `DGNL-C12-DE${pad2(examNumber)}`,
      title,
      purpose: tier.purpose,
      purposeLabel: tier.purposeLabel,
      durationMinutes: 25,
      questions
    };
    writeExamJson(relPath, payload);
    if (examNumber === 51) preload4[51] = payload;

    const st = computeStats(questions);
    manifest200.push({
      examNumber,
      trackIndex: i,
      scope: 2,
      track: 'C12',
      examId: payload.examId,
      tenDe: title,
      purpose: tier.purpose,
      purposeLabel: tier.purposeLabel,
      accessTier: tier.accessTier,
      thoiGian: 25,
      soCau: 20,
      lop: 12,
      trangThai: 'mo',
      hienThi: 'hien',
      campaign: 'DGNL_200_2026',
      p1Count: st.p1,
      p2Count: st.p2,
      p3Count: st.p3,
      modelCount: st.modelCount,
      p1ModelCount: st.m1,
      p2ModelCount: st.m2,
      p3ModelCount: st.m3,
      firstModelId: st.firstModelId,
      stats: st.stats,
      jsonFile: relPath
    });
  }

  // TRACK 3: C1 + C2 + C3 (Đề 101 - 150) => 7 C1 + 7 C2 + 6 C3
  prevHardIds = new Set();
  for (let i = 1; i <= 50; i++) {
    const examNumber = 100 + i;
    const isEven = (i % 2 === 0);
    // Odd: 3 VD (1 C1, 1 C2, 1 C3), 8 TH (3 C1, 3 C2, 2 C3), 9 NB (3 C1, 3 C2, 3 C3) => 7, 7, 6
    // Even: 4 VD (1 C1, 1 or 2 C2, 2 or 1 C3), 7 TH (3 C1, 2 C2, 2 C3), 9 NB (3 C1, 4 or 3 C2, 2 or 3 C3)
    const c1Vd = 1;
    const c2Vd = isEven ? (i % 4 === 0 ? 2 : 1) : 1;
    const c3Vd = (isEven ? 4 : 3) - c1Vd - c2Vd;
    const c1Th = 3;
    const c2Th = isEven ? 2 : 3;
    const c3Th = (isEven ? 7 : 8) - c1Th - c2Th;
    const c1Nb = 7 - c1Vd - c1Th;
    const c2Nb = 7 - c2Vd - c2Th;
    const c3Nb = 6 - c3Vd - c3Th;

    const usedIds = new Set();
    const seenSub = new Set();
    const qNb = [
      ...decks.C1.NB.pick(c1Nb, examNumber, usedIds, new Set(), seenSub),
      ...decks.C2.NB.pick(c2Nb, examNumber, usedIds, new Set(), seenSub),
      ...decks.C3.NB.pick(c3Nb, examNumber, usedIds, new Set(), seenSub)
    ];
    const qTh = [
      ...decks.C1.TH.pick(c1Th, examNumber, usedIds, new Set(), seenSub),
      ...decks.C2.TH.pick(c2Th, examNumber, usedIds, new Set(), seenSub),
      ...decks.C3.TH.pick(c3Th, examNumber, usedIds, new Set(), seenSub)
    ];
    const qVd = [
      ...decks.C1.VD.pick(c1Vd, examNumber, usedIds, prevHardIds, seenSub),
      ...decks.C2.VD.pick(c2Vd, examNumber, usedIds, prevHardIds, seenSub),
      ...decks.C3.VD.pick(c3Vd, examNumber, usedIds, prevHardIds, seenSub)
    ];
    prevHardIds = new Set(qVd.map((q) => q.id));

    const questions = [...qNb, ...qTh, ...qVd].map((q, idx) => ({ ...q, num: idx + 1 }));
    const tier = getTierMeta(i);
    const relPath = `data/thptqg-exams/c123/de-${pad2(examNumber)}.json`;
    const title = `Đề Chương 1–2–3 (Nhiệt, Khí & Từ) – Đề số ${pad2(examNumber)}`;
    const payload = {
      examNumber,
      trackIndex: i,
      scope: 3,
      track: 'C123',
      examId: `DGNL-C123-DE${pad2(examNumber)}`,
      title,
      purpose: tier.purpose,
      purposeLabel: tier.purposeLabel,
      durationMinutes: 25,
      questions
    };
    writeExamJson(relPath, payload);
    if (examNumber === 101) preload4[101] = payload;

    const st = computeStats(questions);
    manifest200.push({
      examNumber,
      trackIndex: i,
      scope: 3,
      track: 'C123',
      examId: payload.examId,
      tenDe: title,
      purpose: tier.purpose,
      purposeLabel: tier.purposeLabel,
      accessTier: tier.accessTier,
      thoiGian: 25,
      soCau: 20,
      lop: 12,
      trangThai: 'mo',
      hienThi: 'hien',
      campaign: 'DGNL_200_2026',
      p1Count: st.p1,
      p2Count: st.p2,
      p3Count: st.p3,
      modelCount: st.modelCount,
      p1ModelCount: st.m1,
      p2ModelCount: st.m2,
      p3ModelCount: st.m3,
      firstModelId: st.firstModelId,
      stats: st.stats,
      jsonFile: relPath
    });
  }

  // TRACK 4: FULL 4 CHƯƠNG (Đề 151 - 200) -> reuse data/thptqg-exams/de-01.json..de-50.json
  for (let i = 1; i <= 50; i++) {
    const examNumber = 150 + i;
    const origMeta = oldManifest[i - 1];
    const relPath = origMeta.jsonFile || `data/thptqg-exams/de-${pad2(i)}.json`;
    const origData = JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
    const st = computeStats(origData.questions || []);

    if (examNumber === 151) {
      preload4[151] = Object.assign({}, origData, {
        examNumber: 151,
        trackIndex: 1,
        scope: 4,
        track: 'FULL'
      });
    }

    manifest200.push(Object.assign({}, origMeta, {
      examNumber,
      trackIndex: i,
      scope: 4,
      track: 'FULL',
      examId: `THPTQG-2026-DE${pad2(examNumber)}`,
      tenDe: String(origMeta.tenDe || '').replace(/Đề số\s*\d+/i, `Đề số ${pad2(examNumber)}`),
      stats: st.stats,
      jsonFile: relPath
    }));
  }

  // Write data/thptqg-50-manifest.js
  const outJs = [
    '// Danh mục Chiến dịch 200 Đề ĐGNL 2026 (4 phần x 50 đề; nạp sẵn Đề 01, 51, 101, 151 cho boot 0ms)',
    'window.VLXT_THPTQG_50_MANIFEST = ' + JSON.stringify(manifest200, null, 2) + ';',
    'window.VLXT_DGNL_200_MANIFEST = window.VLXT_THPTQG_50_MANIFEST;',
    'window.VLXT_THPTQG_PRELOADED_EXAMS = ' + JSON.stringify(preload4) + ';',
    'window.VLXT_DGNL_PRELOAD_4 = window.VLXT_THPTQG_PRELOADED_EXAMS;'
  ].join('\n') + '\n';

  fs.writeFileSync(oldManifestPath, outJs, 'utf8');
  console.log('Generated 150 new JSON files and updated data/thptqg-50-manifest.js with', manifest200.length, 'entries.');

  // Self-audit all 200 entries
  if (manifest200.length !== 200) throw new Error('Manifest count !== 200');
  for (let idx = 0; idx < manifest200.length; idx++) {
    const m = manifest200[idx];
    const exPath = path.join(ROOT, m.jsonFile);
    if (!fs.existsSync(exPath)) throw new Error('Missing JSON: ' + m.jsonFile);
    const data = JSON.parse(fs.readFileSync(exPath, 'utf8'));
    const qs = data.questions || [];
    if (m.examNumber <= 150) {
      if (qs.length !== 20) throw new Error(`Exam ${m.examNumber} has ${qs.length} questions != 20`);
      const ids = new Set(qs.map((q) => q.id));
      if (ids.size !== 20) throw new Error(`Exam ${m.examNumber} has duplicate question IDs`);
      const hardCnt = qs.filter((q) => q.level === 'VD' || q.level === 'VDC').length;
      if (hardCnt < 3 || hardCnt > 4) throw new Error(`Exam ${m.examNumber} hardCnt=${hardCnt} out of 3..4`);
      const allowed = m.scope === 1 ? ['C1'] : (m.scope === 2 ? ['C1', 'C2'] : ['C1', 'C2', 'C3']);
      for (const q of qs) {
        if (!allowed.includes(q.chapterCode)) throw new Error(`Exam ${m.examNumber} leaked chapter ${q.chapterCode}`);
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) {
          throw new Error(`Exam ${m.examNumber} invalid answer ${q.answer}`);
        }
        if (q.hinhAnh && !fs.existsSync(path.join(ROOT, q.hinhAnh))) {
          throw new Error(`Exam ${m.examNumber} missing hinhAnh ${q.hinhAnh}`);
        }
      }
    } else {
      if (qs.length !== 28) throw new Error(`Full exam ${m.examNumber} has ${qs.length} questions != 28`);
    }
  }
  console.log('AUDIT_200_EXAMS_PASS: 200/200 exams verified (150 x 20 MC + 50 x 28 Full).');
}

main();
