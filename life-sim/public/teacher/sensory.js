// 교사 화면: 감각 설정 기록 (소리 단계, 쉬기, 스스로 소리 줄이기)
// - 다음 소리 단계 추천: 같은 소리 단계에서 최근 2회 연속 독립 80% 이상 + 쉬기 없음
//   → 추천만 보여 주고, 선생님이 '적용하기'를 눌러야 바뀌어요.
import { barChart } from './charts.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const LEVEL_SHORT = ['0단계 (소리 없음)', '1단계 (조용함)', '2단계 (보통)', '3단계 (시끄러움)'];

export const pctOf = (s) => {
  const n = s.steps.length;
  return n ? Math.round((s.steps.filter((x) => (x.result === '독립' || x.result === '혼자')).length / n) * 100) : 0;
};
const breakSec = (s) => (s.breaks || []).reduce((a, b) => a + (b.sec || 0), 0);
const fmtSec = (sec) => (sec >= 60 ? `${Math.floor(sec / 60)}분 ${sec % 60}초` : `${sec}초`);
const dateKo = (iso) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
};

// 다음 소리 단계 추천 (모든 장면의 최근 기록으로 판단)
export function soundRecommendation(student, sessions) {
  const sx = student.settings.sensory;
  const cur = sx.soundLevel;
  const done = sessions.filter((s) => s.completed && s.sensory).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const last2 = done.slice(-2);
  if (last2.length < 2 || cur >= 3) return null;
  const ok = last2.every((s) => s.sensory.soundLevel === cur && pctOf(s) >= 80 && !(s.breaks || []).length);
  if (!ok) return null;
  return {
    from: cur,
    to: cur + 1,
    beyondGoal: cur + 1 > sx.goalSound,
    reason: last2.map((s) => `${dateKo(s.startedAt)} 소리 ${cur}단계 · 독립 ${pctOf(s)}% · 쉬기 0회`).join('\n'),
  };
}

// 리포트: 감각 기록 패널 (회차별 표 + 소리 단계별 독립 수행 비율)
export function sensoryPanel(list, allSessions) {
  const withS = list.filter((s) => s.sensory);
  if (!withS.length) return '';
  const rows = withS.slice(-8);
  const table = `<table class="steptable sens-table"><thead><tr><th>회차</th>${rows.map((s) => `<th class="r">${s.round}회<br>${dateKo(s.startedAt).replace('월 ', '/').replace('일', '')}</th>`).join('')}</tr></thead><tbody>
    <tr><td class="name">배경 소리 단계</td>${rows.map((s) => `<td class="res lv lv${s.sensory.soundLevel}">${s.sensory.soundLevel}단계${s.sensory.soundLevelEnd != null && s.sensory.soundLevelEnd !== s.sensory.soundLevel ? `→${s.sensory.soundLevelEnd}` : ''}</td>`).join('')}</tr>
    <tr><td class="name">잠깐 쉬기</td>${rows.map((s) => `<td class="res" data-tip="${(s.breaks || []).map((b) => `${b.sec}초`).join(', ') || '쉬기 없음'}">${(s.breaks || []).length ? `${s.breaks.length}회 · ${fmtSec(breakSec(s))}` : '—'}</td>`).join('')}</tr>
    <tr><td class="name">스스로 소리 줄이기 👍</td>${rows.map((s) => `<td class="res">${(s.volumeDowns || []).length ? `${s.volumeDowns.length}회` : '—'}</td>`).join('')}</tr>
    <tr><td class="name">독립 수행 비율</td>${rows.map((s) => `<td class="res">${pctOf(s)}%</td>`).join('')}</tr>
  </tbody></table>`;

  // 소리 단계별 (이 학생의 모든 장면 기록)
  const src = allSessions.filter((s) => s.sensory && s.completed);
  const bars = [0, 1, 2, 3].map((lv) => {
    const at = src.filter((s) => s.sensory.soundLevel === lv);
    if (!at.length) return { x: `${lv}단계`, y: null };
    const total = at.reduce((a, s) => a + s.steps.length, 0);
    const indep = at.reduce((a, s) => a + s.steps.filter((x) => (x.result === '독립' || x.result === '혼자')).length, 0);
    const pct = Math.round((indep / total) * 100);
    return { x: `${lv}단계`, y: pct, tip: `소리 ${LEVEL_SHORT[lv]}\n${at.length}회 연습 · ${total}단계 중 ${indep}단계 독립 (${pct}%)` };
  });
  return `<div class="grid2">
    <div class="panel"><h3>🎧 감각 기록 (회차별)</h3>${table}
      <p class="muted small-note">‘스스로 소리 줄이기’는 학생이 버튼으로 불편함을 스스로 표현한 횟수예요. 좋은 행동으로 기록해요.</p></div>
    <div class="panel"><h3>소리 단계별로 독립 수행 비율</h3>${barChart({ bars, target: { value: 80, label: '추천 기준 80%' } })}
      <p class="muted small-note">모든 장면 기록을 합쳤어요. 회차를 시작할 때의 소리 단계로 나눴어요.</p></div>
  </div>`;
}

// 관찰 메모에 넣을 한 줄 (사실만)
export function sensoryMemoLine(s) {
  if (!s.sensory) return null;
  const n = s.steps.length;
  const indep = s.steps.filter((x) => (x.result === '독립' || x.result === '혼자')).length;
  const br = s.breaks || [];
  const vd = s.volumeDowns || [];
  let line = `- ${dateKo(s.startedAt)}: 소리 ${s.sensory.soundLevel}단계, 쉬기 ${br.length}회${br.length ? `(${br.map((b) => fmtSec(b.sec)).join(', ')})` : ''}, ${n}단계 중 ${indep}단계 독립 수행`;
  if (vd.length) line += `, 스스로 소리 줄이기 ${vd.length}회(${vd.map((v) => `${v.from}→${v.to}단계`).join(', ')})`;
  const extra = [];
  if (s.sensory.brightness === '어둡게') extra.push('화면 어둡게');
  if (s.sensory.reduceMotion) extra.push('움직임 줄이기');
  if (s.sensory.simplify) extra.push('화면 단순하게');
  if (s.sensory.caption !== '보통') extra.push(`자막 ${s.sensory.caption}`);
  if (extra.length) line += ` / 화면 설정: ${extra.join(', ')}`;
  return line;
}
