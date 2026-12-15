// 전문 용어 옆 "?" 버튼 → 쉬운 설명 상자
// 쓰는 법: `${help('촉진')}` 를 용어 옆에 넣으면 돼요. 누르면 설명이 뜨고, 바깥을 누르거나 Esc를 누르면 닫혀요.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const GLOSSARY = {
  촉진: '학생이 스스로 하기 어려울 때 주는 도움이에요. 이 앱은 도움을 네 칸으로 나눠요: 독립(도움 없음) → 말 촉진 → 그림 촉진 → 시범 촉진. 단계마다 학생이 실제로 받은 가장 큰 도움을 기록해요.',
  독립: '도움 없이 학생이 스스로 해낸 거예요.',
  '말 촉진': '안내 목소리가 "이렇게 해 봐요"처럼 말로 알려 줬어요. 무엇을 할지 말로만 알려 주고, 정답 문장을 따라 하게 하지는 않아요.',
  '그림 촉진': '화면에서 가야 할 곳이나 누를 곳을 반짝이게 하고, 할 말을 그림 카드(그림 + 글자)로 보여 줬어요. 소리로 읽어 주지는 않아요.',
  '시범 촉진': '안내 목소리가 할 말을 먼저 말해 주고 학생이 따라 했어요. 움직이는 단계에서는 앱이 대신 걸어가거나 눌러서 보여 줬어요.',
  미수행: '기초선이나 유지 확인처럼 도움을 주지 않는 회차에서, 정한 시간 안에 그 단계를 하지 못했어요. 이때 앱은 다음 단계로 넘어가요.',
  '최소-최대 촉진': '가장 작은 도움부터 줘요. 기다려도 못 하면 말 → 그림 → 시범 순서로 한 칸씩 도움을 올려요. 학생이 할 수 있는 만큼 스스로 하게 하는 방법이에요.',
  '최대-최소 촉진': '처음에는 시범(가장 큰 도움)부터 줘서 틀리지 않게 해요. 정한 횟수만큼 연속으로 성공하면 다음 회차에서 도움을 한 칸 줄여요(시범 → 그림 → 말 → 독립). 실수가 많거나 처음 배우는 기술에 써요.',
  '시간 지연': '처음에는 바로(0초) 정답을 알려 주고, 성공이 쌓이면 알려 주기 전에 기다리는 시간을 늘려요(예: 0초 → 3초 → 5초). 학생이 기다리는 사이에 먼저 말하면 독립이에요.',
  '촉진 줄이기 기준': '도움을 한 칸 줄이거나 기다리는 시간을 늘리기 전에, 그 단계를 몇 회 연속으로 성공해야 하는지예요. 예: 2회 연속.',
  '기다리는 시간': '도움을 한 칸 올리기 전에 학생이 스스로 하도록 기다리는 시간이에요.',
  기초선: '가르치기 전에 도움 없이 지금 얼마나 할 수 있는지 재는 회차예요(보통 2~3회). 이 결과로 "현행 수준"을 써요.',
  중재: '정한 촉진 방식으로 실제로 가르치는 회차예요.',
  '유지 확인': '목표를 이룬 뒤 2~4주가 지나서, 도움 없이 다시 해 보며 배운 것을 잊지 않았는지 확인하는 회차예요.',
  일반화: '가상 장면에서 배운 것을 실제 가게처럼 다른 장소·사람 앞에서도 해내는지 보는 거예요. 선생님이 실제로 본 결과를 단계마다 입력해요.',
  '현행 수준': '지금 학생이 무엇을 할 수 있고 무엇을 어려워하는지 쓴 문장이에요. IEP에 들어가요. 앱은 기초선 기록의 사실만으로 초안을 만들어요. 고쳐 써도 돼요.',
  'IEP 목표': '개별화교육계획(IEP)에 쓰는 목표 문장이에요. 조건(어디서, 어떤 도움으로) + 행동(무엇을) + 기준(얼마나, 몇 번)이 들어가야 해요.',
  '단계 그래프': '단일대상연구에서 쓰는 그래프예요. 가로는 회차, 세로는 독립 수행 비율이에요. 세로 점선이 기초선 | 중재 | 유지 확인을 나눠요. 구간이 바뀌면 선을 잇지 않아요. ◆는 실제 가게 기록(일반화)이에요.',
  '수업 진행 점검표': '수업을 계획한 대로 했는지 선생님이 스스로 확인하는 표예요(실행 충실도). 수업을 마칠 때 기록에 저장되고, 리포트에 "점검표 실행률"로 나와요.',
  '점검표 실행률': '"해당 없음"을 뺀 점검 항목 중 "예"라고 답한 비율이에요.',
  '미리 보기': '연습 전에 학생이 장면을 먼저 보는 기능이에요(비디오 모델링). 화면이 단계마다 움직이고, 안내 목소리가 학생이 할 말을 먼저 말해 줘요. 1분이 안 걸려요.',
  '독립 수행 비율': '해야 할 단계 중 도움 없이(독립) 해낸 단계의 비율이에요.',
  '연습 단계': '말 빠르기와 장면의 어려움이에요. 1단계 천천히 → 4단계 바쁜 가게.',
  '돌발 상황': '연습 3~4단계에서 "봉투 필요하세요?"처럼 예상하지 못한 일이 생기는 단계예요.',
  되묻기: '"다시 말해 주세요"처럼 못 알아들었을 때 다시 묻는 말이에요. 좋은 의사소통 행동이라 따로 세어요.',
  '반응 시간': '직원 말이 끝나고 학생이 말을 시작하기까지 걸린 시간이에요.',
};

export const help = (term, label = term) =>
  GLOSSARY[term] ? `<button type="button" class="qhelp" data-help="${esc(term)}" aria-label="${esc(label)} 설명 보기" aria-expanded="false">?</button>` : '';

let box = null;
let opener = null;
let openedAt = 0;
function close() {
  if (!box) return;
  box.remove();
  box = null;
  opener?.setAttribute('aria-expanded', 'false');
  opener = null;
}
export function bindHelp(root = document) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest?.('.qhelp');
    if (!b) {
      if (box && !e.target.closest('.qhelp-box')) close();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (opener === b) return close();
    close();
    const term = b.dataset.help;
    opener = b;
    openedAt = performance.now();
    b.setAttribute('aria-expanded', 'true');
    box = document.createElement('div');
    box.className = 'qhelp-box';
    box.setAttribute('role', 'dialog');
    box.innerHTML = `<b>${esc(term)}</b><p>${esc(GLOSSARY[term])}</p><button type="button" class="qhelp-close">닫기</button>`;
    document.body.append(box);
    const r = b.getBoundingClientRect();
    const w = Math.min(340, innerWidth - 20);
    box.style.width = `${w}px`;
    box.style.left = `${Math.max(10, Math.min(innerWidth - w - 10, r.left - 20))}px`;
    const below = r.bottom + 8;
    box.style.top = `${below + box.offsetHeight > innerHeight - 10 ? Math.max(10, r.top - box.offsetHeight - 8) : below}px`;
    box.querySelector('.qhelp-close').onclick = () => {
      const o = opener;
      close();
      o?.focus();
    };
    box.querySelector('.qhelp-close').focus({ preventScroll: true });
  });
  addEventListener('keydown', (e) => e.key === 'Escape' && close());
  // 화면을 스크롤하면 닫아요 (여는 순간 생기는 스크롤은 빼고)
  document.getElementById('main')?.addEventListener('scroll', () => performance.now() - openedAt > 500 && close());
}
