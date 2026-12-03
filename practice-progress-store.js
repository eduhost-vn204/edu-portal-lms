/* ═══════════════════════════════════════════════════════════════════════
   VLXT PRACTICE PROGRESS STORE — LƯU TIẾN ĐỘ & KẾT QUẢ LUYỆN TẬP BÀI HỌC
   Vật Lý Xuân Trường (eduhost-vn204/edu-portal-lms)
   - Cô lập tuyệt đối theo từng tài khoản: vlxt_practice_progress_v1_<acc>
   - Đồng bộ nền đa thiết bị qua Firebase RTDB (profiles/<acc>/practiceProgress)
   - Khách chưa đăng nhập (guest) chỉ lưu cục bộ, TUYỆT ĐỐI không gọi cloud.
   ═══════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  var STORAGE_PREFIX = 'vlxt_practice_progress_v1_';
  var LEGACY_DRAFT_PREFIX = 'vlxt_quiz_progress_';
  var USER_STORAGE_KEY = 'vlxt_user_v2';
  var RTDB_BASE = 'https://edu-portal-live-default-rtdb.firebaseio.com';
  var MAX_HISTORY = 10;
  var MAX_HISTORY_WITH_ITEMS = 5;

  var _pushTimers = {};
  var _dirtyAccounts = {};
  var _lifecycleStarted = false;

  function getLS() {
    try {
      if (typeof root !== 'undefined' && root.localStorage) return root.localStorage;
      if (typeof localStorage !== 'undefined') return localStorage;
    } catch (e) {}
    return null;
  }

  function normalizeAccountKey(raw) {
    if (raw && typeof raw === 'object') {
      raw = raw.sdt || raw.email || raw.key || '';
    }
    var s = String(raw || '').trim();
    if (!s) return 'guest';
    var up = s.toUpperCase();
    if (up === 'FREE' || up === 'GUEST' || up === 'KHACH_WEB' || up.indexOf('HS-THITHU') === 0) return 'guest';
    if (s.indexOf('@') > -1) {
      return s.toLowerCase().replace(/[.#$\[\]\/\s]+/g, '_');
    }
    var digits = s.replace(/\D/g, '');
    if (digits.length === 9 && /^[1-9]/.test(digits)) {
      return '0' + digits;
    }
    if (digits.length >= 6) return digits;
    var safe = s.toLowerCase().replace(/[^a-z0-9_-]/g, '_').replace(/_+/g, '_');
    return safe || 'guest';
  }

  function getCandidateAccountKeys(raw) {
    var primary = normalizeAccountKey(raw);
    if (!primary || primary === 'guest') return [];
    var out = [primary];
    if (/^0\d{9}$/.test(primary)) {
      out.push(primary.slice(1));
    } else if (/^[1-9]\d{8}$/.test(primary)) {
      out.unshift('0' + primary);
    }
    return out;
  }

  function getCurrentUser() {
    var ls = getLS();
    if (!ls) return null;
    try {
      return JSON.parse(ls.getItem(USER_STORAGE_KEY) || 'null');
    } catch (e) {
      return null;
    }
  }

  function getCurrentAccountKey() {
    var u = getCurrentUser();
    return normalizeAccountKey(u ? (u.sdt || u.email || '') : '');
  }

  function resolveAcc(accountKey) {
    return normalizeAccountKey(accountKey || getCurrentAccountKey());
  }

  function isCloudSyncAllowed(accountKey) {
    var acc = resolveAcc(accountKey);
    return Boolean(acc && acc !== 'guest');
  }

  function sanitizeLessonKey(key) {
    return String(key || '').trim().replace(/[.#$\[\]\/]+/g, '_');
  }

  function readJson(key, fallback) {
    var ls = getLS();
    if (!ls) return fallback;
    try {
      var raw = ls.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    var ls = getLS();
    if (!ls) return;
    try {
      if (val === null || val === undefined) {
        ls.removeItem(key);
      } else {
        ls.setItem(key, JSON.stringify(val));
      }
    } catch (e) {}
  }

  function storageKey(acc) {
    return STORAGE_PREFIX + acc;
  }

  function normNum(s) {
    return (s == null ? '' : s).toString().trim().replace(/\s+/g, '').replace(/,/g, '.');
  }

  function sanitizeQuestionText(raw, maxLen) {
    var limit = (typeof maxLen === 'number' && maxLen > 0) ? maxLen : 240;
    var s = String(raw || '');
    s = s.replace(/<img\b[^>]*>/gi, ' [Hình ảnh] ');
    s = s.replace(/<br\s*\/?>/gi, ' ');
    s = s.replace(/<\/(p|div|li|tr)>/gi, ' ');
    s = s.replace(/<[^>]+>/g, ' ');
    s = s
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'");
    s = s.replace(/\s+/g, ' ').trim();
    if (s.length > limit) {
      s = s.slice(0, Math.max(10, limit - 1)).trim() + '…';
    }
    return s;
  }

  function normalizeTfCorrect(raw) {
    var s = String(raw || '').trim().toUpperCase();
    var out = '';
    for (var i = 0; i < 4; i++) {
      var ch = s[i] || '';
      if (ch === 'Đ' || ch === 'D' || ch === 'T' || ch === '1') out += 'Đ';
      else if (ch === 'S' || ch === 'F' || ch === '0') out += 'S';
      else out += '-';
    }
    return out;
  }

  function cloneAnswersMap(answersMap) {
    var out = {};
    if (!answersMap || typeof answersMap !== 'object') return out;
    Object.keys(answersMap).forEach(function (k) {
      var v = answersMap[k];
      if (v && typeof v === 'object') {
        var sub = {};
        Object.keys(v).forEach(function (sk) {
          if (v[sk] !== undefined && v[sk] !== null && String(v[sk]).trim() !== '') {
            sub[sk] = String(v[sk]);
          }
        });
        if (Object.keys(sub).length) out[String(k)] = sub;
      } else if (v !== undefined && v !== null && String(v).trim() !== '') {
        out[String(k)] = String(v);
      }
    });
    return out;
  }

  function buildQuestionItems(qs, answersMap) {
    var list = Array.isArray(qs) ? qs : [];
    var ansObj = answersMap && typeof answersMap === 'object' ? answersMap : {};
    var items = [];
    var answeredCount = 0;
    var correctCount = 0;
    var wrongCount = 0;
    var unansweredCount = 0;
    var wrongQuestionNumbers = [];
    var unansweredQuestionNumbers = [];

    for (var qi = 0; qi < list.length; qi++) {
      var q = list[qi] || {};
      var qType = (q.type === 'tf' || q.type === 'short') ? q.type : 'mc';
      var rawAns = ansObj[qi] !== undefined ? ansObj[qi] : ansObj[String(qi)];
      var qText = sanitizeQuestionText(q.q || q.question || '', 240);

      if (qType === 'tf') {
        var corrRaw = normalizeTfCorrect(q.correct || q.dapan || '');
        var letters = ['A', 'B', 'C', 'D'].filter(function (L) { return q[L] || q[L.toLowerCase()]; });
        var userObj = (rawAns && typeof rawAns === 'object') ? rawAns : {};
        var cleanUserObj = {};
        var subResults = {};
        var subTexts = {};
        var hasAny = false;
        var allAnswered = letters.length > 0;
        var allRight = letters.length > 0;

        letters.forEach(function (L) {
          var pos = { A: 0, B: 1, C: 2, D: 3 }[L];
          var want = corrRaw[pos] === 'Đ' ? 'Đ' : (corrRaw[pos] === 'S' ? 'S' : '');
          var got = userObj[L] ? String(userObj[L]).toUpperCase().trim() : '';
          if (got === 'D') got = 'Đ';
          if (got) {
            hasAny = true;
            cleanUserObj[L] = got;
            var okSub = want ? (got === want) : null;
            subResults[L] = okSub;
            if (okSub === false) allRight = false;
          } else {
            allAnswered = false;
            allRight = false;
            subResults[L] = null;
          }
          subTexts[L] = sanitizeQuestionText(q[L] || q[L.toLowerCase()] || '', 110);
        });

        var tfStatus = 'unanswered';
        if (allAnswered) {
          answeredCount++;
          if (allRight) {
            correctCount++;
            tfStatus = 'correct';
          } else {
            wrongCount++;
            wrongQuestionNumbers.push(qi + 1);
            tfStatus = 'wrong';
          }
        } else if (hasAny) {
          tfStatus = 'partial';
          unansweredCount++;
          unansweredQuestionNumbers.push(qi + 1);
        } else {
          unansweredCount++;
          unansweredQuestionNumbers.push(qi + 1);
        }

        items.push({
          num: qi + 1,
          type: 'tf',
          q: qText,
          userAnswer: cleanUserObj,
          correctAnswer: corrRaw,
          subResults: subResults,
          subTexts: subTexts,
          isCorrect: allAnswered ? allRight : false,
          status: tfStatus
        });
      } else if (qType === 'short') {
        var userShort = (rawAns !== undefined && rawAns !== null) ? String(rawAns).trim() : '';
        var corrShort = String(q.correct || q.dapan || '').trim();
        var isRightShort = false;
        var shortStatus = 'unanswered';
        if (userShort) {
          answeredCount++;
          isRightShort = normNum(userShort) !== '' && normNum(userShort) === normNum(corrShort);
          if (isRightShort) {
            correctCount++;
            shortStatus = 'correct';
          } else {
            wrongCount++;
            wrongQuestionNumbers.push(qi + 1);
            shortStatus = 'wrong';
          }
        } else {
          unansweredCount++;
          unansweredQuestionNumbers.push(qi + 1);
        }
        items.push({
          num: qi + 1,
          type: 'short',
          q: qText,
          userAnswer: userShort,
          correctAnswer: corrShort,
          isCorrect: isRightShort,
          status: shortStatus
        });
      } else {
        var userMc = (rawAns !== undefined && rawAns !== null) ? String(rawAns).toUpperCase().trim() : '';
        var corrMc = String(q.ans || q.correct || q.dapan || '').toUpperCase().trim();
        var userTxt = userMc ? sanitizeQuestionText(q[userMc] || q[userMc.toLowerCase()] || '', 110) : '';
        var corrTxt = corrMc ? sanitizeQuestionText(q[corrMc] || q[corrMc.toLowerCase()] || '', 110) : '';
        var isRightMc = false;
        var mcStatus = 'unanswered';
        if (userMc) {
          answeredCount++;
          isRightMc = Boolean(corrMc) && userMc === corrMc;
          if (isRightMc) {
            correctCount++;
            mcStatus = 'correct';
          } else {
            wrongCount++;
            wrongQuestionNumbers.push(qi + 1);
            mcStatus = 'wrong';
          }
        } else {
          unansweredCount++;
          unansweredQuestionNumbers.push(qi + 1);
        }
        items.push({
          num: qi + 1,
          type: 'mc',
          q: qText,
          userAnswer: userMc,
          correctAnswer: corrMc,
          userAnswerText: userTxt,
          correctAnswerText: corrTxt,
          isCorrect: isRightMc,
          status: mcStatus
        });
      }
    }

    return {
      items: items,
      answeredCount: answeredCount,
      correctCount: correctCount,
      wrongCount: wrongCount,
      unansweredCount: unansweredCount,
      totalQuestions: list.length,
      wrongQuestionNumbers: wrongQuestionNumbers,
      unansweredQuestionNumbers: unansweredQuestionNumbers
    };
  }

  function normalizeEntry(raw, fallbackSafeKey) {
    if (!raw || typeof raw !== 'object') return null;
    var lessonKey = String(raw.lessonKey || fallbackSafeKey || '').trim();
    var safeKey = sanitizeLessonKey(raw.safeKey || fallbackSafeKey || lessonKey);
    if (!safeKey) return null;
    var history = Array.isArray(raw.history) ? raw.history.filter(function (h) {
      return h && typeof h === 'object' && Number(h.submittedAt) > 0;
    }).slice() : [];
    history.sort(function (a, b) { return Number(b.submittedAt || 0) - Number(a.submittedAt || 0); });
    if (history.length > MAX_HISTORY) history = history.slice(0, MAX_HISTORY);

    var latest = (raw.latestSubmission && typeof raw.latestSubmission === 'object' && Number(raw.latestSubmission.submittedAt) > 0)
      ? raw.latestSubmission
      : (history[0] || null);

    var bestScore = Number(raw.bestScore10 || 0);
    var bestCorrect = Number(raw.bestCorrectCount || 0);
    var attemptsCount = Math.max(Number(raw.attemptsCount || 0), history.length, latest ? Number(latest.attemptNo || 1) : 0);

    if (latest) {
      bestScore = Math.max(bestScore, Number(latest.score10 || 0));
      bestCorrect = Math.max(bestCorrect, Number(latest.correctCount || 0));
    }
    history.forEach(function (h) {
      bestScore = Math.max(bestScore, Number(h.score10 || 0));
      bestCorrect = Math.max(bestCorrect, Number(h.correctCount || 0));
    });

    var draft = (raw.draft && typeof raw.draft === 'object' && Number(raw.draft.updatedAt) > 0)
      ? raw.draft
      : null;

    var resetAt = Number(raw.resetAfterSubmitAt || 0);
    var status = String(raw.status || '');
    if (!status) {
      if (draft) status = 'in_progress';
      else if (latest && resetAt > Number(latest.submittedAt || 0)) status = 'retry';
      else if (latest) status = 'submitted';
      else status = 'in_progress';
    }

    var updatedAt = Math.max(
      Number(raw.updatedAt || 0),
      draft ? Number(draft.updatedAt || 0) : 0,
      latest ? Number(latest.submittedAt || 0) : 0,
      resetAt
    );

    return {
      lessonKey: lessonKey || safeKey,
      safeKey: safeKey,
      lessonName: String(raw.lessonName || ''),
      courseName: String(raw.courseName || ''),
      source: String(raw.source || 'baihoc'),
      totalQuestions: Number(raw.totalQuestions || (latest && latest.totalQuestions) || (draft && draft.totalQuestions) || 0),
      status: status,
      updatedAt: updatedAt,
      draft: draft,
      latestSubmission: latest,
      history: history,
      attemptsCount: attemptsCount,
      bestScore10: Number(bestScore.toFixed(2)),
      bestCorrectCount: bestCorrect,
      resetAfterSubmitAt: resetAt
    };
  }

  function mergeHistoryLists(listA, listB) {
    var map = {};
    var add = function (h) {
      if (!h || typeof h !== 'object' || !Number(h.submittedAt)) return;
      var k = String(h.submittedAt) + '_' + String(h.attemptNo || '') + '_' + String(h.correctCount || '');
      if (!map[k] || (Array.isArray(h.items) && (!map[k].items || !map[k].items.length))) {
        map[k] = h;
      }
    };
    (Array.isArray(listA) ? listA : []).forEach(add);
    (Array.isArray(listB) ? listB : []).forEach(add);
    var out = Object.keys(map).map(function (k) { return map[k]; });
    out.sort(function (a, b) { return Number(b.submittedAt || 0) - Number(a.submittedAt || 0); });
    if (out.length > MAX_HISTORY) out = out.slice(0, MAX_HISTORY);
    for (var i = MAX_HISTORY_WITH_ITEMS; i < out.length; i++) {
      if (out[i] && out[i].items) {
        var slim = Object.assign({}, out[i]);
        delete slim.items;
        out[i] = slim;
      }
    }
    return out;
  }

  function mergeEntry(localRaw, remoteRaw, safeKey) {
    var a = normalizeEntry(localRaw, safeKey);
    var b = normalizeEntry(remoteRaw, safeKey);
    if (!a) return b;
    if (!b) return a;

    var mergedHistory = mergeHistoryLists(a.history, b.history);
    var latestA = a.latestSubmission;
    var latestB = b.latestSubmission;
    var latest = null;
    if (latestA && latestB) {
      latest = Number(latestA.submittedAt || 0) >= Number(latestB.submittedAt || 0) ? latestA : latestB;
    } else {
      latest = latestA || latestB || mergedHistory[0] || null;
    }

    var resetAt = Math.max(Number(a.resetAfterSubmitAt || 0), Number(b.resetAfterSubmitAt || 0));
    var latestSubTs = latest ? Number(latest.submittedAt || 0) : 0;

    var draftA = a.draft;
    var draftB = b.draft;
    var draft = null;
    if (draftA && draftB) {
      draft = Number(draftA.updatedAt || 0) >= Number(draftB.updatedAt || 0) ? draftA : draftB;
    } else {
      draft = draftA || draftB;
    }
    if (draft && Number(draft.updatedAt || 0) <= Math.max(latestSubTs, resetAt)) {
      // Nếu draft cũ hơn cả lần nộp mới nhất hoặc lần bấm Làm lại mới nhất thì bỏ draft cũ
      if (Number(draft.updatedAt || 0) < Math.max(latestSubTs, resetAt)) {
        draft = null;
      }
    }

    var status = 'in_progress';
    if (draft) status = 'in_progress';
    else if (latest && resetAt > latestSubTs) status = 'retry';
    else if (latest) status = 'submitted';

    var newest = (Number(a.updatedAt || 0) >= Number(b.updatedAt || 0)) ? a : b;
    return normalizeEntry({
      lessonKey: newest.lessonKey || a.lessonKey || b.lessonKey,
      safeKey: safeKey,
      lessonName: newest.lessonName || a.lessonName || b.lessonName,
      courseName: newest.courseName || a.courseName || b.courseName,
      source: newest.source || a.source || b.source || 'baihoc',
      totalQuestions: Math.max(Number(a.totalQuestions || 0), Number(b.totalQuestions || 0)),
      status: status,
      updatedAt: Math.max(Number(a.updatedAt || 0), Number(b.updatedAt || 0), resetAt, latestSubTs, draft ? Number(draft.updatedAt || 0) : 0),
      draft: draft,
      latestSubmission: latest,
      history: mergedHistory,
      attemptsCount: Math.max(Number(a.attemptsCount || 0), Number(b.attemptsCount || 0), mergedHistory.length),
      bestScore10: Math.max(Number(a.bestScore10 || 0), Number(b.bestScore10 || 0)),
      bestCorrectCount: Math.max(Number(a.bestCorrectCount || 0), Number(b.bestCorrectCount || 0)),
      resetAfterSubmitAt: resetAt
    }, safeKey);
  }

  function mergeStoreData(localSnap, remoteSnap) {
    var a = (localSnap && typeof localSnap === 'object') ? localSnap : {};
    var b = (remoteSnap && typeof remoteSnap === 'object') ? remoteSnap : {};
    var aLessons = (a.lessons && typeof a.lessons === 'object') ? a.lessons : {};
    var bLessons = (b.lessons && typeof b.lessons === 'object') ? b.lessons : {};
    var allKeys = {};
    Object.keys(aLessons).forEach(function (k) { allKeys[k] = true; });
    Object.keys(bLessons).forEach(function (k) { allKeys[k] = true; });

    var lessons = {};
    Object.keys(allKeys).forEach(function (k) {
      var m = mergeEntry(aLessons[k], bLessons[k], k);
      if (m) lessons[k] = m;
    });

    return {
      version: 1,
      updatedAt: Math.max(Number(a.updatedAt || 0), Number(b.updatedAt || 0)),
      lessons: lessons
    };
  }

  function loadLocalSnapshot(acc) {
    var raw = readJson(storageKey(acc), null);
    return mergeStoreData({ version: 1, updatedAt: 0, lessons: {} }, raw || {});
  }

  function saveLocalSnapshot(acc, snap) {
    var norm = mergeStoreData({ version: 1, updatedAt: 0, lessons: {} }, snap || {});
    norm.updatedAt = Date.now();
    writeJson(storageKey(acc), norm);
    return norm;
  }

  function getLessonDisplayMode(entry) {
    if (!entry) return 'none';
    if (entry.draft && Number(entry.draft.updatedAt || 0) > 0) {
      return 'draft';
    }
    if (entry.latestSubmission && Number(entry.latestSubmission.submittedAt || 0) >= Number(entry.resetAfterSubmitAt || 0)) {
      return 'submitted';
    }
    return 'none';
  }

  function migrateLegacyDraftIfNeeded(lessonMeta, qs, acc) {
    var ls = getLS();
    if (!ls || !lessonMeta || !lessonMeta.lessonKey) return null;
    try {
      var raw = ls.getItem(LEGACY_DRAFT_PREFIX + lessonMeta.lessonKey);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.answers || typeof parsed.answers !== 'object') return null;
      if (!Object.keys(parsed.answers).length) return null;
      var ts = Number(parsed.t || Date.now());
      var evalDraft = buildQuestionItems(qs, parsed.answers);
      if (!evalDraft.answeredCount) return null;
      return {
        answers: cloneAnswersMap(parsed.answers),
        answeredCount: evalDraft.answeredCount,
        correctCount: evalDraft.correctCount,
        wrongCount: evalDraft.wrongCount,
        totalQuestions: evalDraft.totalQuestions,
        wrongQuestionNumbers: evalDraft.wrongQuestionNumbers,
        items: evalDraft.items,
        updatedAt: ts
      };
    } catch (e) {
      return null;
    }
  }

  function saveDraft(lessonMeta, qs, answersMap, accountKey) {
    var acc = resolveAcc(accountKey);
    var safeKey = sanitizeLessonKey(lessonMeta && lessonMeta.lessonKey);
    if (!safeKey) return null;

    var snap = loadLocalSnapshot(acc);
    var existing = snap.lessons[safeKey] || null;
    var nowTs = Date.now();
    var cleanAnswers = cloneAnswersMap(answersMap);
    var built = buildQuestionItems(qs, cleanAnswers);

    if (built.answeredCount === 0) {
      if (existing && existing.draft) {
        existing.draft = null;
        existing.updatedAt = nowTs;
        existing.status = existing.latestSubmission ? (Number(existing.resetAfterSubmitAt || 0) > Number(existing.latestSubmission.submittedAt || 0) ? 'retry' : 'submitted') : 'in_progress';
        snap.lessons[safeKey] = normalizeEntry(existing, safeKey);
        saveLocalSnapshot(acc, snap);
        scheduleCloudPush(acc, 800);
      }
      return snap.lessons[safeKey] || null;
    }

    var draftObj = {
      answers: cleanAnswers,
      answeredCount: built.answeredCount,
      correctCount: built.correctCount,
      wrongCount: built.wrongCount,
      totalQuestions: built.totalQuestions,
      wrongQuestionNumbers: built.wrongQuestionNumbers,
      items: built.items,
      updatedAt: nowTs
    };

    var updated = normalizeEntry(Object.assign({}, existing || {}, {
      lessonKey: String(lessonMeta.lessonKey || safeKey),
      safeKey: safeKey,
      lessonName: String((lessonMeta && lessonMeta.lessonName) || (existing && existing.lessonName) || ''),
      courseName: String((lessonMeta && lessonMeta.courseName) || (existing && existing.courseName) || ''),
      source: String((lessonMeta && lessonMeta.source) || (existing && existing.source) || 'baihoc'),
      totalQuestions: built.totalQuestions,
      status: 'in_progress',
      updatedAt: nowTs,
      draft: draftObj
    }), safeKey);

    snap.lessons[safeKey] = updated;
    saveLocalSnapshot(acc, snap);

    if (isCloudSyncAllowed(acc)) {
      scheduleCloudPush(acc, 800);
    }
    return updated;
  }

  function recordSubmission(lessonMeta, qs, answersMap, evalResult, accountKey) {
    var acc = resolveAcc(accountKey);
    var safeKey = sanitizeLessonKey(lessonMeta && lessonMeta.lessonKey);
    if (!safeKey) return { submission: null, isDuplicate: false, entry: null };

    var snap = loadLocalSnapshot(acc);
    var existing = snap.lessons[safeKey] || null;
    var nowTs = Date.now();
    var cleanAnswers = cloneAnswersMap(answersMap);
    var built = buildQuestionItems(qs, cleanAnswers);

    var totalQ = Number((evalResult && evalResult.total) || built.totalQuestions || (Array.isArray(qs) ? qs.length : 0));
    var correctCnt = Number((evalResult && evalResult.correct !== undefined) ? evalResult.correct : built.correctCount);
    var answeredCnt = Number((evalResult && evalResult.answered !== undefined) ? evalResult.answered : built.answeredCount);
    var wrongNumbers = Array.isArray(evalResult && evalResult.wrongNumbers)
      ? evalResult.wrongNumbers.slice()
      : built.wrongQuestionNumbers;
    var unansNumbers = Array.isArray(evalResult && evalResult.unansweredNumbers)
      ? evalResult.unansweredNumbers.slice()
      : built.unansweredQuestionNumbers;
    var wrongCnt = (evalResult && evalResult.wrongCount !== undefined)
      ? Number(evalResult.wrongCount)
      : built.wrongCount;
    var unansCnt = (evalResult && evalResult.unansweredCount !== undefined)
      ? Number(evalResult.unansweredCount)
      : built.unansweredCount;
    var score10 = totalQ > 0 ? Number(((correctCnt / totalQ) * 10).toFixed(2)) : 0;
    var passed = (evalResult && evalResult.passed !== undefined)
      ? Boolean(evalResult.passed)
      : (totalQ > 0 ? correctCnt >= Math.ceil(totalQ * 0.9) : false);

    // Chống trùng lặp nếu học sinh bấm nộp đúp trong 4 giây với cùng đáp án
    if (existing && existing.latestSubmission) {
      var prev = existing.latestSubmission;
      if ((nowTs - Number(prev.submittedAt || 0)) < 4000 &&
          JSON.stringify(prev.answers || {}) === JSON.stringify(cleanAnswers)) {
        return { submission: prev, isDuplicate: true, entry: existing };
      }
    }

    var attemptNo = Number((existing && existing.attemptsCount) || 0) + 1;
    var submission = {
      submittedAt: nowTs,
      attemptNo: attemptNo,
      answeredCount: answeredCnt,
      correctCount: correctCnt,
      wrongCount: wrongCnt,
      unansweredCount: unansCnt,
      totalQuestions: totalQ,
      score10: score10,
      passed: passed,
      wrongQuestionNumbers: wrongNumbers,
      unansweredQuestionNumbers: unansNumbers,
      answers: cleanAnswers,
      items: built.items
    };

    var nextHistory = mergeHistoryLists([submission], existing ? existing.history : []);

    var updated = normalizeEntry({
      lessonKey: String(lessonMeta.lessonKey || safeKey),
      safeKey: safeKey,
      lessonName: String((lessonMeta && lessonMeta.lessonName) || (existing && existing.lessonName) || ''),
      courseName: String((lessonMeta && lessonMeta.courseName) || (existing && existing.courseName) || ''),
      source: String((lessonMeta && lessonMeta.source) || (existing && existing.source) || 'baihoc'),
      totalQuestions: totalQ,
      status: 'submitted',
      updatedAt: nowTs,
      draft: null,
      latestSubmission: submission,
      history: nextHistory,
      attemptsCount: attemptNo,
      bestScore10: Math.max(Number((existing && existing.bestScore10) || 0), score10),
      bestCorrectCount: Math.max(Number((existing && existing.bestCorrectCount) || 0), correctCnt),
      resetAfterSubmitAt: Number((existing && existing.resetAfterSubmitAt) || 0)
    }, safeKey);

    snap.lessons[safeKey] = updated;
    saveLocalSnapshot(acc, snap);

    if (isCloudSyncAllowed(acc)) {
      pushToCloud(acc, { immediate: true });
    }
    return { submission: submission, isDuplicate: false, entry: updated };
  }

  function markRetryReset(lessonKey, accountKey) {
    var acc = resolveAcc(accountKey);
    var safeKey = sanitizeLessonKey(lessonKey);
    if (!safeKey) return null;

    var ls = getLS();
    if (ls) {
      try { ls.removeItem(LEGACY_DRAFT_PREFIX + lessonKey); } catch (e) {}
    }

    var snap = loadLocalSnapshot(acc);
    var existing = snap.lessons[safeKey] || null;
    if (!existing) return null;

    var nowTs = Date.now();
    var updated = normalizeEntry(Object.assign({}, existing, {
      draft: null,
      resetAfterSubmitAt: nowTs,
      updatedAt: nowTs,
      status: existing.latestSubmission ? 'retry' : 'in_progress'
    }), safeKey);

    snap.lessons[safeKey] = updated;
    saveLocalSnapshot(acc, snap);

    if (isCloudSyncAllowed(acc)) {
      scheduleCloudPush(acc, 300);
    }
    return updated;
  }

  function getLessonState(lessonMetaOrKey, qs, accountKey) {
    var lessonKey = (lessonMetaOrKey && typeof lessonMetaOrKey === 'object')
      ? lessonMetaOrKey.lessonKey
      : String(lessonMetaOrKey || '');
    var acc = resolveAcc(accountKey);
    var safeKey = sanitizeLessonKey(lessonKey);
    if (!safeKey) return { mode: 'none', entry: null, draft: null, latestSubmission: null };

    var snap = loadLocalSnapshot(acc);
    var entry = snap.lessons[safeKey] || null;

    if (!entry && Array.isArray(qs) && qs.length > 0) {
      var migratedDraft = migrateLegacyDraftIfNeeded(
        (lessonMetaOrKey && typeof lessonMetaOrKey === 'object') ? lessonMetaOrKey : { lessonKey: lessonKey },
        qs,
        acc
      );
      if (migratedDraft) {
        entry = saveDraft(
          (lessonMetaOrKey && typeof lessonMetaOrKey === 'object') ? lessonMetaOrKey : { lessonKey: lessonKey },
          qs,
          migratedDraft.answers,
          acc
        );
      }
    }

    var mode = getLessonDisplayMode(entry);
    return {
      mode: mode,
      entry: entry,
      draft: entry ? entry.draft : null,
      latestSubmission: entry ? entry.latestSubmission : null
    };
  }

  function scheduleCloudPush(accountKey, delayMs) {
    var acc = resolveAcc(accountKey);
    if (!isCloudSyncAllowed(acc)) return;
    _dirtyAccounts[acc] = true;
    if (_pushTimers[acc]) {
      clearTimeout(_pushTimers[acc]);
      delete _pushTimers[acc];
    }
    var wait = (typeof delayMs === 'number' && delayMs >= 0) ? delayMs : 800;
    if (wait === 0) {
      pushToCloud(acc);
      return;
    }
    _pushTimers[acc] = setTimeout(function () {
      delete _pushTimers[acc];
      pushToCloud(acc);
    }, wait);
  }

  function buildCloudPayload(acc) {
    var snap = loadLocalSnapshot(acc);
    return {
      version: 1,
      updatedAt: snap.updatedAt || Date.now(),
      lessons: snap.lessons || {}
    };
  }

  function pushToCloud(accountKey, opts) {
    var acc = resolveAcc(accountKey);
    if (!isCloudSyncAllowed(acc)) return Promise.resolve(false);
    if (_pushTimers[acc]) {
      clearTimeout(_pushTimers[acc]);
      delete _pushTimers[acc];
    }
    _dirtyAccounts[acc] = false;
    var payload = buildCloudPayload(acc);
    var useKeepalive = Boolean(opts && opts.keepalive);

    if (!useKeepalive) {
      try {
        if (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length && typeof firebase.database === 'function') {
          return firebase.database().ref('profiles/' + acc + '/practiceProgress').set(payload)
            .then(function () { return true; })
            .catch(function () {
              _dirtyAccounts[acc] = true;
              return false;
            });
        }
      } catch (e) {}
    }

    if (typeof fetch !== 'function') return Promise.resolve(false);
    try {
      var fetchOpts = {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      };
      if (useKeepalive) fetchOpts.keepalive = true;
      return fetch(RTDB_BASE + '/profiles/' + encodeURIComponent(acc) + '/practiceProgress.json', fetchOpts)
        .then(function (r) {
          var ok = Boolean(r && r.ok);
          if (!ok) _dirtyAccounts[acc] = true;
          return ok;
        })
        .catch(function () {
          _dirtyAccounts[acc] = true;
          return false;
        });
    } catch (e) {
      _dirtyAccounts[acc] = true;
      return Promise.resolve(false);
    }
  }

  function flushCloudPush(accountKey) {
    var acc = resolveAcc(accountKey);
    if (!isCloudSyncAllowed(acc)) return Promise.resolve(false);
    if (_pushTimers[acc] || _dirtyAccounts[acc]) {
      return pushToCloud(acc, { keepalive: true });
    }
    return Promise.resolve(false);
  }

  function fetchNode(accKey) {
    try {
      if (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length && typeof firebase.database === 'function') {
        return firebase.database().ref('profiles/' + accKey + '/practiceProgress').once('value')
          .then(function (snap) { return snap ? snap.val() : null; })
          .catch(function () { return null; });
      }
    } catch (e) {}

    if (typeof fetch !== 'function') return Promise.resolve(null);
    return fetch(RTDB_BASE + '/profiles/' + encodeURIComponent(accKey) + '/practiceProgress.json')
      .then(function (r) { return (r && r.ok) ? r.json() : null; })
      .catch(function () { return null; });
  }

  function snapshotComparable(snap) {
    return JSON.stringify((snap && snap.lessons) || {});
  }

  function syncFromCloud(accountKey) {
    var acc = resolveAcc(accountKey);
    if (!isCloudSyncAllowed(acc)) {
      return Promise.resolve({ synced: false, changed: false, accountKey: acc });
    }
    var candidates = getCandidateAccountKeys(acc);
    if (!candidates.length) candidates = [acc];

    return Promise.all(candidates.map(fetchNode)).then(function (remoteNodes) {
      var remoteMerged = { version: 1, updatedAt: 0, lessons: {} };
      remoteNodes.forEach(function (node) {
        if (node && typeof node === 'object') {
          remoteMerged = mergeStoreData(remoteMerged, node);
        }
      });

      var localNow = loadLocalSnapshot(acc);
      var merged = mergeStoreData(localNow, remoteMerged);
      var localStr = snapshotComparable(localNow);
      var remoteStr = snapshotComparable(remoteMerged);
      var mergedStr = snapshotComparable(merged);

      var changed = localStr !== mergedStr;
      var needPushBack = mergedStr !== remoteStr && Object.keys(merged.lessons).length > 0;

      if (changed) {
        saveLocalSnapshot(acc, merged);
      }
      if (needPushBack) {
        pushToCloud(acc);
      }
      return {
        synced: true,
        changed: changed,
        pushedBack: needPushBack,
        accountKey: acc,
        data: merged
      };
    }).catch(function () {
      return { synced: false, changed: false, accountKey: acc };
    });
  }

  function startLifecycle() {
    if (_lifecycleStarted) return;
    _lifecycleStarted = true;
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') {
          flushCloudPush();
        }
      });
    }
    if (typeof root !== 'undefined' && typeof root.addEventListener === 'function') {
      root.addEventListener('pagehide', function () {
        flushCloudPush();
      });
      root.addEventListener('online', function () {
        Object.keys(_dirtyAccounts).forEach(function (acc) {
          if (_dirtyAccounts[acc]) pushToCloud(acc);
        });
      });
    }
  }

  startLifecycle();

  var api = {
    STORAGE_PREFIX: STORAGE_PREFIX,
    RTDB_BASE: RTDB_BASE,
    normalizeAccountKey: normalizeAccountKey,
    getCandidateAccountKeys: getCandidateAccountKeys,
    isCloudSyncAllowed: isCloudSyncAllowed,
    sanitizeLessonKey: sanitizeLessonKey,
    sanitizeQuestionText: sanitizeQuestionText,
    normNum: normNum,
    buildQuestionItems: buildQuestionItems,
    mergeStoreData: mergeStoreData,
    getLessonDisplayMode: getLessonDisplayMode,
    loadLocalSnapshot: loadLocalSnapshot,
    saveDraft: saveDraft,
    recordSubmission: recordSubmission,
    markRetryReset: markRetryReset,
    getLessonState: getLessonState,
    pushToCloud: pushToCloud,
    flushCloudPush: flushCloudPush,
    syncFromCloud: syncFromCloud
  };

  if (typeof root !== 'undefined') {
    root.VlxtPracticeProgressStore = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
