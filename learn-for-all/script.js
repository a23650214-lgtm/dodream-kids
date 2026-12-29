// 배움의 사각지대 - 화면을 그리고 이어 주는 코드
// 수업 내용은 모두 content.js에 있습니다. 여기에는 버튼과 안내 글자만 있습니다.

const UI = {
  ko: {
    goal: "학습목표",
    info: "3단원 · 3문제",
    start: "시작하기",
    unitProgress: (n, all) => `${n}/${all} 단원`,
    quizProgress: (n, all) => `문제 ${n}/${all}`,
    sample: "예시 글",
    body: "배우기",
    key: "핵심 한 줄",
    think: "생각해 보기",
    prev: "이전",
    next: "다음",
    toQuiz: "문제 풀기",
    backToQuestion: "문제로 돌아가기",
    quizTitle: "배운 내용 확인하기",
    check: "정답 확인",
    pickOne: "답을 하나 골라 주세요.",
    right: "정답입니다",
    wrong: "오답입니다",
    answerIs: "정답: ",
    relearn: "다시 배우기",
    nextQuestion: "다음 문제",
    toResult: "결과 보기",
    resultTitle: "결과",
    score: (n, all) => `${all}문제 중 ${n}문제를 맞혔습니다.`,
    reached: "학습목표 도달",
    notReached: "아래 단원을 다시 보고 문제를 풀어 보세요.",
    restart: "처음부터",
    brand: "배움의 사각지대",
    footer: "AI로 초안을 만들고 선택에 따라 보여 주는 시범 웹입니다",
    helpTitle: "어떤 도움이 필요하세요?",
    helpHint: "여러 개를 함께 고를 수 있어요. 언제든 다시 바꿀 수 있어요.",
    view: "보기와 듣기",
    big: "큰 글자",
    contrast: "고대비",
    voice: "음성 읽기",
    language: "언어",
    time: "한 번에 배울 시간",
    minutes: (n) => `${n}분`,
    chosen: "고른 도움",
    preview: "미리보기",
    planTitle: (n) => (n === 1 ? "한 번에 모두 배워요" : `${n}번에 나누어 모두 배워요`),
    quizName: "3문제 풀기",
    toLesson: "수업 시작하기",
    back: "돌아가기",
    change: "도움 바꾸기",
    draft: "",
    storageOff: "이 브라우저에서는 진도가 저장되지 않아요. 수업은 계속할 수 있어요.",
    breakTitle: "오늘 분량을 마쳤어요",
    nextUp: "다음에 할 것: ",
    rest: "쉬었다 하기",
    goOn: "계속하기",
    resumeTitle: "지난번에 여기까지 했어요",
    restTitle: "여기까지 했어요",
    restSaved: "진도를 저장했어요. 창을 닫아도 돼요.",
    unitsDone: (n, all) => `${all}단원 중 ${n}단원을 마쳤어요.`,
    review: "지난 단원 핵심 한 줄",
    resume: "이어서 하기",
    clear: "기록 지우기",
    clearAsk: "기록을 지울까요?",
    clearInfo: "고른 도움과 진도, 문제 결과가 모두 지워져요. 되돌릴 수 없어요.",
    clearYes: "지우기",
    cancel: "취소",
    read: "읽기",
    stop: "멈추기",
    noVoice: "이 기기에는 이 언어 음성이 없어요. 글로 볼 수 있어요.",
    voiceFail: "음성을 읽지 못했어요. 글로 볼 수 있어요.",
    glossary: "용어 도움말",
    original: "한국어 원문 보기",
    summary: "핵심 정리",
    lead: "같은 수업을, 나에게 편한 방법으로",
    points: ["필요한 도움을 섞어서 골라요", "쉬었다가 이어서 배워요", "모두 같은 문제로 확인해요"],
    steps: { source: "출처", evidence: "근거", date: "작성일", quiz: "문제" },
    here: "지금 위치: ",
    stepDone: "완료",
    stepNow: "지금",
    find: "직접 찾아보기",
    found: "찾았어요",
    findAgain: "다시 찾아보세요",
    skip: "건너뛰기",
    finishUnits: "3단원 마치기",
    unitsAllDone: "3단원을 모두 배웠어요",
    quizLeft: "이제 3문제만 남았어요.",
    allDone: "수업을 모두 마쳤어요",
    reading: "읽는 중"
  },
  // 쉬운 한국어: 한국어 메뉴에서 어려운 말만 바꾼다 (아래 Object.assign)
  easy: {
    goal: "오늘 배울 것",
    sample: "연습용 글",
    key: "꼭 기억할 한 줄",
    quizTitle: "배운 것을 문제로 확인해요",
    right: "맞았어요",
    wrong: "틀렸어요",
    score: (n, all) => `${all}문제 중 ${n}문제를 맞혔어요.`,
    reached: "학습목표 도달: 오늘 배울 것을 다 배웠어요",
    notReached: "아래 단원을 다시 보고 문제를 풀어 보세요.",
    contrast: "글자와 바탕을 더 뚜렷하게",
    draft: "검토 중인 초안",
    review: "지난번에 배운 한 줄",
    glossary: "어려운 말 풀이",
    summary: "꼭 기억할 내용",
    steps: { source: "쓴 사람", evidence: "근거", date: "쓴 날", quiz: "문제" },
    here: "지금 배우는 곳: "
  },
  en: {
    goal: "Learning goal",
    info: "3 units · 3 questions",
    start: "Start",
    unitProgress: (n, all) => `Unit ${n}/${all}`,
    quizProgress: (n, all) => `Question ${n}/${all}`,
    sample: "Sample post",
    body: "Learn",
    key: "Key point",
    think: "Think about it",
    prev: "Previous",
    next: "Next",
    toQuiz: "Go to the questions",
    backToQuestion: "Back to the question",
    quizTitle: "Check what you learned",
    check: "Check answer",
    pickOne: "Please choose one answer.",
    right: "Correct",
    wrong: "Incorrect",
    answerIs: "Correct answer: ",
    relearn: "Study again",
    nextQuestion: "Next question",
    toResult: "See results",
    resultTitle: "Results",
    score: (n, all) => `You got ${n} of ${all} questions right.`,
    reached: "Learning goal reached",
    notReached: "Study the units below again, then try the questions.",
    restart: "Start over",
    brand: "LEARN FOR ALL",
    footer: "This is a demo website. AI wrote the first drafts, and the site shows them based on your choices.",
    helpTitle: "What help do you need?",
    helpHint: "You can choose more than one. You can change them at any time.",
    view: "Viewing and listening",
    big: "Large text",
    contrast: "High contrast",
    voice: "Read aloud",
    language: "Language",
    time: "Time for one session",
    minutes: (n) => `${n} min`,
    chosen: "Your choices",
    preview: "Preview",
    planTitle: (n) => (n === 1 ? "Learn everything in 1 session" : `Learn everything in ${n} sessions`),
    quizName: "3 questions",
    toLesson: "Start the lesson",
    back: "Go back",
    change: "Change help",
    draft: "Draft translation under review",
    storageOff: "Your progress cannot be saved in this browser. You can still continue the lesson.",
    breakTitle: "You finished today's part",
    nextUp: "Next: ",
    rest: "Take a break",
    goOn: "Continue",
    resumeTitle: "This is where you stopped last time",
    restTitle: "You are here",
    restSaved: "Your progress is saved. You can close this window.",
    unitsDone: (n, all) => `You finished ${n} of ${all} units.`,
    review: "Key point from the last unit",
    resume: "Continue learning",
    clear: "Delete my record",
    clearAsk: "Delete your record?",
    clearInfo: "Your choices, progress, and answers will all be deleted. This cannot be undone.",
    clearYes: "Delete",
    cancel: "Cancel",
    read: "Read",
    stop: "Stop",
    noVoice: "This device has no voice for this language. You can read the text.",
    voiceFail: "The voice could not be played. You can read the text.",
    glossary: "Word help",
    original: "Show Korean original",
    summary: "Summary",
    lead: "The same lesson, in the way that suits you",
    points: ["Mix and choose the help you need", "Take a break and continue later", "Everyone checks with the same questions"],
    steps: { source: "Source", evidence: "Evidence", date: "Date", quiz: "Questions" },
    here: "You are at: ",
    stepDone: "Done",
    stepNow: "Now",
    find: "Find it yourself",
    found: "You found it",
    findAgain: "Please look again",
    skip: "Skip",
    finishUnits: "Finish the 3 units",
    unitsAllDone: "You learned all 3 units",
    quizLeft: "Only 3 questions are left.",
    allDone: "You finished the whole lesson",
    reading: "Reading"
  },
  vi: {
    goal: "Mục tiêu học tập",
    info: "3 bài · 3 câu hỏi",
    start: "Bắt đầu",
    unitProgress: (n, all) => `Bài ${n}/${all}`,
    quizProgress: (n, all) => `Câu hỏi ${n}/${all}`,
    sample: "Bài viết mẫu",
    body: "Nội dung học",
    key: "Điểm chính",
    think: "Hãy suy nghĩ",
    prev: "Trước",
    next: "Tiếp",
    toQuiz: "Làm câu hỏi",
    backToQuestion: "Quay lại câu hỏi",
    quizTitle: "Kiểm tra nội dung đã học",
    check: "Kiểm tra đáp án",
    pickOne: "Hãy chọn một đáp án.",
    right: "Đúng",
    wrong: "Sai",
    answerIs: "Đáp án đúng: ",
    relearn: "Học lại",
    nextQuestion: "Câu tiếp theo",
    toResult: "Xem kết quả",
    resultTitle: "Kết quả",
    score: (n, all) => `Bạn trả lời đúng ${n}/${all} câu.`,
    reached: "Đã đạt mục tiêu học tập",
    notReached: "Hãy học lại các bài dưới đây rồi làm lại câu hỏi.",
    restart: "Học lại từ đầu",
    brand: "LEARN FOR ALL",
    footer: "Đây là trang web thử nghiệm. AI viết bản nháp và trang web hiển thị theo lựa chọn của bạn.",
    helpTitle: "Bạn cần hỗ trợ gì?",
    helpHint: "Bạn có thể chọn nhiều mục cùng lúc và thay đổi bất cứ lúc nào.",
    view: "Xem và nghe",
    big: "Chữ lớn",
    contrast: "Tương phản cao",
    voice: "Đọc thành tiếng",
    language: "Ngôn ngữ",
    time: "Thời gian mỗi lần học",
    minutes: (n) => `${n} phút`,
    chosen: "Hỗ trợ đã chọn",
    preview: "Xem trước",
    planTitle: (n) => (n === 1 ? "Học tất cả trong 1 lần" : `Học tất cả, chia thành ${n} lần`),
    quizName: "3 câu hỏi",
    toLesson: "Bắt đầu bài học",
    back: "Quay lại",
    change: "Đổi hỗ trợ",
    draft: "Bản dịch nháp đang được kiểm tra",
    storageOff: "Trình duyệt này không lưu được tiến độ. Bạn vẫn có thể tiếp tục học.",
    breakTitle: "Bạn đã học xong phần hôm nay",
    nextUp: "Tiếp theo: ",
    rest: "Nghỉ rồi học sau",
    goOn: "Học tiếp",
    resumeTitle: "Lần trước bạn đã học đến đây",
    restTitle: "Bạn đã học đến đây",
    restSaved: "Đã lưu tiến độ. Bạn có thể đóng cửa sổ này.",
    unitsDone: (n, all) => `Bạn đã học xong ${n}/${all} bài.`,
    review: "Điểm chính của bài trước",
    resume: "Tiếp tục học",
    clear: "Xóa dữ liệu học",
    clearAsk: "Bạn có muốn xóa dữ liệu học không?",
    clearInfo: "Hỗ trợ đã chọn, tiến độ và kết quả câu hỏi sẽ bị xóa hết. Không thể khôi phục.",
    clearYes: "Xóa",
    cancel: "Hủy",
    read: "Đọc",
    stop: "Dừng",
    noVoice: "Thiết bị này không có giọng đọc cho ngôn ngữ này. Bạn có thể đọc bằng chữ.",
    voiceFail: "Không phát được giọng đọc. Bạn có thể đọc bằng chữ.",
    glossary: "Giải thích từ khó",
    original: "Xem bản gốc tiếng Hàn",
    summary: "Tóm tắt",
    lead: "Cùng một bài học, theo cách phù hợp với bạn",
    points: ["Chọn và kết hợp những hỗ trợ bạn cần", "Nghỉ rồi học tiếp sau", "Mọi người kiểm tra bằng cùng câu hỏi"],
    steps: { source: "Nguồn", evidence: "Bằng chứng", date: "Ngày đăng", quiz: "Câu hỏi" },
    here: "Vị trí hiện tại: ",
    stepDone: "Xong",
    stepNow: "Đang học",
    find: "Tự tìm thử",
    found: "Bạn đã tìm thấy",
    findAgain: "Hãy tìm lại",
    skip: "Bỏ qua",
    finishUnits: "Hoàn thành 3 bài",
    unitsAllDone: "Bạn đã học xong cả 3 bài",
    quizLeft: "Bây giờ chỉ còn 3 câu hỏi.",
    allDone: "Bạn đã hoàn thành toàn bộ bài học",
    reading: "Đang đọc"
  }
};
UI.easy = Object.assign({}, UI.ko, UI.easy);

const screen = document.getElementById("screen");
const ui = () => UI[lang];

// 언어 이름, 화면 lang 값, 음성 언어
const LANGS = {
  ko: { name: "한국어", html: "ko", voice: "ko-KR" },
  easy: { name: "쉬운 한국어", html: "ko", voice: "ko-KR" },
  en: { name: "English", html: "en", voice: "en-US" },
  vi: { name: "Tiếng Việt", html: "vi", voice: "vi-VN" }
};

// ---------- 기억하는 것 ----------

let lang = "ko";
let help = { big: false, contrast: false, voice: false, time: 20 }; // 고른 도움
let started = false; // 수업을 시작했는지
let done = [];       // 끝낸 단원. 예: ["source"]
let answers = {};    // 문제별로 확인을 마친 답. 예: { q1: 1 }
let picks = {};      // 골랐지만 아직 확인하지 않은 답 (저장하지 않음)
let found = {};      // 직접 찾아보기에서 찾은 단원 (저장하지 않고 점수에도 넣지 않음)
let current = null;  // 지금 화면을 다시 그리는 함수

const STORE_KEY = "learn-for-all-v1";
let storageOK = true;

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ lang, help, started, done, answers }));
    storageOK = true;
  } catch (e) {
    storageOK = false;
  }
  drawStorageNote();
}

// 저장된 값이 이상하면 그 값만 버리고 기본값을 쓴다
function load() {
  try {
    const old = JSON.parse(localStorage.getItem(STORE_KEY)) || {};
    if (Object.hasOwn(LANGS, old.lang)) lang = old.lang;
    const h = old.help || {};
    for (const key of ["big", "contrast", "voice"]) help[key] = h[key] === true;
    if (Object.hasOwn(TIME_PLANS, h.time)) help.time = Number(h.time);
    started = old.started === true;
    if (Array.isArray(old.done)) {
      done = LESSON.units.map((u) => u.id).filter((id) => old.done.includes(id));
    }
    for (const q of LESSON.quiz) {
      const picked = (old.answers || {})[q.id];
      if (q.options.ko[picked] !== undefined) answers[q.id] = Number(picked);
    }
  } catch (e) {
    // 읽지 못하면 처음 상태로 시작한다. 저장이 되는지는 save()가 확인한다.
  }
}

// ---------- 도우미 ----------

// 요소 하나를 만든다. 예: el("p", { className: "key" }, "글자")
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function button(label, onclick, main = false) {
  return el("button", { type: "button", className: main ? "main" : "", onclick }, label);
}

// 새 화면으로 바꾸고, 화면 제목으로 초점을 옮긴다
function show(title, before, ...rest) {
  stopReading(); // 화면이나 언어가 바뀌면 읽기를 멈춘다
  drawFrame();
  const isFirstLoad = !screen.querySelector("h1");
  const h1 = el("h1", { tabIndex: -1 }, title);
  screen.replaceChildren(...before, h1, ...rest);
  document.title = `${title} - ${ui().brand}`;
  window.scrollTo(0, 0);
  if (!isFirstLoad) h1.focus({ preventScroll: true }); // 처음 열 때는 옮길 필요가 없다
}

// 맨 위와 맨 아래: 고른 도움, 초안 표시, 언어, 글자 크기, 고대비
function drawFrame() {
  const root = document.documentElement;
  root.lang = LANGS[lang].html;
  root.classList.toggle("big", help.big);
  root.classList.toggle("contrast", help.contrast);

  const id = (name) => document.getElementById(name);
  id("brand").textContent = ui().brand;
  id("footer").textContent = ui().footer;
  id("tools").hidden = !started;
  id("chosen").textContent = chosenLine();
  id("change").textContent = ui().change;

  const draft = id("draft");
  draft.hidden = REVIEWED[lang];
  draft.textContent = ui().draft;
  if (LANGS[lang].html !== "ko") {
    draft.append(" (", el("span", { lang: "ko" }, "번역 검토 중인 초안"), ")");
  }
  drawStorageNote();
}

function drawStorageNote() {
  const text = storageOK ? "" : ui().storageOff;
  const note = document.getElementById("storage-note");
  if (note.textContent !== text) note.textContent = text;
}

// 고른 도움을 한 줄로. 예: 큰 글자 + Tiếng Việt + 5분
function chosenLine() {
  return [
    ...["big", "contrast", "voice"].filter((key) => help[key]).map((key) => ui()[key]),
    LANGS[lang].name,
    ui().minutes(help.time)
  ].join(" + ");
}

// 누르면 펼쳐지고 다시 누르면 닫히는 칸
function toggle(label, ...content) {
  const box = el("div", { hidden: true }, ...content);
  const b = button(label, () => {
    box.hidden = !box.hidden;
    b.setAttribute("aria-expanded", String(!box.hidden));
  });
  b.setAttribute("aria-expanded", "false");
  return el("div", { className: "toggle" }, b, box);
}

// ---------- 음성 읽기 ----------

const synth = window.speechSynthesis;
let speaking = [];          // 읽는 중인 문장들
let voicesWaited = !synth;  // 음성 목록을 충분히 기다렸는지
let updateReader = () => {};
let readingNote = null;     // "읽는 중"을 보여 주는 칸

function stopReading() {
  speaking = [];
  if (readingNote) readingNote.textContent = "";
  if (synth) synth.cancel();
}

// 지금 언어와 같은 언어의 음성만 고른다. 없으면 undefined
function findVoice() {
  if (!synth) return undefined;
  const want = LANGS[lang].voice.toLowerCase();
  const code = (v) => v.lang.replace("_", "-").toLowerCase();
  const voices = synth.getVoices();
  return voices.find((v) => code(v) === want)
    || voices.find((v) => code(v).split("-")[0] === want.split("-")[0]);
}

if (synth) {
  // 음성 목록은 늦게 준비될 수 있다
  if (synth.addEventListener) synth.addEventListener("voiceschanged", () => updateReader());
  setTimeout(() => { voicesWaited = true; updateReader(); }, 2000);
  window.addEventListener("pagehide", () => synth.cancel());
}

// [읽기][멈추기]. getTexts는 읽을 글 목록을 돌려주는 함수
function reader(getTexts) {
  if (!help.voice) return [];
  const notice = el("p", { className: "notice" });
  notice.setAttribute("role", "status");
  const reading = el("p", { className: "reading" });

  function read() {
    stopReading();
    const voice = findVoice();
    if (!voice) {
      notice.textContent = ui().noVoice;
      return;
    }
    notice.textContent = "";
    // 긴 글은 중간에 끊기는 브라우저가 있어 문장으로 나누어 읽는다
    const parts = getTexts().flatMap((t) => t.replace(/([.!?]["']?)\s+/g, "$1\n").split("\n"));
    const mine = parts.map((text) => {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.onerror = (e) => {
        if (speaking !== mine || e.error === "canceled" || e.error === "interrupted") return;
        stopReading();
        notice.textContent = ui().voiceFail;
      };
      return u;
    });
    mine.forEach((u) => {
      u.onstart = () => { if (speaking === mine) reading.textContent = ui().reading; };
    });
    mine[mine.length - 1].onend = () => { if (speaking === mine) reading.textContent = ""; };
    readingNote = reading;
    speaking = mine;
    mine.forEach((u) => synth.speak(u));
  }

  const readButton = button(ui().read, read);
  updateReader = () => {
    const has = Boolean(findVoice());
    readButton.disabled = !has && !voicesWaited; // 목록을 기다리는 동안만
    if (has && notice.textContent === ui().noVoice) notice.textContent = "";
    if (!has && voicesWaited) notice.textContent = ui().noVoice;
  };
  updateReader();

  return [el("div", { className: "reader" },
    el("div", { className: "buttons" }, readButton, button(ui().stop, stopReading)),
    reading, notice)];
}

// ---------- 이어 하기 ----------

// 아직 안 한 것 중 첫 번째: 단원 → 문제 → 결과
function nextStep() {
  const unitIndex = LESSON.units.findIndex((u) => !done.includes(u.id));
  if (unitIndex !== -1) {
    return { name: LESSON.units[unitIndex].title[lang], go: () => showUnit(unitIndex) };
  }
  const quizIndex = LESSON.quiz.findIndex((q) => !(q.id in answers));
  if (quizIndex !== -1) {
    return {
      name: ui().quizProgress(quizIndex + 1, LESSON.quiz.length),
      go: () => showQuestion(quizIndex)
    };
  }
  return { name: ui().resultTitle, go: showResult };
}

// 고른 시간의 한 묶음이 이 단원에서 끝나는지
function endsGroup(id) {
  return TIME_PLANS[help.time].some((group) => group[group.length - 1] === id);
}

// 단원을 끝냈을 때. 고른 시간의 한 묶음이 끝났으면 쉬는 화면을 보여 준다.
function finishUnit(index) {
  const id = LESSON.units[index].id;
  const go = () => (index === LESSON.units.length - 1 ? showQuestion(0) : showUnit(index + 1));
  if (done.includes(id)) return go();
  done.push(id);
  save();
  if (endsGroup(id)) showBreak();
  else go();
}

function resetProgress() {
  started = false;
  done = [];
  answers = {};
  picks = {};
  found = {};
}

function restart() {
  resetProgress();
  save();
  showStart();
}

// [기록 지우기]: 한 번 물어본 뒤 지운다
function clearButton() {
  return button(ui().clear, () => {
    const title = el("h2", { id: "clear-title" }, ui().clearAsk);
    const dialog = el("dialog", { onclose: () => dialog.remove() },
      title,
      el("p", {}, ui().clearInfo),
      el("div", { className: "buttons" },
        button(ui().cancel, () => dialog.close()),
        button(ui().clearYes, () => {
          dialog.close();
          clearRecord();
        }, true)));
    dialog.setAttribute("aria-labelledby", "clear-title");
    document.body.append(dialog);
    dialog.showModal();
  });
}

function clearRecord() {
  resetProgress();
  lang = "ko";
  help = { big: false, contrast: false, voice: false, time: 20 };
  try {
    localStorage.removeItem(STORE_KEY);
  } catch (e) {
    storageOK = false;
  }
  showStart();
}

const isRight = (q) => answers[q.id] === q.answer;

// ---------- 1. 시작 ----------

// focusId: 방금 누른 언어 버튼. 화면을 다시 그린 뒤 초점을 그대로 둔다.
function showStart(focusId = null) {
  current = () => showStart();
  const languages = el("div", { className: "languages" }, ...Object.keys(LANGS).map((key) => {
    const b = button(LANGS[key].name, () => {
      lang = key;
      save();
      showStart(b.id);
    });
    b.id = `start-${key}`;
    b.lang = LANGS[key].html;
    b.setAttribute("aria-pressed", String(key === lang));
    return b;
  }));
  languages.setAttribute("role", "group");
  languages.setAttribute("aria-label", ui().language);

  show(LESSON.title[lang], [languages],
    el("p", { className: "lead" }, ui().lead),
    el("ul", { className: "points" }, ...ui().points.map((text) => el("li", {}, text))),
    el("h2", {}, ui().goal),
    el("p", {}, LESSON.goal[lang]),
    el("p", {}, ui().info),
    el("div", { className: "buttons" }, button(ui().start, () => showHelp(null), true))
  );
  if (focusId) document.getElementById(focusId).focus();
}

// ---------- 도움 고르기 ----------

// back: [도움 바꾸기]로 왔을 때 돌아갈 화면. 시작할 때는 null
// focusId: 방금 고른 칸. 화면을 다시 그린 뒤 초점을 그대로 둔다.
function showHelp(back, focusId = null) {
  // 고르면 바로 저장하고 화면을 다시 그린다
  function option(type, name, value, label, checked, set) {
    const input = el("input", {
      type, name, value, checked, id: `${name}-${value}`,
      onchange: () => {
        set(input.checked);
        save();
        showHelp(back, input.id);
      }
    });
    return el("label", { className: "option" }, input, label);
  }
  const group = (title, options) => el("fieldset", {},
    el("legend", {}, title), el("div", { className: "choices" }, ...options));

  const first = LESSON.units[0];
  const plan = TIME_PLANS[help.time];
  const nameOf = (id) => (id === "quiz" ? ui().quizName
    : LESSON.units.find((u) => u.id === id).title[lang]);
  const y = window.scrollY;

  show(ui().helpTitle, [],
    el("p", {}, ui().helpHint),
    el("div", { className: "help" },
      el("div", {},
        group(ui().view, ["big", "contrast", "voice"].map((key) =>
          option("checkbox", "help", key, el("span", {}, ui()[key]), help[key],
            (on) => { help[key] = on; }))),
        group(ui().language, Object.keys(LANGS).map((key) =>
          option("radio", "lang", key, el("span", { lang: LANGS[key].html }, LANGS[key].name),
            lang === key, () => { lang = key; }))),
        group(ui().time, Object.keys(TIME_PLANS).map((key) =>
          option("radio", "time", key, el("span", {}, ui().minutes(key)),
            help.time === Number(key), () => { help.time = Number(key); })))
      ),
      el("section", { className: "preview" },
        el("h2", {}, ui().chosen),
        el("p", { id: "chosen-line" }, el("strong", {}, chosenLine())),
        el("h2", {}, ui().preview),
        ...reader(() => [first.title[lang], first.body[lang][0], first.key[lang]]),
        el("h3", {}, first.title[lang]),
        el("p", {}, first.body[lang][0]),
        el("p", { className: "key" }, first.key[lang]),
        el("h3", {}, ui().planTitle(plan.length)),
        el("ol", {}, ...plan.map((ids) => el("li", {}, ids.map(nameOf).join(", ")))))
    ),
    el("div", { className: "buttons" },
      button(back ? ui().back : ui().toLesson, back || (() => showUnit(0)), true),
      clearButton())
  );
  document.getElementById("tools").hidden = true; // 이 화면에는 미리보기에 이미 나온다

  if (focusId) {
    window.scrollTo(0, y);
    document.getElementById(focusId).focus();
  }
}

document.getElementById("change").onclick = () => showHelp(current);

// ---------- 쉬는 화면, 복귀 화면 ----------

function showBreak() {
  current = showBreak;
  const next = nextStep();
  const onlyQuizLeft = done.length === LESSON.units.length;
  show(onlyQuizLeft ? ui().unitsAllDone : ui().breakTitle, [],
    el("p", {}, onlyQuizLeft ? ui().quizLeft : ui().nextUp + next.name),
    el("div", { className: "buttons" },
      button(ui().rest, () => showResume(true)),
      button(ui().goOn, next.go, true))
  );
}

// resting: [쉬었다 하기]를 눌러서 왔는지
function showResume(resting = false) {
  current = () => showResume(resting);
  const next = nextStep();
  if (next.go === showResult) { // 이미 다 끝낸 사람
    show(ui().allDone, [],
      el("div", { className: "buttons" },
        button(ui().toResult, showResult, true),
        button(ui().restart, restart)));
    return;
  }
  const last = LESSON.units.filter((u) => done.includes(u.id)).pop();
  show(resting ? ui().restTitle : ui().resumeTitle, [],
    ...(resting && storageOK ? [el("p", {}, ui().restSaved)] : []),
    el("p", {}, ui().unitsDone(done.length, LESSON.units.length)),
    ...(last ? [
      el("h2", {}, `${ui().review}: ${last.title[lang]}`),
      el("p", { className: "key" }, last.key[lang])
    ] : []),
    el("p", {}, ui().nextUp + next.name),
    el("div", { className: "buttons" },
      button(ui().resume, next.go, true),
      button(ui().restart, restart),
      clearButton())
  );
}

// ---------- 2. 수업 ----------

// 진도 막대와 지금 위치. now는 단원 id 또는 "quiz"
function progressBar(now, detail) {
  const items = [...LESSON.units.map((u) => u.id), "quiz"].map((id) => {
    const state = id === now ? "now" : done.includes(id) ? "done" : "";
    const label = { now: ui().stepNow, done: ui().stepDone }[state];
    const item = el("li", { className: state }, el("span", {}, ui().steps[id]));
    if (label) item.append(el("span", {}, state === "done" ? `✓ ${label}` : label));
    if (state === "now") item.setAttribute("aria-current", "step");
    return item;
  });
  return [
    el("ol", { className: "steps" }, ...items),
    el("p", { className: "progress" }, `${ui().here}${ui().steps[now]} · ${detail}`)
  ];
}

// 직접 찾아보기: 예시 글을 네 버튼으로 나누어 보여 준다
function findActivity(unit, bodyHeading) {
  const task = LESSON.find[unit.id];
  const result = el("p", { className: "find-result" });
  result.setAttribute("role", "status");
  const skip = button(ui().skip, () => bodyHeading.focus());

  const parts = LESSON.sampleParts.map((part) => {
    const b = button(part.text[lang], () => {
      if (found[unit.id]) return;
      if (part.id === task.answer) {
        found[unit.id] = true;
        drawFound();
      } else {
        result.textContent = ui().findAgain;
      }
    });
    b.dataset.part = part.id;
    return b;
  });

  function drawFound() {
    parts.forEach((b) => {
      if (b.dataset.part === task.answer) {
        b.classList.add("found");
        b.append(` (✓ ${ui().found})`);
      } else {
        b.setAttribute("aria-disabled", "true");
      }
    });
    result.textContent = `${ui().found}. ${ui().key}: ${unit.key[lang]}`;
    skip.hidden = true;
  }
  if (found[unit.id]) drawFound();

  const box = el("div", { className: "sample parts" }, el("p", {}, LESSON.sampleKind[lang]), ...parts);
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", ui().sample);
  return [
    el("h2", {}, ui().find),
    el("p", {}, task.ask[lang]),
    box, result,
    el("div", { className: "buttons" }, skip)
  ];
}

// returnTo: [다시 배우기]로 왔을 때 돌아갈 문제 번호
function showUnit(index, returnTo = null) {
  current = () => showUnit(index, returnTo);
  if (!started) {
    started = true;
    save();
  }
  const unit = LESSON.units[index];
  const isLast = index === LESSON.units.length - 1;
  const buttons = el("div", { className: "buttons" });
  const bodyHeading = el("h2", { tabIndex: -1 }, ui().body);
  // 5분 학습에서는 3단원 다음에 바로 문제가 아니라 쉬는 화면이 나온다
  const lastLabel = endsGroup(unit.id) && !done.includes(unit.id) ? ui().finishUnits : ui().toQuiz;

  if (returnTo !== null) {
    buttons.append(button(ui().backToQuestion, () => showQuestion(returnTo), true));
  } else {
    buttons.append(
      button(ui().prev, () => (index === 0 ? showStart() : showUnit(index - 1))),
      button(isLast ? lastLabel : ui().next,
        () => finishUnit(index), true)
    );
  }

  show(unit.title[lang],
    progressBar(unit.id, ui().unitProgress(index + 1, LESSON.units.length)),
    ...reader(() => [unit.title[lang], LESSON.find[unit.id].ask[lang], LESSON.sample[lang], ...unit.body[lang],
      unit.key[lang], unit.think[lang]]),
    ...findActivity(unit, bodyHeading),
    bodyHeading,
    ...unit.body[lang].map((text) => el("p", {}, text)),
    el("h2", {}, ui().key),
    el("p", { className: "key" }, unit.key[lang]),
    el("h2", {}, ui().think),
    el("p", {}, unit.think[lang]),
    toggle(ui().glossary, el("dl", {}, ...LESSON.glossary.flatMap((g) =>
      [el("dt", {}, g.term[lang]), el("dd", {}, g.mean[lang])]))),
    ...(lang === "ko" ? [] : [toggle(ui().original, koreanOriginal(unit))]),
    buttons
  );
}

// [한국어 원문 보기]에 들어가는 글
function koreanOriginal(unit) {
  return el("section", { lang: "ko" },
    el("h3", {}, unit.title.ko),
    ...[`${UI.ko.find}: ${LESSON.find[unit.id].ask.ko}`, LESSON.sample.ko, ...unit.body.ko, `${UI.ko.key}: ${unit.key.ko}`,
      `${UI.ko.think}: ${unit.think.ko}`].map((text) => el("p", {}, text)));
}

// 틀린 문제의 단원으로 간다. 돌아오면 그 문제를 새로 풀 수 있다.
function relearn(questionIndex) {
  const q = LESSON.quiz[questionIndex];
  delete answers[q.id];
  delete picks[q.id];
  save();
  showUnit(LESSON.units.findIndex((u) => u.id === q.unit), questionIndex);
}

// ---------- 3. 평가 ----------

function showQuestion(index) {
  current = () => showQuestion(index);
  const q = LESSON.quiz[index];

  const radios = q.options[lang].map((_, i) =>
    el("input", { type: "radio", name: q.id, value: String(i),
      checked: picks[q.id] === i, onchange: () => { picks[q.id] = i; } }));
  const options = q.options[lang].map((text, i) =>
    el("label", { className: "option" }, radios[i], el("span", {}, text)));

  const notice = el("p", { className: "notice" });
  notice.setAttribute("role", "alert");
  const feedback = el("div");
  const buttons = el("div", { className: "buttons" });

  const prevButton = () => button(ui().prev,
    () => (index === 0 ? showUnit(LESSON.units.length - 1) : showQuestion(index - 1)));

  // 답을 확인한 뒤의 모습: 정답·오답, 해설, 다음 버튼
  function drawFeedback() {
    const right = isRight(q);
    radios.forEach((r, i) => {
      r.checked = i === answers[q.id];
      r.disabled = true;
    });
    notice.textContent = "";

    const heading = el("h2", { tabIndex: -1 }, right ? ui().right : ui().wrong);
    feedback.className = right ? "feedback" : "feedback wrong";
    feedback.replaceChildren(
      heading,
      el("p", {}, ui().answerIs + q.options[lang][q.answer]),
      el("p", {}, q.explain[lang])
    );

    // 아직 안 푼 문제가 있으면 그 문제로, 다 풀었으면 결과로
    const nextIndex = LESSON.quiz.findIndex((other) => !(other.id in answers));
    buttons.replaceChildren(prevButton());
    if (!right) buttons.append(button(ui().relearn, () => relearn(index)));
    buttons.append(nextIndex === -1
      ? button(ui().toResult, showResult, true)
      : button(ui().nextQuestion, () => showQuestion(nextIndex), true));
    return heading;
  }

  function check() {
    const picked = radios.findIndex((r) => r.checked);
    if (picked === -1) {
      notice.textContent = ui().pickOne;
      return;
    }
    stopReading();
    answers[q.id] = picked;
    save();
    drawFeedback().focus();
  }

  if (q.id in answers) drawFeedback();
  else buttons.append(prevButton(), button(ui().check, check, true));

  show(ui().quizTitle,
    progressBar("quiz", ui().quizProgress(index + 1, LESSON.quiz.length)),
    ...reader(() => [q.question[lang], ...q.options[lang],
      ...(q.id in answers
        ? [isRight(q) ? ui().right : ui().wrong, ui().answerIs + q.options[lang][q.answer], q.explain[lang]]
        : [])]),
    el("fieldset", {}, el("legend", {}, q.question[lang]), ...options),
    notice, feedback, buttons
  );
}

// ---------- 4. 결과 ----------

function showResult() {
  current = showResult;
  const all = LESSON.quiz.length;
  const count = LESSON.quiz.filter(isRight).length;

  const rows = LESSON.quiz.map((q, i) => {
    const unit = LESSON.units.find((u) => u.id === q.unit);
    const row = el("li", {},
      el("p", {}, el("strong", {}, `${unit.title[lang]}: ${isRight(q) ? ui().right : ui().wrong}`)),
      el("p", {}, q.question[lang]));
    if (!isRight(q)) {
      const again = button(ui().relearn, () => relearn(i));
      again.setAttribute("aria-label", `${unit.title[lang]} ${ui().relearn}`);
      row.append(again);
    }
    return row;
  });

  show(ui().resultTitle, [],
    el("p", {}, ui().score(count, all)),
    el("p", { className: "key" }, count === all ? ui().reached : ui().notReached),
    el("ul", { className: "results" }, ...rows),
    el("h2", {}, ui().summary),
    ...reader(() => [LESSON.summary[lang]]),
    el("p", { className: "key" }, LESSON.summary[lang]),
    el("div", { className: "buttons" }, button(ui().restart, restart), clearButton())
  );
}

// ---------- 처음 열 때 ----------

load();
save(); // 저장이 되는 브라우저인지도 함께 확인한다
if (started) showResume();
else showStart();
