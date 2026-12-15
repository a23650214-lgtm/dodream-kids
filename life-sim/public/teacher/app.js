// 교사 화면: 왼쪽 메뉴 + 화면 바꾸기 + 실시간 연결
// 주소: #today · #students · #student/s1 · #report · #scenes · #settings
import { $, $$, app, reloadBase, bindTooltips, esc } from './common.js';
import * as today from './today.js';
import * as students from './students.js';
import * as report from './report.js';
import * as scenesView from './scenes-admin.js';
import * as settings from './settings-page.js';
import { bindHelp } from './help.js';

const VIEWS = { today, students, report, scenes: scenesView, settings };
let current = null;

await reloadBase();
$('#aiMode').textContent = app.status.aiMode === 'claude' ? '🤖 AI: Claude 사용 중' : '📴 AI 없이 연습 모드';
const paintClass = () => ($('#className').textContent = app.classInfo.name || '');
paintClass();

function route() {
  const [name, arg] = (location.hash.slice(1) || 'today').split('/');
  const key = name === 'student' ? 'students' : VIEWS[name] ? name : 'today';
  for (const k of Object.keys(VIEWS)) $(`#view-${k}`).classList.toggle('hidden', k !== key);
  $$('.nav').forEach((a) => a.classList.toggle('on', a.dataset.view === key));
  if (current && current !== VIEWS[key]) current.leave?.();
  current = VIEWS[key];
  current.render($(`#view-${key}`), { studentId: arg ? decodeURIComponent(arg) : null });
  $('#main').scrollTop = 0;
}
addEventListener('hashchange', route);

// 실시간 (학생 화면 → 서버 → 여기)
const es = new EventSource('/api/events');
es.onopen = () => {
  $('#conn').textContent = '● 실시간 연결됨';
  $('#conn').classList.add('on');
};
es.onerror = () => {
  $('#conn').textContent = '다시 연결 중…';
  $('#conn').classList.remove('on');
};
es.addEventListener('snapshot', (e) => {
  app.live.clear();
  for (const st of JSON.parse(e.data)) app.live.set(st.studentId, st);
  current?.onLive?.();
});
es.addEventListener('live', (e) => {
  const st = JSON.parse(e.data);
  app.live.set(st.studentId, st);
  current?.onLive?.(st);
});
es.addEventListener('lesson', (e) => {
  app.lesson = JSON.parse(e.data);
  current?.onLesson?.();
});
let recT;
es.addEventListener('record', (e) => {
  const d = JSON.parse(e.data);
  clearTimeout(recT);
  recT = setTimeout(async () => {
    if (d.students) {
      await reloadBase();
      paintClass();
    }
    current?.onRecord?.(d);
  }, 400);
});

// 왼쪽 메뉴의 '막힘' 숫자 (다른 메뉴에 있어도 보이게)
export function paintStuck(n) {
  const b = $('#navStuck');
  b.classList.toggle('hidden', !n);
  b.textContent = n ? `⚠️ ${n}` : '';
  b.title = n ? `막힌 학생 ${n}명` : '';
}
window.__paintStuck = paintStuck;
window.__paintClass = paintClass;

bindTooltips(document.body, $('#tooltip'));
bindHelp(document);
route();
setInterval(() => today.tickStuck?.(), 1000);
void esc;
