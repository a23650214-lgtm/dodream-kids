// 기록 저장소: 내 컴퓨터의 JSON 파일에 저장해요.
// 음성(녹음)은 절대 저장하지 않고, 글자로 바뀐 말과 분석 결과만 저장해요.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const RECORDS_FILE = path.join(DATA_DIR, 'records.json');
const SEED_FILE = path.join(DATA_DIR, 'demo-seed.json');

function emptyDb() {
  return { students: [], sessions: [] };
}

function load() {
  if (fs.existsSync(RECORDS_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(RECORDS_FILE, 'utf8'));
    } catch (err) {
      console.error('기록 파일을 읽지 못했어요. 새로 시작해요:', err.message);
    }
  }
  // 처음 켤 때는 시연용 예시 데이터로 시작해요.
  if (fs.existsSync(SEED_FILE)) {
    return JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
  }
  return emptyDb();
}

const db = load();
let saveTimer = null;

function saveSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = RECORDS_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, RECORDS_FILE);
  }, 200);
}

export const store = {
  listStudents() {
    return db.students;
  },
  getStudent(id) {
    return db.students.find((s) => s.id === id);
  },
  listSessions(filter = {}) {
    return db.sessions.filter(
      (s) =>
        (!filter.studentId || s.studentId === filter.studentId) &&
        (!filter.sceneId || s.sceneId === filter.sceneId),
    );
  },
  getSession(id) {
    return db.sessions.find((s) => s.id === id);
  },
  addSession(session) {
    db.sessions.push(session);
    saveSoon();
    return session;
  },
  updateSession(id, fn) {
    const s = this.getSession(id);
    if (!s) return null;
    fn(s);
    saveSoon();
    return s;
  },
  // 학생 설정 바꾸기 (교사 화면 · 학생 화면의 이어폰 음량)
  updateStudent(id, fn) {
    const s = this.getStudent(id);
    if (!s) return null;
    fn(s);
    saveSoon();
    return s;
  },
  // 시연용 예시로 되돌리기 (교사 화면 버튼에서 사용)
  resetToDemo() {
    const fresh = fs.existsSync(SEED_FILE) ? JSON.parse(fs.readFileSync(SEED_FILE, 'utf8')) : emptyDb();
    db.students = fresh.students;
    db.sessions = fresh.sessions;
    saveSoon();
  },
};
