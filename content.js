/* Snapdeal Writing Assistant - content script.
 * Adds a small floating bar (Check / Polish / Templates) to large text boxes and email composers.
 * 100% offline: nothing typed is ever sent anywhere. */
(function () {
  "use strict";
  if (window.__snapWA) return;
  window.__snapWA = true;
  if (!window.SnapCheck || !window.SnapTemplates) return;

  // ------------------------------------------------------------------ settings
  const DEFAULT_SETTINGS = { enabled: true, liveCount: true, sites: "", agent: "", signoff: false };
  const S = { settings: Object.assign({}, DEFAULT_SETTINGS), templates: window.SnapTemplates.defaults.slice(), userWords: new Set() };
  const caches = { spell: new Map(), common: new Map() };

  function storageGet(cb) {
    try {
      chrome.storage.local.get(["settings", "templates", "userWords", "tplVersion"], (r) => {
        if (chrome.runtime.lastError) return;
        S.settings = Object.assign({}, DEFAULT_SETTINGS, (r && r.settings) || {});
        if (r && Array.isArray(r.templates) && r.templates.length) {
          if (r.tplVersion !== window.SnapTemplates.version) {
            S.templates = window.SnapTemplates.merge(r.templates);
            try { chrome.storage.local.set({ templates: S.templates, tplVersion: window.SnapTemplates.version }); } catch (e) {}
          } else S.templates = r.templates;
        } else S.templates = window.SnapTemplates.defaults.slice();
        S.userWords = new Set(r && Array.isArray(r.userWords) ? r.userWords : []);
        cb && cb();
      });
    } catch (e) { /* extension was reloaded; page needs a refresh */ }
  }
  function storageSet(obj) { try { chrome.storage.local.set(obj); } catch (e) {} }
  try {
    chrome.storage.onChanged.addListener(() => storageGet(() => { caches.spell.clear(); applyEnabled(); }));
  } catch (e) {}

  function topHost() {
    try { const a = location.ancestorOrigins; if (a && a.length) return new URL(a[a.length - 1]).hostname; } catch (e) {}
    return location.hostname;
  }
  function siteAllowed() {
    if (!S.settings.enabled) return false;
    const list = (S.settings.sites || "").split(/[\n,]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (!list.length) return true;
    const h = topHost().toLowerCase();
    return list.some((d) => h === d || h.endsWith("." + d));
  }

  // ------------------------------------------------------------------ text model
  const BLOCK = new Set(["P", "DIV", "LI", "UL", "OL", "H1", "H2", "H3", "H4", "H5", "H6", "TABLE", "TR", "PRE", "SECTION", "ARTICLE", "HR"]);
  const SKIP = new Set(["SCRIPT", "STYLE", "BLOCKQUOTE", "NOSCRIPT", "TEMPLATE"]);

  function buildModel(root) {
    if (root.tagName === "TEXTAREA") return { text: root.value, segs: null, textarea: true };
    let text = ""; const segs = [];
    const nl = () => { if (text.length && text[text.length - 1] !== "\n") text += "\n"; };
    (function walk(n) {
      if (n.nodeType === 3) {
        const v = n.nodeValue; if (!v) return;
        segs.push({ node: n, start: text.length, len: v.length });
        text += v.replace(/ /g, " "); return;
      }
      if (n.nodeType !== 1) return;
      if (n !== root && n.closest && n.closest("[data-snap-ignore]") && n.hasAttribute("data-snap-ignore")) return;
      const tag = n.tagName;
      if (SKIP.has(tag) && n !== root) { nl(); return; }
      if (tag === "BR") { text += "\n"; return; }
      const blk = BLOCK.has(tag) && n !== root;
      if (blk) nl();
      for (const c of n.childNodes) walk(c);
      if (blk) nl();
    })(root);
    return { text, segs, textarea: false };
  }
  function startPoint(model, pos) {
    const segs = model.segs; if (!segs.length) return null;
    for (const s of segs) if (s.len > 0 && pos < s.start + s.len) return { node: s.node, offset: Math.max(0, pos - s.start) };
    const l = segs[segs.length - 1]; return { node: l.node, offset: l.len };
  }
  function endPoint(model, pos) {
    const segs = model.segs; if (!segs.length) return null;
    for (let i = segs.length - 1; i >= 0; i--) { const s = segs[i]; if (s.len > 0 && s.start < pos) return { node: s.node, offset: Math.min(s.len, pos - s.start) }; }
    const f = segs[0]; return { node: f.node, offset: 0 };
  }
  function caretIndex(editor, model) {
    try {
      if (model.textarea) return editor.selectionStart;
      const sel = editor.ownerDocument.defaultView.getSelection();
      if (!sel || !sel.rangeCount || !editor.contains(sel.anchorNode)) return null;
      const a = sel.anchorNode, off = sel.anchorOffset;
      if (a.nodeType === 3) { const s = model.segs.find((x) => x.node === a); return s ? s.start + off : null; }
      const r = editor.ownerDocument.createRange(); r.setStart(a, off); r.collapse(true);
      for (const s of model.segs) { if (r.comparePoint(s.node, 0) === 1) return s.start; }
      return model.text.length;
    } catch (e) { return null; }
  }

  // ------------------------------------------------------------------ applying fixes
  function fireInput(el) { try { el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" })); } catch (e) { el.dispatchEvent(new Event("input", { bubbles: true })); } }

  function applyIssue(editor, issue) {
    const model = buildModel(editor);
    if (model.text.slice(issue.start, issue.end) !== issue.text) return false;
    const doc = editor.ownerDocument, win = doc.defaultView;
    if (model.textarea) {
      editor.focus({ preventScroll: true });
      editor.setSelectionRange(issue.start, issue.end);
      let ok = issue.replacement === "" ? doc.execCommand("delete") : doc.execCommand("insertText", false, issue.replacement);
      if (!ok) { editor.setRangeText(issue.replacement, issue.start, issue.end, "end"); fireInput(editor); }
      return true;
    }
    const ins = issue.start === issue.end;
    const a = ins ? endPoint(model, issue.end) : startPoint(model, issue.start);
    const b = endPoint(model, issue.end);
    if (!a || !b) return false;
    editor.focus({ preventScroll: true });
    const r = doc.createRange();
    try { r.setStart(a.node, a.offset); r.setEnd(b.node, b.offset); } catch (e) { return false; }
    if (ins) r.collapse(false);
    const sel = win.getSelection(); sel.removeAllRanges(); sel.addRange(r);
    let ok = issue.replacement === "" ? doc.execCommand("delete") : doc.execCommand("insertText", false, issue.replacement);
    if (!ok) {
      r.deleteContents();
      if (issue.replacement) r.insertNode(doc.createTextNode(issue.replacement));
      fireInput(editor);
    }
    return true;
  }
  function applyList(editor, list) {
    const sorted = list.slice().sort((x, y) => y.start - x.start || y.end - x.end);
    let n = 0; for (const it of sorted) if (applyIssue(editor, it)) n++;
    return n;
  }
  function selectRange(editor, issue) {
    const model = buildModel(editor);
    if (model.text.slice(issue.start, issue.end) !== issue.text) return;
    const doc = editor.ownerDocument;
    editor.focus({ preventScroll: true });
    if (model.textarea) { editor.setSelectionRange(issue.start, Math.max(issue.end, issue.start)); return; }
    const a = startPoint(model, issue.start), b = endPoint(model, Math.max(issue.end, issue.start + 1));
    if (!a || !b) return;
    const r = doc.createRange(); r.setStart(a.node, a.offset); r.setEnd(b.node, b.offset);
    const sel = doc.defaultView.getSelection(); sel.removeAllRanges(); sel.addRange(r);
    const el = a.node.parentElement; if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function textToHtml(text) {
    const lead = /^\n{2,}/.test(text);
    const paras = text.replace(/^\n+/, "").split(/\n{2,}/);
    const out = lead ? ["<div><br></div>"] : [];
    paras.forEach((p, i) => { if (i) out.push("<div><br></div>"); p.split("\n").forEach((ln) => out.push("<div>" + (ln ? esc(ln) : "<br>") + "</div>")); });
    return out.join("");
  }

  // Insert plain text (templates) at the saved caret, or replace everything.
  function breakBefore(textBefore) {
    if (!textBefore || !textBefore.trim()) return "";
    if (/\n\n$/.test(textBefore)) return "";
    return /\n$/.test(textBefore) ? "\n" : "\n\n";
  }
  function insertText(editor, text, saved, replaceAll) {
    const doc = editor.ownerDocument, win = doc.defaultView;
    const before = buildModel(editor).text;
    editor.focus({ preventScroll: true });
    if (editor.tagName === "TEXTAREA") {
      if (replaceAll) editor.select(); else if (saved && saved.ta) editor.setSelectionRange(saved.ta[0], saved.ta[1]);
      if (!replaceAll) text = breakBefore(editor.value.slice(0, editor.selectionStart)) + text;
      if (!doc.execCommand("insertText", false, text)) {
        const s = editor.selectionStart, e = editor.selectionEnd; editor.setRangeText(text, s, e, "end"); fireInput(editor);
      }
      return true;
    }
    const sel = win.getSelection(); let r;
    if (replaceAll) { r = doc.createRange(); r.selectNodeContents(editor); }
    else if (saved && saved.range && editor.contains(saved.range.startContainer)) r = saved.range;
    else { r = doc.createRange(); r.selectNodeContents(editor); r.collapse(false); }
    sel.removeAllRanges(); sel.addRange(r);
    if (!replaceAll) {
      const m0 = buildModel(editor), ci = caretIndex(editor, m0);
      if (ci != null) text = breakBefore(m0.text.slice(0, ci)) + text;
    }
    const html = textToHtml(text);
    let handled = false;
    try {
      const dt = new DataTransfer(); dt.setData("text/plain", text);       // plain text only: rich editors (Jodit) would otherwise ask "Paste as HTML?"
      const ev = new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true });
      editor.dispatchEvent(ev); handled = ev.defaultPrevented;
    } catch (e) {}
    return new Promise((resolve) => {
      setTimeout(() => {
        let changed = buildModel(editor).text !== before;
        if (!changed || !handled) {
          if (!changed) {
            const s2 = win.getSelection(); if (!s2.rangeCount) { s2.addRange(r); }
            doc.execCommand("insertHTML", false, html);
            changed = buildModel(editor).text !== before;
          }
        }
        resolve(changed);
      }, 160);
    });
  }

  // ------------------------------------------------------------------ UI
  const CSS = `
  :host{all:initial}
  *{box-sizing:border-box;font-family:Arial,Helvetica,sans-serif}
  .wrap{position:fixed;left:0;top:0;width:0;height:0}
  .pill{position:fixed;display:flex;gap:2px;align-items:center;background:#fff;border:1px solid #d9dde5;border-radius:20px;padding:3px 4px;box-shadow:0 2px 10px rgba(16,24,40,.18);pointer-events:auto;font-size:12px;color:#1f2933;user-select:none;white-space:nowrap}
  .pill button{all:unset;cursor:pointer;display:flex;align-items:center;gap:5px;padding:4px 9px;border-radius:14px;font:600 12px Arial,sans-serif;color:#1f2933}
  .pill button:hover{background:#f1f3f7}
  .pill .sep{width:1px;height:16px;background:#e3e6ec}
  .badge{min-width:18px;height:18px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;font:700 11px Arial,sans-serif;color:#fff;background:#1a9d57;padding:0 5px}
  .badge.bad{background:#e40046}
  .panel{position:fixed;width:372px;max-height:min(70vh,560px);display:flex;flex-direction:column;background:#fff;border:1px solid #d9dde5;border-radius:12px;box-shadow:0 10px 32px rgba(16,24,40,.28);pointer-events:auto;overflow:hidden;color:#1f2933;font-size:13px}
  .hd{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#e40046;color:#fff}
  .hd .t{font:700 14px Arial,sans-serif;flex:1}
  .hd .sub{font-size:11px;opacity:.9}
  .hd button{all:unset;cursor:pointer;font-size:18px;line-height:1;padding:0 4px;color:#fff}
  .tabs{display:flex;border-bottom:1px solid #e3e6ec;background:#fafbfc}
  .tabs button{all:unset;cursor:pointer;flex:1;text-align:center;padding:8px 0;font:600 12px Arial,sans-serif;color:#667085;border-bottom:2px solid transparent}
  .tabs button.on{color:#e40046;border-color:#e40046;background:#fff}
  .bar{display:flex;gap:6px;padding:8px 10px;border-bottom:1px solid #eef0f4;flex-wrap:wrap}
  .btn{all:unset;cursor:pointer;padding:6px 10px;border-radius:7px;font:600 12px Arial,sans-serif;background:#f1f3f7;color:#1f2933;border:1px solid #e3e6ec}
  .btn:hover{background:#e8ebf1}
  .btn.pri{background:#e40046;border-color:#e40046;color:#fff}
  .btn.pri:hover{background:#c8003d}
  .btn[disabled]{opacity:.45;cursor:default}
  .list{overflow:auto;flex:1}
  .it{display:flex;gap:8px;padding:9px 12px;border-bottom:1px solid #f1f3f7;align-items:flex-start}
  .it:hover{background:#fafbfc}
  .tag{flex:none;font:700 10px Arial,sans-serif;text-transform:uppercase;letter-spacing:.3px;padding:3px 6px;border-radius:5px;color:#fff;margin-top:1px}
  .t-spelling{background:#d93025}.t-grammar{background:#e8710a}.t-punctuation{background:#1a73e8}.t-style{background:#8e44ad}.t-tip{background:#667085}
  .alts{margin-top:4px;font-size:11px;color:#667085}
  .alts button{all:unset;cursor:pointer;margin-left:4px;padding:1px 7px;border:1px solid #d0d5dd;border-radius:10px;font:600 11px Arial,sans-serif;color:#1f2933;background:#fff}
  .alts button:hover{background:#fff4f7;border-color:#e40046}
  .txt{flex:1;min-width:0;cursor:pointer}
  .txt .ch{font-size:13px;line-height:1.35;word-break:break-word}
  .txt s{color:#b42318;text-decoration-thickness:1.5px}
  .txt b{color:#067647}
  .txt .m{font-size:11px;color:#667085;margin-top:2px}
  .acts{display:flex;flex-direction:column;gap:4px}
  .mini{all:unset;cursor:pointer;font:600 11px Arial,sans-serif;padding:4px 8px;border-radius:6px;border:1px solid #d9dde5;text-align:center;background:#fff}
  .mini.fix{background:#067647;border-color:#067647;color:#fff}
  .mini:hover{filter:brightness(.95)}
  .empty{padding:26px 16px;text-align:center;color:#067647;font:600 14px Arial,sans-serif}
  .empty small{display:block;margin-top:6px;color:#667085;font:400 12px Arial,sans-serif}
  .foot{padding:6px 12px;font-size:10.5px;color:#667085;background:#fafbfc;border-top:1px solid #eef0f4}
  .srch{padding:8px 10px;border-bottom:1px solid #eef0f4}
  .srch input,.form input[type=text]{width:100%;padding:7px 9px;border:1px solid #d0d5dd;border-radius:7px;font:13px Arial,sans-serif;color:#1f2933;background:#fff}
  .srch input:focus,.form input:focus{outline:2px solid #fbc2d0;border-color:#e40046}
  .chips{display:flex;gap:5px;flex-wrap:wrap;padding:8px 10px;border-bottom:1px solid #eef0f4}
  .chip{all:unset;cursor:pointer;padding:3px 9px;border-radius:12px;border:1px solid #d9dde5;font:600 11px Arial,sans-serif;color:#475467;background:#fff}
  .chip.on{background:#e40046;color:#fff;border-color:#e40046}
  .tp{padding:9px 12px;border-bottom:1px solid #f1f3f7;cursor:pointer}
  .tp:hover{background:#fff4f7}
  .tp .n{font:700 13px Arial,sans-serif}
  .tp .c{font-size:10px;color:#e40046;font-weight:700;text-transform:uppercase;margin-left:6px}
  .tp .p{font-size:11.5px;color:#667085;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .form{padding:10px 12px;overflow:auto;flex:1}
  .form label{display:block;font:600 11px Arial,sans-serif;color:#475467;margin:8px 0 3px}
  .form .row{display:flex;gap:8px}.form .row>div{flex:1}
  .form .ck{display:flex;align-items:center;gap:6px;font:12px Arial,sans-serif;margin:6px 0 0;color:#1f2933}
  .prev{margin-top:10px;border:1px dashed #d0d5dd;border-radius:8px;padding:8px 10px;background:#fafbfc;font-size:12px;line-height:1.45;white-space:pre-wrap;max-height:170px;overflow:auto}
  .btns{display:flex;gap:6px;padding:10px 12px;border-top:1px solid #eef0f4;flex-wrap:wrap}
  .toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#1f2933;color:#fff;padding:9px 16px;border-radius:8px;font:600 13px Arial,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3);pointer-events:none;max-width:80vw}
  `;

  const ui = { host: null, root: null, pill: null, panel: null, toast: null, tmo: null };
  const st = { editor: null, open: false, view: "issues", count: 0, ignored: new Set(), saved: null, q: "", cat: "All", tpl: null, form: null, ver: "" };

  function ensureUI() {
    if (ui.host && ui.host.isConnected) return;
    ui.host = document.createElement("div");
    ui.host.setAttribute("data-snap-ignore", "1");
    ui.host.style.cssText = "all:initial;position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647;";
    ui.root = ui.host.attachShadow({ mode: "open" });
    try { const sh = new CSSStyleSheet(); sh.replaceSync(CSS); ui.root.adoptedStyleSheets = [sh]; }
    catch (e) { const s = document.createElement("style"); s.textContent = CSS; ui.root.appendChild(s); }
    const wrap = document.createElement("div"); wrap.className = "wrap"; ui.root.appendChild(wrap); ui.wrap = wrap;
    // never let clicks in our UI steal focus / selection from the editor (except inside inputs)
    wrap.addEventListener("mousedown", (e) => {
      const t = e.composedPath()[0];
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      e.preventDefault();
    });
    ["keydown", "keyup", "keypress"].forEach((ev) => wrap.addEventListener(ev, (e) => { e.stopPropagation(); }));
    (document.documentElement || document.body).appendChild(ui.host);
  }

  // ---- underline problems right inside the email (CSS Custom Highlight API: paints without touching the page's DOM)
  const HL = { spelling: "snap-spell", grammar: "snap-gram", punctuation: "snap-punct" };
  let hlStyled = false;
  function ensureHlStyle() {
    if (hlStyled) return; hlStyled = true;
    const css = "::highlight(snap-spell){text-decoration:underline wavy #d93025 1.5px;}::highlight(snap-gram){text-decoration:underline wavy #e8710a 1.5px;}::highlight(snap-punct){text-decoration:underline wavy #1a73e8 1.5px;}";
    try { const sh = new CSSStyleSheet(); sh.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; }
    catch (e) { try { const el = document.createElement("style"); el.textContent = css; (document.head || document.documentElement).appendChild(el); } catch (e2) {} }
  }
  function clearHighlights() { try { if (window.CSS && CSS.highlights) Object.values(HL).forEach((n) => CSS.highlights.delete(n)); } catch (e) {} }
  function paintHighlights(model, list) {
    try {
      if (!window.CSS || !CSS.highlights || typeof Highlight === "undefined" || !model || model.textarea) return;
      ensureHlStyle();
      const buckets = { spelling: [], grammar: [], punctuation: [] };
      for (const i of list) {
        if (i.type === "style" || i.type === "tip") continue;
        let s = i.start, e = i.end; if (s === e) s = Math.max(0, s - 1); if (e <= s) e = s + 1;
        const a = startPoint(model, s), b = endPoint(model, e); if (!a || !b) continue;
        const r = document.createRange(); try { r.setStart(a.node, a.offset); r.setEnd(b.node, b.offset); } catch (x) { continue; }
        (buckets[i.type] || buckets.grammar).push(r);
      }
      Object.keys(buckets).forEach((k) => CSS.highlights.set(HL[k], new Highlight(...buckets[k])));
    } catch (e) {}
  }

  function isCountable(i) { return i.type !== "style" && i.type !== "tip"; }
  function isFixable(i) { return isCountable(i) && !i.manual; }

  // ---- dictionary lookups (the dictionary lives in the extension's background worker)
  function lookupOpts() {
    return {
      spell: (w) => (S.userWords.has(w) ? null : caches.spell.has(w) ? caches.spell.get(w) : undefined),
      common: (w) => (caches.common.has(w) ? caches.common.get(w) : undefined)
    };
  }
  function requestLookup(pending) {
    const sp = (pending.spell || []).filter((w) => !caches.spell.has(w)).slice(0, 200);
    const cm = (pending.common || []).filter((w) => !caches.common.has(w)).slice(0, 200);
    if (!sp.length && !cm.length) return Promise.resolve();
    const fillNull = () => { sp.forEach((w) => caches.spell.set(w, null)); cm.forEach((w) => caches.common.set(w, false)); };
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage({ type: "snap-lookup", spell: sp, common: cm }, (r) => {
          if (chrome.runtime.lastError || !r) fillNull();
          else {
            sp.forEach((w) => caches.spell.set(w, r.spell && Object.prototype.hasOwnProperty.call(r.spell, w) ? r.spell[w] : null));
            cm.forEach((w) => caches.common.set(w, !!(r.common && r.common[w])));
          }
          resolve();
        });
      } catch (e) { fillNull(); resolve(); }
    });
  }
  function hasPending(p) { return !!p && ((p.spell && p.spell.some((w) => !caches.spell.has(w))) || (p.common && p.common.some((w) => !caches.common.has(w)))); }
  function issuesFor(editor, withStyle, skipCaret) {
    const m = buildModel(editor);
    const caret = skipCaret ? caretIndex(editor, m) : null;
    const o = lookupOpts(); o.style = withStyle; o.skipLineAt = caret;
    const all = window.SnapCheck.check(m.text, o);
    return { model: m, pending: all.pending, list: all.filter((i) => !st.ignored.has(i.type + "|" + i.text + "|" + i.replacement)) };
  }
  // like issuesFor, but waits until every unknown word has been looked up
  async function resolveIssues(editor, withStyle, skipCaret) {
    let res = issuesFor(editor, withStyle, skipCaret);
    for (let k = 0; k < 6 && hasPending(res.pending); k++) { await requestLookup(res.pending); res = issuesFor(editor, withStyle, skipCaret); }
    return res;
  }

  function placePill() {
    if (!ui.pill || !st.editor) return;
    const ed = st.editor;
    if (!ed.isConnected) return hideAll();
    const r = ed.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    if (r.width < 10 || r.height < 10 || r.bottom < 0 || r.top > vh) { ui.pill.style.display = "none"; if (ui.panel) ui.panel.style.display = "none"; return; }
    ui.pill.style.display = "flex"; if (ui.panel) ui.panel.style.display = "flex";
    const pw = ui.pill.offsetWidth || 250, ph = ui.pill.offsetHeight || 28;
    let left = Math.min(r.right, vw) - pw - 10, top = Math.min(r.bottom, vh) - ph - 8;
    left = Math.max(6, Math.min(left, vw - pw - 6)); top = Math.max(6, top);
    ui.pill.style.left = left + "px"; ui.pill.style.top = top + "px";
    if (ui.panel) {
      const w = 372, hh = ui.panel.offsetHeight || 300;
      let pl = Math.max(6, Math.min(left + pw - w, vw - w - 6));
      let pt = top - hh - 8; if (pt < 6) pt = Math.min(top + ph + 8, Math.max(6, vh - hh - 6));
      ui.panel.style.left = pl + "px"; ui.panel.style.top = pt + "px";
    }
  }

  function remount() {
    if (!ui.host || !st.editor) return;
    const dlg = st.editor.closest && st.editor.closest("dialog[open]");
    const want = dlg || document.documentElement;
    if (ui.host.parentNode !== want) want.appendChild(ui.host);
  }
  function buildPill() {
    ensureUI(); remount();
    if (ui.pill) return;
    const p = document.createElement("div"); p.className = "pill"; p.setAttribute("data-testid", "snap-pill");
    p.innerHTML =
      '<button data-act="check" title="Check grammar and punctuation (Alt+Shift+G)"><span class="badge" id="badge">✓</span>Check</button>' +
      '<span class="sep"></span>' +
      '<button data-act="polish" title="Fix everything and polish the wording">✨ Polish</button>' +
      '<span class="sep"></span>' +
      '<button data-act="tpl" title="Insert an email template (Alt+Shift+T)">📄 Templates</button>';
    p.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const act = b.getAttribute("data-act");
      if (act === "check") togglePanel("issues");
      else if (act === "tpl") togglePanel("templates");
      else if (act === "polish") doPolish();
    });
    ui.wrap.appendChild(p); ui.pill = p; updateBadge();
  }
  function updateBadge() {
    if (!ui.pill) return;
    const b = ui.root.getElementById ? ui.root.getElementById("badge") : ui.root.querySelector("#badge");
    if (!b) return;
    if (!S.settings.liveCount) { b.textContent = "✓"; b.className = "badge"; return; }
    b.textContent = st.count ? String(st.count) : "✓";
    b.className = "badge" + (st.count ? " bad" : "");
  }
  function hideAll() {
    closePanel(); clearHighlights();
    if (ui.pill) { ui.pill.remove(); ui.pill = null; }
    st.editor = null;
  }
  function toast(msg, ms) {
    ensureUI();
    if (ui.toast) ui.toast.remove();
    const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; ui.wrap.appendChild(t); ui.toast = t;
    clearTimeout(ui.tmo); ui.tmo = setTimeout(() => { t.remove(); }, ms || 2600);
  }

  // ------------------------------------------------------------------ panel
  function closePanel() { st.open = false; if (ui.panel) { ui.panel.remove(); ui.panel = null; } }
  function togglePanel(view) {
    if (st.open && st.view === view) { closePanel(); return; }
    openPanel(view);
  }
  function saveSelection() {
    const ed = st.editor; if (!ed) return;
    if (ed.tagName === "TEXTAREA") { st.saved = { ta: [ed.selectionStart, ed.selectionEnd] }; return; }
    try {
      const sel = ed.ownerDocument.defaultView.getSelection();
      if (sel && sel.rangeCount && ed.contains(sel.anchorNode)) st.saved = { range: sel.getRangeAt(0).cloneRange() };
    } catch (e) {}
  }
  function openPanel(view) {
    if (!st.editor) return;
    buildPill();
    saveSelection();
    st.open = true; st.view = view;
    if (view === "templates") { st.tpl = null; st.q = ""; }
    renderPanel();
  }

  function renderPanel() {
    if (!st.open) return;
    ensureUI();
    if (!ui.panel) { ui.panel = document.createElement("div"); ui.panel.className = "panel"; ui.panel.setAttribute("data-testid", "snap-panel"); ui.wrap.appendChild(ui.panel); }
    const p = ui.panel;
    p.innerHTML = "";
    const hd = document.createElement("div"); hd.className = "hd";
    hd.innerHTML = '<div class="t">Snapdeal Writing Assistant<div class="sub">Works offline • your text stays in this browser</div></div><button data-x title="Close (Esc)">×</button>';
    hd.querySelector("[data-x]").onclick = closePanel;
    p.appendChild(hd);
    const tabs = document.createElement("div"); tabs.className = "tabs";
    tabs.innerHTML = '<button data-v="issues">✓ Check</button><button data-v="templates">📄 Templates</button>';
    tabs.querySelectorAll("button").forEach((b) => {
      if (b.dataset.v === (st.view === "form" ? "templates" : st.view)) b.classList.add("on");
      b.onclick = () => { st.view = b.dataset.v; st.tpl = null; renderPanel(); };
    });
    p.appendChild(tabs);
    if (st.view === "issues") renderIssues(p);
    else if (st.view === "templates") renderTemplates(p);
    else renderForm(p);
    placePill();
  }

  function contextSnippet(model, i) {
    const t = model.text;
    if (i.start === i.end) {
      const pre = t.slice(Math.max(0, i.start - 24), i.start).replace(/\n/g, " ");
      return 'after “…' + esc(pre) + '” → add <b>' + esc(i.replacement.trim() ? i.replacement : "␣") + "</b>";
    }
    const shown = i.text.replace(/\n/g, " ");
    if (i.replacement === "") return "<s>" + esc(shown) + "</s> → <b>(remove)</b>";
    return "<s>" + esc(shown) + "</s> → <b>" + esc(i.replacement) + "</b>";
  }
  const TAGNAME = { spelling: "Spelling", grammar: "Grammar", punctuation: "Punct.", style: "Style", tip: "Tip" };

  function renderIssues(p) {
    p = p || ui.panel; if (!p) return;
    const old = p.querySelector("[data-issues]"); if (old) old.remove();
    const wrap = document.createElement("div"); wrap.setAttribute("data-issues", "1"); wrap.style.cssText = "display:flex;flex-direction:column;min-height:0;flex:1";
    const { model, list, pending } = issuesFor(st.editor, true, false);
    const waiting = hasPending(pending);
    if (waiting) requestLookup(pending).then(() => { if (st.open && st.view === "issues") renderIssues(); else { st.ver = ""; scheduleCount(50); } });
    const counted = list.filter(isCountable), fixable = list.filter(isFixable), styleOnes = list.filter((i) => i.type === "style");
    st.count = counted.length; updateBadge(); paintHighlights(model, list);
    const bar = document.createElement("div"); bar.className = "bar";
    bar.innerHTML = '<button class="btn pri" data-a="all" ' + (fixable.length ? "" : "disabled") + ">Fix all (" + fixable.length + ")</button>" +
      '<button class="btn" data-a="polish" ' + (fixable.length + styleOnes.length ? "" : "disabled") + ">\u2728 Polish all (" + (fixable.length + styleOnes.length) + ")</button>" +
      '<button class="btn" data-a="copy">Copy text</button>';
    bar.onclick = (e) => {
      const b = e.target.closest("button"); if (!b || b.disabled) return;
      const a = b.dataset.a;
      if (a === "all") fixAll(false); else if (a === "polish") fixAll(true);
      else if (a === "copy") copyCorrected();
    };
    wrap.appendChild(bar);
    const box = document.createElement("div"); box.className = "list";
    if (!model.text.trim()) box.innerHTML = '<div class="empty">Nothing to check yet<small>Type your email, then press Check.</small></div>';
    else if (!list.length) box.innerHTML = waiting ? '<div class="empty" style="color:#667085">Checking\u2026</div>' : '<div class="empty">\u2713 No issues found<small>Spelling, grammar, capitals and punctuation look good.</small></div>';
    else {
      if (!counted.length && !waiting) { const ok = document.createElement("div"); ok.className = "empty"; ok.style.padding = "14px 16px 8px"; ok.innerHTML = '\u2713 No errors found<small>Only optional tips below.</small>'; box.appendChild(ok); }
      list.forEach((i) => {
        const row = document.createElement("div"); row.className = "it"; row.setAttribute("data-testid", "snap-issue");
        const manual = !!i.manual;
        const body = manual ? '<div class="ch">' + esc(i.message) + "</div>" : '<div class="ch">' + contextSnippet(model, i) + '</div><div class="m">' + esc(i.message) + "</div>";
        row.innerHTML = '<span class="tag t-' + i.type + '">' + TAGNAME[i.type] + '</span><div class="txt">' + body + '<div class="alts" style="display:none"></div></div>' +
          '<div class="acts">' + (manual ? "" : '<button class="mini fix">Fix</button>') + (i.dict ? '<button class="mini add" title="Never flag this word again">Add</button>' : "") + '<button class="mini ign">Ignore</button></div>';
        row.querySelector(".txt").onclick = () => { if (i.start === i.end && manual) { selectRange(st.editor, { start: Math.max(0, i.start - 1), end: i.start + 1, text: model.text.slice(Math.max(0, i.start - 1), i.start + 1) }); } else selectRange(st.editor, i); };
        const fx = row.querySelector(".fix"); if (fx) fx.onclick = () => { applyIssue(st.editor, i); setTimeout(() => { renderIssues(); }, 60); };
        const ad = row.querySelector(".add"); if (ad) ad.onclick = () => { S.userWords.add(i.text.toLowerCase()); storageSet({ userWords: Array.from(S.userWords) }); renderIssues(); };
        row.querySelector(".ign").onclick = () => { st.ignored.add(i.type + "|" + i.text + "|" + i.replacement); renderIssues(); };
        if (i.alts && i.alts.length) {
          const al = row.querySelector(".alts"); al.style.display = "block"; al.appendChild(document.createTextNode("Other:"));
          i.alts.forEach((a) => { const b = document.createElement("button"); b.textContent = a; b.onclick = () => { applyIssue(st.editor, Object.assign({}, i, { replacement: a })); setTimeout(() => renderIssues(), 60); }; al.appendChild(b); });
        }
        box.appendChild(row);
      });
    }
    wrap.appendChild(box);
    const foot = document.createElement("div"); foot.className = "foot";
    foot.textContent = waiting ? "Checking spelling\u2026" : styleOnes.length ? "Purple \u2018Style\u2019 suggestions are optional \u2013 they are applied only by Polish." : "Tip: click a suggestion to highlight it in your email.";
    wrap.appendChild(foot);
    p.appendChild(wrap);
    placePill();
  }

  // Fix everything; repeats up to 4 times because one fix can reveal the next (e.g. "heloo" -> "Hello" -> comma).
  let fixing = false;
  async function fixAll(withStyle) {
    if (fixing || !st.editor) return;
    fixing = true; let total = 0;
    try {
      for (let pass = 0; pass < 8; pass++) {
        const { list } = await resolveIssues(st.editor, withStyle, false);
        const todo = list.filter((i) => isFixable(i) || (withStyle && i.type === "style" && !i.manual));
        if (!todo.length) break;
        const n = applyList(st.editor, todo); total += n;
        if (!n) break;
        await new Promise((r) => setTimeout(r, 130));
      }
    } finally { fixing = false; }
    st.ver = ""; refreshCount(); if (st.open && st.view === "issues") renderIssues();
    toast(total ? "Fixed " + total + (total === 1 ? " issue" : " issues") : "Nothing to fix");
  }
  function doPolish() { if (st.editor) fixAll(true); }
  async function copyCorrected() {
    const { model, list } = await resolveIssues(st.editor, true, false);
    const out = window.SnapCheck.applyAll(model.text, list);
    copyText(out, "Corrected text copied \u2013 paste it with Ctrl+V");
  }
  function copyText(text, msg) {
    const done = () => toast(msg);
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch (e) { fallback(); }
    function fallback() {
      const ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;left:-9999px;top:0";
      document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) {} ta.remove();
    }
  }

  // ---- templates
  function categories() { const c = ["All"]; S.templates.forEach((t) => { if (t.category && !c.includes(t.category)) c.push(t.category); }); return c; }
  function renderTemplates(p) {
    const srch = document.createElement("div"); srch.className = "srch";
    srch.innerHTML = '<input type="text" placeholder="Search templates (refund, images, pickup…)" data-testid="snap-search">';
    const input = srch.querySelector("input"); input.value = st.q;
    p.appendChild(srch);
    const chips = document.createElement("div"); chips.className = "chips";
    categories().forEach((c) => { const b = document.createElement("button"); b.className = "chip" + (st.cat === c ? " on" : ""); b.textContent = c; b.onclick = () => { st.cat = c; renderPanel(); }; chips.appendChild(b); });
    p.appendChild(chips);
    const box = document.createElement("div"); box.className = "list"; p.appendChild(box);
    const fill = () => {
      box.innerHTML = "";
      const q = st.q.trim().toLowerCase();
      const items = S.templates.filter((t) => (st.cat === "All" || t.category === st.cat) && (!q || (t.title + " " + t.category + " " + t.body).toLowerCase().includes(q)));
      if (!items.length) { box.innerHTML = '<div class="empty" style="color:#667085">No template found<small>Add your own from the extension’s “Manage templates” page.</small></div>'; return; }
      items.forEach((t) => {
        const d = document.createElement("div"); d.className = "tp"; d.setAttribute("data-testid", "snap-tpl");
        d.innerHTML = '<div><span class="n">' + esc(t.title) + '</span><span class="c">' + esc(t.category || "") + '</span></div><div class="p">' + esc(t.body.replace(/\{\{[^}]+\}\}/g, "…").replace(/\n+/g, " ")) + "</div>";
        d.onclick = () => openForm(t);
        box.appendChild(d);
      });
    };
    input.oninput = () => { st.q = input.value; fill(); };
    fill();
    setTimeout(() => { try { input.focus(); } catch (e) {} }, 30);
  }

  function detectGreeting() {
    const t = buildModel(st.editor).text;
    const m = /^\s*(dear|hi|hello|hey)\s+([^\n,]{1,60}?)\s*[,\n]/i.exec(t + "\n");
    return m ? m[2].trim() : null;
  }
  function openForm(t) {
    const g = detectGreeting();
    st.tpl = t; st.view = "form";
    st.form = { name: g || "", order: "", agent: S.settings.agent || "", greet: !g, signoff: !!S.settings.signoff, hadGreeting: !!g, extra: {} };
    renderPanel();
  }
  function cap1(x) { return x.charAt(0).toUpperCase() + x.slice(1); }
  const EXTRA_LABELS = { phone: "phone number", courier: "courier name", tracking: "tracking number", ticket: "ticket number", suborder: "suborder number", documents: "documents received", subject: "order / item", address: "new address", date: "date", feedbacktype: "suggestion / feedback", amount: "amount", deliverydate: "delivery date", refunddate: "refund date", utr: "UTR / ARN number", purchasedate: "purchase date", returncondition: "condition", promo: "promo code", promovalue: "promo value", email: "registered email ID", mobile: "registered mobile number", issue: "issue", action: "required action", item: "item name", refno: "reference number" };
  const EXTRA_HINTS = { documents: "e.g. item images / courier receipt / octroi receipt / tracking details", feedbacktype: "suggestion or feedback", returncondition: "e.g. in used condition / as damaged / as defective / as different from what we delivered", date: "DD-MMM-YY", deliverydate: "DD-MMM-YY", refunddate: "DD-MM-YY", purchasedate: "DD-MM-YY", phone: "e.g. +9180********" };
  function extraKeys(t) {
    const out = [], re = /\{\{(\w+)\}\}/g; let m;
    while ((m = re.exec(t.body))) { if (!["name", "order", "agent"].includes(m[1]) && !out.includes(m[1])) out.push(m[1]); }
    return out;
  }
  function renderTemplate(t, f) {
    const name = f.name.trim() || "Customer";
    const agent = f.agent.trim();
    let body = t.body.replace(/\{\{name\}\}/g, name).replace(/\{\{order\}\}/g, f.order.trim() ? "order ID " + f.order.trim() : "your order").replace(/\{\{agent\}\}/g, agent || "Snapdeal Customer Support");
    body = body.replace(/\{\{(\w+)\}\}/g, (all, k) => ((f.extra && f.extra[k] || "").trim() || "[" + (EXTRA_LABELS[k] || k) + "]"));
    const parts = [];
    if (f.greet) parts.push(t.greeting || ("Dear " + name + ","));
    parts.push(body);
    if (f.signoff) parts.push("Regards,\n" + (agent ? agent + "\nSnapdeal Customer Support" : "Snapdeal Customer Support"));
    return parts.join("\n\n");
  }
  function renderForm(p) {
    const t = st.tpl, f = st.form; if (!t || !f) { st.view = "templates"; return renderPanel(); }
    const form = document.createElement("div"); form.className = "form";
    form.innerHTML =
      '<div style="font:700 14px Arial,sans-serif">' + esc(t.title) + "</div>" +
      '<div class="row"><div><label>Customer name</label><input type="text" data-k="name" placeholder="e.g. Rahul Sharma"></div>' +
      '<div><label>Order ID (optional)</label><input type="text" data-k="order" placeholder="e.g. 1234567890"></div></div>' +
      extraKeys(t).map((k) => '<label>' + esc(cap1(EXTRA_LABELS[k] || k)) + ' (optional)</label><input type="text" data-x="' + esc(k) + '" placeholder="' + esc(EXTRA_HINTS[k] || "leave blank to fill later") + '">').join("") +
      '<label>Your name (used in sign-off)</label><input type="text" data-k="agent" placeholder="e.g. Harshith">' +
      '<label class="ck"><input type="checkbox" data-c="greet"> Add greeting “Dear …,”' + (f.hadGreeting ? " (greeting already in your email)" : "") + "</label>" +
      '<label class="ck"><input type="checkbox" data-c="signoff"> Add sign-off (Regards, …)</label>' +
      '<div class="prev" data-testid="snap-preview"></div>';
    p.appendChild(form);
    const prev = form.querySelector(".prev");
    const upd = () => { prev.textContent = renderTemplate(t, f); };
    form.querySelectorAll("input[data-k]").forEach((i) => { i.value = f[i.dataset.k]; i.oninput = () => { f[i.dataset.k] = i.value; upd(); }; });
    form.querySelectorAll("input[data-x]").forEach((i) => { i.value = f.extra[i.dataset.x] || ""; i.oninput = () => { f.extra[i.dataset.x] = i.value; upd(); }; });
    form.querySelectorAll("input[data-c]").forEach((i) => { i.checked = !!f[i.dataset.c]; i.onchange = () => { f[i.dataset.c] = i.checked; upd(); }; });
    upd();
    const btns = document.createElement("div"); btns.className = "btns";
    btns.innerHTML = '<button class="btn pri" data-a="ins" data-testid="snap-insert">Insert at cursor</button><button class="btn" data-a="rep">Replace all</button><button class="btn" data-a="copy">Copy</button><button class="btn" data-a="back">← Back</button>';
    btns.onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const text = renderTemplate(t, f);
      if (b.dataset.a === "back") { st.view = "templates"; st.tpl = null; renderPanel(); return; }
      if (b.dataset.a === "copy") { copyText(text, "Template copied – paste it with Ctrl+V"); return; }
      if (f.agent && f.agent !== S.settings.agent) { S.settings.agent = f.agent; storageSet({ settings: S.settings }); }
      const ok = await insertText(st.editor, text, st.saved, b.dataset.a === "rep");
      if (ok) { toast("Template inserted"); closePanel(); setTimeout(refreshCount, 150); }
      else { copyText(text, "Couldn’t insert here – template copied, press Ctrl+V"); }
    };
    p.appendChild(btns);
  }

  // ------------------------------------------------------------------ focus tracking
  function deepActive() {
    let a = document.activeElement;
    while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
    return a;
  }
  function editableFrom(el) {
    while (el && el.nodeType !== 1) el = el.parentElement;
    if (!el) return null;
    if (el.closest && el.closest("[data-snap-ignore]")) return null;
    let ed = null;
    if (el.tagName === "TEXTAREA") { if (el.readOnly || el.disabled) return null; ed = el; }
    else if (document.designMode === "on") ed = document.body;
    else if (el.isContentEditable) { ed = el; while (ed.parentElement && ed.parentElement.isContentEditable) ed = ed.parentElement; }
    if (!ed) return null;
    const r = ed.getBoundingClientRect();
    if (r.height < 36 || r.width < 120) return null;
    return ed;
  }
  function selectionEditable() {
    try {
      const sel = document.getSelection();
      if (sel && sel.rangeCount && sel.anchorNode) { const e = editableFrom(sel.anchorNode); if (e) return e; }
    } catch (e) {}
    return null;
  }
  function findEditorFromEvent(e) {
    const path = e && e.composedPath ? e.composedPath() : [];
    for (const n of path.slice(0, 12)) { if (n && n.nodeType === 1) { const ed = editableFrom(n); if (ed) return ed; } }
    return editableFrom(deepActive()) || selectionEditable();
  }

  // ---- diagnostics (read by the popup so it is easy to see what the extension found on a page)
  let lastDiag = 0;
  function diag(extra) {
    const now = Date.now();
    if (now - lastDiag < 400 && !(extra && extra.force)) return;
    lastDiag = now;
    try {
      const key = topHost() + "|" + (window === window.top ? "top" : (location.hostname + location.pathname).slice(0, 60));
      chrome.storage.local.get(["diag"], (r) => {
        if (chrome.runtime.lastError) return;
        const d = (r && r.diag) || {};
        d[key] = Object.assign({ t: now, top: window === window.top, url: location.href.slice(0, 90), designMode: document.designMode, editor: !!st.editor, enabled: siteAllowed() }, d[key] && d[key].click ? { click: d[key].click } : {}, extra || {});
        const keys = Object.keys(d).sort((a, b) => d[b].t - d[a].t).slice(0, 25);
        const out = {}; keys.forEach((k) => (out[k] = d[k]));
        chrome.storage.local.set({ diag: out });
      });
    } catch (e) {}
  }
  function describe(el) {
    if (!el || el.nodeType !== 1) return "";
    return el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "") +
      (el.isContentEditable ? " [contenteditable]" : "") + (el.getRootNode && el.getRootNode() !== document ? " [in shadow DOM]" : "");
  }

  function activate(ed) {
    if (!ed) return;
    if (ed !== st.editor) { closePanel(); clearHighlights(); st.editor = ed; st.count = 0; st.ver = ""; }
    buildPill(); placePill(); scheduleCount(200); diag({ editor: true, editorDesc: describe(ed) });
  }
  function onFocusIn(e) {
    if (!siteAllowed()) return;
    const ed = findEditorFromEvent(e);
    if (ed) activate(ed);
  }
  function onPointer(e) {
    if (!siteAllowed()) return;
    const ed = findEditorFromEvent(e);
    if (ed) { activate(ed); return; }
    const t = (e.composedPath && e.composedPath()[0]) || e.target;
    diag({ click: describe(t && t.nodeType === 1 ? t : t && t.parentElement), editor: !!st.editor });
  }
  let cntTimer = null;
  function scheduleCount(ms) { clearTimeout(cntTimer); cntTimer = setTimeout(refreshCount, ms || 700); }
  function refreshCount() {
    if (!st.editor || !st.editor.isConnected) return;
    const model = buildModel(st.editor);
    const ver = model.text;
    if (st.open && st.view === "issues") { if (ver !== st.ver) { st.ver = ver; renderIssues(); } return; }
    if (!S.settings.liveCount) return;
    if (ver === st.ver) return; st.ver = ver;
    const { list, pending, model: mdl } = issuesFor(st.editor, false, true);
    st.count = list.filter(isCountable).length; updateBadge(); paintHighlights(mdl, list);
    if (hasPending(pending)) requestLookup(pending).then(() => { st.ver = ""; scheduleCount(50); });
  }
  function onInput(e) {
    if (!st.editor) return;
    const t = (e.composedPath && e.composedPath()[0]) || e.target;
    if (t && (t === st.editor || (st.editor.contains && st.editor.contains(t)))) scheduleCount(700);
  }
  function onKey(e) {
    if (!siteAllowed()) return;
    if (e.key === "Escape" && st.open) { closePanel(); return; }
    if (e.altKey && e.shiftKey && (e.code === "KeyG" || e.code === "KeyT")) {
      if (!st.editor) { const ed = findEditorFromEvent(e); if (ed) activate(ed); }
      if (!st.editor) { toast("No email box found here \u2013 click inside the email body first"); return; }
      e.preventDefault(); e.stopPropagation();
      saveSelection(); togglePanel(e.code === "KeyG" ? "issues" : "templates");
    }
  }
  function applyEnabled() {
    if (!siteAllowed()) hideAll(); else updateBadge();
  }

  document.addEventListener("focusin", onFocusIn, true);
  document.addEventListener("focus", onFocusIn, true);
  document.addEventListener("mousedown", onPointer, true);
  document.addEventListener("click", onPointer, true);
  document.addEventListener("keyup", (e) => { if (!st.editor && siteAllowed()) { const ed = findEditorFromEvent(e); if (ed) activate(ed); } }, true);
  document.addEventListener("input", onInput, true);
  document.addEventListener("keydown", onKey, true);
  window.addEventListener("scroll", () => placePill(), true);
  window.addEventListener("resize", () => placePill());
  setInterval(() => { if (st.editor) { placePill(); if (!st.open) scheduleCount(50); } else if (siteAllowed()) { const a = editableFrom(deepActive()); if (a) activate(a); } }, 800);
  storageGet(() => {
    applyEnabled();
    diag({ force: true, loaded: true });
    const a = siteAllowed() && (editableFrom(deepActive()) || (document.designMode === "on" ? editableFrom(document.body) : null));
    if (a) activate(a);
  });
})();
