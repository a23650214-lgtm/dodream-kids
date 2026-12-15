// 기록 저장소: 내 컴퓨터의 JSON 파일에 저장해요.
// 음성(녹음)은 절대 저장하지 않고, 글자로 바뀐 말과 분석 결과만 저장해요.
import fs from 'node:fs';
import { migrateSessions } from './prompting.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const RECORDS_FILE = path.join(DATA_DIR, 'records.json');
const SEED_FILE = path.join(DATA_DIR, 'demo-seed.json');

function emptyDb() {
  return { classInfo: { name: '우리 반' }, lesson: null, sceneAdmin: {}, town: { picturePassword: false, rules: {} }, lessonLog: [], previews: [], students: [], sessions: [] };
}
// 예전 파일에도 새 칸이 있게 채워요
function fill(d) {
  d.classInfo ||= { name: '우리 반' };
  d.lesson ??= null;
  d.sceneAdmin ||= {};
  d.town ||= { picturePassword: false, rules: {} };
  d.lessonLog ||= []; // 수업마다 점검표
  d.previews ||= []; // 미리 보기를 본 기록
  d.students ||= [];
  d.sessions ||= [];
  return d;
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

const db = fill(load());
// 예전 기록(혼자/힌트/도움)을 촉진 기록(독립/말 촉진/시범 촉진)으로 옮겨요
if (migrateSessions(db)) setTimeout(() => saveSoon(), 0);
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
  addStudent(st) {
    db.students.push(st);
    saveSoon();
    return st;
  },
  // 학생과 그 학생의 기록을 모두 지워요
  removeStudent(id) {
    db.students = db.students.filter((s) => s.id !== id);
    db.sessions = db.sessions.filter((s) => s.studentId !== id);
    saveSoon();
  },
  // 반 이름, 오늘 수업, 장면 관리 설정
  get classInfo() {
    return db.classInfo;
  },
  get lesson() {
    return db.lesson;
  },
  get sceneAdmin() {
    return db.sceneAdmin;
  },
  // 그림 비밀번호 켜기/끄기, 동네 지도 여는 조건
  get town() {
    return db.town;
  },
  get lessonLog() {
    return db.lessonLog;
  },
  get previews() {
    return db.previews;
  },
  update(fn) {
    fn(db);
    saveSoon();
  },
  exportAll() {
    return JSON.parse(JSON.stringify(db));
  },
  // 연습 기록 지우기 (학생 목록은 남겨요. withStudents면 학생도 지워요)
  clearRecords({ withStudents = false } = {}) {
    db.sessions = [];
    db.lesson = null;
    db.lessonLog = [];
    db.previews = [];
    if (withStudents) db.students = [];
    saveSoon();
  },
  // 시연용 예시로 되돌리기 (교사 화면 버튼에서 사용)
  resetToDemo() {
    const fresh = fill(fs.existsSync(SEED_FILE) ? JSON.parse(fs.readFileSync(SEED_FILE, 'utf8')) : emptyDb());
    db.students = fresh.students;
    db.sessions = fresh.sessions;
    db.classInfo = fresh.classInfo;
    db.lesson = fresh.lesson;
    db.sceneAdmin = fresh.sceneAdmin;
    db.town = fresh.town;
    db.lessonLog = fresh.lessonLog;
    db.previews = fresh.previews;
    migrateSessions(db);
    saveSoon();
  },
};
