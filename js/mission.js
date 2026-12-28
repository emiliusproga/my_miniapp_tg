// ===== mission.js: Mission, Vision, Убеждения, Ценности, Цели на 2027 =====
// Хранение: каждая сохранённая версия текста = отдельная запись m_<раздел>-<номер>.
// Запись: { date: "mission-3", sec, seq, ver, vd, text }.
const M_YEAR = 2027;
const M_SECTIONS = [
  { id: "mission", title: "Mission", icon: "🧭" },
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
const mOpen = new Set(["mission", "vision", "beliefs", "values", "goals"]);
const mMonthOpen = new Set([1]);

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

// ---------- Текстовые блоки (Mission, Vision, Убеждения, Ценности) ----------
function textSection(s) {
  const vers = mVersions(s.id), cur = vers[0] || null;
  const saved = cur ? cur.text : M_DEFAULT[s.id];
  const dr = mDrafts[s.id] || {};

  const d = h("details", "card");
  d.open = mOpen.has(s.id);
  d.addEventListener("toggle", () => { if (d.open) mOpen.add(s.id); else mOpen.delete(s.id); });
  const sm = h("summary", null, s.icon + " " + s.title);
  sm.style.cssText = "cursor:pointer;font-weight:700;font-size:18px";
  d.append(sm, h("div", "mver", cur ? "Версия " + cur.ver + " · " + fmtDate(cur.vd) : "Исходный текст · версия ещё не указана"));

  const ta = h("textarea");
  ta.maxLength = 3200;
  ta.value = dr.text != null ? dr.text : saved;
  const note = h("div", "mdirty");
  const upd = () => { note.textContent = ta.value !== saved ? "● Есть несохранённые изменения" : ""; };
  const fit = () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight + 2, 640) + "px"; };
  ta.oninput = () => { setDraft(s.id, { text: ta.value }); upd(); fit(); };
  d.append(ta, note);

  const ver = h("input"); ver.type = "text"; ver.maxLength = 12; ver.placeholder = "Например, " + nextVerHint(cur); ver.value = dr.ver || "";
  ver.oninput = () => setDraft(s.id, { ver: ver.value });
  const dt = h("input"); dt.type = "date"; dt.value = dr.date || today();
  dt.onchange = () => setDraft(s.id, { date: dt.value });
  const f1 = h("div"), f2 = h("div");
  f1.append(h("label", null, "Номер версии"), ver);
  f2.append(h("label", null, "Дата"), dt);
  const row = h("div", "row"); row.append(f1, f2);
  d.append(row);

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
    clearDraft(s.id); haptic("medium"); renderMission();
  };
  reset.onclick = () => { clearDraft(s.id); haptic(); renderMission(); };
  d.append(save, reset, msg);

  // история версий
  const hist = h("details"); hist.style.marginTop = "14px";
  hist.append(h("summary", null, "История версий (" + vers.length + ")"));
  hist.firstChild.style.cssText = "cursor:pointer;font-size:14px";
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
  d.append(hist);

  requestAnimationFrame(() => { fit(); upd(); });
  return d;
}

// ---------- Блок «Цели» ----------
function seedGoals() {
  M_GOALS.forEach((t, i) => {
    const g = { id: Date.now() + i, title: t, kind: "year", year: M_YEAR, deadline: M_YEAR + "-12-31", subs: [], pct: 0, parent: "" };
    D.goals.push(g); put("goals", g);
  });
  haptic("medium"); renderMission();
}
function goalsSection() {
  const P = typeof progress === "function" ? progress : (g) => g.pct || 0;
  const d = h("details", "card");
  d.open = mOpen.has("goals");
  d.addEventListener("toggle", () => { if (d.open) mOpen.add("goals"); else mOpen.delete("goals"); });
  const sm = h("summary", null, "🎯 Цели на " + M_YEAR + " год");
  sm.style.cssText = "cursor:pointer;font-weight:700;font-size:18px";
  d.append(sm);

  const ys = D.goals.filter((g) => g.kind === "year" && g.year === M_YEAR);
  if (ys.length) {
    const avg = Math.round(ys.reduce((a, g) => a + P(g), 0) / ys.length);
    d.append(h("div", "mver", "Общий прогресс: " + avg + "% · целей: " + ys.length), mBar(avg));
    ys.forEach((g, i) => {
      const r = h("div"); r.style.marginTop = "12px";
      r.append(h("div", null, (i + 1) + ". " + g.title), h("div", "hint", P(g) + "%"), mBar(P(g)));
      d.append(r);
    });
  } else {
    d.append(h("div", "mver", "Ваш список целей (пока не добавлен в трекер):"));
    M_GOALS.forEach((t, i) => { const r = h("div", null, (i + 1) + ". " + t); r.style.marginTop = "8px"; d.append(r); });
    const b = h("button", "full", "Добавить эти цели в трекер"); b.style.marginTop = "14px";
    b.onclick = seedGoals;
    d.append(b, h("div", "hint", "Они появятся во вкладке «Цели» как годовые цели 2027: с процентом выполнения, шагами и привязкой месячных целей."));
    d.lastChild.style.marginTop = "6px";
  }

  const mt = h("b", null, "По месяцам"); mt.style.cssText = "display:block;margin:18px 0 8px";
  d.append(mt);
  for (let m = 1; m <= 12; m++) {
    const gs = D.goals.filter((g) => g.kind === "month" && g.year === M_YEAR && g.month === m);
    const md = h("details"); md.style.cssText = "background:var(--tg-theme-bg-color,#fff);border-radius:10px;padding:10px 12px;margin-bottom:8px";
    md.open = mMonthOpen.has(m);
    md.addEventListener("toggle", () => { if (md.open) mMonthOpen.add(m); else mMonthOpen.delete(m); });
    const avg = gs.length ? Math.round(gs.reduce((a, g) => a + P(g), 0) / gs.length) : 0;
    md.append(h("summary", null, MONTHS[m - 1] + " " + M_YEAR + " · " + (gs.length ? avg + "% (целей: " + gs.length + ")" : "нет целей")));
    md.firstChild.style.cssText = "cursor:pointer;font-weight:600";
    if (!gs.length) md.append(h("div", "hint", "На этот месяц целей пока нет. Добавьте их во вкладке «Цели»."));
    gs.forEach((g) => {
      const r = h("div"); r.style.marginTop = "10px";
      r.append(h("div", null, g.title), h("div", "hint", P(g) + "%"), mBar(P(g)));
      md.append(r);
    });
    d.append(md);
  }

  const go = h("button", "secondary full", "Открыть вкладку «Цели» (" + M_YEAR + ")"); go.style.marginTop = "6px";
  go.onclick = () => {
    if (typeof goalYear !== "undefined") goalYear = M_YEAR;
    showPage("pGoals");
    if ($("gvMonths")) $("gvMonths").click();
  };
  d.append(go);
  return d;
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
