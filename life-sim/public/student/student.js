// 학생 화면 (1단계: 학생 고르기 + 교사 화면에 '접속' 알리기)
const $ = (s) => document.querySelector(s);

async function sendLive(state) {
  await fetch('/api/live', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state),
  }).catch(() => {});
}

async function init() {
  const students = await fetch('/api/students').then((r) => r.json());
  const list = $('#studentList');
  for (const s of students) {
    const b = document.createElement('button');
    b.className = 'student-btn';
    b.innerHTML = `<span class="avatar">${s.avatar}</span>${s.name}`;
    b.onclick = () => start(s);
    list.append(b);
  }
}

function start(student) {
  $('#pick').classList.add('hidden');
  $('#play').classList.remove('hidden');
  $('#whoName').textContent = student.name;
  sendLive({ studentId: student.id, sceneId: 'store', sceneName: '편의점', stepIndex: 0, stepName: '시작 전', online: true });
}

init();
