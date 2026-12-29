// 배움의 사각지대 - 시범 수업 내용
// 언어 키: ko(한국어 원문) / easy(쉬운 한국어) / en(영어) / vi(베트남어)
// 영어·베트남어는 AI가 쓴 초안입니다. 사람이 확인하면 REVIEWED 값을 true로 바꾸세요.
const REVIEWED = { ko: true, easy: false, en: false, vi: false };

const LESSON = {
  title: {
    ko: "디지털 정보의 신뢰성 판단하기",
    easy: "인터넷 글, 믿어도 될까요?",
    en: "Can You Trust Online Information?",
    vi: "Có thể tin thông tin trên mạng không?"
  },
  goal: {
    ko: "온라인 정보의 출처, 근거, 작성일을 확인하는 데 알맞은 판단 기준을 고를 수 있다.",
    easy: "인터넷 글을 볼 때 누가 썼는지, 이유가 맞는지, 언제 썼는지 확인할 수 있어요.",
    en: "You can choose the right way to check the source, evidence, and date of online information.",
    vi: "Bạn có thể chọn cách phù hợp để kiểm tra nguồn, bằng chứng và ngày đăng của thông tin trên mạng."
  },
  // 결과 화면의 핵심 정리 (ko는 원문, 나머지는 AI가 쓴 초안)
  summary: {
    ko: "정보의 신뢰성을 판단하려면 작성 주체와 출처를 확인하고 제시된 근거를 다른 자료와 비교하며 작성일을 확인한다.",
    easy: "믿을 수 있는 정보인지 알려면 누가 썼는지, 어디에서 나왔는지 확인하세요. 근거를 다른 자료와 비교하고, 언제 썼는지도 확인하세요.",
    en: "To judge whether information is reliable, check who wrote it and its source, compare the evidence given with other sources, and check the date.",
    vi: "Để đánh giá độ tin cậy của thông tin, hãy kiểm tra người viết và nguồn, so sánh bằng chứng được đưa ra với các nguồn khác và kiểm tra ngày đăng."
  },
  // 세 단원에서 계속 함께 보는 예시 글 (가상의 글)
  sample: {
    ko: "[가상의 블로그 글] \"우리 학교 학생은 누구나 장학금 100만 원을 받습니다! 친구들도 다 받았대요.\" 작성자: 행복한하루 / 작성일: 3년 전",
    easy: "[연습용 가짜 글] \"우리 학교 학생은 모두 장학금 100만 원을 받아요! 친구들도 다 받았대요.\" 쓴 사람: 행복한하루 / 쓴 날: 3년 전",
    en: "[Made-up blog post] \"Every student at our school gets a 1,000,000 won scholarship! All my friends got it.\" Author: HappyDay / Posted: 3 years ago",
    vi: "[Bài blog giả định] \"Mọi sinh viên trường mình đều được nhận học bổng 1.000.000 won! Bạn bè mình ai cũng nhận rồi.\" Người viết: HappyDay / Ngày đăng: 3 năm trước"
  },
  // "직접 찾아보기" 활동: 위 예시 글(sample)을 네 부분으로 나눈 것. 글자는 예시 글과 같습니다.
  sampleKind: { ko: "[가상의 블로그 글]", easy: "[연습용 가짜 글]", en: "[Made-up blog post]", vi: "[Bài blog giả định]" },
  sampleParts: [
    { id: "writer", text: { ko: "작성자: 행복한하루", easy: "쓴 사람: 행복한하루", en: "Author: HappyDay", vi: "Người viết: HappyDay" } },
    { id: "claim", text: {
      ko: "우리 학교 학생은 누구나 장학금 100만 원을 받습니다!",
      easy: "우리 학교 학생은 모두 장학금 100만 원을 받아요!",
      en: "Every student at our school gets a 1,000,000 won scholarship!",
      vi: "Mọi sinh viên trường mình đều được nhận học bổng 1.000.000 won!" } },
    { id: "evidence", text: {
      ko: "친구들도 다 받았대요.", easy: "친구들도 다 받았대요.",
      en: "All my friends got it.", vi: "Bạn bè mình ai cũng nhận rồi." } },
    { id: "date", text: { ko: "작성일: 3년 전", easy: "쓴 날: 3년 전", en: "Posted: 3 years ago", vi: "Ngày đăng: 3 năm trước" } }
  ],
  // 단원별 활동 질문. answer는 sampleParts의 id (ko는 원문, 나머지는 AI가 쓴 초안)
  find: {
    source: { answer: "writer", ask: {
      ko: "누가 썼는지 알 수 있는 곳을 눌러 보세요",
      easy: "누가 썼는지 알 수 있는 곳을 눌러 보세요",
      en: "Press the part that shows who wrote it",
      vi: "Hãy nhấn vào phần cho biết ai đã viết" } },
    evidence: { answer: "evidence", ask: {
      ko: "주장을 뒷받침하려고 쓴 말을 눌러 보세요",
      easy: "자기 말이 맞다고 보여 주려고 쓴 말을 눌러 보세요",
      en: "Press the words used to support the claim",
      vi: "Hãy nhấn vào câu được dùng để hỗ trợ cho khẳng định" } },
    date: { answer: "date", ask: {
      ko: "언제 쓴 글인지 알 수 있는 곳을 눌러 보세요",
      easy: "언제 쓴 글인지 알 수 있는 곳을 눌러 보세요",
      en: "Press the part that shows when it was written",
      vi: "Hãy nhấn vào phần cho biết bài được viết khi nào" } }
  },
  units: [
    {
      id: "source",
      minutes: 4,
      title: { ko: "출처 확인", easy: "누가 썼나요?", en: "Check the source", vi: "Kiểm tra nguồn" },
      body: {
        ko: [
          "정보를 볼 때는 먼저 작성자나 작성 기관이 누구인지 확인합니다.",
          "글이 다른 자료를 인용했다면 처음 발표된 원자료를 찾아봅니다.",
          "예시 글의 작성자는 별명만 있고, 장학금을 주는 기관이 어디인지도 나와 있지 않습니다. 학교 누리집의 공지처럼 책임 있는 출처에서 다시 확인해야 합니다."
        ],
        easy: [
          "먼저 글을 쓴 사람이나 기관을 확인하세요.",
          "다른 자료를 보고 쓴 글이면, 처음 나온 자료를 찾아보세요.",
          "연습용 글에는 쓴 사람의 별명만 있어요. 누가 장학금을 주는지도 없어요. 학교 홈페이지의 공지에서 다시 확인하세요."
        ],
        en: [
          "First, check which person or organization wrote the information.",
          "If the post refers to other material, look for the original source.",
          "The sample post shows only a nickname and does not say who gives the scholarship. Check again with a responsible source, such as a notice on the school website."
        ],
        vi: [
          "Trước tiên, hãy kiểm tra cá nhân hoặc tổ chức nào đã viết thông tin.",
          "Nếu bài viết trích dẫn tài liệu khác, hãy tìm tài liệu gốc.",
          "Bài viết mẫu chỉ có biệt danh và không cho biết ai cấp học bổng. Hãy kiểm tra lại ở nguồn có trách nhiệm, ví dụ như thông báo trên trang web của trường."
        ]
      },
      key: {
        ko: "작성자와 원자료를 확인한다.",
        easy: "쓴 사람과 처음 나온 자료를 확인하세요.",
        en: "Check the author and the original source.",
        vi: "Kiểm tra người viết và tài liệu gốc."
      },
      think: {
        ko: "최근에 본 인터넷 글 하나를 떠올려 보세요. 누가 썼는지 알 수 있었나요?",
        easy: "요즘 본 인터넷 글 하나를 생각해 보세요. 누가 썼는지 알았나요?",
        en: "Think of something you read online recently. Could you tell who wrote it?",
        vi: "Hãy nghĩ đến một bài bạn đọc trên mạng gần đây. Bạn có biết ai viết không?"
      }
    },
    {
      id: "evidence",
      minutes: 4,
      title: { ko: "근거 확인", easy: "이유가 맞나요?", en: "Check the evidence", vi: "Kiểm tra bằng chứng" },
      body: {
        ko: [
          "주장은 글쓴이가 하고 싶은 말이고, 근거는 그 주장을 뒷받침하는 사실이나 자료입니다.",
          "근거가 있는지 찾고, 믿을 만한 다른 자료와 비교합니다.",
          "예시 글의 근거는 '친구들도 다 받았대요'뿐입니다. 많은 사람이 말한다고 해서 사실이 되지는 않으므로 장학금 공지나 규정과 비교해야 합니다."
        ],
        easy: [
          "주장은 글쓴이의 말이에요. 근거는 그 말이 맞다고 보여 주는 사실이에요.",
          "근거가 있는지 찾아보세요. 그리고 믿을 수 있는 다른 자료와 비교하세요.",
          "연습용 글의 근거는 '친구들도 다 받았대요'뿐이에요. 많은 사람이 말해도 사실이 아닐 수 있어요. 장학금 공지와 비교하세요."
        ],
        en: [
          "A claim is what the writer wants to say. Evidence is the facts or data that support it.",
          "Look for evidence, then compare it with other reliable sources.",
          "The only evidence in the sample post is \"All my friends got it.\" Something is not true just because many people say it, so compare it with the scholarship notice or rules."
        ],
        vi: [
          "Khẳng định là điều người viết muốn nói. Bằng chứng là sự thật hoặc dữ liệu hỗ trợ cho điều đó.",
          "Hãy tìm bằng chứng, rồi so sánh với các nguồn đáng tin cậy khác.",
          "Bằng chứng duy nhất trong bài mẫu là \"Bạn bè mình ai cũng nhận rồi\". Nhiều người nói không có nghĩa là đúng, vì vậy hãy so sánh với thông báo hoặc quy định về học bổng."
        ]
      },
      key: {
        ko: "주장과 근거를 구분하고 다른 자료와 비교한다.",
        easy: "근거를 찾고 다른 자료와 비교하세요.",
        en: "Separate claims from evidence and compare with other sources.",
        vi: "Phân biệt khẳng định với bằng chứng và so sánh với các nguồn khác."
      },
      think: {
        ko: "'다들 그렇게 말해요'는 왜 충분한 근거가 아닐까요?",
        easy: "'다들 그렇게 말해요'만 보고 믿으면 왜 안 될까요?",
        en: "Why is \"everyone says so\" not enough evidence?",
        vi: "Vì sao \"ai cũng nói vậy\" chưa đủ làm bằng chứng?"
      }
    },
    {
      id: "date",
      minutes: 4,
      title: { ko: "작성일 확인", easy: "언제 썼나요?", en: "Check the date", vi: "Kiểm tra ngày đăng" },
      body: {
        ko: [
          "정보가 언제 작성되었고 언제 수정되었는지 확인합니다.",
          "제도, 신청 기간, 금액은 바뀔 수 있으므로 현재 상황에도 맞는지 살펴봅니다.",
          "예시 글은 3년 전에 작성되었습니다. 그때는 맞았더라도 지금은 달라졌을 수 있으므로 올해 공지를 찾아야 합니다."
        ],
        easy: [
          "글을 언제 썼는지, 언제 고쳤는지 확인하세요.",
          "신청 기간이나 금액은 바뀔 수 있어요. 지금도 맞는지 보세요.",
          "연습용 글은 3년 전에 썼어요. 그때는 맞아도 지금은 다를 수 있어요. 올해 공지를 찾으세요."
        ],
        en: [
          "Check when the information was written and when it was updated.",
          "Rules, application periods, and amounts can change, so see whether it still fits the present situation.",
          "The sample post is 3 years old. Even if it was true then, it may have changed, so look for this year's notice."
        ],
        vi: [
          "Hãy kiểm tra thông tin được viết và cập nhật khi nào.",
          "Quy định, thời gian đăng ký và số tiền có thể thay đổi, nên hãy xem thông tin còn đúng ở hiện tại không.",
          "Bài mẫu được viết cách đây 3 năm. Dù lúc đó đúng, bây giờ có thể đã khác, vì vậy hãy tìm thông báo của năm nay."
        ]
      },
      key: {
        ko: "작성일을 보고 지금도 유효한지 점검한다.",
        easy: "쓴 날을 보고 지금도 맞는지 확인하세요.",
        en: "Look at the date and check whether it is still valid.",
        vi: "Xem ngày đăng và kiểm tra thông tin còn đúng không."
      },
      think: {
        ko: "작성일이 특히 중요한 정보에는 무엇이 있을까요?",
        easy: "쓴 날이 아주 중요한 정보는 무엇일까요?",
        en: "For what kinds of information is the date especially important?",
        vi: "Với loại thông tin nào thì ngày đăng đặc biệt quan trọng?"
      }
    }
  ],
  // answer는 options의 순서(0부터). 모든 언어에서 순서가 같습니다.
  quiz: [
    {
      id: "q1", unit: "source", answer: 1,
      question: {
        ko: "글의 출처를 확인하는 행동으로 가장 알맞은 것은?",
        easy: "누가 쓴 글인지 확인하려면 어떻게 해야 할까요?",
        en: "What is the best way to check the source of a post?",
        vi: "Cách nào phù hợp nhất để kiểm tra nguồn của bài viết?"
      },
      options: {
        ko: ["글의 디자인이 예쁜지 본다", "작성 기관과 원자료를 찾아본다", "댓글이 몇 개인지 센다"],
        easy: ["글이 예쁜지 봐요", "쓴 기관과 처음 나온 자료를 찾아요", "댓글이 몇 개인지 세요"],
        en: ["See whether the design looks nice", "Find the organization and the original source", "Count the number of comments"],
        vi: ["Xem thiết kế có đẹp không", "Tìm tổ chức viết bài và tài liệu gốc", "Đếm số bình luận"]
      },
      explain: {
        ko: "디자인이나 댓글 수는 누가 책임지고 쓴 정보인지 알려 주지 않습니다.",
        easy: "예쁜 글이나 댓글이 많은 글도 틀릴 수 있어요. 쓴 사람과 처음 나온 자료를 봐야 해요.",
        en: "Design and comments do not tell you who is responsible for the information.",
        vi: "Thiết kế hay số bình luận không cho biết ai chịu trách nhiệm về thông tin."
      }
    },
    {
      id: "q2", unit: "evidence", answer: 2,
      question: {
        ko: "주장의 근거가 충분한지 확인하는 방법으로 가장 알맞은 것은?",
        easy: "글의 근거가 맞는지 확인하려면 어떻게 해야 할까요?",
        en: "What is the best way to check whether a claim has enough evidence?",
        vi: "Cách nào phù hợp nhất để kiểm tra khẳng định có đủ bằng chứng không?"
      },
      options: {
        ko: ["인기가 많은 글인지 확인한다", "같은 말이 몇 번 반복되는지 확인한다", "믿을 만한 다른 자료와 비교한다"],
        easy: ["인기가 많은지 봐요", "같은 말이 몇 번 나오는지 봐요", "믿을 수 있는 다른 자료와 비교해요"],
        en: ["Check whether the post is popular", "Check how often the same words are repeated", "Compare it with other reliable sources"],
        vi: ["Xem bài viết có được nhiều người thích không", "Xem cùng một câu được lặp lại mấy lần", "So sánh với các nguồn đáng tin cậy khác"]
      },
      explain: {
        ko: "인기나 반복은 사실이라는 증거가 아닙니다. 독립된 다른 자료에서도 확인되는지 비교해야 합니다.",
        easy: "인기가 많거나 여러 번 말해도 사실이 아닐 수 있어요. 다른 자료와 비교해야 해요.",
        en: "Popularity and repetition do not prove something is true. See whether other independent sources confirm it.",
        vi: "Sự phổ biến hay lặp lại không chứng minh điều đó đúng. Hãy xem các nguồn độc lập khác có xác nhận không."
      }
    },
    {
      id: "q3", unit: "date", answer: 0,
      question: {
        ko: "정보의 작성일을 확인해야 하는 이유로 가장 알맞은 것은?",
        easy: "글을 언제 썼는지 왜 확인해야 할까요?",
        en: "Why should you check the date of information?",
        vi: "Vì sao cần kiểm tra ngày đăng của thông tin?"
      },
      options: {
        ko: ["지금 상황에도 맞는 정보인지 판단하기 위해", "오래된 글은 모두 거짓이기 때문에", "글의 길이를 알기 위해"],
        easy: ["지금도 맞는 정보인지 알기 위해서요", "오래된 글은 모두 거짓말이라서요", "글이 얼마나 긴지 알기 위해서요"],
        en: ["To judge whether it still fits the present situation", "Because all old posts are false", "To find out how long the post is"],
        vi: ["Để biết thông tin còn đúng với hiện tại không", "Vì mọi bài viết cũ đều sai", "Để biết bài viết dài bao nhiêu"]
      },
      explain: {
        ko: "오래되었다고 모두 틀린 것은 아니지만, 바뀔 수 있는 정보는 지금도 유효한지 확인해야 합니다.",
        easy: "오래된 글이 모두 틀린 것은 아니에요. 하지만 지금은 바뀌었을 수 있으니 확인해야 해요.",
        en: "Old information is not always wrong, but details can change, so check whether it is still valid.",
        vi: "Thông tin cũ không phải lúc nào cũng sai, nhưng có thể đã thay đổi, nên cần kiểm tra còn đúng không."
      }
    }
  ],
  glossary: [
    { term: { ko: "출처", easy: "출처", en: "source", vi: "nguồn" },
      mean: { ko: "정보가 처음 나온 곳", easy: "정보가 처음 나온 곳", en: "where the information comes from", vi: "nơi thông tin xuất phát" } },
    { term: { ko: "원자료", easy: "처음 나온 자료", en: "original source", vi: "tài liệu gốc" },
      mean: { ko: "다른 글이 인용하기 전에 처음 발표된 자료", easy: "다른 글이 보고 쓴, 맨 처음 자료", en: "the material that was published first", vi: "tài liệu được công bố đầu tiên" } },
    { term: { ko: "근거", easy: "근거", en: "evidence", vi: "bằng chứng" },
      mean: { ko: "주장이 맞다는 것을 뒷받침하는 사실이나 자료", easy: "말이 맞다고 보여 주는 사실", en: "facts or data that support a claim", vi: "sự thật hoặc dữ liệu hỗ trợ một khẳng định" } },
    { term: { ko: "신뢰성", easy: "믿을 수 있는 정도", en: "reliability", vi: "độ tin cậy" },
      mean: { ko: "믿을 수 있는 정도", easy: "얼마나 믿을 수 있는지", en: "how much something can be trusted", vi: "mức độ có thể tin được" } }
  ]
};

// 시간 선택에 따라 한 번에 배우는 묶음. 어떤 시간을 골라도 3단원 + 평가를 모두 합니다.
const TIME_PLANS = {
  5:  [["source"], ["evidence"], ["date"], ["quiz"]],
  10: [["source", "evidence"], ["date", "quiz"]],
  20: [["source", "evidence", "date", "quiz"]]
};
