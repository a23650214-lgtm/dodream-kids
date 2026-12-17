/* =========================================================
   토익 900 스파르타 달력 - 동작 코드
   1. 날짜 도우미        5. 타이머
   2. 9주 일정(plan)     6. 달력 + 오른쪽 패널
   3. 저장(localStorage) 7. 기록 보기(그래프)
   4. 공부시간 계산      8. 내보내기/불러오기, 테마, 시작
   ========================================================= */
'use strict';

/* ===== 1. 날짜 도우미 ===== */
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const isKey = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const md = s => { const d = parseKey(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const START = new Date(2026, 11, 21), EXAM = new Date(2027, 1, 21);
const WD = ['월', '화', '수', '목', '금'];
const OFF = new Set(['2026-12-25', '2027-01-07', '2027-01-08']);

/* 하루 목표 공부시간(분): 12/27까지 2시간, 12/28부터 3시간 */
const goalMin = id => (id < '2026-12-28' ? 120 : 180);

/* 과목 */
const SUBJ = [['vocab', '단어'], ['lc', 'LC'], ['rc', 'RC'], ['mock', '실전 모의고사'], ['lecture', '강의'], ['review', '오답정리']];
const SNAME = Object.fromEntries(SUBJ);

/* 시간 표시: 4980초 → "1:23", 긴 표시 → "1시간 23분" */
const fmtHM = sec => { const m = Math.floor(sec / 60); return `${Math.floor(m / 60)}:${pad(m % 60)}`; };
const fmtHMS = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
const fmtLong = sec => { const m = Math.round(sec / 60), h = Math.floor(m / 60); return h ? `${h}시간 ${m % 60}분` : `${m}분`; };
const fmtClock = ts => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/* ===== 2. 9주 일정 (기존 달력 로직 그대로) ===== */
const dOf = k => new Date(START.getFullYear(), START.getMonth(), START.getDate() + Math.floor(k / 5) * 7 + k % 5);
const PH = { 0: ['진단', '#5b6670'], 1: ['기본기', '#2e6f8e'], 5: ['실전', '#e3120b'], 8: ['마무리', '#121212'] };
const phaseOf = w => (w === 0 ? PH[0] : w <= 4 ? PH[1] : w <= 7 ? PH[5] : PH[8]);

/* 단어 일정: 휴무일 빼고 하루 1 Day씩 1회독 → 남은 날 2회독 → 마지막 날 별표 단어 */
const voca = {};
{
  let n = 1;
  for (let w = 0; w < 9; w++) for (let d = 0; d < 5; d++) {
    const k = w * 5 + d;
    if (k === 0 || OFF.has(key(dOf(k)))) continue;
    if (n <= 30) { voca[k] = `[아침] 기출 보카 Day ${n} 외우기 + 어제 Day 감독 시험 (Claude에게 사진 보내기)`; n++; }
  }
  const rest = [];
  for (let w = 0; w < 9; w++) for (let d = 0; d < 5; d++) { const k = w * 5 + d; if (k > 0 && !voca[k] && !OFF.has(key(dOf(k)))) rest.push(k); }
  const last = rest.pop();
  rest.forEach((k, i) => { const a = Math.floor(i * 30 / rest.length) + 1, b = Math.floor((i + 1) * 30 / rest.length); voca[k] = `[아침] 기출 보카 2회독 Day ${a}${b > a ? '~' + b : ''} (모르는 단어에 별표)`; });
  voca[last] = '[아침] 기출 보카: 별표 친 단어만 훑기';
}

function plan(w, d) {
  const k = w * 5 + d, date = new Date(START.getFullYear(), START.getMonth(), START.getDate() + w * 7 + d);
  let title = '', tasks = [], mock = false, alert = null;
  if (OFF.has(key(date))) return { k, w, d, date, id: key(date), title: '개인 일정 · 휴무', tasks: [], mock: false, alert: false, off: true, time: '오늘은 미션 없음. 빠진 미션은 앞뒤 날로 옮겨 놨어요.' };
  const shadow = '[아침] LC 쉐도잉 15분 (전날 푼 스크립트)';
  if (w === 0) {
    const L = [
      ['진단 모의고사', ['Vol.5 Test 1 LC+RC 실전 2시간 (시간 재고 쉬지 않기)', '채점하고 아래에 LC·RC 맞은 개수 기록', '틀린 번호 표시만 해두기'], 1],
      ['LC 오답', ['Test 1 LC 오답: 스크립트 보면서 틀린 문항 3번씩 다시 듣기', '서아쌤의 비밀과외 1편 보기 (공부법)']],
      ['Part 5·6 오답', ['Test 1 Part 5·6 오답: 틀린 이유를 한 줄씩 적기', '서아쌤 문법 강의 1편']],
      ['Part 7 오답', ['Test 1 Part 7 오답: 정답 근거 문장에 밑줄', '약점 파트 1~2개 골라서 메모에 쓰기']],
      ['성탄절 · 보충', ['이번 주 밀린 미션 처리', '보카 Day 1~4 누적 테스트']]];
    title = L[d][0]; tasks = [...L[d][1]]; mock = !!L[d][2];
    if (d > 0 && d < 4) tasks.push(voca[k].replace('[아침] ', ''));
  } else if (w <= 4) {
    const T = w + 1;
    const L = [
      [`Test ${T} LC`, [`[저녁] Test ${T} LC 풀기 (45분, 실전처럼)`, '[저녁] 채점 + 서아쌤 강의 1편']],
      ['LC 받아쓰기', [`[저녁] Test ${T} Part 2·3 틀린 문항 받아쓰기`, '[저녁] Part 3 스크립트 소리 내서 따라 읽기']],
      [`Test ${T} Part 5·6`, [`[저녁] Test ${T} Part 5·6 풀기 (20분 제한)`, '[저녁] 해설 정독 + 서아쌤 문법 강의 1편']],
      [`Test ${T} Part 7`, [`[저녁] Test ${T} Part 7 풀기 (55분 제한)`, '[저녁] 틀린 문제 정답 근거 문장 찾기']],
      ['주간 정리', ['[저녁] 이번 주 오답노트 정리', '[저녁] 이번 주 보카 5개 Day 누적 테스트', '[저녁] Part 4 쉐도잉 20분']]];
    title = L[d][0]; tasks = [voca[k], shadow, ...L[d][1]];
    if (key(date) === '2027-01-01') title = '신정 · ' + title;
    if (key(date) === '2027-01-04') { alert = '[접수] 2/21 제590회 정기접수 시작, 오늘 바로 접수'; }
    if (key(date) === '2027-01-06') { title = 'Test 3 RC 전체'; tasks.push('[저녁+] Test 3 Part 7(55분)도 오늘 풀기 (1/7 몫 당겨오기)', '[저녁+] Part 7 틀린 문제 근거 문장 찾기'); }
    if (key(date) === '2027-01-11') { tasks.push('[저녁+] 지난주 오답노트 + 보카 누적 테스트 (1/8 몫)'); }
    if (key(date) === '2026-12-28') tasks.push('[저녁+] 보카 Day 1~3 누적 테스트 + 지난주 밀린 것 (12/25 몫)');
  } else if (w <= 7) {
    const P = { 5: [6, 7], 6: [8, 9], 7: [10, null] }[w]; const [A, B] = P;
    const L = [
      [`Test ${A} 실전`, [`[저녁] Test ${A} LC+RC 실전 2시간 (쉬지 않기)`, '[저녁] 채점 후 점수 기록'], 1],
      [`Test ${A} LC 오답`, [`[저녁] Test ${A} LC 오답 받아쓰기 + 쉐도잉`]],
      w === 7 ? ['약점 집중', ['[저녁] 약점 파트만: Test 2~5의 같은 파트 다시 풀기', '[저녁] 서아쌤 약점 파트 강의']]
        : [`Test ${A} RC 오답`, [`[저녁] Test ${A} RC 오답 + 근거 문장 표시`, '[저녁] 서아쌤 약점 파트 강의']],
      w === 7 ? ['Test 1 재측정', ['[저녁] Test 1 다시 실전 2시간 (진단 점수와 비교)', '[저녁] 채점 후 점수 기록'], 1]
        : [`Test ${B} 실전`, [`[저녁] Test ${B} LC+RC 실전 2시간`, '[저녁] 채점 후 점수 기록'], 1],
      ['오답 몰아보기', [w === 7 ? '[저녁] Test 10·Test 1 오답 전체 정리' : `[저녁] Test ${B} 오답 전체`, '[저녁] 주간 오답노트 정리']]];
    title = L[d][0]; tasks = [voca[k], shadow, ...L[d][1]]; mock = !!L[d][2];
  } else {
    const L = [
      ['LC 오답노트', ['[저녁] 오답노트 LC 전체 1회독', '[저녁] 틀렸던 Part 2 문항 다시 듣기']],
      ['RC 오답노트', ['[저녁] 오답노트 RC 전체 1회독', '[저녁] Part 5 오답 문법 포인트 정리']],
      ['최종 리허설', ['[저녁] 점수가 가장 낮았던 테스트를 다시 실전 2시간', '[저녁] 채점 후 점수 기록'], 1],
      ['최종 점검', ['[저녁] 리허설 오답만 확인', '[저녁] 보카 별표 단어 최종 테스트']],
      ['시험 이틀 전', ['[저녁] LC 쉐도잉 30분만 하고 끝', '[저녁] 준비물 챙기기: 신분증, 연필, 지우개, 손목시계', '[저녁] 수험번호·고사장 위치 확인, 일찍 자기']]];
    title = L[d][0]; tasks = [voca[k], ...L[d][1]]; mock = !!L[d][2];
    if (d < 4) tasks.splice(1, 0, shadow);
  }
  if (alert) tasks.unshift(alert);
  const time = w === 0 ? '퇴근 후 2시간 (9시~5시 근무 주간) · 목표 순공 2시간' : '아침 1시간 + 퇴근 후 2시간 (10시~4시 근무) · 목표 순공 3시간';
  return { k, w, d, date, id: key(date), title, tasks, mock, alert: !!alert, time };
}
const DAYS = []; for (let w = 0; w < 9; w++) for (let d = 0; d < 5; d++) DAYS.push(plan(w, d));
const BY = Object.fromEntries(DAYS.map(x => [x.id, x]));
const RETEST_ID = DAYS[7 * 5 + 3].id; // 7주차 목요일 Test 1 재측정
const mockLabel = x => (x.w === 0 ? 'Test 1 진단' : x.title);

/* 파트별 문항 수: LC = Part 1~4 (100문항), RC = Part 5~7 (100문항) */
const PARTS = [['p1', 'Part 1', 6], ['p2', 'Part 2', 25], ['p3', 'Part 3', 39], ['p4', 'Part 4', 30], ['p5', 'Part 5', 30], ['p6', 'Part 6', 16], ['p7', 'Part 7', 54]];
const PMAX = Object.fromEntries(PARTS.map(([k, , m]) => [k, m]));
const SEC_PARTS = { lc: ['p1', 'p2', 'p3', 'p4'], rc: ['p5', 'p6', 'p7'] };
const partVal = (s, pk) => { const n = parseInt((s.parts || {})[pk], 10); return Number.isFinite(n) && n >= 0 && n <= PMAX[pk] ? n : null; };
/* LC 또는 RC 맞은 개수: 파트를 다 입력하면 합계, 예전 방식(LC/RC 합계만) 기록도 읽어요 */
function secScore(s, sec) {
  const v = SEC_PARTS[sec].map(pk => partVal(s, pk));
  if (v.some(n => n !== null)) return v.every(n => n !== null) ? v.reduce((a, b) => a + b, 0) : null;
  const n = parseInt(s[sec], 10); return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
}
const pctTxt = (n, m) => (n === null ? '-' : Math.round(n / m * 100) + '%');

/* ===== 3. 저장 (localStorage) =====
   state = {
     days:     { '2026-12-21': { checks:[true,false], parts:{p1:'5',...,p7:'40'} } },
     words:    [ { id, date:'입력한 날', day:보카 Day 번호, en:'단어', ko:'뜻', star:틀린 적 있으면 true, wrong:틀린 횟수 } ],
     quizzes:  [ { id, date, kind:'daily|weekly|review|final', label, total, correct(1차), passed, rounds, at } ],
     sessions: [ { id, date:'2026-12-21', subject:'lc', sec:3600, start, end, manual } ],
     timer:    null 또는 { subject, date, startedAt, pausedAt, pausedTotal },
     lastExport: 마지막 백업 시각
   } */
const STORE = 'toeic900_app_v1';
const blank = () => ({ version: 1, days: {}, sessions: [], words: [], quizzes: [], timer: null, lastExport: null });
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const validSession = x => x && isKey(x.date) && SNAME[x.subject] && typeof x.sec === 'number' && x.sec > 0 && x.sec < 86400;
const validTimer = t => t && SNAME[t.subject] && isKey(t.date) && typeof t.startedAt === 'number' && typeof t.pausedTotal === 'number';

function normalize(s) {
  const out = blank();
  if (s.days && typeof s.days === 'object') {
    for (const k in s.days) {
      const v = s.days[k];
      if (!isKey(k) || !v || typeof v !== 'object') continue;
      const parts = {};
      if (v.parts && typeof v.parts === 'object') for (const [pk] of PARTS) if (v.parts[pk] !== undefined && v.parts[pk] !== '') parts[pk] = String(v.parts[pk]);
      out.days[k] = { checks: Array.isArray(v.checks) ? v.checks.map(Boolean) : [], parts, lc: String(v.lc || ''), rc: String(v.rc || '') };
    }
  }
  if (Array.isArray(s.sessions)) out.sessions = s.sessions.filter(validSession).map(x => ({ ...x, id: x.id || newId() }));
  if (Array.isArray(s.words)) out.words = s.words.filter(w => w && typeof w === 'object').map(w => ({ id: w.id || newId(), date: isKey(w.date) ? w.date : '', day: Math.max(1, Math.min(30, parseInt(w.day, 10) || 1)), en: String(w.en || ''), ko: String(w.ko || ''), star: !!w.star, wrong: +w.wrong || 0 }));
  if (Array.isArray(s.quizzes)) out.quizzes = s.quizzes.filter(q => q && isKey(q.date) && typeof q.total === 'number');
  if (validTimer(s.timer)) out.timer = s.timer;
  if (typeof s.lastExport === 'number') out.lastExport = s.lastExport;
  return out;
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(STORE)); if (s && typeof s === 'object') return normalize(s); } catch (e) { /* 무시 */ }
  // 예전 달력(같은 주소에서 열었던 경우)의 체크 기록을 옮겨 오기
  const s = blank();
  try { const old = JSON.parse(localStorage.getItem('toeic900') || 'null'); if (old && typeof old === 'object') return normalize({ days: old }); } catch (e) { /* 무시 */ }
  return s;
}
let state = load();
let saveFailed = false;
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); saveFailed = false; }
  catch (e) { saveFailed = true; flash('저장 실패! 지금 바로 "JSON 내보내기"로 백업하세요.'); }
}
const EMPTY = { checks: [], parts: {}, lc: '', rc: '' };
const get = id => state.days[id] || EMPTY;                               // 읽기용
const st = id => state.days[id] || (state.days[id] = { checks: [], parts: {}, lc: '', rc: '' }); // 쓰기용

let flashTimer;
function flash(t) { const e = document.getElementById('saved'); if (e) { e.textContent = t; clearTimeout(flashTimer); flashTimer = setTimeout(() => { e.textContent = ''; }, 4000); } }

/* ===== 4. 오늘 날짜 + 공부시간 계산 ===== */
let TODAY, today0;
function refreshToday() { const n = new Date(); TODAY = key(n); today0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
refreshToday();

function elapsedMs(t = state.timer, now = Date.now()) {
  if (!t) return 0;
  return Math.max(0, (t.pausedAt || now) - t.startedAt - t.pausedTotal);
}
/* 그날 순수 공부시간(초): 저장된 세션 + 지금 돌아가는 타이머 */
function daySec(id) {
  let s = 0;
  for (const x of state.sessions) if (x.date === id) s += x.sec;
  if (state.timer && state.timer.date === id) s += Math.floor(elapsedMs() / 1000);
  return s;
}
const doneCount = x => x.tasks.filter((_, i) => get(x.id).checks[i]).length;
const status = x => { if (x.off) return 'off'; const c = doneCount(x); if (c === x.tasks.length) return 'done'; if (x.date < today0) return 'fail'; return ''; };
const timeMiss = x => !x.off && x.date < today0 && daySec(x.id) < goalMin(x.id) * 60;

/* ===== 5. 타이머 ===== */
const $ = id => document.getElementById(id);
$('tmSubj').innerHTML = SUBJ.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');

function timerStart() {
  if (state.timer) return;
  state.timer = { subject: $('tmSubj').value, date: key(new Date()), startedAt: Date.now(), pausedAt: null, pausedTotal: 0 };
  save(); tick(); renderCal(); if (sel === TODAY) renderPanel();
}
function timerPause() {
  const t = state.timer; if (!t) return;
  if (t.pausedAt) { t.pausedTotal += Date.now() - t.pausedAt; t.pausedAt = null; } // 재개
  else t.pausedAt = Date.now();                                                   // 일시정지
  save(); tick();
}
/* 타이머는 숫자를 세지 않아요.
   시작 시각(startedAt)·일시정지 시각(pausedAt)·일시정지 합계(pausedTotal)만 저장하고,
   화면에 보여줄 때마다 "지금 - 시작 - 일시정지 시간"으로 계산해요.
   그래서 화면을 끄거나 브라우저를 닫아도 시간은 계속 가요. */
const LONG_SEC = 5 * 3600;
function timerStop() {
  const t = state.timer; if (!t) return;
  const now = Date.now(), sec = Math.floor(elapsedMs(t, now) / 1000);
  if (sec < 60) {
    if (!confirm(`순수 시간이 1분이 안 돼요 (${sec}초).\n그래도 기록할까요?\n\n[취소]를 누르면 이 타이머는 기록하지 않고 버려요.`)) { state.timer = null; save(); tick(); all(); return; }
  } else if (sec > LONG_SEC) {
    openLongFix(); return; // 5시간 넘음 → 실제 공부시간을 직접 입력
  }
  if (sec > 0) state.sessions.push({ id: newId(), date: t.date, subject: t.subject, sec, start: t.startedAt, end: now, manual: false });
  state.timer = null;
  save(); tick(); all();
  flash(`${md(t.date)} ${SNAME[t.subject]} ${fmtLong(sec)} 기록했어요.`);
}
$('tmStart').addEventListener('click', timerStart);
$('tmPause').addEventListener('click', timerPause);
$('tmStop').addEventListener('click', timerStop);

/* 5시간 넘게 켜진 타이머: "종료를 깜빡했나요?" 창 */
function openLongFix() {
  const t = state.timer; if (!t || !$('fix').hidden) return;
  const sec = Math.floor(elapsedMs() / 1000);
  $('fixBox').innerHTML = `<p class="qlabel">순수 공부시간 타이머</p>
    <h3 class="fixh">종료를 깜빡했나요?</h3>
    <p class="fixp">${md(t.date)} ${fmtClock(t.startedAt)}에 시작한 <b>${SNAME[t.subject]}</b> 타이머가 <b>${fmtLong(sec)}</b>째 켜져 있어요.<br>실제로 공부한 시간을 입력하세요.</p>
    <div class="fixin">
      <label><span class="pin"><input id="fixH" type="number" inputmode="numeric" min="0" max="16" placeholder="0"><em>시간</em></span></label>
      <label><span class="pin"><input id="fixM" type="number" inputmode="numeric" min="0" max="59" placeholder="0"><em>분</em></span></label>
    </div>
    <div class="qact"><button type="button" class="primary" data-fix="save">이 시간으로 기록하고 종료</button></div>
    <div class="qact"><button type="button" data-fix="keep">아직 공부 중이에요</button><button type="button" data-fix="drop">기록 없이 끄기</button></div>`;
  $('fix').hidden = false; document.body.classList.add('noscroll');
  setTimeout(() => $('fixH').focus(), 30);
}
function closeLongFix() { $('fix').hidden = true; document.body.classList.remove('noscroll'); }
$('fix').addEventListener('click', e => {
  const b = e.target.closest('[data-fix]'); if (!b) return;
  const t = state.timer; if (!t) return closeLongFix();
  const act = b.dataset.fix;
  if (act === 'save') {
    const sec = ((parseInt($('fixH').value, 10) || 0) * 60 + (parseInt($('fixM').value, 10) || 0)) * 60;
    if (sec <= 0 || sec > 16 * 3600) { alert('1분 ~ 16시간 사이로 넣어 주세요.'); return; }
    state.sessions.push({ id: newId(), date: t.date, subject: t.subject, sec, start: t.startedAt, end: t.startedAt + sec * 1000, manual: false, fixed: true });
    state.timer = null; save(); closeLongFix(); tick(); all();
    flash(`${md(t.date)} ${SNAME[t.subject]} ${fmtLong(sec)}으로 고쳐서 기록했어요.`);
  } else if (act === 'keep') {
    t.longOk = true; save(); closeLongFix(); // 이 타이머에는 다시 묻지 않아요
  } else if (act === 'drop') {
    if (!confirm('이 타이머를 기록하지 않고 끌까요?')) return;
    state.timer = null; save(); closeLongFix(); tick(); all();
  }
});
/* 앱을 열거나 화면이 다시 켜질 때 확인 */
function checkLong() {
  const t = state.timer;
  if (t && !t.longOk && elapsedMs() > LONG_SEC * 1000) openLongFix();
}

/* 화면에 보이는 동안만 1초마다 숫자를 새로 고침 (계산은 항상 시각 기준) */
function tick() {
  if (key(new Date()) !== TODAY) { refreshToday(); all(); }
  const t = state.timer, box = $('timer');
  box.classList.toggle('running', !!t && !t.pausedAt);
  box.classList.toggle('paused', !!t && !!t.pausedAt);
  $('tmClock').textContent = fmtHMS(elapsedMs());
  $('tmStart').disabled = !!t;
  $('tmPause').disabled = !t;
  $('tmStop').disabled = !t;
  $('tmPause').textContent = t && t.pausedAt ? '재개' : '일시정지';
  $('tmSubj').disabled = !!t;
  if (t) $('tmSubj').value = t.subject;
  if (!t) $('tmState').textContent = '대기 중 · 과목을 고르고 시작을 누르세요';
  else if (t.pausedAt) $('tmState').textContent = `일시정지 ${Math.floor((Date.now() - t.pausedAt) / 60000)}분째 · 이 시간은 빠져요`;
  else $('tmState').textContent = `${SNAME[t.subject]} 공부 중 · ${fmtClock(t.startedAt)} 시작`;
  const bn = $('bnTimer');
  bn.textContent = t ? fmtHM(Math.floor(elapsedMs() / 1000)).replace(/^(\d+):(\d+)$/, '$1:$2') + (t.pausedAt ? ' ⏸' : '') : '타이머';
  bn.parentElement.classList.toggle('run', !!t && !t.pausedAt);
  document.title = t ? `${t.pausedAt ? '⏸' : '●'} ${fmtHMS(elapsedMs())} · 토익 900` : '토익 900 스파르타 달력';

  // 달력 칸 / 패널의 공부시간 숫자
  if (t) {
    const cell = document.querySelector(`.day[data-id="${t.date}"] .tm`);
    if (cell) cell.textContent = fmtHM(daySec(t.date));
    const dt = $('dayTotal');
    if (dt && sel === t.date) dt.textContent = fmtHM(daySec(t.date));
    const live = $('liveSess');
    if (live) live.textContent = fmtHM(Math.floor(elapsedMs() / 1000));
  }
  renderTop();
}

/* ===== 6. 달력 + 오른쪽 패널 ===== */
let sel = BY[TODAY] ? TODAY : (today0 < START ? DAYS[0].id : DAYS[DAYS.length - 1].id);

function renderCal() {
  let h = '<div></div>' + WD.map(x => `<div class="hd">${x}</div>`).join('');
  for (let w = 0; w < 9; w++) {
    const [p, c] = phaseOf(w);
    h += `<div class="wk" style="background:${c}"><b>${w}주차</b>${p}</div>`;
    for (let d = 0; d < 5; d++) {
      const x = DAYS[w * 5 + d], s = status(x), c2 = doneCount(x), m = x.date.getMonth() + 1, dd = x.date.getDate();
      const sec = daySec(x.id), miss = timeMiss(x);
      const tmText = x.off ? '' : (sec ? fmtHM(sec) : (miss ? '0:00' : ''));
      h += `<button class="day ${s}${x.id === TODAY ? ' today' : ''}${x.id === sel ? ' sel' : ''}" data-id="${x.id}" aria-label="${m}월 ${dd}일 ${esc(x.title)}, 미션 ${c2}/${x.tasks.length} 완료, 공부 ${fmtLong(sec)}${miss ? ', 목표 미달' : ''}">
        ${(x.mock || x.alert) && s !== 'fail' ? '<span class="flag"></span>' : ''}
        <span class="n">${dd === 1 || (w === 0 && d === 0) || (d === 0 && dd <= 7) ? m + '/' : ''}${dd}</span><span class="t">${esc(x.title)}</span>
        <span class="tm${miss ? ' miss' : ''}">${tmText}${miss ? ' 미달' : ''}</span>
        <span class="bar"><i style="width:${x.tasks.length ? c2 / x.tasks.length * 100 : 0}%"></i></span></button>`;
    }
  }
  h += '<div></div><div class="exam">2월 21일(일) 시험 · 목표 900</div>';
  $('cal').innerHTML = h;
}

function sessionList(id) {
  const list = state.sessions.filter(x => x.date === id).sort((a, b) => (a.start || 0) - (b.start || 0));
  let h = list.map(x => `<li><span class="sbj">${SNAME[x.subject]}</span><span class="when">${x.manual ? '수동 추가' : `${fmtClock(x.start)}~${fmtClock(x.end)}`}</span><b>${fmtHM(x.sec)}</b><button type="button" data-del="${x.id}" aria-label="${SNAME[x.subject]} ${fmtLong(x.sec)} 기록 삭제">삭제</button></li>`).join('');
  const t = state.timer;
  if (t && t.date === id) h += `<li><span class="sbj">${SNAME[t.subject]}</span><span class="when live">${t.pausedAt ? '일시정지 중' : '진행 중'}</span><b id="liveSess">${fmtHM(Math.floor(elapsedMs() / 1000))}</b></li>`;
  return h ? `<ul class="sess">${h}</ul>` : '<p class="empty">아직 기록 없음.</p>';
}

function addForm(dateVal) {
  return `<details class="add"><summary>+ 수동으로 시간 추가</summary>
    <div class="addform" data-form="add">
      <label class="wide">날짜 (달력 밖 날짜도 OK)<input type="date" name="date" value="${dateVal}"></label>
      <label class="wide">과목<select name="subject">${SUBJ.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>
      <label>시간<span class="hm"><input type="number" name="h" min="0" max="12" value="0" inputmode="numeric">시간</span></label>
      <label>분<span class="hm"><input type="number" name="m" min="0" max="59" value="30" inputmode="numeric">분</span></label>
      <button type="button" data-add>기록 추가</button>
    </div>
    <p class="hint">타이머를 깜빡했을 때 쓰세요. 예: 12/17 강의 시청처럼 정식 시작 전 기록도 날짜만 바꿔서 넣으면 돼요.</p>
  </details>`;
}

function renderPanel() {
  document.body.classList.remove('score-sheet');
  const x = BY[sel], s = get(sel), [p, c] = phaseOf(x.w), m = x.date.getMonth() + 1, dd = x.date.getDate();
  const sec = daySec(sel), goal = goalMin(sel) * 60, ratio = Math.min(1, sec / goal);
  $('panel').innerHTML = `
    <div class="pbox" data-sec="head">
      <div class="phead">
        <span class="ph" style="background:${c}">${x.w}주차 · ${p}</span>
        <span class="pdate">${m}월 ${dd}일 ${WD[x.d]}요일</span>
        ${BY[TODAY] && sel !== TODAY ? '<button type="button" class="gotoday" data-today>오늘로 ›</button>' : ''}
      </div>
      <h2>${esc(x.title)}</h2>
      <p class="ptime">${x.time.split(' · ').map(t => `<span>${t}</span>`).join('')}</p>
    </div>
    ${x.off ? '<p class="offnote" data-sec="mission">휴무일이에요. 미션도 없고 실패로 세지 않아요.</p>' : `
    <div class="mission" data-sec="mission">
      <div class="mhead"><h3>오늘 미션</h3><b id="mCount"></b></div>
      <div class="mbar"><i id="mBar"></i></div>
      <ul class="tasks">${x.tasks.map((t, i) => `<li><label class="${i === 0 && x.alert ? 'alert' : ''}"><input type="checkbox" data-i="${i}" ${s.checks[i] ? 'checked' : ''}><span class="tx">${taskHTML(t)}</span></label></li>`).join('')}</ul>
    </div>`}
    ${x.mock ? scoreSection(s) : ''}
    ${x.off ? '<p class="offnote" data-sec="vocab">휴무일이라 단어 미션이 없어요.</p>' : vocabSection(x)}
    <p class="saved" id="saved"></p>
    <div class="study" data-sec="study">
      <div class="study-hd"><h3>순수 공부시간</h3><b id="dayTotal">${fmtHM(sec)}</b><span>${x.off ? '휴무 (목표 없음)' : `/ 목표 ${fmtHM(goal)}`}</span></div>
      ${x.off ? '' : `<div class="gbar"><i class="${ratio >= 1 ? 'ok' : ''}" style="width:${ratio * 100}%"></i></div>`}
      ${sessionList(sel)}
      ${addForm(sel)}
    </div>
    <div class="nav" data-sec="nav"><button id="prev" type="button">‹ 이전 날</button><button id="next" type="button">다음 날 ›</button></div>`;
  if (x.mock) updateScoreView();
  updateMission();
}
/* "[아침] 단어 외우기" → 작은 꼬리표 + 내용 */
const TAG = { '아침': 'am', '저녁': 'pm', '저녁+': 'plus', '접수': 'alert' };
function taskHTML(t) {
  const m = t.match(/^\[(아침|저녁\+?|접수)\]\s*/);
  return m ? `<em class="tg tg-${TAG[m[1]]}">${m[1] === '저녁+' ? '저녁 추가' : m[1]}</em>${esc(t.slice(m[0].length))}` : esc(t);
}
function updateMission() {
  const x = BY[sel], c = $('mCount'), b = $('mBar'); if (!c || !x.tasks.length) return;
  const n = doneCount(x), all = x.tasks.length;
  c.textContent = n === all ? `${n}/${all} 완료!` : `${n}/${all}`;
  c.classList.toggle('done', n === all);
  b.style.width = n / all * 100 + '%';
  b.classList.toggle('done', n === all);
}

function renderTop() {
  const diff = Math.round((EXAM - today0) / 864e5);
  $('dday').textContent = diff > 0 ? 'D-' + diff : diff === 0 ? 'D-DAY' : '끝';
  let tot = 0, dn = 0, fail = 0;
  DAYS.forEach(x => { tot += x.tasks.length; dn += doneCount(x); if (status(x) === 'fail') fail++; });
  $('pct').textContent = Math.round(dn / tot * 100) + '%';
  $('fail').textContent = fail;

  const t = BY[TODAY], tsec = daySec(TODAY);
  const studyDay = !!(t && !t.off);
  const goal = studyDay ? goalMin(TODAY) * 60 : 0;
  $('todayTime').textContent = fmtHM(tsec);
  $('todayTime').classList.toggle('under', !!(studyDay && tsec < goal));
  $('todayGoal').textContent = studyDay ? `오늘 순공 / 목표 ${fmtHM(goal)}` : '오늘 순공';

  // 감독 한마디
  const past = DAYS.filter(x => x.date < today0), last = past[past.length - 1], tm = state.timer;
  let y;
  if (tm && tm.pausedAt && Date.now() - tm.pausedAt > 10 * 60000) y = `일시정지 ${Math.floor((Date.now() - tm.pausedAt) / 60000)}분째. 휴대폰 내려놓고 재개 버튼 누르세요.`;
  else if (today0 < START) y = '12월 21일(월) 진단 모의고사부터 시작해요. 그 전에 교재 두 권 준비 끝내 놓기.' + (tsec ? ` 오늘 미리 ${fmtLong(tsec)} 한 거, 좋아요.` : '');
  else if (last && status(last) === 'fail') y = `${last.date.getMonth() + 1}월 ${last.date.getDate()}일 미션이 남아 있어요. 오늘 미션 시작 전에 그것부터 처리하세요.`;
  else if (t && t.off) y = '오늘은 휴무. 대신 내일 미션은 그대로예요.';
  else if (t && status(t) === 'done' && tsec >= goal) y = '오늘 미션 완료, 순공도 채웠어요. 내일도 이 칸 까맣게 채우기.';
  else if (t && status(t) === 'done') y = `미션은 끝. 근데 순공 ${fmtHM(tsec)} / ${fmtHM(goal)}. 모자란 ${fmtLong(goal - tsec)} 채우고 자요.`;
  else if (t && !tm && tsec === 0) y = `오늘 미션 0/${t.tasks.length}, 순공 0분. 타이머부터 켜요. 지금.`;
  else if (t) y = `오늘 미션 ${doneCount(t)}/${t.tasks.length}, 순공 ${fmtHM(tsec)} / ${fmtHM(goal)}. 끝내기 전엔 자는 거 아니에요.`;
  else if (today0 > EXAM) y = '9주 작전 끝. 기록 보기에서 얼마나 했는지 돌아보세요.';
  else y = '주말은 쉬는 날. 월요일에 다시 봐요.';
  $('yell').textContent = y;

  // 백업 안내
  const b = $('backupInfo'), [bt, bw] = backupText();
  b.textContent = bt; b.classList.toggle('warn', bw);
}

function backupText() {
  if (!state.lastExport) return ['아직 백업 안 함', true];
  const days = Math.floor((Date.now() - state.lastExport) / 864e5);
  return [days === 0 ? '오늘 백업함' : `마지막 백업 ${days}일 전`, days >= 7];
}
const all = () => { renderCal(); renderPanel(); renderTop(); if (!$('viewStats').hidden) renderStats(); };

$('cal').addEventListener('click', e => {
  const b = e.target.closest('.day'); if (!b) return;
  sel = b.dataset.id; renderCal(); renderPanel();
  if (isPhone()) setM('today'); else if (innerWidth <= 860) $('panel').scrollIntoView({ behavior: 'smooth' });
});
const panel = $('panel');
panel.addEventListener('change', e => {
  if (e.target.type === 'checkbox' && e.target.dataset.i !== undefined) {
    st(sel).checks[+e.target.dataset.i] = e.target.checked; save(); renderCal(); renderTop(); updateMission(); flash('저장됨');
  }
});
panel.addEventListener('input', e => {
  const pk = e.target.dataset.part;
  if (pk) { const d = st(sel); d.parts = { ...(d.parts || {}), [pk]: e.target.value.trim() }; save(); updateScoreView(); flash('저장됨'); }
});
panel.addEventListener('click', e => {
  const i = DAYS.findIndex(x => x.id === sel);
  if (e.target.closest('[data-score-open]')) { document.body.classList.add('score-sheet'); setTimeout(() => { const f = panel.querySelector('[data-part]'); if (f && !f.value) f.focus(); }, 50); return; }
  if (e.target.closest('[data-score-done]')) { document.body.classList.remove('score-sheet'); return; }
  if (e.target.closest('[data-today]')) { sel = TODAY; renderCal(); renderPanel(); return; }
  if (e.target.id === 'prev' && i > 0) { sel = DAYS[i - 1].id; renderCal(); renderPanel(); }
  if (e.target.id === 'next' && i < DAYS.length - 1) { sel = DAYS[i + 1].id; renderCal(); renderPanel(); }
});
/* 세션 삭제 + 수동 추가 (달력 패널, 기록 화면 둘 다) */
document.addEventListener('click', e => {
  const del = e.target.closest('[data-del]');
  if (del) {
    const x = state.sessions.find(s => s.id === del.dataset.del); if (!x) return;
    if (!confirm(`${md(x.date)} ${SNAME[x.subject]} ${fmtLong(x.sec)} 기록을 지울까요?`)) return;
    state.sessions = state.sessions.filter(s => s !== x); save(); all();
    return;
  }
  const add = e.target.closest('[data-add]');
  if (add) {
    const f = add.closest('[data-form]'), v = n => f.querySelector(`[name="${n}"]`).value;
    const date = v('date'), min = (parseInt(v('h'), 10) || 0) * 60 + (parseInt(v('m'), 10) || 0);
    if (!isKey(date)) { alert('날짜를 골라 주세요.'); return; }
    if (min <= 0 || min > 16 * 60) { alert('1분 ~ 16시간 사이로 넣어 주세요.'); return; }
    state.sessions.push({ id: newId(), date, subject: v('subject'), sec: min * 60, start: null, end: null, manual: true });
    save();
    if (BY[date]) sel = date;
    all();
    if (!$('viewStats').hidden) return;
    flash(`${md(date)} ${SNAME[v('subject')] || ''} ${fmtLong(min * 60)} 추가했어요.${BY[date] ? '' : ' (달력 밖 날짜라 기록 보기 화면에서 볼 수 있어요)'}`);
  }
});

/* ===== 6-2. 모의고사 파트별 점수 입력 ===== */
function scoreSection(s) {
  const cell = ([pk, n, m]) => `<label class="pcell"><span class="pn">${n}</span><span class="pin"><input data-part="${pk}" inputmode="numeric" maxlength="2" value="${esc((s.parts || {})[pk] || '')}" aria-label="${n} 맞은 개수"><em>/${m}</em></span><span class="pp" data-pp="${pk}"></span></label>`;
  return `<div class="score" data-sec="score">
    <button type="button" class="score-open" data-score-open><span class="so-t"><b>모의고사 점수</b><span id="scoreMini"></span></span><span class="so-go">입력 ›</span></button>
    <h3>모의고사 맞은 개수</h3>
    <p class="sgl">LC</p><div class="score-grp">${PARTS.slice(0, 4).map(cell).join('')}</div>
    <p class="sgl">RC</p><div class="score-grp">${PARTS.slice(4).map(cell).join('')}</div>
    <div class="score-sum" id="scoreSum"></div>
    <button type="button" class="score-done primary" data-score-done>완료</button>
  </div>`;
}
/* 입력할 때마다 파트별 정답률과 LC·RC 합계만 새로 고침 (입력칸은 그대로) */
function updateScoreView() {
  const s = get(sel);
  PARTS.forEach(([pk, , m]) => {
    const el = panel.querySelector(`[data-pp="${pk}"]`); if (!el) return;
    const raw = ((s.parts || {})[pk] || '').trim(), v = partVal(s, pk);
    el.textContent = raw === '' ? '' : v === null ? `0~${m} 사이로` : pctTxt(v, m);
    el.classList.toggle('bad', raw !== '' && v === null);
  });
  const sum = $('scoreSum'); if (!sum) return;
  const lc = secScore(s, 'lc'), rc = secScore(s, 'rc');
  const pill = (k, v, m) => `<span class="spill"><small>${k}</small><span><b>${v ?? '–'}</b><small>/${m}</small></span></span>`;
  sum.innerHTML = pill('LC', lc, 100) + pill('RC', rc, 100) + pill('합계', lc !== null && rc !== null ? lc + rc : null, 200);
  const mini = $('scoreMini');
  const filled = lc !== null && rc !== null, ob = panel.querySelector('.score-open');
  if (ob) ob.classList.toggle('filled', filled);
  if (mini) mini.textContent = PARTS.some(([pk]) => partVal(s, pk) !== null) ? `LC ${lc ?? '–'} · RC ${rc ?? '–'}${lc !== null && rc !== null ? ` · 합계 ${lc + rc}` : ''}` : '파트별 맞은 개수를 넣어 주세요';
}

/* ===== 6-3. 단어 입력 + 단어 시험 ===== */
/* 날짜별 보카 일정: 1회독 Day N / 2회독 Day a~b / 마지막 날 별표 */
const VINFO = {};
DAYS.forEach(x => {
  const t = voca[x.k]; if (!t) return;
  let m;
  if ((m = t.match(/보카 Day (\d+) 외우기/))) VINFO[x.id] = { first: +m[1] };
  else if ((m = t.match(/2회독 Day (\d+)(?:~(\d+))?/))) VINFO[x.id] = { second: [+m[1], +(m[2] || m[1])] };
  else if (/별표/.test(t)) VINFO[x.id] = { final: true };
});
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/* [1,2,3,30] → "1~3, 30" */
function fmtDays(ns) {
  const out = []; let i = 0;
  while (i < ns.length) { let j = i; while (j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++; out.push(j > i ? `${ns[i]}~${ns[j]}` : `${ns[i]}`); i = j + 1; }
  return out.join(', ');
}
const prevStudy = id => { const i = DAYS.findIndex(x => x.id === id); for (let j = i - 1; j >= 0; j--) if (!DAYS[j].off) return DAYS[j]; return null; };
const daysOfInfo = v => (!v ? [] : v.first ? [v.first] : v.second ? range(v.second[0], v.second[1]) : []);
/* 단어 입력칸의 기본 Day 번호: 그날 외우는 Day, 없으면 가장 최근에 외운 Day */
function defaultDay(id) {
  let d = 1;
  for (const x of DAYS) { if (x.id > id) break; const v = VINFO[x.id]; if (v && v.first) d = v.first; }
  return d;
}
/* 주간 누적 시험: 금요일. 금요일이 휴무면 옮긴 날(12/25→12/28, 1/8→1/11) */
const MOVED = { '2026-12-25': '2026-12-28', '2027-01-08': '2027-01-11' };
function weeklyFor(id) {
  const out = [];
  for (let w = 0; w < 9; w++) {
    const fri = DAYS[w * 5 + 4], at = OFF.has(fri.id) ? MOVED[fri.id] : fri.id;
    if (at !== id || VINFO[id]?.final) continue;
    const ds = new Set(); DAYS.slice(w * 5, w * 5 + 5).forEach(x => daysOfInfo(VINFO[x.id]).forEach(n => ds.add(n)));
    if (ds.size) out.push([...ds].sort((a, b) => a - b));
  }
  return out;
}
/* 그날 누를 수 있는 단어 시험 목록 */
function quizzesFor(x) {
  if (x.off) return [];
  const list = [], prev = prevStudy(x.id), pv = prev && VINFO[prev.id];
  if (pv && pv.first) list.push({ kind: 'daily', label: `어제 Day ${pv.first} 단어 시험`, days: [pv.first], re: /감독 시험/ });
  const v = VINFO[x.id];
  if (v && v.second) list.push({ kind: 'review', label: `2회독 Day ${v.second[0]}${v.second[1] > v.second[0] ? '~' + v.second[1] : ''} 시험`, days: range(v.second[0], v.second[1]), re: /2회독/ });
  weeklyFor(x.id).forEach(ds => list.push({ kind: 'weekly', label: `이번 주 누적 시험 (Day ${fmtDays(ds)})`, days: ds, re: /누적 테스트/ }));
  if (v && v.final) list.push({ kind: 'final', label: '별표 단어 최종 시험', star: true, re: /별표/ });
  return list;
}
const quizPool = q => state.words.filter(w => w.en.trim() && w.ko.trim() && (q.star ? w.star : q.days.includes(w.day)));
const lastQuiz = (id, kind, label) => state.quizzes.filter(z => z.date === id && z.kind === kind && z.label === label).pop();

function wordRow(w) {
  return `<div class="wrow" data-wid="${w ? w.id : 'new'}">
    <input data-f="en" placeholder="단어" value="${w ? esc(w.en) : ''}" autocapitalize="off" autocomplete="off" spellcheck="false" enterkeyhint="next">
    <input data-f="ko" placeholder="뜻" value="${w ? esc(w.ko) : ''}" autocomplete="off" enterkeyhint="next">
    <input data-f="day" inputmode="numeric" value="${w ? w.day : defaultDay(sel)}" aria-label="보카 Day 번호" enterkeyhint="next">
    <button type="button" class="star${w && w.star ? ' on' : ''}" data-star aria-label="별표">${w && w.star ? '★' : '☆'}</button>
    <button type="button" class="wdel" data-wdel aria-label="단어 삭제">×</button>
  </div>`;
}
function vocabSection(x) {
  const mine = state.words.filter(w => w.date === x.id);
  const qs = quizzesFor(x);
  const qbtns = qs.map((q, i) => {
    const n = quizPool(q).length, last = lastQuiz(x.id, q.kind, q.label);
    const pc = last ? Math.round(last.correct / last.total * 100) : 0;
    const sub = last ? (last.passed ? `<span class="qst ok">✓ ${last.rounds > 1 ? '재시험 통과' : '통과'} · 1차 ${pc}%</span>` : `<span class="qst no">미통과 · 1차 ${pc}%</span>`) : `<span class="qst">${n}단어 · 80% 넘으면 통과</span>`;
    return `<button type="button" class="qbtn${last && last.passed ? ' passed' : ''}" data-quiz="${i}"><span class="qtxt"><span class="ql">${esc(q.label)}</span>${sub}</span><span class="qgo">${last ? '다시' : '시작'} ›</span></button>`;
  }).join('');
  const v = VINFO[x.id];
  return `<div class="vocab" data-sec="vocab">
    <h3>단어</h3>
    ${qbtns ? `<div class="qbtns">${qbtns}</div>` : ''}
    <details class="wbox"${v && v.first ? ' open' : ''}><summary>오늘 외운 단어 입력 <small>(${mine.length}개)</small></summary>
      <div class="whead"><span>단어</span><span>뜻</span><span>Day</span><span></span></div>
      <div class="wlist" id="wlist">${mine.map(wordRow).join('')}${wordRow(null)}</div>
      <p class="hint">엔터를 누르면 다음 칸, 뜻에서 엔터를 누르면 다음 줄로 넘어가요. 입력하면 바로 저장돼요.</p>
    </details>
  </div>`;
}
/* 단어 입력칸: 쓰는 즉시 저장, 새 줄이면 단어를 새로 만들어요 */
function wordFromRow(row, create) {
  let w = state.words.find(z => z.id === row.dataset.wid);
  if (!w && create) {
    w = { id: newId(), date: sel, day: defaultDay(sel), en: '', ko: '', star: false, wrong: 0 };
    state.words.push(w); row.dataset.wid = w.id;
  }
  return w;
}
panel.addEventListener('input', e => {
  const f = e.target.dataset.f, row = e.target.closest('.wrow'); if (!f || !row) return;
  const w = wordFromRow(row, true);
  if (f === 'day') { const n = parseInt(e.target.value, 10); if (n >= 1 && n <= 30) w.day = n; }
  else w[f] = e.target.value;
  save();
  const sm = panel.querySelector('.wbox summary small'); if (sm) sm.textContent = `(${state.words.filter(z => z.date === sel && (z.en.trim() || z.ko.trim())).length}개)`;
});
panel.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing) return;
  const f = e.target.dataset.f, row = e.target.closest('.wrow'); if (!f || !row) return;
  e.preventDefault();
  if (f === 'en') { row.querySelector('[data-f="ko"]').focus(); return; }
  let next = row.nextElementSibling;
  if (!next) {
    if (!row.querySelector('[data-f="en"]').value.trim()) return;
    row.insertAdjacentHTML('afterend', wordRow(null)); next = row.nextElementSibling;
    next.querySelector('[data-f="day"]').value = row.querySelector('[data-f="day"]').value;
  }
  next.querySelector('[data-f="en"]').focus();
});
panel.addEventListener('click', e => {
  const row = e.target.closest('.wrow');
  if (row && e.target.closest('[data-star]')) {
    const w = wordFromRow(row, false); if (!w) return;
    w.star = !w.star; save();
    e.target.classList.toggle('on', w.star); e.target.textContent = w.star ? '★' : '☆';
  }
  if (row && e.target.closest('[data-wdel]')) {
    const w = wordFromRow(row, false);
    if (w) state.words = state.words.filter(z => z !== w);
    save(); row.remove();
    if (!panel.querySelector('.wrow')) $('wlist').insertAdjacentHTML('beforeend', wordRow(null));
  }
  const qb = e.target.closest('[data-quiz]');
  if (qb) startQuiz(sel, quizzesFor(BY[sel])[+qb.dataset.quiz]);
});

/* --- 시험 화면: 영어를 보고 뜻을 쓴 뒤, 정답을 보고 직접 O/X --- */
let quiz = null;
const shuffle = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
function startQuiz(date, q) {
  const pool = quizPool(q);
  if (!pool.length) { alert(q.star ? '별표 단어가 아직 없어요.' : `Day ${q.days.join(', ')} 단어가 없어요.\n그날 칸의 "외운 단어 입력"에 먼저 넣어 주세요.`); return; }
  quiz = { date, q, items: shuffle(pool.map(w => w.id)), i: 0, round: 1, wrong: [], right: 0, phase: 'ask', answer: '', first: null, recorded: false };
  $('quiz').hidden = false; document.body.classList.add('noscroll');
  renderQuiz();
}
function renderQuiz() {
  const z = quiz, box = $('quizBox');
  if (z.phase === 'result') {
    const total = z.items.length, ok = z.right, pct = Math.round(ok / total * 100);
    const passed = z.round === 1 ? pct >= 80 : z.wrong.length === 0;
    box.innerHTML = `<p class="qlabel">${esc(z.q.label)} · ${z.round === 1 ? '1차' : `재시험 ${z.round - 1}회`}</p>
      ${passed ? '<div class="stamp">PASS</div>' : ''}
      <p class="qbig ${passed ? 'ok' : 'no'}">${pct}<small>%</small></p><p class="qsub">${ok} / ${total} 맞음</p>
      ${passed ? `<p class="qmsg">통과! ${z.q.re && BY[z.date].tasks.some(t => z.q.re.test(t)) ? '그날 미션에 자동으로 체크했어요.' : ''}</p>`
        : `<p class="qmsg">${z.round === 1 ? '80% 미만. 틀린 단어만 바로 다시 봐요.' : '아직 틀린 단어가 있어요. 다 맞힐 때까지 다시.'}</p>`}
      ${z.wrong.length ? `<ul class="qwrong">${z.wrong.map(id => { const w = state.words.find(x => x.id === id); return w ? `<li><b>${esc(w.en)}</b><span>${esc(w.ko)}</span><i>★</i></li>` : ''; }).join('')}</ul>` : ''}
      <div class="qact">${!passed || z.wrong.length ? `<button type="button" class="${passed ? '' : 'primary'}" data-q="retry">${passed ? '틀린 것만 한 번 더' : `틀린 ${z.wrong.length}개 재시험`}</button>` : ''}<button type="button" class="${passed ? 'primary' : ''}" data-q="close">${passed ? '닫기' : '나중에'}</button></div>
      ${passed ? '' : '<p class="qnote">나중에 하면 이 시험은 미통과로 기록돼요.</p>'}`;
    return;
  }
  const w = state.words.find(x => x.id === z.items[z.i]);
  const head = `<div class="qtop"><span class="qlabel">${esc(z.q.label)}${z.round > 1 ? ` · 재시험 ${z.round - 1}회` : ''}</span><b class="qnum">${z.i + 1}<small>/${z.items.length}</small></b></div><div class="qbar"><i style="width:${z.i / z.items.length * 100}%"></i></div>`;
  if (z.phase === 'ask') {
    box.innerHTML = `${head}<p class="qword">${esc(w.en)}</p>
      <label class="qin"><span>뜻을 쓰세요</span><input id="qAns" autocomplete="off" enterkeyhint="done" placeholder="생각나는 대로"></label>
      <div class="qact"><button type="button" class="primary" data-q="check">정답 보기</button><button type="button" data-q="close">그만하기</button></div>`;
    setTimeout(() => $('qAns') && $('qAns').focus(), 30);
  } else {
    box.innerHTML = `${head}<p class="qword">${esc(w.en)}</p>
      <div class="qcmp"><p><small>내 답</small>${z.answer.trim() ? esc(z.answer) : '<i>(비움)</i>'}</p><p class="ans"><small>정답</small><b>${esc(w.ko)}</b></p></div>
      <p class="qask">맞았나요?</p>
      <div class="qact ox"><button type="button" class="o" data-q="o">O</button><button type="button" class="x" data-q="x">X</button></div>`;
  }
}
function finishRound() {
  const z = quiz, total = z.items.length, pct = z.right / total * 100;
  if (z.round === 1) z.first = { total, correct: z.right };
  const passed = z.round === 1 ? pct >= 80 : z.wrong.length === 0;
  z.phase = 'result';
  if (passed && !z.passed) {
    z.passed = true;
    const x = BY[z.date], idx = x.tasks.findIndex(t => z.q.re && z.q.re.test(t));
    if (idx >= 0) st(z.date).checks[idx] = true;
    recordQuiz(true);
  }
  save(); renderQuiz();
}
function recordQuiz(passed) {
  const z = quiz; if (!z.first) return;
  const rec = { id: z.recId || newId(), date: z.date, kind: z.q.kind, label: z.q.label, total: z.first.total, correct: z.first.correct, passed, rounds: z.round, at: Date.now() };
  if (z.recId) state.quizzes = state.quizzes.map(r => (r.id === z.recId ? rec : r)); else { state.quizzes.push(rec); z.recId = rec.id; }
}
function closeQuiz() {
  if (quiz && quiz.first && !quiz.passed) recordQuiz(false);
  else if (quiz && quiz.passed) recordQuiz(true);
  quiz = null; save();
  $('quiz').hidden = true; document.body.classList.remove('noscroll');
  all();
}
$('quiz').addEventListener('click', e => {
  const b = e.target.closest('[data-q]'); if (!b || !quiz) return;
  const z = quiz, act = b.dataset.q;
  if (act === 'close') return closeQuiz();
  if (act === 'check') { z.answer = $('qAns').value; z.phase = 'judge'; renderQuiz(); return; }
  if (act === 'o' || act === 'x') {
    const w = state.words.find(x => x.id === z.items[z.i]);
    if (act === 'o') z.right++;
    else { z.wrong.push(w.id); w.star = true; w.wrong = (w.wrong || 0) + 1; }
    z.i++; z.phase = 'ask';
    if (z.i >= z.items.length) finishRound(); else renderQuiz();
    return;
  }
  if (act === 'retry') { z.items = shuffle(z.wrong); z.wrong = []; z.right = 0; z.i = 0; z.round++; z.phase = 'ask'; renderQuiz(); }
});
$('quiz').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.isComposing && e.target.id === 'qAns') { e.preventDefault(); quiz.answer = e.target.value; quiz.phase = 'judge'; renderQuiz(); }
});

/* 기록 보기: 단어 시험 요약 */
function vocabStats() {
  const qz = state.quizzes, tot = qz.reduce((a, q) => a + q.total, 0), ok = qz.reduce((a, q) => a + q.correct, 0);
  const stars = state.words.filter(w => w.star);
  const words = state.words.filter(w => w.en.trim()).length;
  const cards = `<div class="cards">
    <div class="card"><b>${words}개</b><span>입력한 단어</span></div>
    <div class="card"><b>${tot ? Math.round(ok / tot * 100) + '%' : '-'}</b><span>1차 시험 정답률 (${ok}/${tot})</span></div>
    <div class="card"><b>${qz.filter(q => q.passed).length}/${qz.length}</b><span>통과한 시험</span></div>
    <div class="card"><b>${stars.length}개</b><span>별표(★) 단어</span></div></div>`;
  const rows = qz.slice().reverse().slice(0, 20).map(q => `<tr><td>${md(q.date)}</td><td>${esc(q.label)}</td><td>${q.correct}/${q.total} (${Math.round(q.correct / q.total * 100)}%)</td><td>${q.passed ? '통과' : '<b class="bad">미통과</b>'}</td></tr>`).join('');
  const starList = stars.sort((a, b) => a.day - b.day || b.wrong - a.wrong).map(w => `<tr><td>Day ${w.day}</td><td><b>${esc(w.en)}</b></td><td>${esc(w.ko)}</td><td>${w.wrong}회</td></tr>`).join('');
  return `${cards}
    ${rows ? `<details class="table" open><summary>최근 시험</summary><table><tr><th>날짜</th><th>시험</th><th>1차 정답</th><th>결과</th></tr>${rows}</table></details>` : '<p class="empty">아직 본 시험이 없어요.</p>'}
    ${starList ? `<details class="table"><summary>별표 단어 ${stars.length}개 보기</summary><table><tr><th>Day</th><th>단어</th><th>뜻</th><th>틀린 횟수</th></tr>${starList}</table></details>` : ''}`;
}

/* ===== 7. 기록 보기 (그래프) ===== */
function weekRange() { // 이번 주 월~일
  const d = new Date(today0), dow = (d.getDay() + 6) % 7;
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow);
  return [key(mon), key(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6))];
}
function streak() { // 오늘 아직 못 채웠으면 어제부터 셈, 휴무일은 건너뜀
  let n = 0;
  const list = DAYS.filter(x => !x.off && x.date <= today0);
  for (let i = list.length - 1; i >= 0; i--) {
    const x = list[i], met = daySec(x.id) >= goalMin(x.id) * 60;
    if (met) n++; else if (x.id === TODAY) continue; else break;
  }
  return n;
}
function barPath(x, y, w, h, r) { // 위쪽 모서리만 둥근 막대
  r = Math.min(r, h, w / 2);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

function dailyChart() {
  // 9주 평일 45칸 + 달력 밖 날짜(시작 전, 주말)에 남긴 기록
  const ids = new Set(DAYS.map(x => x.id));
  state.sessions.forEach(s => ids.add(s.date));
  if (state.timer) ids.add(state.timer.date);
  const items = [...ids].sort().map(id => {
    const x = BY[id];
    return { id, sec: daySec(id), goal: x && !x.off ? goalMin(id) * 60 : null, off: x && x.off, extra: !x, mon: x && x.d === 0 };
  });
  const SLOT = 20, BW = 12, L = 34, R = 10, T = 14, B = 30, H = isPhone() ? 168 : 230;
  const W = L + R + items.length * SLOT, ih = H - T - B;
  const maxSec = Math.max(3 * 3600, ...items.map(i => i.sec));
  const top = Math.ceil(maxSec / 3600) * 3600;
  const y = s => T + ih - s / top * ih;
  let g = '';
  for (let hr = 0; hr <= top / 3600; hr++) {
    g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(hr * 3600)}" y2="${y(hr * 3600)}"/><text class="ax" x="${L - 6}" y="${y(hr * 3600) + 3}" text-anchor="end">${hr}h</text>`;
  }
  let bars = '', goal = '', labels = '', hits = '', lastLabel = -99, tx = -1;
  items.forEach((it, i) => {
    const x0 = L + i * SLOT, bx = x0 + (SLOT - BW) / 2;
    if (it.sec > 0) bars += `<path class="barm" d="${barPath(bx, y(it.sec), BW, y(0) - y(it.sec), 4)}" fill="var(--teal)"/>`;
    if (it.goal) goal += `M${x0 + 1},${y(it.goal)}H${x0 + SLOT - 1}`;
    if ((it.mon || it.extra || i === 0) && i - lastLabel >= 3) { labels += `<text class="ax" x="${x0 + SLOT / 2}" y="${H - B + 14}" text-anchor="middle">${md(it.id)}</text>`; lastLabel = i; }
    if (it.id === TODAY) tx = x0;
    if (it.id === TODAY) labels += `<text class="ax" x="${x0 + SLOT / 2}" y="${H - B + 26}" text-anchor="middle" style="fill:var(--red);font-weight:700">오늘</text>`;
    const d = parseKey(it.id);
    const tip = `${md(it.id)}(${WEEK[d.getDay()]})${it.extra ? ' · 달력 밖' : ''}${it.off ? ' · 휴무' : ''}\n순공 ${fmtLong(it.sec)}${it.goal ? ` / 목표 ${fmtHM(it.goal)}${parseKey(it.id) < today0 ? (it.sec >= it.goal ? ' · 달성' : ' · 미달') : ''}` : ''}`;
    hits += `<rect class="hit" x="${x0}" y="${T}" width="${SLOT}" height="${ih}" data-tip="${esc(tip)}"/>`;
  });
  const svg = `<svg ${tx >= 0 ? `data-tx="${tx}"` : ''} width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="날짜별 순수 공부시간 막대그래프">
    ${g}${bars}<path d="${goal}" stroke="var(--red)" stroke-width="2" stroke-dasharray="4 3" fill="none"/>
    <line class="base" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>${labels}${hits}</svg>`;
  const rows = items.filter(it => it.sec > 0).map(it => `<tr><td>${md(it.id)}</td><td>${fmtLong(it.sec)}</td><td>${it.goal ? fmtHM(it.goal) : '-'}</td></tr>`).join('');
  return `<div class="chart-legend"><span><i class="box" style="background:var(--teal)"></i>순수 공부시간</span><span><i class="dash"></i>목표 (12/27까지 2시간, 12/28부터 3시간)</span></div>
    <div class="chartbox">${svg}</div>
    <details class="table"><summary>표로 보기</summary>${rows ? `<table><tr><th>날짜</th><th>순공</th><th>목표</th></tr>${rows}</table>` : '<p class="empty">기록 없음</p>'}</details>`;
}

function subjectBlock() {
  const sum = Object.fromEntries(SUBJ.map(([v]) => [v, 0]));
  state.sessions.forEach(s => { sum[s.subject] += s.sec; });
  if (state.timer) sum[state.timer.subject] += Math.floor(elapsedMs() / 1000);
  const total = Object.values(sum).reduce((a, b) => a + b, 0);
  if (!total) return '<p class="empty">아직 기록이 없어요. 타이머를 켜면 여기에 쌓여요.</p>';
  const max = Math.max(...Object.values(sum));
  return '<div class="subj-rows">' + SUBJ.map(([v, n]) => {
    const pct = Math.round(sum[v] / total * 100);
    return `<div class="subj-row"><span>${n}</span><span class="trk"><i style="width:${sum[v] / max * 100}%"></i></span><span class="v">${fmtLong(sum[v])} · ${pct}%</span></div>`;
  }).join('') + '</div>';
}

function scoreChart() {
  const pts = DAYS.filter(x => x.mock).map(x => ({ id: x.id, label: mockLabel(x), lc: secScore(get(x.id), 'lc'), rc: secScore(get(x.id), 'rc') })).filter(p => p.lc !== null || p.rc !== null);
  if (!pts.length) return '<p class="empty">모의고사 날 파트별 맞은 개수를 입력하면 여기에 그래프가 그려져요. 첫 기록은 12/21 Test 1 진단이에요.</p>';
  // 화면 폭에 맞춰 그래프 크기를 정해요 (휴대폰에서 잘리지 않게)
  const box = $('stats').clientWidth || 640, narrow = box < 520;
  const short = l => l.replace('Test 1 진단', 'T1 진단').replace('Test 1 재측정', 'T1 재측정').replace(/^Test (\d+) 실전$/, 'T$1').replace('최종 리허설', '리허설');
  const W = Math.max(300, Math.min(640, box)), H = 260, L = 30, R = narrow ? 52 : 64, T = 16, B = 44, iw = W - L - R, ih = H - T - B;
  const x = i => L + 16 + (pts.length === 1 ? (iw - 32) / 2 : i * (iw - 32) / (pts.length - 1));
  const y = v => T + ih - v / 100 * ih;
  let g = '';
  for (let v = 0; v <= 100; v += 20) g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L - 6}" y="${y(v) + 3}" text-anchor="end">${v}</text>`;
  const series = [['lc', 'LC', 'var(--teal)'], ['rc', 'RC', 'var(--red)']];
  let lines = '', dots = '', ends = '';
  const endY = {};
  series.forEach(([k, n, col]) => {
    const ps = pts.map((p, i) => ({ i, v: p[k] })).filter(p => p.v !== null);
    if (!ps.length) return;
    lines += `<path d="${ps.map((p, j) => `${j ? 'L' : 'M'}${x(p.i)},${y(p.v)}`).join('')}" stroke="${col}" stroke-width="2" fill="none"/>`;
    ps.forEach(p => { dots += `<circle cx="${x(p.i)}" cy="${y(p.v)}" r="4.5" fill="${col}" stroke="var(--bg)" stroke-width="2"/>`; });
    const lp = ps[ps.length - 1]; endY[k] = { x: x(lp.i), y: y(lp.v), v: lp.v, n };
  });
  // 끝 라벨 겹침 방지
  if (endY.lc && endY.rc && Math.abs(endY.lc.y - endY.rc.y) < 14) { const up = endY.lc.y <= endY.rc.y ? 'lc' : 'rc', dn = up === 'lc' ? 'rc' : 'lc'; endY[up].y -= 7; endY[dn].y += 7; }
  Object.values(endY).forEach(e => { ends += `<text x="${e.x + 10}" y="${e.y + 4}" style="fill:var(--ink);font-size:12px;font-weight:600">${e.n} ${e.v}</text>`; });
  const xl = pts.map((p, i) => `<text class="ax" x="${x(i)}" y="${H - B + 16}" text-anchor="middle"${p.id === RETEST_ID || p.id === DAYS[0].id ? ' style="fill:var(--ink);font-weight:700"' : ''}>${esc(narrow ? short(p.label) : p.label)}</text><text class="ax" x="${x(i)}" y="${H - B + 29}" text-anchor="middle">${md(p.id)}</text>`).join('');
  const hits = pts.map((p, i) => `<rect class="hit" x="${x(i) - 22}" y="${T}" width="44" height="${ih}" data-tip="${esc(`${p.label} (${md(p.id)})\nLC ${p.lc ?? '-'} · RC ${p.rc ?? '-'}${p.lc !== null && p.rc !== null ? ` · 합계 ${p.lc + p.rc}` : ''}`)}"/>`).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="모의고사 LC RC 맞은 개수 추이">${g}<line class="base" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>${lines}${dots}${ends}${xl}${hits}</svg>`;

  // Test 1 진단 → 재측정 비교
  const a = get(DAYS[0].id), b = get(RETEST_ID);
  const al = secScore(a, 'lc'), ar = secScore(a, 'rc'), bl = secScore(b, 'lc'), br = secScore(b, 'rc');
  const dlt = (p, q) => { if (p === null || q === null) return ''; const d = q - p; return ` <span class="${d >= 0 ? 'up' : 'down'}">(${d >= 0 ? '+' : ''}${d})</span>`; };
  let cmp;
  if ((al !== null || ar !== null) && (bl !== null || br !== null)) cmp = `Test 1 진단 LC ${al ?? '-'} · RC ${ar ?? '-'} → 재측정 LC ${bl ?? '-'}${dlt(al, bl)} · RC ${br ?? '-'}${dlt(ar, br)}`;
  else if (al !== null || ar !== null) cmp = `Test 1 진단 LC ${al ?? '-'} · RC ${ar ?? '-'} → 재측정은 ${md(RETEST_ID)}(목). 그날 이 숫자를 넘어야 해요.`;
  else cmp = 'Test 1 진단 점수가 아직 없어요. 12/21 칸에 입력하세요.';
  const rows = pts.map(p => `<tr><td>${md(p.id)}</td><td>${esc(p.label)}</td><td>${p.lc ?? '-'}</td><td>${p.rc ?? '-'}</td></tr>`).join('');
  return `<div class="chart-legend"><span><i style="background:var(--teal)"></i>LC 맞은 개수</span><span><i style="background:var(--red)"></i>RC 맞은 개수</span></div>
    <div class="chartbox">${svg}</div><p class="compare">${cmp}</p>
    <details class="table"><summary>표로 보기</summary><table><tr><th>날짜</th><th>테스트</th><th>LC</th><th>RC</th></tr>${rows}</table></details>
    ${partTable()}`;
}

/* 파트별 정답률 표 (테스트마다 + 평균) */
function partTable() {
  const tests = DAYS.filter(x => x.mock && PARTS.some(([pk]) => partVal(get(x.id), pk) !== null));
  if (!tests.length) return '';
  const avg = {};
  PARTS.forEach(([pk, , m]) => { const v = tests.map(x => partVal(get(x.id), pk)).filter(n => n !== null); avg[pk] = v.length ? v.reduce((a, b) => a + b, 0) / v.length / m : null; });
  const ranked = PARTS.filter(([pk]) => avg[pk] !== null).sort((a, b) => avg[a[0]] - avg[b[0]]);
  const weak = new Set(ranked.slice(0, 2).map(([pk]) => pk));
  const head = '<tr><th>테스트</th>' + PARTS.map(([pk, n, m]) => `<th>${n.replace('Part ', 'P')}<br><small>/${m}</small></th>`).join('') + '</tr>';
  const rows = tests.map(x => `<tr><td>${md(x.id)} ${esc(mockLabel(x))}</td>` + PARTS.map(([pk, , m]) => { const v = partVal(get(x.id), pk); return `<td>${v === null ? '-' : `${v}<br><small>${pctTxt(v, m)}</small>`}</td>`; }).join('') + '</tr>').join('');
  const avgRow = '<tr class="avg"><td>평균 정답률</td>' + PARTS.map(([pk]) => `<td class="${weak.has(pk) ? 'weak' : ''}">${avg[pk] === null ? '-' : Math.round(avg[pk] * 100) + '%'}</td>`).join('') + '</tr>';
  const last = tests[tests.length - 1], first = tests[0];
  const bars = PARTS.map(([pk, n, m]) => {
    const a = avg[pk]; if (a === null) return '';
    const lv = partVal(get(last.id), pk), fv = partVal(get(first.id), pk);
    const diff = tests.length > 1 && lv !== null && fv !== null ? lv - fv : null;
    return `<div class="prow${weak.has(pk) ? ' weak' : ''}">
      <span class="pname">${n}<small>${m}문항</small></span>
      <span class="ptrk"><i style="width:${Math.round(a * 100)}%"></i></span>
      <b class="pavg">${Math.round(a * 100)}%</b>
      <span class="plast">최근 ${lv ?? '-'}/${m}${diff === null ? '' : ` <em class="${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '+' : ''}${diff}</em>`}</span>
    </div>`;
  }).join('');
  return `<h3 class="ptitle">파트별 정답률</h3><p class="sub">${tests.length}회 평균 · <b class="weaktxt">빨간 줄</b>이 가장 약한 파트 2개예요.</p>
    <div class="prows">${bars}</div>
    <details class="table"><summary>회차별 보기</summary><div class="chartbox"><table class="parts">${head}${rows}${avgRow}</table></div></details>`;
}

function extraBlock() {
  const list = state.sessions.filter(s => !BY[s.date]).sort((a, b) => a.date.localeCompare(b.date));
  const rows = list.map(x => `<li><span class="sbj">${md(x.date)} ${SNAME[x.subject]}</span><span class="when">${x.manual ? '수동 추가' : `${fmtClock(x.start)}~${fmtClock(x.end)}`}</span><b>${fmtHM(x.sec)}</b><button type="button" data-del="${x.id}" aria-label="기록 삭제">삭제</button></li>`).join('');
  return `${rows ? `<ul class="sess" style="max-width:640px">${rows}</ul>` : '<p class="empty">달력 밖 날짜 기록이 없어요.</p>'}<div style="max-width:420px">${addForm(TODAY < key(START) ? TODAY : '2026-12-17')}</div>`;
}

function renderStats() {
  const total = state.sessions.reduce((a, s) => a + s.sec, 0) + Math.floor(elapsedMs() / 1000);
  const [ws, we] = weekRange();
  let week = 0; const ids = new Set(state.sessions.map(s => s.date)); if (state.timer) ids.add(state.timer.date);
  ids.forEach(id => { if (id >= ws && id <= we) week += daySec(id); });
  const studied = [...ids].filter(id => daySec(id) > 0).length;
  const metDays = DAYS.filter(x => !x.off && x.date < today0 && daySec(x.id) >= goalMin(x.id) * 60).length;
  const pastDays = DAYS.filter(x => !x.off && x.date < today0).length;
  const [bt, bw] = backupText();
  $('stats').innerHTML = `
    <div class="seg" role="tablist">${[['time', '공부시간'], ['score', '모의고사'], ['vocab', '단어'], ['set', '백업·설정']].map(([k, n]) => `<button type="button" data-sb="${k}" aria-selected="${statsSub === k}">${n}</button>`).join('')}</div>
    <div data-sub="time">
    <div class="cards">
      <div class="card"><b>${fmtLong(total)}</b><span>총 순수 공부시간</span></div>
      <div class="card"><b>${fmtLong(week)}</b><span>이번 주 (${md(ws)}~${md(we)})</span></div>
      <div class="card"><b>${streak()}일</b><span>연속 목표 달성</span></div>
      <div class="card"><b>${metDays}/${pastDays}</b><span>지난 공부일 중 목표 달성</span></div>
    </div>
    <section class="block b-daily"><h2>날짜별 공부시간</h2><p class="sub">막대에 손가락(마우스)을 대면 자세히 나와요. 공부한 날: ${studied}일 · 휴대폰에서는 옆으로 밀어 보세요.</p>${dailyChart()}</section>
    <section class="block b-subj"><h2>과목별 시간 비율</h2><p class="sub">전체 기록 기준</p>${subjectBlock()}</section>
    </div>
    <section class="block" data-sub="score"><h2>모의고사 점수 추이</h2><p class="sub">LC·RC 각각 100문항 중 맞은 개수</p>${scoreChart()}</section>
    <section class="block" data-sub="vocab"><h2>단어 시험</h2><p class="sub">1차 시험 기준 정답률 · 틀린 단어는 별표(★)가 붙어서 2회독 날과 마지막 날 시험에 다시 나와요.</p>${vocabStats()}</section>
    <section class="block setblock" data-sub="set"><h2>백업 · 설정</h2>
      <p class="sub ${bw ? 'bad' : ''}">${bt}. 기록은 이 휴대폰 브라우저에만 저장돼요. 일주일에 한 번은 백업 파일을 받아 두세요.</p>
      <div class="setbtns">
        <button type="button" data-act="export">JSON 내보내기 (백업)</button>
        <button type="button" data-act="import">백업 불러오기</button>
        <button type="button" data-act="theme">화면: ${TNAME[theme]}</button>
      </div>
      <div class="legend m-legend">
        <span><i class="lg-done"></i>다 끝낸 날</span><span><i class="lg-fail"></i>실패</span><span><i class="lg-today"></i>오늘</span>
        <span><i class="lg-off"></i>휴무</span><span><i class="lg-flag"></i>모의고사·접수</span><span><b class="lg-miss">미달</b>순공 목표 미달</span>
      </div>
    </section>
    <section class="block" data-sub="set"><h2>달력 밖 날짜 기록</h2><p class="sub">정식 시작 전(12/21 이전)이나 주말에 남긴 기록</p>${extraBlock()}</section>`;
  $('stats').dataset.sub = statsSub;
  // 휴대폰: 막대그래프를 오늘 근처로 밀어 두기
  const cb = $('stats').querySelector('.chartbox'), sv = cb && cb.querySelector('svg[data-tx]');
  if (sv) cb.scrollLeft = Math.max(0, +sv.dataset.tx - cb.clientWidth * 0.7);
}
let statsSub = localStorage.getItem('toeic900_sub') || 'time';
$('stats').addEventListener('click', e => {
  const sb = e.target.closest('[data-sb]');
  if (sb) { statsSub = sb.dataset.sb; try { localStorage.setItem('toeic900_sub', statsSub); } catch (err) { /* 무시 */ } $('stats').dataset.sub = statsSub; $('stats').querySelectorAll('[data-sb]').forEach(b => b.setAttribute('aria-selected', b === sb)); scrollTo(0, 0); return; }
  const act = e.target.closest('[data-act]');
  if (act) { ({ export: doExport, import: () => $('fileImport').click(), theme: cycleTheme })[act.dataset.act](); return; }
  const g = e.target.closest('[data-goto]'); if (!g) return;
  sel = g.dataset.goto; if (isPhone()) { setM('today'); all(); return; } showTab('cal'); all(); $('panel').scrollIntoView({ behavior: 'smooth' });
});

let resizeT;
addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (!$('viewStats').hidden) renderStats(); }, 200); });

/* 그래프 위 말풍선 */
const tip = $('tip');
function showTip(e) {
  const t = e.target.closest && e.target.closest('[data-tip]');
  if (!t) { tip.hidden = true; return; }
  tip.textContent = t.dataset.tip; tip.hidden = false;
  const r = tip.getBoundingClientRect();
  let lx = e.clientX + 12, ly = e.clientY - r.height - 10;
  if (lx + r.width > innerWidth - 8) lx = e.clientX - r.width - 12;
  if (ly < 8) ly = e.clientY + 16;
  tip.style.left = Math.max(8, lx) + 'px'; tip.style.top = ly + 'px';
}
$('stats').addEventListener('pointermove', showTip);
$('stats').addEventListener('pointerdown', showTip);
$('stats').addEventListener('pointerleave', () => { tip.hidden = true; });
addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

/* ===== 8. 탭, 내보내기/불러오기, 테마, 시작 ===== */
function showTab(name) {
  const cal = name === 'cal';
  $('viewCal').hidden = !cal; $('viewStats').hidden = cal;
  $('tabCal').setAttribute('aria-selected', cal); $('tabStats').setAttribute('aria-selected', !cal);
  if (!cal) renderStats();
  tip.hidden = true;
}
$('tabCal').addEventListener('click', () => showTab('cal'));
$('tabStats').addEventListener('click', () => showTab('stats'));

$('btnExport').addEventListener('click', () => doExport());
function doExport() {
  state.lastExport = Date.now(); save();
  // plan: 분석용 요약 (날짜별 미션 수·완료 수·공부시간). 불러오기 할 때는 쓰지 않아요.
  const plan = DAYS.map(x => ({ id: x.id, week: x.w, title: x.title, off: !!x.off, mock: x.mock, tasks: x.tasks, done: doneCount(x), status: status(x), studySec: daySec(x.id), goalSec: x.off ? 0 : goalMin(x.id) * 60, voca: VINFO[x.id] || null }));
  const data = { app: 'toeic900', version: 2, exportedAt: new Date().toISOString(), today: TODAY, state, plan };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = `toeic900-backup-${TODAY}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  renderTop();
}
$('btnImport').addEventListener('click', () => $('fileImport').click());
$('fileImport').addEventListener('change', e => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    let obj;
    try { obj = JSON.parse(r.result); } catch (err) { alert('JSON 파일을 읽지 못했어요. 이 앱에서 내보낸 파일이 맞는지 확인해 주세요.'); return; }
    const s = obj && obj.app === 'toeic900' ? obj.state : obj;
    if (!s || typeof s !== 'object' || (!s.days && !s.sessions)) { alert('토익 900 백업 파일이 아니에요.'); return; }
    const next = normalize(s);

    const when = obj.exportedAt ? new Date(obj.exportedAt).toLocaleString('ko-KR') : '날짜 모름';
    if (!confirm(`백업 파일 (${when})\n공부 기록 ${next.sessions.length}개, 단어 ${next.words.length}개, 단어 시험 ${next.quizzes.length}회\n\n불러오면 지금 이 브라우저의 기록이 이 파일 내용으로 바뀌어요. 계속할까요?`)) return;
    if (state.timer) next.timer = state.timer; // 지금 돌고 있는 타이머는 유지
    state = next; save(); tick(); all();
    alert('불러오기 완료!');
  };
  r.readAsText(file);
});

/* 테마: 자동 → 밝게 → 어둡게 */
const THEMES = ['auto', 'light', 'dark'], TNAME = { auto: '자동', light: '밝게', dark: '어둡게' };
let theme = 'auto';
try { theme = localStorage.getItem('toeic900_theme') || 'auto'; } catch (e) { /* 무시 */ }
function applyTheme() {
  if (theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = theme;
  $('btnTheme').textContent = '화면: ' + TNAME[theme];
  document.querySelectorAll('[data-act="theme"]').forEach(b => { b.textContent = '화면: ' + TNAME[theme]; });
}
function cycleTheme() {
  theme = THEMES[(THEMES.indexOf(theme) + 1) % 3];
  try { localStorage.setItem('toeic900_theme', theme); } catch (e) { /* 무시 */ }
  applyTheme();
}
$('btnTheme').addEventListener('click', cycleTheme);
applyTheme();

/* 다른 탭에서 기록이 바뀌면 이 탭도 맞추기 */
addEventListener('storage', e => {
  if (e.key !== STORE) return;
  state = load(); tick();
  const f = document.activeElement;
  renderCal(); renderTop();
  if (!(f && panel.contains(f))) renderPanel();
  if (!$('viewStats').hidden) renderStats();
});

/* ===== 9. 휴대폰 아래쪽 탭 ===== */
const PHONE = matchMedia('(max-width:860px)');
const isPhone = () => PHONE.matches;
function setM(m) {
  document.body.classList.remove('score-sheet');
  document.body.dataset.m = m;
  try { localStorage.setItem('toeic900_m', m); } catch (e) { /* 무시 */ }
  document.querySelectorAll('#bnav [data-m]').forEach(b => { if (b.dataset.m === m) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (isPhone()) showTab(m === 'stats' ? 'stats' : 'cal');
  scrollTo(0, 0);
}
$('bnav').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) setM(b.dataset.m); });
PHONE.addEventListener('change', () => { if (!isPhone()) showTab('cal'); else setM(document.body.dataset.m || 'today'); });

/* 시작! */
renderCal(); renderPanel(); tick();
setM(localStorage.getItem('toeic900_m') || 'today');
/* 화면이 켜져 있을 때만 숫자를 움직여요. 꺼지면 멈췄다가, 켜지는 순간 시각으로 다시 계산 */
let tickTimer = null;
function startTicking() { if (!tickTimer) tickTimer = setInterval(tick, 1000); }
function stopTicking() { clearInterval(tickTimer); tickTimer = null; }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopTicking();
  else { tick(); renderCal(); startTicking(); checkLong(); }
});
if (!document.hidden) startTicking();
checkLong();

/* 인터넷 주소로 열었을 때만: 오프라인에서도 열리게 준비 (파일 더블클릭으로 열면 건너뜀) */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
