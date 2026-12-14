// 학생이 한 번 말할 때마다:
//   1) NPC의 다음 대답을 만들고
//   2) 말이 상황에 맞는지(맞음/부분적으로 맞음/맞지 않음)와 근거를 판단해요.
// Claude API는 이 서버에서만 불러요. 키가 없거나 오류가 나면 'AI 없이 연습 모드' 규칙으로 대신해요.
import Anthropic from '@anthropic-ai/sdk';

const MODEL = 'claude-haiku-5-5';
const FIT = ['맞음', '부분적으로 맞음', '맞지 않음'];
const INTELLIGIBILITY = ['잘 알아들을 수 있음', '대체로 알아들을 수 있음', '알아듣기 어려움'];

const client = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ timeout: 15_000, maxRetries: 1 })
  : null;

export const aiEnabled = () => Boolean(client);

const OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    npc_say: { type: 'string', description: '등장인물이 소리 내어 할 다음 말' },
    step_done: { type: 'boolean', description: '학생 말이 지금 단계의 성공 기준을 채웠는지' },
    fit: { type: 'string', enum: FIT },
    fit_reason: { type: 'string', description: '판단 근거 (학생이 실제로 한 말에 근거한 사실, 30자 안팎)' },
    intelligibility: { type: 'string', enum: INTELLIGIBILITY },
  },
  required: ['npc_say', 'step_done', 'fit', 'fit_reason', 'intelligibility'],
  additionalProperties: false,
};

function systemPrompt(scene, npc) {
  return `너는 발달장애가 있는 중학생이 생활 장면을 미리 연습하는 3D 가상 공간 속 등장인물이야.
장소: ${scene.place}
너의 역할: ${npc.role}

[말하기 규칙]
- 한 번에 1~2문장만 말해. 문장은 짧고 쉬운 낱말로. 어려운 낱말, 외래어, 긴 숫자는 피해.
- 존댓말로 천천히, 다정하게 말해. 학생을 혼내거나 재촉하지 마. "빨리", "틀렸어요", "다시 해" 같은 말은 쓰지 마.
- 이 장면 밖 이야기(게임, 연예인, 다른 장소 등)는 하지 마. 학생이 엉뚱한 말을 하면 짧게 받아 주고, 지금 단계 목표로 자연스럽게 돌아와.
- 정답 문장을 길게 가르치지 말고, 짧은 질문으로 이끌어.
- 소리 내어 읽을 문장만 써. 이모지, 괄호, 따옴표, 특수문자는 쓰지 마.
- 학생이 개인정보(전화번호, 주소 등)를 말하면 따라 말하지 마.

[판단 규칙]
- step_done: 학생 말이 '지금 단계의 성공 기준'을 채우면 true. 발음이 서툴거나 문장이 짧아도 뜻이 통하면 true.
- step_done이 true면 npc_say는 '단계를 마쳤을 때 할 말'의 뜻을 살려서 다음으로 이어 가. 학생이 고른 메뉴나 말한 증상이 있으면 자연스럽게 넣어.
- step_done이 false면 npc_say는 학생 말을 짧게 받아 주고 지금 단계 목표로 이끄는 말.
- fit: 학생 말이 지금 상황에 맞는지. "맞음" / "부분적으로 맞음" / "맞지 않음".
- fit_reason: 학생이 실제로 한 말을 근거로 30자 안팎의 사실만 적어. 학생의 능력, 장애, 상태를 진단하거나 단정하는 말은 쓰지 마.
- intelligibility: 음성 인식으로 바뀐 글자가 얼마나 알아들을 만한지. 엉뚱한 낱말이 섞여 뜻을 알기 어려우면 "알아듣기 어려움".`;
}

function userPrompt({ scene, step, nextStep, history, text, confidence }) {
  const lines = history
    .slice(-8)
    .map((t) => `${t.speaker === 'npc' ? '등장인물' : t.speaker === 'student' ? '학생' : '안내'}: ${t.text}`)
    .join('\n');
  return `[지금 단계] ${step.name}
- 학생이 할 일: ${step.task}
- 성공 기준: ${step.criterion}
- 단계를 마쳤을 때 할 말: ${step.npcOnDone || '(자연스럽게 마무리)'}
- 다음 단계: ${nextStep ? `${nextStep.name} (${nextStep.task})` : '없음 (장면 끝)'}

[지금까지 대화]
${lines || '(없음)'}

[학생이 방금 한 말 (음성 인식 결과, 신뢰도 ${confidence == null ? '알 수 없음' : confidence.toFixed(2)})]
${text}`;
}

// ── AI 없이 연습 모드: 낱말 규칙 ─────────────────────────
function offlineJudge(step, text) {
  const t = (text || '').replace(/\s+/g, ' ').trim();
  const has = (list = []) => list.some((k) => t.includes(k));
  const hangul = (t.match(/[가-힣]/g) || []).length;
  let intelligibility = INTELLIGIBILITY[0];
  if (hangul < 2) intelligibility = INTELLIGIBILITY[2];
  else if (hangul < 4) intelligibility = INTELLIGIBILITY[1];

  if (has(step.keywords)) {
    return {
      npc_say: step.npcOnDone || '네, 좋아요.',
      step_done: true,
      fit: '맞음',
      fit_reason: '단계에 맞는 낱말이 들어 있음',
      intelligibility,
    };
  }
  if (has(step.partial)) {
    return {
      npc_say: step.npcOnDone || '네, 알겠어요.',
      step_done: true,
      fit: '부분적으로 맞음',
      fit_reason: '뜻은 통하지만 필요한 말이 일부 빠짐',
      intelligibility,
    };
  }
  return {
    npc_say: step.npcRedirect || '천천히 다시 말해 줄래요?',
    step_done: false,
    fit: '맞지 않음',
    fit_reason: '지금 단계와 관련된 말이 들리지 않음',
    intelligibility,
  };
}

function sanitize(out) {
  return {
    npc_say: String(out.npc_say || '').replace(/[*_#`"“”'‘’()（）\[\]]/g, '').trim().slice(0, 120),
    step_done: Boolean(out.step_done),
    fit: FIT.includes(out.fit) ? out.fit : '부분적으로 맞음',
    fit_reason: String(out.fit_reason || '').slice(0, 80),
    intelligibility: INTELLIGIBILITY.includes(out.intelligibility) ? out.intelligibility : INTELLIGIBILITY[1],
  };
}

export async function judgeTurn(ctx) {
  const { scene, step, npcId } = ctx;
  const npc = scene.npcs[npcId] || Object.values(scene.npcs)[0];
  if (!client) return { ...offlineJudge(step, ctx.text), source: 'offline' };

  const started = Date.now();
  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 400,
      thinking: { type: 'disabled' }, // 빠른 대답이 중요해서 생각 단계를 꺼요
      output_config: { effort: 'low', format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
      system: systemPrompt(scene, npc),
      messages: [{ role: 'user', content: userPrompt(ctx) }],
    });
    if (res.stop_reason === 'refusal') throw new Error('refusal');
    const text = res.content.find((b) => b.type === 'text')?.text;
    const out = sanitize(JSON.parse(text));
    if (!out.npc_say) throw new Error('empty reply');
    return { ...out, source: 'claude', ms: Date.now() - started };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) console.error('⚠️ API 키가 올바르지 않아요. .env를 확인해 주세요.');
    else if (err instanceof Anthropic.RateLimitError) console.error('⚠️ 요청이 너무 많아요. 잠시 뒤 다시 시도해요.');
    else if (err instanceof Anthropic.APIError) console.error(`⚠️ Claude API 오류 ${err.status}:`, err.message);
    else console.error('⚠️ AI 응답 처리 오류:', err.message);
    return { ...offlineJudge(step, ctx.text), source: 'offline-fallback' };
  }
}

// 명료도 추정: 음성 인식 신뢰도 + 글자가 알아들을 만한 정도를 함께 봐요 (0~100, 추정값)
export function estimateClarity(confidence, intelligibility) {
  const textScore = { '잘 알아들을 수 있음': 95, '대체로 알아들을 수 있음': 65, '알아듣기 어려움': 30 }[intelligibility] ?? 60;
  const hasConf = typeof confidence === 'number' && confidence > 0;
  const score = hasConf ? Math.round(confidence * 100 * 0.5 + textScore * 0.5) : textScore;
  const label = score >= 75 ? '또렷함' : score >= 50 ? '보통' : '알아듣기 어려움';
  return { score, label };
}
