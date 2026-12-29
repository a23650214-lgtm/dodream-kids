// 배움의 사각지대 - 화면을 그리고 이어 주는 코드
// 수업 내용은 모두 content.js에 있습니다. 여기에는 버튼과 안내 글자만 있습니다.

// 지금 언어 (1단계는 한국어만. 2단계에서 고를 수 있게 합니다)
const lang = "ko";

const UI = {
  ko: {
    goal: "학습목표",
    info: "약 15분 · 3단원 · 3문제",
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
    restart: "처음부터"
  }
};

const screen = document.getElementById("screen");
const ui = () => UI[lang];

// 문제별로 확인을 마친 답. 예: { q1: 1 }
let answers = {};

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
  const isFirstLoad = !screen.querySelector("h1");
  const h1 = el("h1", { tabIndex: -1 }, title);
  screen.replaceChildren(...before, h1, ...rest);
  document.title = `${title} - 배움의 사각지대`;
  window.scrollTo(0, 0);
  if (!isFirstLoad) h1.focus({ preventScroll: true }); // 처음 열 때는 옮길 필요가 없다
}

const isRight = (q) => answers[q.id] === q.answer;

// ---------- 1. 시작 ----------

function showStart() {
  answers = {};
  show(LESSON.title[lang], [],
    el("h2", {}, ui().goal),
    el("p", {}, LESSON.goal[lang]),
    el("p", {}, ui().info),
    el("div", { className: "buttons" }, button(ui().start, () => showUnit(0), true))
  );
}

// ---------- 2. 수업 ----------

// returnTo: [다시 배우기]로 왔을 때 돌아갈 문제 번호
function showUnit(index, returnTo = null) {
  const unit = LESSON.units[index];
  const isLast = index === LESSON.units.length - 1;
  const buttons = el("div", { className: "buttons" });

  if (returnTo !== null) {
    buttons.append(button(ui().backToQuestion, () => showQuestion(returnTo), true));
  } else {
    buttons.append(
      button(ui().prev, () => (index === 0 ? showStart() : showUnit(index - 1))),
      button(isLast ? ui().toQuiz : ui().next,
        () => (isLast ? showQuestion(0) : showUnit(index + 1)), true)
    );
  }

  show(unit.title[lang],
    [el("p", { className: "progress" }, ui().unitProgress(index + 1, LESSON.units.length))],
    el("h2", {}, ui().sample),
    el("p", { className: "sample" }, LESSON.sample[lang]),
    el("h2", {}, ui().body),
    ...unit.body[lang].map((text) => el("p", {}, text)),
    el("h2", {}, ui().key),
    el("p", { className: "key" }, unit.key[lang]),
    el("h2", {}, ui().think),
    el("p", {}, unit.think[lang]),
    buttons
  );
}

// 틀린 문제의 단원으로 간다. 돌아오면 그 문제를 새로 풀 수 있다.
function relearn(questionIndex) {
  const q = LESSON.quiz[questionIndex];
  delete answers[q.id];
  showUnit(LESSON.units.findIndex((u) => u.id === q.unit), questionIndex);
}

// ---------- 3. 평가 ----------

function showQuestion(index) {
  const q = LESSON.quiz[index];

  const radios = q.options[lang].map((_, i) =>
    el("input", { type: "radio", name: q.id, value: String(i) }));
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
    answers[q.id] = picked;
    drawFeedback().focus();
  }

  if (q.id in answers) drawFeedback();
  else buttons.append(prevButton(), button(ui().check, check, true));

  show(ui().quizTitle,
    [el("p", { className: "progress" }, ui().quizProgress(index + 1, LESSON.quiz.length))],
    el("fieldset", {}, el("legend", {}, q.question[lang]), ...options),
    notice, feedback, buttons
  );
}

// ---------- 4. 결과 ----------

function showResult() {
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
    el("div", { className: "buttons" }, button(ui().restart, showStart))
  );
}

showStart();
