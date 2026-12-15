// ⚙️ 설정: 반 이름 · 학생 추가·삭제 · 음성 안내 · 데이터 내보내기·지우기
import { $, $$, api, app, esc, toast, reloadBase, DEMO } from './common.js';
import { passwordSwitchPanel } from './town-admin.js';

let root = null;
const AVATARS = ['🙂', '🐻', '🐰', '🦊', '🐢', '🐬', '🐱', '🐶', '🐼', '🦁', '🐧', '🦉'];

export async function render(el) {
  root = el;
  paint();
}
export function onRecord(d) {
  if (d.students && root && !root.classList.contains('hidden')) paint();
}

function paint() {
  root.innerHTML = `
    <header class="page-head"><div><h1>⚙️ 설정</h1><div class="sub">모든 기록은 이 컴퓨터의 파일(data/records.json)에만 저장돼요.</div></div></header>
    <div class="privacy-box" style="margin-bottom:18px">🔒 <b>음성은 저장하지 않아요.</b> 학생 음성(녹음)은 저장하지도, 다른 곳으로 보내지도 않아요. 음성 인식으로 바뀐 <b>글자</b>와 <b>분석 결과</b>만 이 컴퓨터에 저장해요.<br>
      🤖 AI 분석 값(상황 적합성, 목소리 크기, 명료도, 추천)은 모두 <b>추정</b>이에요. 평가와 판단은 선생님이 직접 해 주세요.<br>
      🧑‍💼 직원 이미지는 Google Flow로 만든 가상 인물이에요. 실제 인물이 아니에요. ${DEMO} 표시는 시연을 위해 만든 가상 자료예요.</div>
    <div class="grid2">
      <div class="panel"><h2>🏫 반 이름</h2>
        <form id="clsForm" class="copy-row"><input type="text" id="clsName" maxlength="30" value="${esc(app.classInfo.name)}" aria-label="반 이름" style="flex:1"><button class="btn small" type="submit">저장</button></form></div>
      <div class="panel"><h2>＋ 학생 추가</h2>
        <form id="addForm"><div class="copy-row"><input type="text" id="newName" maxlength="20" placeholder="이름" aria-label="새 학생 이름" required style="flex:1">
          <select id="newAvatar" aria-label="아바타">${AVATARS.map((a) => `<option>${a}</option>`).join('')}</select>
          <button class="btn small" type="submit">＋ 추가</button></div>
          <p class="muted small">추가한 뒤 학생 페이지에서 학년, IEP 목표, 감각 설정을 정해 주세요.</p></form></div>
    </div>
    <div id="pwPanel" style="margin-top:18px"></div>
    <div class="panel" style="margin-top:18px"><h2>👥 학생 목록 (${app.students.length}명)</h2>
      ${app.students
        .map((s) => `<div class="stu-row"><span style="font-size:32px">${s.avatar}</span><span class="nm">${esc(s.name)} ${s.demo ? DEMO : ''}</span>
          <a class="btn secondary small" href="#student/${s.id}">프로필</a><button class="btn danger small" data-del="${s.id}">🗑 삭제</button></div>`)
        .join('')}</div>
    <div class="grid2">
      <div class="panel"><h2>📦 데이터 내보내기</h2><p class="muted small">기록을 파일로 저장해요. 음성은 들어 있지 않아요.</p>
        <div class="copy-row"><a class="btn small" href="/api/export?format=csv" download>📊 표(CSV) 내려받기</a><a class="btn secondary small" href="/api/export" download>🗂 전체(JSON) 내려받기</a></div></div>
      <div class="panel danger-zone"><h2>🗑 데이터 지우기</h2><p class="muted small">지운 기록은 되돌릴 수 없어요. 먼저 내보내기를 해 두세요.</p>
        <div class="copy-row"><button class="btn danger small" id="clearRec">연습 기록만 지우기</button><button class="btn danger small" id="clearAll">학생과 기록 모두 지우기</button>
          <button class="btn secondary small" id="resetDemo">↺ 시연용 예시로 되돌리기</button></div></div>
    </div>`;
  passwordSwitchPanel($('#pwPanel', root));
  $('#clsForm', root).onsubmit = async (e) => {
    e.preventDefault();
    await api.put('/api/class', { name: $('#clsName', root).value });
    await reloadBase();
    window.__paintClass?.();
    toast('✔ 반 이름을 저장했어요', 'ok');
  };
  $('#addForm', root).onsubmit = async (e) => {
    e.preventDefault();
    const s = await api.post('/api/students', { name: $('#newName', root).value, avatar: $('#newAvatar', root).value });
    await reloadBase();
    toast(`✔ ${s.name} 학생을 추가했어요`, 'ok');
    paint();
  };
  $$('[data-del]', root).forEach((b) => {
    b.onclick = async () => {
      const s = app.students.find((x) => x.id === b.dataset.del);
      if (!confirm(`${s.name} 학생과 그 학생의 모든 기록을 지울까요?`)) return;
      if (!confirm('정말 지울까요? 되돌릴 수 없어요.')) return;
      await api.del(`/api/students/${s.id}`);
      await reloadBase();
      paint();
    };
  });
  const clear = async (withStudents) => {
    if (!confirm(withStudents ? '학생과 모든 기록을 지울까요?' : '모든 연습 기록을 지울까요? (학생 목록은 남아요)')) return;
    const typed = prompt('지우려면 "지우기"라고 적어 주세요.');
    if (typed !== '지우기') return toast('지우지 않았어요');
    await api.post('/api/data/clear', { confirm: '지우기', withStudents });
    await reloadBase();
    toast('🗑 지웠어요');
    paint();
  };
  $('#clearRec', root).onclick = () => clear(false);
  $('#clearAll', root).onclick = () => clear(true);
  $('#resetDemo', root).onclick = async () => {
    if (!confirm('지금 기록을 지우고 시연용 예시 학생 5명과 4주 기록으로 되돌릴까요?')) return;
    await api.post('/api/demo/reset');
    await reloadBase();
    window.__paintClass?.();
    toast('↺ 시연용 예시로 되돌렸어요');
    paint();
  };
}
