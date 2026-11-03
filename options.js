const $ = (id) => document.getElementById(id);
let templates = [], cur = null;
const uid = () => "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function msg(t) { $("msg").textContent = t; clearTimeout(msg.t); msg.t = setTimeout(() => ($("msg").textContent = ""), 1800); }
function persist(cb) { chrome.storage.local.set({ templates, tplVersion: SnapTemplates.version }, cb); }
function renderList() {
  const box = $("list"); box.innerHTML = "";
  templates.forEach((t) => {
    const d = document.createElement("div"); d.className = "li" + (cur === t.id ? " on" : "");
    d.innerHTML = "<span></span><b></b>"; d.querySelector("span").textContent = t.category || "General"; d.querySelector("b").textContent = t.title;
    d.onclick = () => { cur = t.id; show(); renderList(); };
    box.appendChild(d);
  });
}
function show() {
  const t = templates.find((x) => x.id === cur);
  $("empty").style.display = t ? "none" : "block"; $("form").style.display = t ? "block" : "none";
  if (!t) return;
  $("title").value = t.title; $("cat").value = t.category || ""; $("body").value = t.body;
}
function load() {
  chrome.storage.local.get(["templates", "tplVersion"], (r) => {
    if (r && Array.isArray(r.templates) && r.templates.length) {
      if (r.tplVersion !== SnapTemplates.version) { templates = SnapTemplates.merge(r.templates); chrome.storage.local.set({ templates, tplVersion: SnapTemplates.version }); }
      else templates = r.templates;
    } else templates = SnapTemplates.defaults.map((t) => Object.assign({}, t));
    renderList(); show();
  });
}
$("new").onclick = () => { const t = { id: uid(), title: "New template", category: "General", body: "Write your email text here." }; templates.unshift(t); cur = t.id; persist(() => { renderList(); show(); }); };
$("save").onclick = () => {
  const t = templates.find((x) => x.id === cur); if (!t) return;
  t.title = $("title").value.trim() || "Untitled"; t.category = $("cat").value.trim() || "General"; t.body = $("body").value; t.edited = true;
  persist(() => { renderList(); msg("Saved ✓"); });
};
$("dup").onclick = () => { const t = templates.find((x) => x.id === cur); if (!t) return; const c = Object.assign({}, t, { id: uid(), title: t.title + " (copy)" }); templates.unshift(c); cur = c.id; persist(() => { renderList(); show(); }); };
$("del").onclick = () => { if (!confirm("Delete this template?")) return; templates = templates.filter((x) => x.id !== cur); cur = null; persist(() => { renderList(); show(); }); };
$("reset").onclick = () => { if (!confirm("Replace ALL templates with the starter set? Your own templates will be lost.")) return; templates = SnapTemplates.defaults.map((t) => Object.assign({}, t)); cur = null; persist(() => { renderList(); show(); }); };
$("export").onclick = () => {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(templates, null, 2)], { type: "application/json" }));
  a.download = "snap-templates.json"; document.body.appendChild(a); a.click(); a.remove();
};
$("import").onclick = () => $("file").click();
$("file").onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const arr = JSON.parse(rd.result);
      if (!Array.isArray(arr)) throw new Error("not a list");
      const ok = arr.filter((t) => t && typeof t.title === "string" && typeof t.body === "string").map((t) => ({ id: uid(), title: t.title, category: t.category || "General", body: t.body }));
      if (!ok.length) throw new Error("empty");
      templates = ok.concat(templates); persist(() => { renderList(); alert("Imported " + ok.length + " templates."); });
    } catch (err) { alert("This file is not a valid templates file."); }
  };
  rd.readAsText(f); e.target.value = "";
};
load();
