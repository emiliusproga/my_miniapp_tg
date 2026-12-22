// ===== habits.js: привычки =====
// Хранение: одна запись h_<id> на привычку.
// Отметки: log["ГГГГ-ММ"] = маска выполненных дней, lost["ГГГГ-ММ"] = маска дней «проиграл».
const H_EMOJI = ["💧", "🏃", "📚", "🧘", "💪", "😴", "🥗", "🚭", "✍️", "🧠", "🦷", "🎯"];
const H_COLORS = ["#3390ec", "#34c759", "#ff9500", "#ff3b30", "#af52de", "#00bcd4"];
const H_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Пн..Вс (значения JS getDay)
const H_WD = { 1: "Пн", 2: "Вт", 3: "Ср", 4: "Чт", 5: "Пт", 6: "Сб", 0: "Вс" };
const H_PRESETS = [["7 дней", "d", 7], ["21 день", "d", 21], ["30 дней", "d", 30], ["2 месяца", "m", 2], ["3 месяца", "m", 3], ["Постоянно", "perm", 0]];
const H_UNIT = { d: "дн.", w: "нед.", m: "мес." };

let hView = lsGet("habits_view", "today"), hFormOpen = false, hEditId = null, hRange = 30, hf = null;

// ---------- Даты ----------
const hAdd = (ds, n) => { const p = ds.split("-").map(Number); return dateStr(new Date(p[0], p[1] - 1, p[2] + n)); };
const hWd = (ds) => new Date(ds + "T00:00:00").getDay();
function hAddMonths(ds, n) {
  const p = ds.split("-").map(Number);
  const dim = new Date(p[0], p[1] - 1 + n + 1, 0).getDate();
  return dateStr(new Date(p[0], p[1] - 1 + n, Math.min(p[2], dim)));
}
function endFor(start, u, n) {
  if (u === "perm") return "";
  if (u === "d") return hAdd(start, n - 1);
  if (u === "w") return hAdd(start, n * 7 - 1);
  return hAdd(hAddMonths(start, n), -1);
}
const daysBetween = (a, b) => Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 864e5);

// ---------- Отметки и расписание ----------
const hBit = (d) => 1 << (parseInt(d.slice(8), 10) - 1);
const hDone = (hb, d) => !!(((hb.log || {})[d.slice(0, 7)] || 0) & hBit(d));
const hLost = (hb, d) => !!(((hb.lost || {})[d.slice(0, 7)] || 0) & hBit(d));
const hState = (hb, d) => (hDone(hb, d) ? "done" : hLost(hb, d) ? "lost" : "");
function hSet(hb, d, state) { // state: "done" | "lost" | ""
  hb.log = hb.log || {}; hb.lost = hb.lost || {};
  const k = d.slice(0, 7), b = hBit(d);
  hb.log[k] = (hb.log[k] || 0) & ~b;
  hb.lost[k] = (hb.lost[k] || 0) & ~b;
  if (state === "done") hb.log[k] |= b;
  if (state === "lost") hb.lost[k] |= b;
  if (!hb.log[k]) delete hb.log[k];
  if (!hb.lost[k]) delete hb.lost[k];
  put("habits", hb);
}
const hSched = (hb, d) => d >= hb.start && (!hb.end || d <= hb.end) && hb.days.includes(hWd(d));
function hStatus(hb) {
  const t = today();
  if (t < hb.start) return "soon";
  if (hb.end && t > hb.end) return "finished";
  return "active";
}

// ---------- Статистика ----------
function hStats(hb, from, to) { // сегодняшний неотмеченный день ещё не считается пропуском; «проиграл» считается сразу
  const t = today(), a = from > hb.start ? from : hb.start;
  let b = to < t ? to : t, s = 0, dn = 0, l = 0;
  if (hb.end && hb.end < b) b = hb.end;
  for (let d = a; d <= b; d = hAdd(d, 1)) {
    if (!hb.days.includes(hWd(d))) continue;
    if (hDone(hb, d)) { s++; dn++; continue; }
    if (hLost(hb, d)) { s++; l++; continue; }
    if (d === t) continue;
    s++;
  }
  return { s: s, d: dn, l: l, pct: s ? Math.round((dn / s) * 100) : null };
}
function hStreak(hb) {
  const t = today();
  let n = 0;
  for (let d = t, i = 0; d >= hb.start && i < 800; d = hAdd(d, -1), i++) {
    if (!hSched(hb, d)) continue;
    if (hDone(hb, d)) n++;
    else if (hLost(hb, d)) break;
    else if (d === t) continue;
    else break;
  }
  return n;
}
function hBest(hb) {
  const t = today(), last = hb.end && hb.end < t ? hb.end : t;
  let best = 0, run = 0;
  for (let d = hb.start; d <= last; d = hAdd(d, 1)) {
    if (!hb.days.includes(hWd(d))) continue;
    if (hDone(hb, d)) { run++; if (run > best) best = run; }
    else if (hLost(hb, d) || d !== t) run = 0;
  }
  return best;
}
function hDay(d) { // выполнение всех привычек за день
  const t = today();
  let s = 0, dn = 0;
  if (d > t) return { s: 0, d: 0, pct: null };
  D.habits.forEach((hb) => {
    if (!hSched(hb, d)) return;
    if (hDone(hb, d)) { s++; dn++; return; }
    if (hLost(hb, d)) { s++; return; }
    if (d === t) return;
    s++;
  });
  return { s: s, d: dn, pct: s ? Math.round((dn / s) * 100) : null };
}
function habitsToday() { // для главной
  const t = today();
  const sch = D.habits.filter((hb) => hStatus(hb) === "active" && hSched(hb, t));
  return { total: sch.length, done: sch.filter((hb) => hDone(hb, t)).length, lost: sch.filter((hb) => hLost(hb, t)).length };
}

// ---------- Мелочи интерфейса ----------
function hBar(p, color) {
  const bg = h("div", "bar-bg"), fg = h("div", "bar-fg");
  fg.style.width = Math.min(100, p) + "%";
  if (color) fg.style.background = color;
  bg.append(fg);
  return bg;
}
const pctColor = (p) => (p >= 80 ? "#34c759" : p >= 50 ? "#ff9500" : "#ff3b30");
let hToastT = null;
function hToast(msg, restore) {
  let el = $("toast");
  if (!el) { el = h("div", "toast"); el.id = "toast"; document.body.append(el); }
  el.innerHTML = "";
  el.append(h("span", null, msg));
  const b = h("button", null, "Отменить");
  b.onclick = () => { clearTimeout(hToastT); el.classList.remove("show"); restore(); haptic(); };
  el.append(b);
  el.classList.add("show");
  clearTimeout(hToastT);
  hToastT = setTimeout(() => el.classList.remove("show"), 6000);
}
const durText = (hb) => (hb.u === "perm" ? "Постоянная" : hb.n + " " + H_UNIT[hb.u]);

// ---------- Карточки ----------
function weekStrip(hb) {
  const t = today(), box = h("div", "hweek");
  for (let i = 6; i >= 0; i--) {
    const d = hAdd(t, -i), sch = hSched(hb, d), st = hState(hb, d), cell = h("div", "hd");
    const cls = st === "done" ? " on" : st === "lost" ? " lost" : sch ? (d === t ? " today" : " miss") : " off";
    const dot = h("div", "hdot" + cls, st === "done" ? "✓" : st === "lost" ? "✕" : "");
    if (sch) dot.onclick = () => {
      hSet(hb, d, { "": "done", done: "lost", lost: "" }[hState(hb, d)]);
      haptic(); renderHabits();
    };
    cell.append(dot, h("div", "hl", H_WD[hWd(d)]));
    box.append(cell);
  }
  return box;
}

function habitCard(hb, big) {
  const t = today(), card = h("div", "card habit");
  card.style.setProperty("--c", hb.color);
  card.style.borderLeft = "5px solid " + hb.color;
  const top = h("div"); top.style.cssText = "display:flex;align-items:center;gap:12px";
  const mid = h("div", "t");
  mid.append(h("div", null, hb.name));
  mid.firstChild.style.fontWeight = "600";
  const bits = [], st = hStats(hb, hb.start, t), streak = hStreak(hb);
  if (streak > 0) bits.push("🔥 " + streak);
  const dn = daysBetween(hb.start, t) + 1;
  bits.push(hb.end ? "день " + dn + " из " + (daysBetween(hb.start, hb.end) + 1) : "день " + dn);
  if (st.pct !== null) bits.push(st.pct + "%");
  if (st.l) bits.push("проиграно " + st.l);
  mid.append(h("div", "hint", bits.join(" · ")));
  top.append(h("div", "hicon", hb.icon), mid);
  card.append(top);

  if (big && hSched(hb, t)) {
    const cur = hState(hb, t), act = h("div", "hact");
    const ok = h("button", "hok" + (cur === "done" ? " on" : ""), "✓ Выполнил");
    const bad = h("button", "hbad" + (cur === "lost" ? " on" : ""), "✗ Проиграл");
    ok.onclick = () => {
      hSet(hb, t, hState(hb, t) === "done" ? "" : "done");
      haptic("medium"); renderHabits();
    };
    bad.onclick = () => {
      const prev = hState(hb, t), next = prev === "lost" ? "" : "lost";
      hSet(hb, t, next);
      if (next === "lost") {
        if (tg.HapticFeedback) tg.HapticFeedback.notificationOccurred("warning");
        hToast("Отмечено: проиграл. Завтра новый день 💪", () => { hSet(hb, t, prev); renderHabits(); });
      } else haptic();
      renderHabits();
    };
    act.append(ok, bad);
    card.append(act);
  }
  card.append(weekStrip(hb));
  return card;
}

function habitDetail(hb) {
  const t = today(), st = hStats(hb, hb.start, t), status = hStatus(hb), card = h("div", "card habit");
  card.style.setProperty("--c", hb.color);
  card.style.borderLeft = "5px solid " + hb.color;
  const top = h("div"); top.style.cssText = "display:flex;align-items:center;gap:12px";
  const mid = h("div", "t");
  mid.append(h("div", null, hb.name), h("div", "hint",
    status === "soon" ? "Начнётся " + fmtDate(hb.start) : status === "finished" ? "🎉 Завершена" : "Идёт сейчас"));
  mid.firstChild.style.fontWeight = "600";
  top.append(h("div", "hicon", hb.icon), mid);
  card.append(top);

  const days = h("div"); days.style.marginTop = "10px";
  H_ORDER.forEach((w) => days.append(h("span", "hday" + (hb.days.includes(w) ? " on" : ""), H_WD[w])));
  card.append(days);
  card.append(h("div", "hint", "Длительность: " + durText(hb) + " · " + fmtDate(hb.start) + " → " + (hb.end ? fmtDate(hb.end) : "без конца")));

  const g = h("div", "grid2"); g.style.marginTop = "10px";
  g.innerHTML = [["Выполнение", st.pct === null ? "—" : st.pct + "%"], ["Серия сейчас", hStreak(hb)], ["Лучшая серия", hBest(hb)],
    ["Выполнено раз", st.d], ["Проиграно", st.l], ["Всего по плану", st.s]]
    .map((x) => '<div class="card stat" style="background:var(--tg-theme-bg-color,#fff)"><span class="hint">' + x[0] + "</span><b>" + x[1] + "</b></div>").join("");
  card.append(g);

  const row = h("div", "row"); row.style.marginTop = "10px";
  const edit = h("button", "secondary", "✏️ Изменить"), del = h("button", "secondary", "🗑 Удалить");
  edit.onclick = () => openForm(hb);
  del.onclick = () => confirmDel(() => {
    D.habits = D.habits.filter((x) => x.id !== hb.id);
    drop("habits", hb.id); haptic("medium"); renderHabits();
    hToast("Привычка удалена", () => { D.habits.push(hb); put("habits", hb); renderHabits(); });
  });
  row.append(edit, del);
  card.append(row);
  return card;
}

// ---------- Вкладка «Сегодня» ----------
function emptyState(box) {
  const c = h("div", "card");
  c.style.textAlign = "center";
  c.append(h("div", null, "Привычек пока нет"), h("div", "hint", "Создайте первую: выберите дни недели и срок, а я буду считать серии и процент."));
  const b = h("button", "full", "Создать привычку"); b.style.marginTop = "12px";
  b.onclick = () => openForm(null);
  c.append(b); box.append(c);
}
function viewToday(box) {
  if (!D.habits.length) { emptyState(box); return; }
  const t = today();
  const act = D.habits.filter((hb) => hStatus(hb) === "active");
  const sch = act.filter((hb) => hSched(hb, t)), rest = act.filter((hb) => !hSched(hb, t));
  const dn = sch.filter((hb) => hDone(hb, t)).length, ls = sch.filter((hb) => hLost(hb, t)).length;
  const dt = new Date().toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
  const head = h("div", "card");
  head.append(h("b", null, dt.charAt(0).toUpperCase() + dt.slice(1)),
    h("div", "hint", sch.length ? "Выполнено " + dn + " из " + sch.length + (ls ? " · проиграно " + ls : "") : "На сегодня привычек по расписанию нет"));
  if (sch.length) head.append(hBar(Math.round((dn / sch.length) * 100), "#34c759"));
  if (sch.length && dn === sch.length) head.append(h("div", null, "🎉 Все привычки на сегодня выполнены!"));
  box.append(head);
  sch.forEach((hb) => box.append(habitCard(hb, true)));
  if (rest.length) {
    const d = h("details", "card");
    d.append(h("summary", null, "Сегодня не по расписанию (" + rest.length + ")"));
    d.firstChild.style.cssText = "cursor:pointer;font-weight:600";
    rest.forEach((hb) => { const c = habitCard(hb, false); c.style.background = "var(--tg-theme-bg-color,#fff)"; c.style.marginTop = "10px"; d.append(c); });
    box.append(d);
  }
}

// ---------- Вкладка «Все» ----------
function viewAll(box) {
  if (!D.habits.length) { emptyState(box); return; }
  const ord = { active: 0, soon: 1, finished: 2 };
  D.habits.slice().sort((a, b) => ord[hStatus(a)] - ord[hStatus(b)] || a.name.localeCompare(b.name))
    .forEach((hb) => box.append(habitDetail(hb)));
}

// ---------- Вкладка «Отчёт» ----------
function heatColor(p) { return "hsl(" + Math.round(p * 1.2) + ",65%,48%)"; }

function viewReport(box) {
  const t = today(), started = D.habits.filter((hb) => hb.start <= t);
  const seg = h("div", "seg");
  [[7, "7 дней"], [30, "30 дней"], [90, "90 дней"]].forEach((x) => {
    const b = h("button", x[0] === hRange ? "" : "secondary", x[1]);
    b.onclick = () => { hRange = x[0]; renderBody(); };
    seg.append(b);
  });
  box.append(seg);
  if (!started.length) { box.append(h("div", "empty", "Отчёт появится, когда начнётся хотя бы одна привычка.")); return; }

  const from = hAdd(t, -(hRange - 1));
  let S = 0, Dn = 0, L = 0;
  const rows = started.map((hb) => { const st = hStats(hb, from, t); S += st.s; Dn += st.d; L += st.l; return { hb: hb, st: st }; });
  const pct = S ? Math.round((Dn / S) * 100) : null;
  const verdict = pct === null ? "Пока мало данных."
    : pct >= 80 ? "Отличный результат! Так держать 💪"
    : pct >= 60 ? "Хороший ход, есть куда расти."
    : pct >= 40 ? "Идёт непросто: попробуйте убавить нагрузку или поменять дни."
    : "Привычки буксуют: оставьте 1–2 самые важные, остальные вернёте позже.";

  const top = h("div", "grid2");
  top.innerHTML = [["Выполнение", pct === null ? "—" : pct + "%"], ["Отметок", Dn + " из " + S],
    ["Лучшая серия сейчас", Math.max(0, ...started.map((hb) => hStreak(hb))) + " дн."], ["Проиграно", L]]
    .map((x) => '<div class="card stat"><span class="hint">' + x[0] + "</span><b>" + x[1] + "</b></div>").join("");
  box.append(top);
  const vd = h("div", "card", verdict); box.append(vd);

  // график по дням
  const days = []; for (let d = from; d <= t; d = hAdd(d, 1)) days.push(d);
  const cc = h("div", "card"), cb = h("div");
  cc.append(h("b", null, "Выполнение по дням"), cb);
  barChart(cb, days.map(fmtShort), days.map((d) => hDay(d).pct || 0),
    { goal: 80, low: 50, note: "Процент выполненных привычек за день. Пунктир: 80%, бледные столбцы: меньше 50%." });
  box.append(cc);

  // тепловая карта текущего месяца
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
  const hc = h("div", "card"), grid = h("div", "hheat");
  hc.append(h("b", null, "Календарь: " + MONTHS[m].toLowerCase()));
  hc.firstChild.style.display = "block"; hc.firstChild.style.marginBottom = "10px";
  H_ORDER.forEach((w) => grid.append(h("div", "hl", H_WD[w])));
  for (let i = 0; i < lead; i++) grid.append(h("div"));
  for (let d = 1; d <= dim; d++) {
    const ds = dateStr(new Date(y, m, d)), st = hDay(ds), cell = h("div", "hcell", String(d));
    if (st.pct === null) cell.style.background = "rgba(128,128,128,.15)";
    else { cell.style.background = heatColor(st.pct); cell.style.color = "#fff"; }
    if (ds > t) cell.style.opacity = ".4";
    grid.append(cell);
  }
  hc.append(grid, h("div", "hint", "Цвет дня: от красного (мало выполнено) до зелёного (всё выполнено), серый: нет данных."));
  hc.lastChild.style.marginTop = "8px";
  box.append(hc);

  // по дням недели
  const wdS = [0, 0, 0, 0, 0, 0, 0], wdD = [0, 0, 0, 0, 0, 0, 0];
  days.forEach((d) => { const x = hDay(d), w = hWd(d); wdS[w] += x.s; wdD[w] += x.d; });
  const wc = h("div", "card"), bars = h("div", "hwbars");
  wc.append(h("b", null, "По дням недели")); wc.firstChild.style.cssText = "display:block;margin-bottom:10px";
  H_ORDER.forEach((w) => {
    const p = wdS[w] ? Math.round((wdD[w] / wdS[w]) * 100) : null, col = h("div", "hwb");
    const bar = h("div", "b"); bar.style.height = (p || 0) * 0.7 + "px"; bar.style.background = p === null ? "rgba(128,128,128,.25)" : pctColor(p);
    col.append(h("div", "hl", p === null ? "—" : p + "%"), bar, h("div", "hl", H_WD[w]));
    bars.append(col);
  });
  wc.append(bars);
  const rated = H_ORDER.filter((w) => wdS[w] >= 3).map((w) => [w, Math.round((wdD[w] / wdS[w]) * 100)]).sort((a, b) => b[1] - a[1]);
  if (rated.length > 1) {
    const hi = rated[0], lo = rated[rated.length - 1];
    wc.append(h("div", "hint", "Лучший день: " + H_WD[hi[0]] + " (" + hi[1] + "%). Слабый день: " + H_WD[lo[0]] + " (" + lo[1] + "%)."));
    wc.lastChild.style.marginTop = "8px";
  }
  box.append(wc);

  // по привычкам: сначала самые проблемные
  const pc = h("div", "card");
  pc.append(h("b", null, "По привычкам"));
  const list = rows.filter((x) => x.st.s > 0).sort((a, b) => a.st.pct - b.st.pct);
  if (!list.length) pc.append(h("div", "hint", "За выбранный период пока нет запланированных выполнений."));
  list.forEach((x) => {
    const r = h("div"); r.style.marginTop = "12px";
    const l = h("div"); l.style.cssText = "display:flex;justify-content:space-between;gap:8px";
    l.append(h("span", null, x.hb.icon + " " + x.hb.name), h("b", null, x.st.pct + "%"));
    const stk = hStreak(x.hb);
    r.append(l, hBar(x.st.pct, pctColor(x.st.pct)),
      h("div", "hint", "выполнено " + x.st.d + " из " + x.st.s + (x.st.l ? " · проиграно " + x.st.l : "") + (stk ? " · 🔥 " + stk : "") + (x.st.pct < 50 ? " · требует внимания" : "")));
    pc.append(r);
  });
  box.append(pc);
}

// ---------- Форма ----------
function previewText() {
  if (!hf.days.length) return "Выберите хотя бы один день недели.";
  const end = endFor(hf.start, hf.u, hf.n);
  if (!end) return "Постоянная привычка, начало " + fmtDate(hf.start) + ".";
  let c = 0;
  for (let d = hf.start; d <= end; d = hAdd(d, 1)) if (hf.days.includes(hWd(d))) c++;
  return "Продлится до " + fmtDate(end) + " · выполнений по плану: " + c;
}
function openForm(hb) {
  hEditId = hb ? hb.id : null;
  hf = hb
    ? { name: hb.name, icon: hb.icon, color: hb.color, days: hb.days.slice(), u: hb.u, n: hb.n || 30, start: hb.start }
    : { name: "", icon: H_EMOJI[0], color: H_COLORS[0], days: [0, 1, 2, 3, 4, 5, 6], u: "perm", n: 30, start: today() };
  hFormOpen = true;
  renderForm();
  window.scrollTo(0, 0);
}
function closeForm() { hFormOpen = false; hEditId = null; hf = null; renderForm(); }

function renderForm() {
  const box = $("hForm");
  if (!hFormOpen || !hf) { box.style.display = "none"; box.innerHTML = ""; return; }
  box.style.display = "block"; box.innerHTML = "";
  const lab = (t) => { const l = h("label", null, t); l.style.marginTop = "14px"; return l; };
  const card = h("div", "card");
  card.append(h("b", null, hEditId ? "Изменить привычку" : "Новая привычка"));

  const name = h("input"); name.type = "text"; name.maxLength = 40; name.placeholder = "Например, Выпить стакан воды"; name.value = hf.name;
  name.oninput = () => { hf.name = name.value; };
  const nl = lab("Название"); card.append(nl, name);

  card.append(lab("Иконка"));
  const ir = h("div");
  H_EMOJI.forEach((e) => { const b = h("button", "hpick" + (hf.icon === e ? " sel" : ""), e); b.onclick = () => { hf.icon = e; renderForm(); }; ir.append(b); });
  card.append(ir);

  card.append(lab("Цвет"));
  const cr = h("div");
  H_COLORS.forEach((c) => { const b = h("button", "hsw" + (hf.color === c ? " sel" : "")); b.style.background = c; b.onclick = () => { hf.color = c; renderForm(); }; cr.append(b); });
  card.append(cr);

  card.append(lab("Дни недели"));
  const dr = h("div", "hdays");
  H_ORDER.forEach((w) => {
    const on = hf.days.includes(w), b = h("button", on ? "" : "secondary", H_WD[w]);
    b.onclick = () => { hf.days = on ? hf.days.filter((x) => x !== w) : hf.days.concat(w); renderForm(); };
    dr.append(b);
  });
  card.append(dr);
  const pr = h("div");
  [["Каждый день", [0, 1, 2, 3, 4, 5, 6]], ["Будни", [1, 2, 3, 4, 5]], ["Выходные", [6, 0]]].forEach((p) => {
    const b = h("button", "hchip secondary", p[0]);
    b.onclick = () => { hf.days = p[1].slice(); renderForm(); };
    pr.append(b);
  });
  card.append(pr);

  card.append(lab("Длительность"));
  const dp = h("div");
  H_PRESETS.forEach((p) => {
    const sel = hf.u === p[1] && (p[1] === "perm" || hf.n === p[2]);
    const b = h("button", "hchip" + (sel ? "" : " secondary"), p[0]);
    b.onclick = () => { hf.u = p[1]; if (p[1] !== "perm") hf.n = p[2]; renderForm(); };
    dp.append(b);
  });
  card.append(dp);

  const prev = h("p", "hint"); prev.style.margin = "8px 0 0";
  const updatePreview = () => { prev.textContent = previewText(); };
  if (hf.u !== "perm") {
    const row = h("div", "row"); row.style.marginTop = "4px";
    const num = h("input"); num.type = "number"; num.min = 1; num.max = 1100; num.value = hf.n;
    num.oninput = () => { hf.n = Math.max(1, Math.min(1100, parseInt(num.value, 10) || 1)); updatePreview(); };
    const unit = h("select"); unit.innerHTML = '<option value="d">дней</option><option value="w">недель</option><option value="m">месяцев</option>';
    unit.value = hf.u;
    unit.onchange = () => { hf.u = unit.value; renderForm(); };
    row.append(num, unit);
    card.append(row);
  }

  card.append(lab("Начало"));
  const st = h("input"); st.type = "date"; st.value = hf.start;
  st.onchange = () => { hf.start = st.value || today(); updatePreview(); };
  card.append(st, prev);
  updatePreview();

  const msg = h("p", "warn"); msg.style.margin = "8px 0 0";
  const save = h("button", null, "Сохранить"), cancel = h("button", "secondary", "Отмена");
  save.onclick = () => {
    const nm = hf.name.trim();
    if (!nm) { msg.textContent = "Введите название привычки."; return; }
    if (!hf.days.length) { msg.textContent = "Выберите хотя бы один день недели."; return; }
    const hb = hEditId ? D.habits.find((x) => x.id === hEditId) : { id: Date.now(), log: {}, lost: {} };
    hb.name = nm; hb.icon = hf.icon; hb.color = hf.color; hb.days = hf.days.slice(); hb.u = hf.u;
    hb.n = hf.u === "perm" ? 0 : hf.n; hb.start = hf.start; hb.end = endFor(hf.start, hf.u, hf.n);
    if (!hEditId) D.habits.push(hb);
    put("habits", hb); haptic("medium"); closeForm(); renderBody();
  };
  cancel.onclick = closeForm;
  const br = h("div", "row"); br.style.marginTop = "14px"; br.append(save, cancel);
  card.append(br, msg);
  box.append(card);
}

// ---------- Отрисовка ----------
function renderBody() {
  const box = $("hBody"); box.innerHTML = "";
  ({ today: viewToday, all: viewAll, report: viewReport })[hView](box);
}
function renderHabits() {
  document.querySelectorAll("#hViews button").forEach((b) => (b.className = b.dataset.view === hView ? "" : "secondary"));
  renderForm();
  renderBody();
}
$("hNew").onclick = () => openForm(null);
document.querySelectorAll("#hViews button").forEach((b) => (b.onclick = () => {
  hView = b.dataset.view; lsSet("habits_view", hView); renderHabits();
}));

App.register("habits", renderHabits);
