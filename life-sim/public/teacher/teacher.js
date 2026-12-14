// 교사 화면 (1단계: 학생 카드 + 실시간 연결)
const $ = (s) => document.querySelector(s);
const students = await fetch('/api/students').then((r) => r.json());
const status = await fetch('/api/status').then((r) => r.json());
const live = new Map();

$('#aiMode').textContent = status.aiMode === 'claude' ? '🤖 AI: Claude 사용 중' : '📴 AI 없이 연습 모드';

function render() {
  $('#cards').innerHTML = students
    .map((s) => {
      const st = live.get(s.id);
      const where = st ? `${st.sceneName} · ${st.stepName}` : '아직 접속 전이에요';
      return `<div class="card ${st?.online ? 'online' : ''}">
        <div class="who"><span class="avatar">${s.avatar}</span>${s.name}<span class="dot"></span></div>
        <div class="state">${where}</div>
        ${s.demo ? '<span class="badge-demo">시연용 예시</span>' : ''}
      </div>`;
    })
    .join('');
}

const es = new EventSource('/api/events');
es.onopen = () => { $('#conn').textContent = '● 실시간 연결됨'; $('#conn').classList.add('on'); };
es.onerror = () => { $('#conn').textContent = '다시 연결 중…'; $('#conn').classList.remove('on'); };
es.addEventListener('snapshot', (e) => { for (const st of JSON.parse(e.data)) live.set(st.studentId, st); render(); });
es.addEventListener('live', (e) => { const st = JSON.parse(e.data); live.set(st.studentId, st); render(); });
render();
