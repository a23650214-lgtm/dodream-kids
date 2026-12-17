#!/usr/bin/env python3
"""토익 900 앱 백업(JSON) 분석기.

사용법:  python3 toeic900/analyze.py toeic900-backup-2027-01-20.json

앱의 "JSON 내보내기"로 받은 파일을 읽어서
  1) 파트별 정답률과 약한 파트
  2) 단어 시험 정답률
  3) 밀린 날(실패한 날)과 목표 공부시간 미달
  4) 900점까지 파트별로 몇 개 더 맞혀야 하는지
  5) 남은 일정
을 숫자로 정리해 출력합니다. 외부 라이브러리는 쓰지 않습니다.
"""
import json
import sys
from collections import Counter, defaultdict

PARTS = [("p1", "Part 1", 6), ("p2", "Part 2", 25), ("p3", "Part 3", 39), ("p4", "Part 4", 30),
         ("p5", "Part 5", 30), ("p6", "Part 6", 16), ("p7", "Part 7", 54)]
PMAX = {k: m for k, _, m in PARTS}
PNAME = {k: n for k, n, _ in PARTS}
SEC = {"LC": ["p1", "p2", "p3", "p4"], "RC": ["p5", "p6", "p7"]}

# 900점 목표 맞은 개수 (추정치).
# ETS는 공식 환산표를 공개하지 않으므로, 흔히 쓰는 기준인
# "LC 약 470점 ≈ 91개, RC 약 430점 ≈ 87개"를 목표로 잡는다.
TARGET = {"LC": 91, "RC": 87}


def part_val(day, pk):
    try:
        n = int(str((day.get("parts") or {}).get(pk, "")).strip())
    except ValueError:
        return None
    return n if 0 <= n <= PMAX[pk] else None


def pct(a, b):
    return f"{round(a / b * 100)}%" if b else "-"


def num(x):
    return str(int(x)) if float(x).is_integer() else f"{x:.1f}"


def md(d):
    _, m, dd = d.split("-")
    return f"{int(m)}/{int(dd)}"


def main(path):
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    state = data.get("state", data)
    plan = data.get("plan") or []
    today = data.get("today") or (data.get("exportedAt", "")[:10])
    days = state.get("days", {})
    by_plan = {p["id"]: p for p in plan}
    out = []
    w = out.append

    w(f"# 토익 900 기록 분석 (기준일 {today}, 백업 {data.get('exportedAt', '?')[:16]})\n")
    if not plan:
        w("! 이 백업에는 일정 요약(plan)이 없어요. 앱을 최신으로 열고 다시 내보내 주세요. (밀린 날 분석 생략)\n")

    # ---------- 1. 파트별 정답률 ----------
    mock_ids = [p["id"] for p in plan if p.get("mock")] if plan else sorted(days)
    tests = []
    for i in mock_ids:
        d = days.get(i) or {}
        vals = {pk: part_val(d, pk) for pk, _, _ in PARTS}
        if any(v is not None for v in vals.values()):
            tests.append((i, by_plan.get(i, {}).get("title", i), vals))

    w("## 1. 파트별 정답률")
    latest = {}
    if not tests:
        w("모의고사 파트별 점수가 아직 없어요.\n")
    else:
        head = "| 테스트 | " + " | ".join(f"{n.replace('Part ', 'P')}(/{m})" for _, n, m in PARTS) + " | LC | RC |"
        w(head)
        w("|" + "---|" * (len(PARTS) + 3))
        for i, title, vals in tests:
            cells = [("-" if vals[pk] is None else f"{vals[pk]} ({pct(vals[pk], PMAX[pk])})") for pk, _, _ in PARTS]
            secs = []
            for s in ("LC", "RC"):
                v = [vals[pk] for pk in SEC[s]]
                secs.append(str(sum(v)) if all(x is not None for x in v) else "-")
            w(f"| {md(i)} {title} | " + " | ".join(cells) + f" | {secs[0]} | {secs[1]} |")
        avg = {}
        for pk, _, m in PARTS:
            v = [t[2][pk] for t in tests if t[2][pk] is not None]
            avg[pk] = sum(v) / len(v) / m if v else None
        # 최근 2회 평균을 "현재 실력"으로 본다 (1회뿐이면 그 값)
        for pk, _, m in PARTS:
            v = [t[2][pk] for t in tests if t[2][pk] is not None][-2:]
            latest[pk] = sum(v) / len(v) if v else None
        w("")
        ranked = sorted([pk for pk in avg if avg[pk] is not None], key=lambda k: avg[k])
        w("평균 정답률 (낮은 순): " + ", ".join(f"{PNAME[k]} {round(avg[k] * 100)}%" for k in ranked))
        if len(tests) >= 2:
            f0, f1 = tests[0][2], tests[-1][2]
            ch = [f"{PNAME[pk]} {f1[pk] - f0[pk]:+d}" for pk, _, _ in PARTS if f0[pk] is not None and f1[pk] is not None]
            w(f"처음({md(tests[0][0])}) → 최근({md(tests[-1][0])}) 변화: " + ", ".join(ch))
        w("")

    # ---------- 2. 900점까지 ----------
    w("## 2. 900점까지 더 맞혀야 하는 개수 (추정)")
    w(f"목표: LC {TARGET['LC']}/100, RC {TARGET['RC']}/100 (공식 환산표가 없어 흔히 쓰는 기준으로 잡은 추정치)")
    if not latest or any(latest[pk] is None for pk, _, _ in PARTS):
        w("7개 파트를 모두 입력한 모의고사가 있어야 계산할 수 있어요.\n")
    else:
        for s in ("LC", "RC"):
            cur = {pk: latest[pk] for pk in SEC[s]}
            now = sum(cur.values())
            need = max(0, round(TARGET[s] - now))
            add = Counter()
            # 한 문제씩, 지금 틀리는 비율이 가장 높은 파트에 배정
            for _ in range(need):
                cand = [pk for pk in SEC[s] if cur[pk] + add[pk] < PMAX[pk]]
                if not cand:
                    break
                pk = max(cand, key=lambda k: (PMAX[k] - cur[k] - add[k]) / PMAX[k])
                add[pk] += 1
            w(f"- {s}: 현재 약 {num(now)}개 (최근 2회 평균) → 목표 {TARGET[s]}개, **{need}개 더**")
            for pk in SEC[s]:
                if add[pk]:
                    w(f"  - {PNAME[pk]}: {num(cur[pk])}/{PMAX[pk]} → {num(cur[pk] + add[pk])}/{PMAX[pk]} (+{add[pk]})")
        w("")

    # ---------- 3. 단어 시험 ----------
    w("## 3. 단어 시험")
    qz = state.get("quizzes", [])
    words = [x for x in state.get("words", []) if str(x.get("en", "")).strip()]
    stars = [x for x in words if x.get("star")]
    if not qz:
        w(f"아직 본 시험이 없어요. (입력한 단어 {len(words)}개)\n")
    else:
        tot = sum(q["total"] for q in qz)
        ok = sum(q["correct"] for q in qz)
        w(f"- 1차 정답률: {pct(ok, tot)} ({ok}/{tot}), 시험 {len(qz)}회 중 통과 {sum(1 for q in qz if q.get('passed'))}회, "
          f"재시험까지 간 시험 {sum(1 for q in qz if q.get('rounds', 1) > 1)}회")
        by = defaultdict(lambda: [0, 0])
        for q in qz:
            by[q["kind"]][0] += q["correct"]
            by[q["kind"]][1] += q["total"]
        names = {"daily": "어제 Day", "weekly": "주간 누적", "review": "2회독", "final": "최종 별표"}
        w("- 종류별: " + ", ".join(f"{names.get(k, k)} {pct(a, b)}" for k, (a, b) in by.items()))
        recent = qz[-5:]
        w("- 최근 5회: " + ", ".join(f"{md(q['date'])} {pct(q['correct'], q['total'])}" for q in recent))
        w(f"- 입력한 단어 {len(words)}개, 별표 {len(stars)}개 ({pct(len(stars), len(words))})")
        worst = sorted(stars, key=lambda x: -x.get("wrong", 0))[:10]
        if worst:
            w("- 많이 틀린 단어: " + ", ".join(f"{x['en']}({x.get('wrong', 0)}회)" for x in worst))
        w("")

    # ---------- 4. 밀린 날 ----------
    w("## 4. 밀린 날 · 공부시간")
    if plan:
        past = [p for p in plan if p["id"] < today and not p.get("off")]
        fails = [p for p in past if p.get("status") == "fail"]
        short = [p for p in past if p.get("studySec", 0) < p.get("goalSec", 0)]
        w(f"- 지난 공부일 {len(past)}일 중 실패(미션 미완료) {len(fails)}일, 순공 목표 미달 {len(short)}일")
        for p in fails:
            checks = (days.get(p["id"]) or {}).get("checks", [])
            left = [t for j, t in enumerate(p["tasks"]) if not (j < len(checks) and checks[j])]
            w(f"  - {md(p['id'])} {p['title']}: {p['done']}/{len(p['tasks'])} 완료, 남은 것: " + " / ".join(left))
        if past:
            tot = sum(p.get("studySec", 0) for p in past)
            goal = sum(p.get("goalSec", 0) for p in past)
            w(f"- 순공 합계 {tot / 3600:.1f}시간 / 목표 {goal / 3600:.1f}시간 ({pct(tot, goal)})")
        cnt = Counter()
        for s in state.get("sessions", []):
            cnt[s["subject"]] += s["sec"]
        if cnt:
            names = {"vocab": "단어", "lc": "LC", "rc": "RC", "mock": "실전", "lecture": "강의", "review": "오답정리"}
            all_sec = sum(cnt.values())
            w("- 과목별 시간: " + ", ".join(f"{names.get(k, k)} {v / 3600:.1f}h({pct(v, all_sec)})" for k, v in cnt.most_common()))
        w("")

        # ---------- 5. 남은 일정 ----------
        w("## 5. 남은 일정 (오늘 포함)")
        for p in plan:
            if p["id"] >= today:
                w(f"- {md(p['id'])} [{p['week']}주차] {p['title']}" + (" (휴무)" if p.get("off") else ""))
    print("\n".join(out))


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1])
