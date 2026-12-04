"use strict";
const $ = (id) => document.getElementById(id);
const C = window.CFG;
const pool = new AmazonCognitoIdentity.CognitoUserPool({ UserPoolId: C.userPoolId, ClientId: C.clientId });
const TABS = ["home", "schedule", "stay", "guests", "tasks"];
const NEXT = { todo: "doing", doing: "done", done: "todo" };
let pendingUser = null, plan = null, tasks = [], editing = false, showDone = false, showLate = false;
let tab = "home", who = "All", fn = "All", me = "";
const monthOpen = new Map(); // later months the person opened or closed on the Tasks tab
let guests = [], gtab = "confirmed", gq = "", ggr = "All";
let today = new Date(new Date().toDateString());

const store = {
  get(k) { try { return localStorage.getItem(k) || ""; } catch { return ""; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
me = store.get("me");

/* ---------- language ---------- */
const UI = {
  en: { home: "Home", schedule: "Schedule", stay: "Stay", tasks: "Tasks", edit: "Edit", doneEditing: "Done editing", signOut: "Sign out", lang: "हिन्दी",
    status_todo: "To do", status_doing: "In progress", status_done: "Done",
    nextFn: "Next function", daysToGo: "days to go", functionsStart: "Functions start", tasksDone: "{n} of {m} tasks done", whoLooking: "Who is looking?",
    nextTasks: "{p}'s next tasks", plannedNote: "Not confirmed yet. These are planned for {p}.", nothingFor: "Nothing for {p} yet",
    seeAllOf: "See all {n} of {p}'s tasks", openTasks: "Open tasks", pickName: "Pick your name to see your own tasks first",
    comingUp: "Coming up for everyone", allDone: "All tasks are done", seeAll: "See all tasks",
    overdueWas: "Overdue, was", due: "Due", plannedFor: "Planned for {p}", owner: "Owner", overdue: "Overdue",
    fn: "Function", allFns: "All functions", all: "All", nToDo: "{n} to do", nDone: "{n} done", tapStatus: "tap a status to change it",
    noOpen: "No open tasks here", showDone: "Show {n} done", hideDone: "Hide {n} done", nTodoArrow: "{n} to do", retry: "Try again", loading: "Loading…", saved: "Saved", whoseTasks: "Whose tasks", allLate: "Show all {n} overdue", weddingDays: "Wedding days", hotel: "Hotel", total: "Total", aboutHotels: "About the hotels", signingIn: "Signing in…", nOfM: "{n} of {m}", doneWord: "Tasks done",
    roomsNeed: "Rooms we need", gettingAround: "Getting around (14 & 15 Feb)", alsoSort: "Also to sort",
    loadFail: "Could not load the plan: ", saveFail: "Could not save that change: ", updated: "{n} tasks · updated {t}",
    pinPrompt: "Enter the PIN to edit tasks", pinBad: "That PIN is not right", unlock: "Unlock editing", cancel: "Cancel",
    signInTitle: "Family sign-in", email: "Email", password: "Password", signIn: "Sign in", newPw: "Choose a new password: at least 12 characters, with a capital letter, a small letter and a number", firstSignIn: "First sign-in: choose your own password.", signInFail: "Sign-in failed",
    guestsTab: "Guests", gConfirmed: "Confirmed", gReconsider: "Reconsider", gSearch: "Search name or place", gGroup: "Group", gAllGroups: "All groups",
    gFamilies: "{n} families", gPeople: "{n} people", gNone: "No guest list has been loaded yet", gMoveR: "Move to Reconsider", gMoveC: "Move to Confirmed",
    gRoomsIn: "{n} rooms in the hotels", gRoomsOut: "{n} rooms outside", gNoMatch: "No one matches", gPriority: "Priority {n}", gFamilies_1: "{n} family", gPeople_1: "{n} person", gRoomsIn_1: "{n} room in the hotels", gRoomsOut_1: "{n} room outside", gUngrouped: "Not grouped", gOldList: "From the old list, not in the shortlist", },
  hi: { home: "होम", schedule: "कार्यक्रम", stay: "ठहरना", tasks: "काम", edit: "बदलें", doneEditing: "बदलना पूरा", signOut: "साइन आउट", lang: "English",
    status_todo: "करना है", status_doing: "चल रहा है", status_done: "पूरा हुआ",
    nextFn: "अगला कार्यक्रम", daysToGo: "दिन बाकी", functionsStart: "कार्यक्रम शुरू", tasksDone: "{m} में से {n} काम पूरे", whoLooking: "कौन देख रहा है?",
    nextTasks: "{p} के अगले काम", plannedNote: "अभी पक्का नहीं। ये {p} के लिए सोचे गए हैं।", nothingFor: "{p} के लिए अभी कुछ नहीं",
    seeAllOf: "{p} के सभी {n} काम देखें", openTasks: "काम खोलें", pickName: "अपने काम पहले देखने के लिए अपना नाम चुनें",
    comingUp: "सबके लिए आगे के काम", allDone: "सभी काम पूरे हो गए", seeAll: "सभी काम देखें",
    overdueWas: "देर हो चुकी, तारीख़", due: "तारीख़", plannedFor: "{p} के लिए सोचा गया", owner: "ज़िम्मेदार", overdue: "देर हो चुकी",
    fn: "कार्यक्रम", allFns: "सभी कार्यक्रम", all: "सभी", nToDo: "{n} करने हैं", nDone: "{n} पूरे", tapStatus: "बदलने के लिए स्थिति पर टैप करें",
    noOpen: "यहाँ कोई बाकी काम नहीं", showDone: "{n} पूरे काम दिखाएँ", hideDone: "{n} पूरे काम छिपाएँ", nTodoArrow: "{n} काम", retry: "फिर कोशिश करें", loading: "लोड हो रहा है…", saved: "सेव हो गया", whoseTasks: "किसके काम", allLate: "देर वाले सभी {n} काम दिखाएँ", weddingDays: "शादी के दिन", hotel: "होटल", total: "कुल", aboutHotels: "होटलों के बारे में", signingIn: "साइन इन हो रहा है…", nOfM: "{m} में से {n}", doneWord: "पूरे काम",
    roomsNeed: "हमें कितने कमरे चाहिए", gettingAround: "आना-जाना (14 और 15 फ़रवरी)", alsoSort: "और भी तय करना है",
    loadFail: "योजना लोड नहीं हो सकी: ", saveFail: "बदलाव सेव नहीं हो सका: ", updated: "{n} काम · अपडेट {t}",
    pinPrompt: "काम बदलने के लिए पिन डालें", pinBad: "पिन सही नहीं है", unlock: "बदलना शुरू करें", cancel: "रद्द करें",
    signInTitle: "परिवार साइन-इन", email: "ईमेल", password: "पासवर्ड", signIn: "साइन इन करें", newPw: "नया पासवर्ड चुनें: कम से कम 12 अक्षर, एक बड़ा अक्षर, एक छोटा अक्षर और एक अंक", firstSignIn: "पहली बार साइन-इन: अपना पासवर्ड चुनें।", signInFail: "साइन-इन नहीं हो सका",
    guestsTab: "मेहमान", gConfirmed: "पक्के", gReconsider: "दोबारा सोचना", gSearch: "नाम या जगह खोजें", gGroup: "समूह", gAllGroups: "सभी समूह",
    gFamilies: "{n} परिवार", gPeople: "{n} लोग", gNone: "मेहमानों की सूची अभी लोड नहीं हुई", gMoveR: "दोबारा सोचने वाली सूची में डालें", gMoveC: "पक्की सूची में डालें",
    gRoomsIn: "होटल में {n} कमरे", gRoomsOut: "बाहर {n} कमरे", gNoMatch: "कोई नहीं मिला", gPriority: "प्राथमिकता {n}", gPeople_1: "{n} व्यक्ति", gRoomsIn_1: "होटल में {n} कमरा", gRoomsOut_1: "बाहर {n} कमरा", gUngrouped: "बिना समूह", gOldList: "पुरानी सूची से, शॉर्टलिस्ट में नहीं", },
};
let lang = store.get("lang") === "hi" ? "hi" : "en";
const T = (k, v = {}) => ((v.n === 1 && UI[lang][k + "_1"]) || (UI[lang][k] ?? UI.en[k] ?? k)).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
/* Plan text (titles, notes, names) is translated from plan.hi, which lives in the database. Missing entries stay English. */
const L = (s) => (lang === "hi" && plan && plan.hi && plan.hi[s]) || s;
const loc = () => (lang === "hi" ? "hi-IN" : "en-IN");
function applyStatic() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = T(el.dataset.i18n); });
  $("lang").textContent = T("lang"); $("lang").lang = lang === "hi" ? "en" : "hi";
  $("lang").setAttribute("aria-label", lang === "hi" ? "Switch to English" : "हिन्दी में देखें");
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const day = (d) => new Date(d + "T00:00");
const fmt = (d) => day(d).toLocaleDateString(loc(), { day: "numeric", month: "short" });
const fmtLong = (d) => day(d).toLocaleDateString(loc(), { weekday: "short", day: "numeric", month: "short" });
const show = (el, on) => { el.hidden = !on; };
const isLate = (t) => t.status !== "done" && day(t.due) < today;
const daysTo = (d) => Math.ceil((day(d) - today) / 864e5);

/* ---------- auth ---------- */
function idToken() {
  return new Promise((resolve, reject) => {
    const u = pool.getCurrentUser();
    if (!u) return reject(new Error("Not signed in"));
    u.getSession((err, s) => (err || !s || !s.isValid() ? reject(err || new Error("Session expired")) : resolve(s.getIdToken().getJwtToken())));
  });
}
function signIn(email, password) {
  const user = new AmazonCognitoIdentity.CognitoUser({ Username: email, Pool: pool });
  return new Promise((resolve, reject) => {
    user.authenticateUser(new AmazonCognitoIdentity.AuthenticationDetails({ Username: email, Password: password }), {
      onSuccess: () => resolve("ok"),
      onFailure: reject,
      newPasswordRequired: () => { pendingUser = user; resolve("new_password"); },
    });
  });
}
const newPassword = (pw) => new Promise((resolve, reject) => pendingUser.completeNewPasswordChallenge(pw, {}, { onSuccess: () => resolve(), onFailure: reject }));

/* ---------- db ---------- */
async function api(method, path, body) {
  const r = await fetch(C.dbBase + path, {
    method,
    headers: { Authorization: "Bearer " + (await idToken()), ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error?.message || "Request failed (" + r.status + ")");
  return j;
}
async function listAll(collection) {
  const out = []; let cursor = "";
  do {
    const j = await api("GET", `/collections/${collection}/items?limit=100${cursor ? "&cursor=" + encodeURIComponent(cursor) : ""}`);
    out.push(...j.items); cursor = j.nextCursor || "";
  } while (cursor);
  return out;
}
async function load() {
  show($("derr"), false); show($("retrybox"), false);
  if (!plan) $("view").innerHTML = `<p class="sr" role="status">${T("loading")}</p><div class="skel"></div><div class="skel"></div><div class="skel"></div>`;
  try {
    const [p, t] = await Promise.all([api("GET", "/collections/shaadi_plan/items/main"), listAll("shaadi_tasks")]);
    plan = p.data;
    if (!plan || !Array.isArray(plan.days) || !plan.stay) throw new Error("the plan is incomplete (it has: " + Object.keys(plan || {}).join(", ") + ")");
    tasks = t.map((x) => ({ owner: "Unassigned", due: "2027-02-13", status: "todo", event: "General", ...x.data }));
    try { guests = (await listAll("shaadi_guests")).map((x) => ({ status: "confirmed", qty: 0, ...x.data, id: x.id })); } catch { guests = []; }
    $("status").textContent = T("updated", { n: tasks.length, t: new Date().toLocaleTimeString(loc(), { hour: "2-digit", minute: "2-digit" }) });
    render();
  } catch (e) {
    $("derr").textContent = T("loadFail") + e.message; show($("derr"), true); show($("retrybox"), true); if (!plan) $("view").innerHTML = "";
  }
}
async function saveGuest(g) {
  try { await api("PUT", `/collections/shaadi_guests/items/${encodeURIComponent(g.id)}`, g); toast(T("saved")); }
  catch (e) { await saveFailed(e); }
}
async function saveFailed(e) { await load(); $("derr").textContent = T("saveFail") + e.message; show($("derr"), true); window.scrollTo(0, 0); }
let toastT;
function toast(m) { $("toast").textContent = m; clearTimeout(toastT); toastT = setTimeout(() => { $("toast").textContent = ""; }, 2500); }
async function saveTask(t) {
  try { await api("PUT", `/collections/shaadi_tasks/items/${encodeURIComponent(t.id)}`, t); toast(T("saved")); }
  catch (e) { await saveFailed(e); }
}

/* ---------- views ---------- */
const people = () => plan.family;
const openTasks = (list = tasks) => list.filter((t) => t.status !== "done");
const byDue = (a, b) => a.due.localeCompare(b.due);

function taskRow(t, withOwner = true) {
  const state = editing
    ? `<button type="button" class="state ${t.status}" data-cycle="${esc(t.id)}" aria-label="${esc(L(t.title))}: ${T("status_" + t.status)}">${T("status_" + t.status)}</button>`
    : `<span class="dot ${t.status}"><span class="sr">${T("status_" + t.status)}</span></span>`;
  const late = isLate(t);
  const meta = [esc(L(t.event)), withOwner ? esc(L(t.owner)) : "", t.suggested && t.suggested !== t.owner ? esc(T("plannedFor", { p: L(t.suggested) })) : ""]
    .filter(Boolean).map((x) => `<span>${x}</span>`).join("") + (!editing && t.status === "doing" ? `<span class="doing">${T("status_doing")}</span>` : "");
  const owner = editing
    ? `<div class="owner ctl">${state}<div><label for="o${esc(t.id)}">${T("owner")}</label><select id="o${esc(t.id)}" data-owner="${esc(t.id)}">${people().concat(people().includes(t.owner) ? [] : [t.owner]).map((o) => `<option value="${esc(o)}" ${o === t.owner ? "selected" : ""}>${esc(L(o))}</option>`).join("")}</select></div></div>`
    : "";
  return `<div class="task ${editing ? "edit" : ""}">${editing ? "" : state}<div><div class="title">${esc(L(t.title))}</div><div class="meta">${meta}</div></div>
    <div class="due ${late ? "late" : ""}"><span class="${late && tab === "home" ? "" : "sr"}">${late ? T("overdue") : T("due")} </span><time datetime="${esc(t.due)}">${fmt(t.due)}</time></div>${owner}</div>`;
}
const list = (rows, empty) => (rows.length ? `<div class="card flat">${rows.join("")}</div>` : `<div class="card empty">${empty}</div>`);

/* What comes next. An event with a time in its name drops off when it starts, along with any listed before it. Events
   without a time stay together until their part of the day ends, because their order is known but their start is not. */
const PART_END = [[/^morning/i, 12], [/^first half/i, 14], [/^afternoon/i, 17]];
const partEnd = (p) => 60 * (PART_END.find(([re]) => re.test(p))?.[1] ?? 24);
function startMin(e) {
  const m = /(\d{1,2})(?::(\d\d))?(?:\s*[-–]\s*\d{1,2}(?::\d\d)?)?\s*(am|pm)\b/i.exec(e);
  return m ? ((+m[1] % 12) + (m[3].toLowerCase() === "pm" ? 12 : 0)) * 60 + +(m[2] || 0) : null;
}
function nextUp(now = new Date()) {
  const at = now.getHours() * 60 + now.getMinutes(), t0 = new Date(now.toDateString());
  for (const x of plan.days) {
    if (x.travel || day(x.date) < t0) continue;
    const isToday = +day(x.date) === +t0;
    for (const s of x.slots) {
      if (/^all day/i.test(s.part) || (isToday && at >= partEnd(s.part))) continue;
      const started = isToday ? s.events.findLastIndex((e) => startMin(e) !== null && startMin(e) <= at) : -1;
      const left = s.events.slice(started + 1);
      if (!left.length) continue;
      const timed = left.findIndex((e) => startMin(e) !== null);
      return { date: x.date, events: left.slice(0, timed < 0 ? 3 : Math.min(timed + 1, 3)) };
    }
  }
  return null;
}
let shown = "";
const stamp = () => new Date().toDateString() + JSON.stringify(nextUp());
/* Keep Home current while the page stays open or comes back from the background. */
function tick() {
  if (!plan) return;
  if (tab === "home" && !document.hidden && stamp() !== shown) render();
}
setInterval(tick, 60000);
document.addEventListener("visibilitychange", tick);

const wday = (d) => day(d).toLocaleDateString(loc(), { weekday: "short" });
/* The five wedding days. Each one opens its place on the Schedule tab. */
function strip(cls = "") {
  const nx = nextUp()?.date;
  return `<div class="strip ${cls}" role="group" aria-label="${T("weddingDays")}" style="--n:${plan.days.length}">${plan.days.map((x) => `<button type="button" data-day="${esc(x.date)}" class="${x.date === nx ? "is-next" : day(x.date) < today ? "is-past" : ""}" aria-label="${fmtLong(x.date)}: ${esc(L(x.title))}${x.date === nx ? `, ${T("nextFn")}` : ""}">${wday(x.date)}<b>${day(x.date).getDate()}</b></button>`).join("")}</div>`;
}
function home() {
  shown = stamp();
  const total = tasks.length, done = tasks.filter((t) => t.status === "done").length;
  const late = tasks.filter(isLate).length, next = nextUp();
  const start = (plan.days.find((x) => !x.travel) || plan.days[0]).date, d = daysTo(start);
  let mine = me ? openTasks(tasks.filter((t) => t.owner === me)).sort(byDue) : [];
  const planned = me && !mine.length;
  if (planned) mine = openTasks(tasks.filter((t) => t.suggested === me)).sort(byDue);
  const soon = openTasks().sort(byDue).slice(0, 5);
  return `<div class="home"><div><div class="panel">
      ${d > 0 ? `<div class="count"><span class="big">${d}</span><span><b>${T("daysToGo")}</b><small>${T("functionsStart")} <span class="nw">${fmtLong(start)}</span></small></span></div>` : ""}
      ${next ? `<div class="now"><small>${T("nextFn")}, <span class="nw">${fmtLong(next.date)}</span></small>${next.events.map((e) => `<b>${esc(L(e))}</b>`).join("")}</div>` : ""}
      ${strip()}</div>
    <div class="facts"><button type="button" data-go="tasks" data-who="All" data-fn="All"><b class="${late ? "late" : ""}">${late}</b>${T("overdue")}</button><div><b>${T("nOfM", { n: done, m: total })}</b>${T("doneWord")}</div></div></div>
    <div><section class="block"><h2>${T("whoLooking")}</h2>
    <div class="who">${people().map((p) => `<button type="button" class="pill ${p === me ? "on" : ""}" aria-pressed="${p === me}" data-me="${esc(p)}">${esc(L(p))}</button>`).join("")}</div>
    ${me ? `<h3 class="sr">${esc(T("nextTasks", { p: L(me) }))}</h3>${planned && mine.length ? `<p class="mut small more">${esc(T("plannedNote", { p: L(me) }))}</p>` : ""}${list(mine.slice(0, 6).map((t) => taskRow(t, false)), esc(T("nothingFor", { p: L(me) })))}
      ${mine.length ? `<button type="button" class="btn more" data-go="tasks" data-who="${planned ? "All" : esc(me)}" data-fn="All">${!planned && mine.length > 6 ? esc(T("seeAllOf", { n: mine.length, p: L(me) })) : T("openTasks")}</button>` : ""}` : `<p class="mut">${T("pickName")}</p>`}</section>
    <section class="block"><h2>${T("comingUp")}</h2>${list(soon.map((t) => taskRow(t)), T("allDone"))}
    <button type="button" class="btn more" data-go="tasks" data-who="All" data-fn="All">${T("seeAll")}</button></section></div></div>`;
}

function fnKey(date, name) {
  if (date === "2027-02-13") return "Mayna (13 Feb)";
  return name.toLowerCase().split(/[ (]/)[0];
}
const matches = (t, key) => (key === "Mayna (13 Feb)" ? t.event === key : t.event.toLowerCase().split(/[ (]/)[0] === key);
/* An event links to its tasks only when it has its own open ones. 13 Feb shares one list, so its link sits under the day title. */
function schedule() {
  const open = (key) => openTasks(tasks.filter((t) => matches(t, key)));
  const link = (key, label) => { const ts = open(key); return ts.length
    ? `<button class="fn" data-go="tasks" data-fn="${esc(ts[0].event)}"><span>${label}</span><span class="n">${T("nTodoArrow", { n: ts.length })}</span></button>`
    : label ? `<div class="fn"><span>${label}</span></div>` : ""; };
  const nx = nextUp()?.date;
  return `<h2 class="sr">${T("schedule")}</h2><div class="panel strip-bare">${strip()}</div>` + plan.days.map((dy) => {
    const shared = dy.date === "2027-02-13" ? fnKey(dy.date, "") : "";
    return `<section class="day ${dy.date === nx ? "is-next" : ""}" id="d${esc(dy.date)}" tabindex="-1"><h3>${fmtLong(dy.date)}</h3>${shared && open(shared).length ? link(shared, `<span class="mut">${esc(L(dy.title))}</span>`) : `<p class="mut">${esc(L(dy.title))}</p>`}` +
      dy.slots.map((s) => `<div class="slot"><div class="part">${esc(L(s.part))}</div><div>` + s.events.map((e) =>
        shared || dy.travel ? `<div class="fn"><span>${esc(L(e))}</span></div>` : link(fnKey(dy.date, e), esc(L(e)))).join("") + `</div></div>`).join("") + `</section>`;
  }).join("");
}

function stay() {
  const S = plan.stay, dates = Object.keys(S.totals);
  const head = (x) => { const [n, ...m] = L(x).split(" "); return `${esc(n)}<br>${esc(m.join(" "))}`; };
  const cells = (r) => dates.map((x) => `<td class="${r[x] ? "" : "none"}">${r[x] || "–"}</td>`).join("");
  const items = (l) => `<ul class="clean">${l.map((c) => `<li>${c}</li>`).join("")}</ul>`;
  return `<section class="block"><h2>${T("roomsNeed")}</h2><div class="card"><table><thead><tr><th scope="col">${T("hotel")}</th>${dates.map((x) => `<th scope="col">${head(x)}</th>`).join("")}</tr></thead>
    <tbody>${S.hotels.map((h) => `<tr><th scope="row">${esc(L(h.name))}</th>${cells(h.rooms)}</tr>`).join("")}</tbody>
    <tfoot><tr><th scope="row">${T("total")}</th>${cells(S.totals)}</tr></tfoot></table></div></section>
    <div class="cols"><section class="block"><h2>${T("aboutHotels")}</h2>${items(S.hotels.map((h) => `<b>${esc(L(h.name))}</b><span class="mut">${esc(L(h.note))}</span>`))}</section>
    <section class="block"><h2>${T("gettingAround")}</h2>${items(S.commute.map((c) => esc(L(c))))}</section></div>
    <section class="block"><h2>${T("alsoSort")}</h2>${items(S.notes.map((c) => esc(L(c))))}</section>`;
}

function tasksView() {
  const fns = ["All", ...new Set([...(plan.events || []), ...tasks.map((t) => t.event)])];
  const names = ["All", ...people(), ...(tasks.some((t) => t.owner === "Unassigned") ? ["Unassigned"] : [])];
  const pick = tasks.filter((t) => (who === "All" || t.owner === who) && (fn === "All" || t.event === fn)).sort(byDue);
  const open = pick.filter((t) => t.status !== "done"), done = pick.filter((t) => t.status === "done");
  const groups = new Map(), month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  for (const t of open) {
    const k = isLate(t) ? "late" : t.due.slice(0, 7);
    (groups.get(k) || groups.set(k, []).get(k)).push(t);
  }
  const keys = [...groups.keys()], now = keys.filter((k) => k === "late" || k === month);
  const html = keys.map((k, i) => {
    const ts = groups.get(k), name = k === "late" ? T("overdue") : day(ts[0].due).toLocaleDateString(loc(), { month: "long", year: "numeric" });
    const label = `<span>${esc(name)}</span><span class="n">${ts.length}</span>`, cut = k === "late" && !showLate && ts.length > 10 ? 8 : ts.length;
    const rows = `<div class="card flat">${ts.slice(0, cut).map((t) => taskRow(t)).join("")}</div>${cut < ts.length ? `<button type="button" class="btn more" data-late="1">${T("allLate", { n: ts.length })}</button>` : ""}`;
    if (now.includes(k)) return `<h3 class="group ${k === "late" ? "late" : ""}">${label}</h3>${rows}`;
    const isOpen = monthOpen.get(k) ?? (!now.length && i === 0);
    return `<details data-month="${k}" ${isOpen ? "open" : ""}><summary class="group">${label}</summary>${rows}</details>`;
  }).join("");
  return `<h2 class="sr">${T("tasks")}</h2><div class="filters"><div class="seg" role="group" aria-label="${T("whoseTasks")}">${names.map((n) => `<button type="button" class="pill ${n === who ? "on" : ""}" aria-pressed="${n === who}" data-who="${esc(n)}">${esc(n === "All" ? T("all") : L(n))}</button>`).join("")}</div>
      <label for="fnsel">${T("fn")}</label><select id="fnsel">${fns.map((f) => `<option ${f === fn ? "selected" : ""} value="${esc(f)}">${f === "All" ? T("allFns") : esc(L(f))}</option>`).join("")}</select></div>
    <p class="sum"><span>${T("nToDo", { n: open.length })}</span>${done.length ? `<span>${T("nDone", { n: done.length })}</span>` : ""}${editing ? `<span>${T("tapStatus")}</span>` : ""}</p>
    ${html || `<div class="card empty">${T("noOpen")}</div>`}
    ${done.length ? `<button type="button" class="btn more" aria-expanded="${showDone}" data-done="1">${T(showDone ? "hideDone" : "showDone", { n: done.length })}</button>${showDone ? `<div class="card flat more">${done.map((t) => taskRow(t)).join("")}</div>` : ""}` : ""}`;
}


function guestRow(g) {
  const reco = g.status === "reconsider";
  const spans = (l) => l.filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("");
  const place = spans([g.relation, g.location]), facts = spans([g.priority ? T("gPriority", { n: g.priority }) : "", !reco && g.rooms_in ? T("gRoomsIn", { n: g.rooms_in }) : ""]);
  const move = editing ? `<div class="owner"><button type="button" class="btn small" data-gmove="${esc(g.id)}" aria-label="${esc(g.name)}: ${T(reco ? "gMoveC" : "gMoveR")}">${T(reco ? "gMoveC" : "gMoveR")}</button></div>` : "";
  return `<div class="task guest"><div><div class="title">${esc(g.name)}</div>${[place, spans([g.members]), facts].filter(Boolean).map((x) => `<div class="meta">${x}</div>`).join("")}${move}</div>
    <div class="qty"><b>${g.qty || "–"}</b> ${g.qty === 1 ? (lang === "hi" ? "व्यक्ति" : "person") : lang === "hi" ? "लोग" : "people"}</div></div>`;
}
function guestsList() {
  const q = gq.trim().toLowerCase();
  const pick = guests.filter((g) => (gtab === "reconsider") === (g.status === "reconsider") && (ggr === "All" || (g.group || T("gUngrouped")) === ggr)
    && (!q || [g.name, g.location, g.relation, g.members].some((x) => (x || "").toLowerCase().includes(q))));
  if (!pick.length) return `<div class="card empty">${T("gNoMatch")}</div>`;
  const groups = new Map();
  for (const g of pick.sort((a, b) => (a.priority || 9) - (b.priority || 9) || a.name.localeCompare(b.name))) {
    const k = g.group || (gtab === "reconsider" ? (g.relation || T("gUngrouped")) : T("gUngrouped"));
    (groups.get(k) || groups.set(k, []).get(k)).push(g);
  }
  const people = pick.reduce((s, g) => s + (g.qty || 0), 0);
  const sum = (k) => pick.reduce((s, g) => s + (g[k] || 0), 0);
  const facts = [T("gFamilies", { n: pick.length }), T("gPeople", { n: people }), ...(gtab === "confirmed" ? [T("gRoomsIn", { n: sum("rooms_in") }), sum("rooms_out") ? T("gRoomsOut", { n: sum("rooms_out") }) : ""] : [])];
  return `<p class="sum">${facts.filter(Boolean).map((x) => `<span>${x}</span>`).join("")}</p>`
    + [...groups].map(([k, gs]) => `<h3 class="group"><span>${esc(k)}</span><span class="n">${gs.length}</span></h3><div class="card flat">${gs.map(guestRow).join("")}</div>`).join("");
}
function guestsView() {
  if (!guests.length) return `<div class="card empty">${T("gNone")}</div>`;
  const c = guests.filter((g) => g.status !== "reconsider"), r = guests.filter((g) => g.status === "reconsider");
  const ppl = (l) => l.reduce((s, g) => s + (g.qty || 0), 0);
  const groupNames = ["All", ...new Set(guests.filter((g) => (gtab === "reconsider") === (g.status === "reconsider")).map((g) => g.group || T("gUngrouped")))];
  if (!groupNames.includes(ggr)) ggr = "All";
  const stat = (key, n, p, on) => `<button type="button" class="pill ${on ? "on" : ""}" aria-pressed="${on}" data-gtab="${key}">${T(key === "confirmed" ? "gConfirmed" : "gReconsider")}<b>${p}</b><small>${T("gFamilies", { n })}</small></button>`;
  return `<h2 class="sr">${T("guestsTab")}</h2><div class="tabs">${stat("confirmed", c.length, ppl(c), gtab === "confirmed")}${stat("reconsider", r.length, ppl(r), gtab === "reconsider")}</div>
    ${gtab === "reconsider" ? `<p class="mut small">${T("gOldList")}</p>` : ""}
    <div class="filters"><input id="gq" name="q" type="search" placeholder="${esc(T("gSearch"))}…" value="${esc(gq)}" aria-label="${esc(T("gSearch"))}" autocomplete="off">
    <label for="ggsel">${T("gGroup")}</label><select id="ggsel">${groupNames.map((n) => `<option value="${esc(n)}" ${n === ggr ? "selected" : ""}>${n === "All" ? T("gAllGroups") : esc(n)}</option>`).join("")}</select></div>
    <div id="glist">${guestsList()}</div>`;
}

function render() {
  if (!plan) return;
  today = new Date(new Date().toDateString());
  /* Redrawing the view must not drop keyboard focus, so find the same control again afterwards. */
  const f = document.activeElement, had = $("view").contains(f) ? (f.id ? "#" + CSS.escape(f.id) : Object.entries(f.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join("")) : "";
  $("view").innerHTML = { home, schedule, stay, guests: guestsView, tasks: tasksView }[tab]();
  document.querySelectorAll("nav a").forEach((b) => (b.dataset.tab === tab ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  applyStatic();
  $("edit").textContent = editing ? T("doneEditing") : T("edit");
  $("edit").classList.toggle("on", editing);
  if (had) $("view").querySelector(had)?.focus({ preventScroll: true });
}
function go(t) { tab = TABS.includes(t) ? t : "home"; if ((location.hash.slice(1) || "home") !== tab) history.pushState(null, "", "#" + tab); render(); window.scrollTo(0, 0); }

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b || !plan) return;
  const d = b.dataset;
  if (d.day) { go("schedule"); const el = $("d" + d.day); el.scrollIntoView(); el.focus({ preventScroll: true }); return; }
  if (d.late) { showLate = true; return render(); }
  if (d.gtab) { gtab = d.gtab; ggr = "All"; return render(); }
  if (d.gmove) { const g = guests.find((x) => x.id === d.gmove); if (g) { g.status = g.status === "reconsider" ? "confirmed" : "reconsider"; saveGuest(g); render(); } return; }
  if (d.me !== undefined) { me = d.me; store.set("me", me); return render(); }
  if (d.cycle) { const t = tasks.find((x) => String(x.id) === d.cycle); if (t) { t.status = NEXT[t.status]; saveTask(t); render(); } return; }
  if (d.done) { showDone = !showDone; return render(); }
  if (d.go) { if (d.who !== undefined) who = d.who; if (d.fn !== undefined) { fn = d.fn; if (d.who === undefined) who = "All"; } return go(d.go); }
  if (d.who !== undefined) { who = d.who; return render(); }
});
document.addEventListener("click", (e) => { const m = e.target.closest("summary")?.parentElement; if (m?.dataset.month) monthOpen.set(m.dataset.month, !m.open); });
document.addEventListener("change", (e) => {
  const s = e.target;
  if (s.id === "fnsel") { fn = s.value; return render(); }
  if (s.id === "ggsel") { ggr = s.value; return render(); }
  if (s.dataset.owner) { const t = tasks.find((x) => String(x.id) === s.dataset.owner); if (t) { t.owner = s.value; saveTask(t); render(); } }
});
document.addEventListener("input", (e) => { if (e.target.id === "gq") { gq = e.target.value; $("glist").innerHTML = guestsList(); } });
async function sha(text) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
$("lang").onclick = () => { lang = lang === "hi" ? "en" : "hi"; store.set("lang", lang); render(); };
$("edit").onclick = () => {
  if (editing) { editing = false; return render(); }
  show($("pinf"), true); $("pin").focus();
};
$("pinx").onclick = () => { show($("pinf"), false); show($("perr"), false); $("pin").value = ""; };
$("pinf").onsubmit = async (e) => {
  e.preventDefault();
  if (C.pinHash && (await sha(`${C.pinSalt}:${$("pin").value}`)) === C.pinHash) {
    editing = true; $("pin").value = ""; show($("perr"), false); show($("pinf"), false); go("tasks");
  } else show($("perr"), true);
};
$("out").onclick = () => { const u = pool.getCurrentUser(); if (u) u.signOut(); plan = null; editing = false; start(); };
$("lf").onsubmit = async (e) => {
  e.preventDefault(); show($("lerr"), false); $("lb").disabled = true; $("lb").textContent = T("signingIn");
  try {
    const r = !pendingUser || $("np").hidden ? await signIn($("em").value.trim(), $("pw").value) : (await newPassword($("pw2").value), "ok");
    if (r === "new_password") { show($("np"), true); $("pw2").focus(); $("lerr").textContent = T("firstSignIn"); show($("lerr"), true); }
    else { $("pw").value = ""; $("pw2").value = ""; pendingUser = null; show($("np"), false); start(); }
  } catch (err) { $("lerr").textContent = err.message || T("signInFail"); show($("lerr"), true); }
  $("lb").disabled = false; $("lb").textContent = T("signIn");
};
window.addEventListener("hashchange", () => plan && go(location.hash.slice(1)));
$("retry").onclick = load;

applyStatic();
async function start() {
  let ok = false;
  try { await idToken(); ok = true; } catch { /* not signed in */ }
  show($("login"), !ok); show($("app"), ok); show($("nav"), ok);
  if (ok) { tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home"; load(); }
}
start();
