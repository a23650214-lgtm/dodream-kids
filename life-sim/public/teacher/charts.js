// 작은 선 그래프 (외부 라이브러리 없이 SVG로 그려요)
// - 그래프 하나에 계열 하나만 (축이 두 개인 그래프는 쓰지 않아요)
// - 점에 마우스를 올리면 값이 보여요 (data-tip)
const W = 520;
const H = 210;
const PAD = { l: 44, r: 24, t: 28, b: 34 };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function lineChart({ points, yMin, yMax, ticks, unit = '', color = '#2f6fde', band, target, invertNote }) {
  if (!points.length) return '<div class="empty">아직 기록이 없어요.</div>';
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const n = points.length;
  const x = (i) => PAD.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v) => PAD.t + ih - ((v - yMin) / (yMax - yMin)) * ih;
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">`;

  // 기준 구간 (예: 목소리 '적당함' 구간)
  if (band) {
    const y1 = y(Math.min(yMax, band.to));
    const y2 = y(Math.max(yMin, band.from));
    s += `<rect x="${PAD.l}" y="${y1}" width="${iw}" height="${y2 - y1}" fill="#e7f6ef" />`;
    s += `<text x="${PAD.l + 6}" y="${y1 + 13}" font-size="11" fill="#17734f" font-weight="700">${esc(band.label)}</text>`;
  }
  // 가로 눈금선 (흐리게)
  for (const t of ticks) {
    s += `<line x1="${PAD.l}" x2="${PAD.l + iw}" y1="${y(t)}" y2="${y(t)}" stroke="#ebe7dc" stroke-width="1" />`;
    s += `<text x="${PAD.l - 6}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="#7b8494">${t}${unit}</text>`;
  }
  // 목표선
  if (target != null) {
    s += `<line x1="${PAD.l}" x2="${PAD.l + iw}" y1="${y(target.value)}" y2="${y(target.value)}" stroke="#1f2a37" stroke-width="1.5" stroke-dasharray="5 4" />`;
    s += `<text x="${PAD.l + 4}" y="${y(target.value) - 5}" font-size="11" font-weight="800" fill="#1f2a37">${esc(target.label)}</text>`;
  }
  // x축 이름
  points.forEach((p, i) => {
    s += `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="#7b8494">${esc(p.x)}</text>`;
  });
  // 선
  const valid = points.map((p, i) => [p, i]).filter(([p]) => p.y != null);
  if (valid.length > 1) {
    const d = valid.map(([p, i], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
    s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`;
  }
  // 점 + 마지막 값 표시
  valid.forEach(([p, i], k) => {
    s += `<circle cx="${x(i)}" cy="${y(p.y)}" r="4.5" fill="${color}" stroke="#fff" stroke-width="2" />`;
    if (k === valid.length - 1) {
      s += `<text x="${x(i)}" y="${y(p.y) - 10}" text-anchor="middle" font-size="12" font-weight="800" fill="#1f2a37">${esc(p.label ?? p.y + unit)}</text>`;
    }
    // 마우스 올림 영역 (점보다 넓게)
    s += `<circle cx="${x(i)}" cy="${y(p.y)}" r="14" fill="transparent" data-tip="${esc(p.tip)}" />`;
  });
  s += '</svg>';
  if (invertNote) s += `<div class="chart-note">${esc(invertNote)}</div>`;
  return s;
}

// 툴팁 붙이기 (페이지에 한 번)
export function bindTooltips(root, tipEl) {
  root.addEventListener('pointermove', (e) => {
    const t = e.target.closest?.('[data-tip]');
    if (!t) {
      tipEl.classList.add('hidden');
      return;
    }
    tipEl.innerHTML = t.getAttribute('data-tip').replace(/\n/g, '<br>');
    tipEl.classList.remove('hidden');
    tipEl.style.left = `${Math.min(innerWidth - tipEl.offsetWidth - 10, e.clientX + 14)}px`;
    tipEl.style.top = `${e.clientY + 14}px`;
  });
  root.addEventListener('pointerleave', () => tipEl.classList.add('hidden'));
}

// 막대 그래프 (계열 하나): 막대마다 마우스를 올리면 값이 보여요. 기록이 없는 칸은 '기록 없음'으로 표시해요.
export function barChart({ bars, yMax = 100, ticks = [0, 25, 50, 75, 100], unit = '%', color = '#2f6fde', target }) {
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const y = (v) => PAD.t + ih - (v / yMax) * ih;
  const slot = iw / bars.length;
  const bw = Math.min(64, slot * 0.55);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">`;
  for (const t of ticks) {
    s += `<line x1="${PAD.l}" x2="${PAD.l + iw}" y1="${y(t)}" y2="${y(t)}" stroke="#ebe7dc" stroke-width="1" />`;
    s += `<text x="${PAD.l - 6}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="#7b8494">${t}${unit}</text>`;
  }
  bars.forEach((b, i) => {
    const cx = PAD.l + slot * i + slot / 2;
    s += `<text x="${cx}" y="${H - 12}" text-anchor="middle" font-size="12" fill="#5b6573" font-weight="700">${esc(b.x)}</text>`;
    if (b.y == null) {
      s += `<text x="${cx}" y="${y(0) - 8}" text-anchor="middle" font-size="11" fill="#9aa3af">기록 없음</text>`;
      return;
    }
    const top = y(b.y);
    const h = Math.max(2, y(0) - top);
    // 위쪽 모서리만 둥글게 (바닥은 기준선에 붙여요)
    const r = Math.min(4, h / 2, bw / 2);
    const x0 = cx - bw / 2;
    s += `<path d="M${x0},${y(0)} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x0 + bw - r} Q${x0 + bw},${top} ${x0 + bw},${top + r} V${y(0)} Z" fill="${color}" />`;
    s += `<text x="${cx}" y="${top - 6}" text-anchor="middle" font-size="12" font-weight="800" fill="#1f2a37">${esc(b.label ?? b.y + unit)}</text>`;
    // 마우스 올리는 영역은 막대보다 넓게
    s += `<rect x="${PAD.l + slot * i}" y="${PAD.t}" width="${slot}" height="${ih}" fill="transparent" data-tip="${esc(b.tip || '')}" />`;
  });
  if (target != null) {
    s += `<line x1="${PAD.l}" x2="${PAD.l + iw}" y1="${y(target.value)}" y2="${y(target.value)}" stroke="#1f2a37" stroke-width="1.5" stroke-dasharray="5 4" />`;
    s += `<text x="${PAD.l + 4}" y="${y(target.value) - 5}" font-size="11" font-weight="800" fill="#1f2a37">${esc(target.label)}</text>`;
  }
  return s + '</svg>';
}

// 쌓은 막대 (회차별 혼자 / 힌트 / 도움 단계 수). 칸 사이는 2px 띄우고, 막대마다 마우스를 올리면 값이 보여요.
export function stackBars({ bars, series, height = 260, width = 1000 }) {
  const Hh = height;
  const iw = width - PAD.l - PAD.r;
  const ih = Hh - PAD.t - PAD.b;
  const max = Math.max(1, ...bars.map((b) => b.values.reduce((a, v) => a + v, 0)));
  const y = (v) => PAD.t + ih - (v / max) * ih;
  const slot = iw / Math.max(1, bars.length);
  const bw = Math.min(40, slot * 0.6);
  let s = `<svg class="chart" viewBox="0 0 ${width} ${Hh}" role="img">`;
  const step = max > 10 ? 4 : 2;
  for (let t = 0; t <= max; t += step) {
    s += `<line x1="${PAD.l}" x2="${PAD.l + iw}" y1="${y(t)}" y2="${y(t)}" stroke="#ebe7dc" stroke-width="1" />`;
    s += `<text x="${PAD.l - 6}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="#7b8494">${t}</text>`;
  }
  bars.forEach((b, i) => {
    const cx = PAD.l + slot * i + slot / 2;
    const x0 = cx - bw / 2;
    let acc = 0;
    b.values.forEach((v, k) => {
      if (!v) return;
      const top = y(acc + v);
      const bot = y(acc);
      const isTop = b.values.slice(k + 1).every((z) => !z);
      const h = Math.max(1, bot - top - (acc ? 2 : 0));
      const r = isTop ? Math.min(4, h / 2) : 0;
      const yb = bot - (acc ? 2 : 0);
      s += r
        ? `<path d="M${x0},${yb} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x0 + bw - r} Q${x0 + bw},${top} ${x0 + bw},${top + r} V${yb} Z" fill="${series[k].color}" />`
        : `<rect x="${x0}" y="${yb - h}" width="${bw}" height="${h}" fill="${series[k].color}" />`;
      acc += v;
    });
    if (i % Math.ceil(bars.length / 12) === 0) s += `<text x="${cx}" y="${Hh - 12}" text-anchor="middle" font-size="11" fill="#5b6573">${esc(b.x)}</text>`;
    s += `<rect x="${PAD.l + slot * i}" y="${PAD.t}" width="${slot}" height="${ih}" fill="transparent" data-tip="${esc(b.tip || '')}" />`;
  });
  s += '</svg>';
  s += `<div class="legend">${series.map((x) => `<span><i style="background:${x.color}"></i>${esc(x.name)}</span>`).join('')}</div>`;
  return s;
}
