// ===== mission.js: Mission, Vision, Убеждения, Ценности, Цели на 2027 =====
// Хранение текстов: каждая сохранённая версия = отдельная запись m_<раздел>-<номер>.
// Запись: { date: "mission-3", sec, seq, ver, vd, text }.
const M_YEAR = 2027;
const M_SECTIONS = [
  { id: "mission", title: "Mission", icon: "🚀" },
  { id: "vision", title: "Vision", icon: "🔭" },
  { id: "beliefs", title: "Убеждения", icon: "🔥" },
  { id: "values", title: "Ценности", icon: "💎" },
];

const M_DEFAULT = {
  mission: `Я мужчина, который является лучшей версией самого себя, занимающийся любимым делом, финансово независим, независим от вредных привычек. Мужчина, трансформирующий жизни миллионов людей в лучшую сторону, после чего у них появляется внутри огонёк и смысл жизни. Мужчина, после общения с которым, человек уходит заряженным и с понимаем что ему делать дальше. Мужчина, благословляющий Всевышнего, путем реализации лучшей версии самого себя и создания лучшего.`,
  vision: `До февраля 2027 года вернул деньги двоим людям, у которых брал в долг. Начал откладывать деньги на сберегательный счет.
В мае 2027 года сделал 100 отжиманий подряд и записал видео на YouTube.
Протестировал гипотезу с YouTube с каналом Sport Rush. Публиковал контент на протяжении 6 месяцев. (Март 2027)
Вышел на онлайн заработок в интернете, предоставляя свои услуги.
Вложил 1.000$ в инвестиции (Спросил совет про инвестиции Милтона и Карлоса).`,
  beliefs: `1. мне нужен всего один идеальный день.
2. мужчина — делает то, что должен, несмотря как он себя чувствует.
3. ясность только в действии.
4. мужчина не был создан для комфорта.
5. каждая сложная ситуация, — это тест на силу характера, которую я разношу, чтобы стать сильнее.
6. я не жду идеального времени для бизнеса, плана. Я делаю все, что может быть сделано сегодня.
7. за все в жизни ответственен я, если я хочу что-то изменить, я полагаюсь только на свои действия.
8. время всегда есть до рассвета.
9. когда вдохновение работать заканчивается, начинается настоящая работа.
10. процесс важнее цели. Победители держат фокус на ежедневном процессе.
11. цель превыше любого удовольствия.`,
  values: `1. Вера
2. Здоровье
3. Характер/честь
4. Страсть к своему делу
5. Свобода
6. Материальное составляющее
7. Любовь
8. Семья, близкие, друзья`,
};

const M_GOALS = [
  "Отдал деньги обратно тем людям, у которых брал и больше не беру в долг.",
  "В свободном распоряжении имею 5.000$",
  "Уничтожил вредную привычку.",
  "Получил повышение зарплаты на работе, моя ставка в составляет 24$ в час.",
  "Отложил 5.000$ на новый счёт.",
  "Сделал 100 отжиманий и выложил видео на YouTube.",
  "Прокачал свой английский язык.",
];

let mDrafts = lsGet("mission_drafts", {});
const mOpen = new Set(["mission", "vision", "beliefs", "values", "goals"]); // развёрнутые блоки
const mEdit = new Set();                                                    // блоки в режиме редактирования
const mMonthOpen = new Set([1]);
const mLocked = () => M_YEAR < new Date().getFullYear(); // цели прошедших лет не редактируются

// ---------- Данные ----------
const mVersions = (sec) => Object.values(D.mission).filter((r) => r.sec === sec).sort((a, b) => b.seq - a.seq);
function setDraft(sec, patch) {
  mDrafts[sec] = Object.assign({}, mDrafts[sec], patch);
  lsSet("mission_drafts", mDrafts);
}
function clearDraft(sec) { delete mDrafts[sec]; lsSet("mission_drafts", mDrafts); }
function nextVerHint(cur) {
  const m = cur && /^(\d+)\.(\d+)$/.exec(cur.ver);
  return m ? m[1] + "." + (parseInt(m[2], 10) + 1) : "1.0";
}
function missionSummary() { // для главной
  const cur = mVersions("mission")[0];
  const text = (cur ? cur.text : M_DEFAULT.mission).replace(/\s+/g, " ").trim();
  const first = text.split(/(?<=[.!?])\s/)[0];
  return { text: first.length > 150 ? first.slice(0, 147) + "…" : first, ver: cur ? cur.ver : "", vd: cur ? cur.vd : "" };
}
function mBar(p) {
  const bg = h("div", "bar-bg"), fg = h("div", "bar-fg");
  fg.style.width = Math.min(100, p) + "%"; bg.append(fg);
  return bg;
}
function mQuickAdd(ph, cb) {
  const inp = h("input"); inp.type = "text"; inp.placeholder = ph; inp.maxLength = 100;
  const b = h("button", null, "+");
  const go = () => { const v = inp.value.trim(); if (v) cb(v); };
  b.onclick = go; inp.onkeydown = (e) => { if (e.key === "Enter") go(); };
  const r = h("div", "add"); r.append(inp, b);
  return r;
}

// Заголовок блока: название (сворачивает) + карандаш (редактирует)
function mHead(id, title, icon, canEdit) {
  const wrap = h("div"); wrap.style.cssText = "display:flex;align-items:center;gap:8px";
  const t = h("div", "t", (mOpen.has(id) ? "▾ " : "▸ ") + icon + " " + title);
  t.style.cssText = "font-weight:700;font-size:18px;cursor:pointer";
  t.onclick = () => { if (mOpen.has(id)) mOpen.delete(id); else mOpen.add(id); renderMission(); };
  wrap.append(t);
  if (canEdit) {
    const pen = h("button", "mini", "✏️");
    pen.style.cssText = "font-size:20px;padding:4px 8px" + (mEdit.has(id) ? ";background:rgba(255,149,0,.25);border-radius:8px" : "");
    pen.onclick = () => {
      if (mEdit.has(id)) mEdit.delete(id); else { mEdit.add(id); mOpen.add(id); }
      haptic(); renderMission();
    };
    wrap.append(pen);
  }
  return wrap;
}

// ---------- Текстовые блоки (Mission, Vision, Убеждения, Ценности) ----------
function textSection(s) {
  const vers = mVersions(s.id), cur = vers[0] || null;
  const saved = cur ? cur.text : M_DEFAULT[s.id];
  const dr = mDrafts[s.id] || {};
  const editing = mEdit.has(s.id);

  const card = h("div", "card");
  card.append(mHead(s.id, s.title, s.icon, true));
  if (!mOpen.has(s.id)) return card;
  card.append(h("div", "mver", cur ? "Версия " + cur.ver + " · " + fmtDate(cur.vd) : "Исходный текст · версия ещё не указана"));

  // режим просмотра
  if (!editing) {
    card.append(h("div", "mtext", saved));
    if (dr.text != null && dr.text.trim() !== saved.trim()) {
      const n = h("div", "mdirty", "● Есть несохранённый черновик: нажмите ✏️, чтобы продолжить");
      n.style.marginTop = "10px";
      card.append(n);
    }
    return card;
  }

  // режим редактирования
  const ta = h("textarea");
  ta.maxLength = 3200;
  ta.value = dr.text != null ? dr.text : saved;
  const note = h("div", "mdirty");
  const upd = () => { note.textContent = ta.value !== saved ? "● Есть несохранённые изменения" : ""; };
  const fit = () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight + 2, 640) + "px"; };
  ta.oninput = () => { setDraft(s.id, { text: ta.value }); upd(); fit(); };
  card.append(ta, note);

  const ver = h("input"); ver.type = "text"; ver.maxLength = 12; ver.placeholder = "Например, " + nextVerHint(cur); ver.value = dr.ver || "";
  ver.oninput = () => setDraft(s.id, { ver: ver.value });
  const dt = h("input"); dt.type = "date"; dt.value = dr.date || today();
  dt.onchange = () => setDraft(s.id, { date: dt.value });
  const f1 = h("div"), f2 = h("div");
  f1.append(h("label", null, "Номер версии"), ver);
  f2.append(h("label", null, "Дата"), dt);
  const row = h("div", "row"); row.append(f1, f2);
  card.append(row);

  const msg = h("p", "warn"); msg.style.margin = "8px 0 0";
  const save = h("button", "full", "Сохранить версию"); save.style.marginTop = "12px";
  const reset = h("button", "secondary full", "Отменить изменения"); reset.style.marginTop = "8px";
  save.onclick = () => {
    const text = ta.value.trim(), v = ver.value.trim(), vd = dt.value;
    if (!text) { msg.textContent = "Текст не может быть пустым."; return; }
    if (text === saved.trim()) { msg.textContent = "Текст не изменён: сохранять нечего."; return; }
    if (!v) { msg.textContent = "Укажите номер версии, прежде чем сохранить."; return; }
    if (!vd) { msg.textContent = "Укажите дату, прежде чем сохранить."; return; }
    if (vers.some((r) => r.ver === v)) { msg.textContent = "Версия " + v + " уже есть. Укажите другой номер."; return; }
    const seq = (cur ? cur.seq : 0) + 1;
    const rec = { date: s.id + "-" + seq, sec: s.id, seq: seq, ver: v, vd: vd, text: text };
    if (JSON.stringify(rec).length > 3900) { msg.textContent = "Слишком длинный текст: сократите его."; return; }
    D.mission[rec.date] = rec; put("mission", rec);
    clearDraft(s.id); mEdit.delete(s.id); haptic("medium"); renderMission();
  };
  reset.onclick = () => { clearDraft(s.id); mEdit.delete(s.id); haptic(); renderMission(); };
  card.append(save, reset, msg);

  // история версий (видна только в режиме редактирования)
  const hist = h("details"); hist.open = true; hist.style.marginTop = "14px";
  hist.append(h("summary", null, "История версий (" + vers.length + ")"));
  hist.firstChild.style.cssText = "cursor:pointer;font-size:14px;font-weight:600";
  const items = vers.map((r) => ({ title: "Версия " + r.ver + " · " + fmtDate(r.vd), text: r.text }));
  if (vers.length) items.push({ title: "Исходный текст", text: M_DEFAULT[s.id] });
  if (!items.length) hist.append(h("div", "hint", "Сохранённых версий пока нет."));
  items.forEach((it) => {
    const r = h("div"); r.style.cssText = "display:flex;align-items:center;gap:10px;margin-top:10px";
    const t = h("div", "t");
    t.append(h("div", null, it.title), h("div", "hint", it.text.replace(/\s+/g, " ").slice(0, 70) + "…"));
    const b = h("button", "secondary", "В редактор"); b.style.cssText = "padding:8px 10px;font-size:13px";
    b.onclick = () => { setDraft(s.id, { text: it.text }); haptic(); renderMission(); };
    r.append(t, b); hist.append(r);
  });
  card.append(hist);

  requestAnimationFrame(() => { fit(); upd(); });
  return card;
}

// ---------- Блок «Цели» ----------
function addTrackerGoal(kind, title, extra) {
  const g = Object.assign({ id: Date.now() + Math.floor(Math.random() * 1000), title: title, kind: kind, year: M_YEAR,
    deadline: "", subs: [], pct: 0, parent: "" }, extra);
  D.goals.push(g); put("goals", g); haptic("medium"); renderMission();
}
function seedGoals() {
  M_GOALS.forEach((t, i) => {
    const g = { id: Date.now() + i, title: t, kind: "year", year: M_YEAR, deadline: M_YEAR + "-12-31", subs: [], pct: 0, parent: "" };
    D.goals.push(g); put("goals", g);
  });
  haptic("medium"); renderMission();
}
function goalEditRow(g) {
  const r = h("div"); r.style.cssText = "display:flex;align-items:center;gap:8px;margin-top:10px";
  const inp = h("input"); inp.type = "text"; inp.maxLength = 100; inp.value = g.title;
  inp.onchange = () => {
    const v = inp.value.trim();
    if (!v) { inp.value = g.title; return; }
    g.title = v; put("goals", g); haptic();
  };
  const del = h("button", "del", "✕");
  del.onclick = () => confirmDel(() => {
    if (g.kind === "year") D.goals.filter((c) => c.kind === "month" && c.parent === g.id).forEach((c) => { c.parent = ""; put("goals", c); });
    D.goals = D.goals.filter((x) => x.id !== g.id);
    drop("goals", g.id); haptic("medium"); renderMission();
  });
  r.append(inp, del);
  return r;
}

function goalsSection() {
  const P = typeof progress === "function" ? progress : (g) => g.pct || 0;
  const editing = mEdit.has("goals") && !mLocked();
  const card = h("div", "card");
  card.append(mHead("goals", "Цели на " + M_YEAR + " год", "🎯", !mLocked()));
  if (!mOpen.has("goals")) return card;
  if (editing) card.append(h("div", "mver", "Режим редактирования: правки сохраняются сразу. Название меняется при выходе из поля."));

  const ys = D.goals.filter((g) => g.kind === "year" && g.year === M_YEAR);
  if (ys.length) {
    const avg = Math.round(ys.reduce((a, g) => a + P(g), 0) / ys.length);
    card.append(h("div", "mver", "Общий прогресс: " + avg + "% · целей: " + ys.length), mBar(avg));
    ys.forEach((g, i) => {
      if (editing) { card.append(goalEditRow(g)); return; }
      const r = h("div"); r.style.marginTop = "12px";
      r.append(h("div", null, (i + 1) + ". " + g.title), h("div", "hint", P(g) + "%"), mBar(P(g)));
      card.append(r);
    });
  } else {
    card.append(h("div", "mver", "Ваш список целей (пока не добавлен в трекер):"));
    M_GOALS.forEach((t, i) => { const r = h("div", null, (i + 1) + ". " + t); r.style.marginTop = "8px"; card.append(r); });
    const b = h("button", "full", "Добавить эти цели в трекер"); b.style.marginTop = "14px";
    b.onclick = seedGoals;
    card.append(b, h("div", "hint", "Они появятся во вкладке «Цели» как годовые цели 2027: с процентом выполнения, шагами и привязкой месячных целей."));
    card.lastChild.style.marginTop = "6px";
  }
  if (editing) card.append(mQuickAdd("Новая цель на " + M_YEAR + " год...", (v) => addTrackerGoal("year", v, { deadline: M_YEAR + "-12-31" })));

  const mt = h("b", null, "По месяцам"); mt.style.cssText = "display:block;margin:18px 0 8px";
  card.append(mt);
  for (let m = 1; m <= 12; m++) {
    const gs = D.goals.filter((g) => g.kind === "month" && g.year === M_YEAR && g.month === m);
    const md = h("details"); md.style.cssText = "background:var(--tg-theme-bg-color,#fff);border-radius:10px;padding:10px 12px;margin-bottom:8px";
    md.open = mMonthOpen.has(m);
    md.addEventListener("toggle", () => { if (md.open) mMonthOpen.add(m); else mMonthOpen.delete(m); });
    const avg = gs.length ? Math.round(gs.reduce((a, g) => a + P(g), 0) / gs.length) : 0;
    md.append(h("summary", null, MONTHS[m - 1] + " " + M_YEAR + " · " + (gs.length ? avg + "% (целей: " + gs.length + ")" : "нет целей")));
    md.firstChild.style.cssText = "cursor:pointer;font-weight:600";
    if (!gs.length && !editing) md.append(h("div", "hint", "На этот месяц целей пока нет. Нажмите ✏️ у блока, чтобы добавить."));
    gs.forEach((g) => {
      if (editing) { md.append(goalEditRow(g)); return; }
      const r = h("div"); r.style.marginTop = "10px";
      r.append(h("div", null, g.title), h("div", "hint", P(g) + "%"), mBar(P(g)));
      md.append(r);
    });
    if (editing) md.append(mQuickAdd("Цель на " + MONTHS[m - 1].toLowerCase() + "...", (v) =>
      addTrackerGoal("month", v, { month: m, deadline: dateStr(new Date(M_YEAR, m, 0)) })));
    card.append(md);
  }

  const go = h("button", "secondary full", "Открыть вкладку «Цели» (" + M_YEAR + ")"); go.style.marginTop = "6px";
  go.onclick = () => {
    if (typeof goalYear !== "undefined") goalYear = M_YEAR;
    showPage("pGoals");
    if ($("gvMonths")) $("gvMonths").click();
  };
  card.append(go);
  return card;
}

// ---------- Отрисовка ----------
function renderMission() {
  const box = $("mBox");
  const y = window.scrollY;
  box.innerHTML = "";
  M_SECTIONS.forEach((s) => { try { box.append(textSection(s)); } catch (e) { console.error(s.id, e); } });
  try { box.append(goalsSection()); } catch (e) { console.error("goals", e); }
  window.scrollTo(0, y);
}

App.register("mission", renderMission);
