// 시연 영상 장면표 (3분 안)
// - 장면마다: 길이(dur, 초) · 내레이션(narr: [보여 줄 문장, 시작 초]) · 화면 조각(parts) · 기능 이름표(labels)
// - 화면 조각: clip(녹화의 from~to초를 speed 배속으로) · card(직접 그린 화면) · grid(4칸 화면)
// - zoom: [초, x, y, 너비] — 녹화 화면에서 그 부분을 크게 보여 줘요 (0~1 비율, 너비만 주면 높이는 16:9로)
// - in: 이 장면으로 넘어오는 효과 (whip 휙 · slide 밀어 올리기 · flash 하얀 번쩍 · fade 어둡게 · cut)
// - note: 'data' → '시연용 예시 데이터' 표시, 'voice' → '학생 목소리는 시연용 합성 음성' 표시
module.exports = function timeline({ CFG, marks }) {
  const NAME = CFG.serviceName;
  const S = marks.student; // 학생 녹화의 표시 시각(초)
  const L = marks.live;
  const lv = (n, k) => marks[`level${n}`][k];

  return [
    {
      id: 'intro',
      dur: 12,
      in: 'cut',
      noSub: true,
      narr: [
        ['편의점에서 우유 하나 사기.', 1.0],
        ['누군가에게는, 가장 큰 도전입니다.', 5.3],
      ],
      parts: [{ type: 'card', card: 'intro', dur: 12 }],
    },
    {
      id: 'problem',
      dur: 13.2,
      in: 'fade',
      narr: [
        ['특수학급 학생들은 실제 지역사회에서 연습할 기회가 많지 않습니다.', 0.6],
        ['교사는 수업을 하면서 관찰과 기록까지 맡아야 합니다.', 7.4],
      ],
      parts: [{ type: 'card', card: 'problem', dur: 13.2 }],
    },
    {
      id: 'logo',
      dur: 7.5,
      in: 'flash',
      noSub: true,
      narr: [
        ['그래서 만들었습니다.', 0.4],
        [`${NAME}.`, 3.6],
      ],
      parts: [{ type: 'card', card: 'logo', dur: 7.5 }],
    },
    {
      id: 'login',
      dur: 8,
      in: 'whip',
      note: 'voice',
      narr: [['학생은 그림 비밀번호로 들어와, 동네 지도에서 오늘 갈 곳을 고릅니다.', 0.3]],
      labels: [
        ['그림 비밀번호', 0.4, 3.4],
        ['동네 지도', 4.4, 3.4],
      ],
      parts: [
        { type: 'clip', rec: 'student', from: S.login + 0.2, to: S.home + 0.4, speed: 2.0 },
        { type: 'clip', rec: 'student', from: S.home + 0.4, to: S.sceneReady + 0.2, speed: 3.4 },
      ],
    },
    {
      id: 'walk',
      dur: 7,
      in: 'whip',
      narr: [['실제 가게를 닮은 공간을 걸으며 우유를 찾습니다.', 0.2]],
      labels: [['360도 실사 공간', 0.3, 6]],
      parts: [
        { type: 'clip', rec: 'student', from: S.enter - 0.6, to: S.milk + 0.8, speed: 2.3 },
        { type: 'clip', rec: 'student', from: S.fridge + 0.6, to: S.gotMilk + 0.4, speed: 2.4 },
      ],
    },
    {
      id: 'talk',
      dur: 12.8,
      in: 'slide',
      note: 'voice',
      voices: true,
      narr: [
        ['계산대에서는 직원과 직접 말로 대화합니다.', 2.3],
        ['AI가 학생의 말을 듣고 자연스럽게 대답합니다.', 8.2],
      ],
      labels: [['말로 연습', 6.0, 6.2]],
      parts: [{ type: 'clip', rec: 'student', from: 90.6, to: 103.4, speed: 1, zoom: [[0, 0, 0, 1], [4.6, 0.08, 0.08, 0.84], [12.8, 0.12, 0.1, 0.8]] }],
    },
    {
      id: 'event',
      dur: 11.8,
      in: 'whip',
      note: 'voice',
      voices: true,
      narr: [
        ['물건이 다 팔린 돌발 상황,', 0.4],
        ['못 알아들었을 때 다시 묻는 것도 연습합니다.', 3.8],
      ],
      labels: [
        ['돌발 상황', 0.3, 6.8],
        ['다시 묻기', 7.8, 4],
      ],
      parts: [
        { type: 'clip', rec: 'student', from: S.soldout + 5.9, to: S.soldout + 13.5, speed: 1, zoom: [[0, 0.04, 0, 0.92]] },
        { type: 'clip', rec: 'student', from: S.reask - 4.2, to: S.reask, speed: 1, zoom: [[0, 0.04, 0, 0.92], [3.8, 0.1, 0.06, 0.82]] },
      ],
    },
    {
      id: 'sensory',
      dur: 12.4,
      in: 'whip',
      narr: [
        ['소리가 힘든 학생은 배경 소리를 줄이고, 언제든 쉬었다 갈 수 있습니다.', 0.3],
        ['끝나면 도장을 받습니다.', 7.9],
      ],
      labels: [
        ['감각 배려 · 소리 줄이기', 0.3, 3.4],
        ['언제든 쉬기', 3.8, 3.3],
        ['도장 받기', 7.6, 4.6],
      ],
      parts: [
        { type: 'clip', rec: 'student', from: S.quieter + 4.8, to: S.quieter + 8.4, speed: 1, zoom: [[0, 0, 0, 1], [1.2, 0, 0.05, 0.55]] },
        { type: 'clip', rec: 'student', from: S.resume - 11.0, to: S.resume - 7.4, speed: 1 },
        { type: 'clip', rec: 'student', from: S.done + 0.3, to: S.done + 2.5, speed: 1, zoom: [[0, 0.2, 0.18, 0.6]] },
        { type: 'clip', rec: 'student', from: S.stamp - 0.6, to: S.stamp + 2.4, speed: 1, zoom: [[0, 0.1, 0.1, 0.8]] },
      ],
    },
    {
      id: 'levels',
      dur: 13.3,
      in: 'flash',
      narr: [
        ['같은 가게라도 학생마다 난이도가 다릅니다.', 0.3],
        ['미션도 매번 바뀌어, 외운 대로가 아니라 상황에 맞게 말하도록 돕습니다.', 5.4],
      ],
      labels: [
        ['맞춤형 난이도', 0.3, 5],
        ['매번 바뀌는 미션', 8.6, 4.6],
      ],
      parts: [
        {
          type: 'grid',
          dur: 8.5,
          cells: [1, 2, 3, 4].map((n) => ({ rec: `level${n}`, from: lv(n, 'got') - 0.5, to: lv(n, 'talk') + 3.8 })),
          names: ['1단계 · 천천히', '2단계 · 또박또박', '3단계 · 실제처럼', '4단계 · 바쁜 가게'],
        },
        { type: 'clip', rec: 'level1', from: lv(1, 'got') - 1.6, to: lv(1, 'got') - 0.0, speed: 1, tag: '오늘 미션: 우유', zoom: [[0, 0, 0, 0.8]] },
        { type: 'clip', rec: 'level2', from: lv(2, 'got') - 1.6, to: lv(2, 'got') - 0.0, speed: 1, tag: '오늘 미션: 라면', zoom: [[0, 0, 0, 0.8]] },
        { type: 'clip', rec: 'level3', from: lv(3, 'got') - 1.6, to: lv(3, 'got') - 0.0, speed: 1, tag: '오늘 미션: 물', zoom: [[0, 0, 0, 0.8]] },
      ],
    },
    {
      id: 'live',
      dur: 13.6,
      in: 'whip',
      note: 'data',
      narr: [
        ['교사 화면에는 학생들의 진행이 실시간으로 보입니다.', 0.3],
        ['막힌 학생은 맨 위로 올라오고, 버튼 하나로 힌트를 보냅니다.', 6.0],
      ],
      labels: [
        ['실시간 수업', 0.3, 2.6],
        ['막힘 알림', 3.1, 4.6],
        ['힌트 보내기', 8.6, 5],
      ],
      parts: [
        { type: 'clip', rec: 'teacher-live', from: 2.6, to: 5.0, speed: 1 },
        { type: 'clip', rec: 'teacher-live', from: L.stuck - 1.0, to: L.open + 1.4, speed: 1, zoom: [[0, 0, 0, 1], [1.4, 0.15, 0.2, 0.52], [5.0, 0.15, 0.2, 0.52], [6.4, 0.38, 0.12, 0.62]] },
        { type: 'clip', rec: 'teacher-live', from: L.chip - 0.7, to: L.sent + 1.3, speed: 1, zoom: [[0, 0.42, 0.3, 0.58]] },
        { type: 'clip', rec: 'teacher-live', from: L.answered - 2.2, to: L.answered, speed: 1, zoom: [[0, 0.42, 0.0, 0.58]] },
      ],
    },
    {
      id: 'records',
      dur: 13,
      in: 'slide',
      note: 'data',
      narr: [
        ['모든 대화와 결과는 저절로 기록됩니다.', 0.3],
        ['얼마만큼의 도움으로 해냈는지, 기초선부터 유지까지 그래프로 바로 봅니다.', 5.2],
      ],
      labels: [
        ['자동 기록', 0.3, 4.6],
        ['받은 도움(촉진 수준)', 5.0, 2.8],
        ['기초선 → 중재 → 유지', 7.0, 6],
      ],
      parts: [
        { type: 'clip', rec: 'teacher-student', from: marks.tstudent.prompts + 0.5, to: marks.tstudent.prompts + 6.5, speed: 1, zoom: [[0, 0.1, 0, 0.9]] },
        { type: 'clip', rec: 'teacher-student', from: marks.tstudent.phase + 0.5, to: marks.tstudent.phase + 5.6, speed: 0.78, zoom: [[0, 0.1, 0, 0.9]] },
      ],
    },
    {
      id: 'goal',
      dur: 10,
      in: 'whip',
      note: 'data',
      narr: [
        ['물건과 직원이 바뀌어도 해내는지 확인하고,', 0.3],
        ['기록을 바탕으로 IEP 목표 문장을 만듭니다.', 4.8],
      ],
      labels: [
        ['일반화 확인', 0.3, 4.4],
        ['IEP 목표 만들기', 4.8, 5],
      ],
      parts: [
        { type: 'clip', rec: 'teacher-student', from: marks.tstudent.gen + 1.4, to: marks.tstudent.gen + 6.0, speed: 1, zoom: [[0, 0.12, 0.1, 0.47]] },
        { type: 'clip', rec: 'teacher-student', from: marks.tstudent.goal + 0.6, to: marks.tstudent.goal + 6.0, speed: 1, zoom: [[0, 0.1, 0.0, 0.46], [2.6, 0.1, 0.25, 0.46]] },
      ],
    },
    {
      id: 'report',
      dur: 9.5,
      in: 'whip',
      note: 'data',
      narr: [
        ['관찰 메모는 복사해서 바로 쓰고,', 0.3],
        ['상담용 A4 리포트도 한 번에 만듭니다.', 4.4],
      ],
      labels: [
        ['관찰 메모 복사', 0.3, 4.2],
        ['A4 리포트', 4.6, 4.9],
      ],
      parts: [
        { type: 'clip', rec: 'teacher-report', from: marks.treport.pick - 0.4, to: marks.treport.copy + 1.6, speed: 1, zoom: [[0, 0.1, 0, 1], [1.8, 0.12, 0.0, 0.85]] },
        { type: 'clip', rec: 'teacher-report', from: marks.treport.a4 + 0.2, to: marks.treport.end - 0.4, speed: 1, zoom: [[0, 0.2, 0.0, 0.8]] },
      ],
    },
    {
      id: 'growth',
      dur: 17.5,
      in: 'flash',
      note: 'data',
      narr: [
        ['한 학생의 4주입니다.', 0.4],
        ['처음엔 시범이 필요했지만, 점점 혼자 해냈습니다.', 3.6],
        ['그리고 가상에서 연습한 기술을, 실제 편의점에서도 해냈습니다.', 10.4],
      ],
      labels: [['가상 → 실제', 10.4, 7]],
      parts: [
        { type: 'card', card: 'growth', dur: 10 },
        { type: 'clip', rec: 'teacher-student', from: marks.tstudent.real - 0.2, to: marks.tstudent.end - 0.2, speed: 0.48, zoom: [[0, 0.5, 0.0, 0.5], [7.5, 0.53, 0.04, 0.47]] },
      ],
    },
    {
      id: 'outro',
      dur: 14,
      in: 'flash',
      noSub: true,
      narr: [['가상에서 연습하고, 현실에서 해냅니다.', 0.9]],
      parts: [{ type: 'card', card: 'outro', dur: 14 }],
    },
  ];
};
