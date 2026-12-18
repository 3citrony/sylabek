{
  const app = document.getElementById("app");
  const $ = (s, r = document) => r.querySelector(s);

  // ---------- Ustawienia zapisywane w przeglądarce ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem("sylabek." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("sylabek." + k, JSON.stringify(v)); } catch {} }
  };
  const state = {
    upper: store.get("upper", true),
    sound: store.get("sound", true),
    stars: store.get("stars", 0),
    level: store.get("level", 1),
    cons: store.get("cons", "M")
  };

  // ---------- Pomocnicze ----------
  const fmt = s => state.upper ? s.toLocaleUpperCase("pl") : s.toLocaleLowerCase("pl");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const words = lvl => window.SLOWA[lvl].map(([w, p]) => ({ parts: w.split("-"), word: w.replace(/-/g, ""), pic: p }));

  // ---------- Mowa (czytanie na głos) ----------
  let voice = null;
  const synth = window.speechSynthesis;
  const loadVoice = () => { if (!synth) return; voice = synth.getVoices().find(v => /^pl/i.test(v.lang)) || null; };
  if (synth) { loadVoice(); synth.onvoiceschanged = loadVoice; }
  function say(text, rate = 0.8) {
    return new Promise(res => {
      if (!state.sound || !synth) return setTimeout(res, 500);
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text.toLocaleLowerCase("pl"));
      u.lang = "pl-PL"; if (voice) u.voice = voice; u.rate = rate;
      u.onend = u.onerror = () => res();
      synth.speak(u);
      setTimeout(res, 2500); // zabezpieczenie, gdyby onend nie przyszło
    });
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // ---------- Słowo: najpierw w całości, potem płynnie dzielone na sylaby ----------
  const WHOLE_MS = 3000;
  let splitTimer = null;
  // Dobiera wielkość liter tak, by słowo (już podzielone) zawsze mieściło się w jednej linii.
  function fit(el) {
    if (!el || !el.isConnected) return;
    const kids = el.children; if (!kids.length) return;
    const wasSplit = el.classList.contains("split");
    el.classList.add("measure", "split");
    el.style.removeProperty("--fs");
    const max = parseFloat(getComputedStyle(el).fontSize);
    const room = el.clientWidth;
    const width = () => kids[kids.length - 1].getBoundingClientRect().right - kids[0].getBoundingClientRect().left;
    let fs = max;
    for (let i = 0; i < 4 && width() > room; i++) { fs = Math.floor(fs * room / width() * 0.98); el.style.setProperty("--fs", fs + "px"); }
    if (!wasSplit) el.classList.remove("split");
    void el.offsetWidth; el.classList.remove("measure");
  }
  function splitNow(el) { clearTimeout(splitTimer); el.classList.remove("whole"); el.classList.add("split"); }
  function showWord(el) {
    fit(el);
    clearTimeout(splitTimer);
    el.classList.add("whole");
    splitTimer = setTimeout(() => el.isConnected && splitNow(el), WHOLE_MS);
  }
  const refit = () => document.querySelectorAll(".syls").forEach(fit);
  addEventListener("resize", refit);
  if (document.fonts) document.fonts.ready.then(refit);

  // ---------- Gwiazdki i przyciski w nagłówku ----------
  const starsEl = $("#stars"), caseBtn = $("#caseBtn"), soundBtn = $("#soundBtn");
  function addStar() { state.stars++; store.set("stars", state.stars); paintHeader(); }
  function paintHeader() {
    starsEl.textContent = "★ " + state.stars;
    caseBtn.textContent = state.upper ? "AA" : "aa";
    caseBtn.setAttribute("aria-pressed", "true");
    soundBtn.textContent = state.sound ? "🔊" : "🔇";
    soundBtn.setAttribute("aria-pressed", String(state.sound));
  }
  caseBtn.onclick = () => { state.upper = !state.upper; store.set("upper", state.upper); paintHeader(); render(); };
  soundBtn.onclick = () => { state.sound = !state.sound; store.set("sound", state.sound); if (!state.sound && synth) synth.cancel(); paintHeader(); };
  $("#home").onclick = () => { location.hash = ""; };

  const levelChips = () => `<div class="row" role="group" aria-label="Poziom">${[1, 2, 3].map(l =>
    `<button class="chip lvl ${l === state.level ? "on" : ""}" data-l="${l}">Poziom ${l}</button>`).join("")}</div>`;
  function bindLevels(onChange) {
    app.querySelectorAll(".lvl").forEach(b => b.onclick = () => { state.level = +b.dataset.l; store.set("level", state.level); onChange(); });
  }

  // ---------- Menu ----------
  function viewMenu() {
    app.innerHTML = `
      <h1>Uczymy się czytać!</h1>
      <p class="hint">Wybierz zabawę.</p>
      <div class="menu">
        <button class="tile t1" data-go="sylaby"><span class="big">${fmt("ma")}</span><b>Sylaby</b><small>Spółgłoska + samogłoska</small></button>
        <button class="tile t2" data-go="slowa"><span class="big">${fmt("ko-za")}</span><b>Słowa</b><small>Czytaj słowo po sylabach</small></button>
        <button class="tile t3" data-go="obrazki"><span class="big">🐱 ?</span><b>Obrazki</b><small>Przeczytaj i wskaż obrazek</small></button>
        <button class="tile t4" data-go="ukladanka"><span class="big">${fmt("ba")}+${fmt("nan")}</span><b>Układanka</b><small>Ułóż słowo z sylab</small></button>
      </div>`;
    app.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { location.hash = b.dataset.go; });
  }

  // ---------- 1. Sylaby ----------
  // Pomijamy połączenia nietypowe lub czytane inaczej (np. KY, JI, CI, SI, ZI).
  const SKIP = { K: "Y", G: "Y", J: "IY", C: "I", S: "I", Z: "I", SZ: "I", CZ: "I", "Ż": "I", "Ł": "I", H: "I", F: "Y" };
  function viewSylaby() {
    const c = state.cons;
    const syls = window.SAMOGLOSKI.filter(v => !(SKIP[c] || "").includes(v)).map(v => c + v);
    app.innerHTML = `
      <h1>Sylaby</h1>
      <p class="hint">Wybierz literę, potem dotknij sylaby i przeczytaj ją.</p>
      <div class="row" role="group" aria-label="Spółgłoska">${window.SPOLGLOSKI.map(k =>
        `<button class="chip cons ${k === c ? "on" : ""}" data-c="${k}">${esc(fmt(k))}</button>`).join("")}</div>
      <div class="stage">
        <div class="syls"><span class="syl" id="bigSyl">${esc(fmt(syls[0]))}</span></div>
        <div class="grid-syl">${syls.map(s => `<button data-s="${s}">${esc(fmt(s))}</button>`).join("")}</div>
        <div class="btns"><button class="btn" id="all">Czytaj wszystkie</button></div>
      </div>`;
    app.querySelectorAll(".cons").forEach(b => b.onclick = () => { state.cons = b.dataset.c; store.set("cons", state.cons); viewSylaby(); });
    const big = $("#bigSyl"), btns = [...app.querySelectorAll(".grid-syl button")];
    const show = b => { btns.forEach(x => x.classList.toggle("lit", x === b)); big.textContent = fmt(b.dataset.s); return say(b.dataset.s); };
    btns.forEach(b => b.onclick = () => show(b));
    $("#all").onclick = async () => { for (const b of btns) { if (!b.isConnected) return; await show(b); await wait(250); } btns.forEach(x => x.classList.remove("lit")); };
  }

  // ---------- 2. Słowa ----------
  let wordIdx = 0;
  function viewSlowa() {
    const list = words(state.level);
    wordIdx = ((wordIdx % list.length) + list.length) % list.length;
    const w = list[wordIdx];
    app.innerHTML = `
      <h1>Słowa</h1>
      <p class="hint">Przeczytaj sylaby, a potem całe słowo. Dotknij obrazka, żeby sprawdzić.</p>
      ${levelChips()}
      <div class="stage">
        <div class="syls whole">${w.parts.map(p => `<button class="syl" data-p="${esc(p)}">${esc(fmt(p))}</button>`).join("")}</div>
        <button class="pic hidden" id="pic" aria-label="Pokaż obrazek">${w.pic}</button>
        <div class="btns">
          <button class="btn alt" id="prev">◀</button>
          <button class="btn" id="read">Czytaj</button>
          <button class="btn alt" id="next">▶</button>
        </div>
        <span class="progress">${wordIdx + 1} / ${list.length}</span>
      </div>`;
    bindLevels(() => { wordIdx = 0; viewSlowa(); });
    const sylBox = $(".syls"), sylEls = [...app.querySelectorAll(".syl")];
    showWord(sylBox);
    sylEls.forEach(s => s.onclick = async () => { splitNow(sylBox); s.classList.add("lit"); await say(s.dataset.p); s.classList.remove("lit"); });
    $("#pic").onclick = e => { e.currentTarget.classList.remove("hidden"); say(w.word, 0.9); };
    $("#prev").onclick = () => { wordIdx--; viewSlowa(); };
    $("#next").onclick = () => { wordIdx++; viewSlowa(); };
    $("#read").onclick = async () => {
      splitNow(sylBox);
      for (const s of sylEls) { if (!s.isConnected) return; s.classList.add("lit"); await say(s.dataset.p); s.classList.remove("lit"); await wait(150); }
      sylEls.forEach(s => s.classList.add("lit")); await say(w.word, 0.9); sylEls.forEach(s => s.classList.remove("lit"));
    };
  }

  // ---------- 3. Obrazki ----------
  function viewObrazki() {
    const list = words(state.level);
    const target = pick(list);
    const opts = shuffle([target, ...shuffle(list.filter(x => x.pic !== target.pic)).slice(0, 2)]);
    app.innerHTML = `
      <h1>Obrazki</h1>
      <p class="hint">Przeczytaj słowo i dotknij pasującego obrazka.</p>
      ${levelChips()}
      <div class="stage">
        <div class="syls whole">${target.parts.map(p => `<span class="syl">${esc(fmt(p))}</span>`).join("")}</div>
        <div class="choices">${opts.map(o => `<button data-w="${esc(o.word)}" aria-label="obrazek">${o.pic}</button>`).join("")}</div>
        <p class="msg" id="msg" aria-live="polite"></p>
      </div>`;
    bindLevels(viewObrazki);
    showWord($(".syls"));
    const msg = $("#msg");
    let done = false;
    app.querySelectorAll(".choices button").forEach(b => b.onclick = async () => {
      if (done) return;
      if (b.dataset.w === target.word) {
        done = true; b.classList.add("good");
        msg.className = "msg ok"; msg.textContent = "Brawo! ★";
        addStar(); await say(target.word, 0.9); await wait(900);
        if (b.isConnected) viewObrazki();
      } else {
        b.classList.add("wrong"); b.disabled = true;
        msg.className = "msg no"; msg.textContent = "Spróbuj jeszcze raz";
      }
    });
  }

  // ---------- 4. Układanka ----------
  function viewUkladanka() {
    const list = words(state.level).filter(w => w.parts.length > 1);
    const w = pick(list);
    const pool = shuffle(w.parts.map((p, i) => ({ p, i })));
    let pos = 0;
    app.innerHTML = `
      <h1>Układanka</h1>
      <p class="hint">Co jest na obrazku? Ułóż słowo z sylab po kolei.</p>
      ${levelChips()}
      <div class="stage">
        <div class="pic">${w.pic}</div>
        <div class="slots">${w.parts.map(() => `<span class="slot"></span>`).join("")}</div>
        <div class="pool">${pool.map(o => `<button data-i="${o.i}">${esc(fmt(o.p))}</button>`).join("")}</div>
        <p class="msg" id="msg" aria-live="polite"></p>
        <div class="btns"><button class="btn go" id="next" hidden>Dalej ▶</button></div>
      </div>`;
    bindLevels(viewUkladanka);
    const slots = [...app.querySelectorAll(".slot")], msg = $("#msg"), next = $("#next");
    next.onclick = viewUkladanka;
    app.querySelectorAll(".pool button").forEach(b => b.onclick = async () => {
      const i = +b.dataset.i;
      // Akceptujemy także identyczną sylabę z innej pozycji (np. ma-ma).
      if (w.parts[i] === w.parts[pos]) {
        slots[pos].textContent = fmt(w.parts[pos]); slots[pos].classList.add("full");
        b.disabled = true; say(w.parts[pos]); pos++;
        if (pos === w.parts.length) {
          msg.className = "msg ok"; msg.textContent = "Brawo! " + fmt(w.word) + " ★";
          addStar(); next.hidden = false; await wait(700); say(w.word, 0.9);
        }
      } else {
        b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake");
      }
    });
  }

  // ---------- Nawigacja ----------
  const views = { sylaby: viewSylaby, slowa: viewSlowa, obrazki: viewObrazki, ukladanka: viewUkladanka };
  function render() {
    if (synth) synth.cancel();
    clearTimeout(splitTimer);
    (views[location.hash.slice(1)] || viewMenu)();
    window.scrollTo(0, 0);
  }
  addEventListener("hashchange", render);
  paintHeader();
  render();
}
