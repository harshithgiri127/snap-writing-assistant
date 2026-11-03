const DEFAULTS = { enabled: true, liveCount: true, sites: "", agent: "", signoff: false };
const $ = (id) => document.getElementById(id);
let settings = Object.assign({}, DEFAULTS);
function flash() { $("saved").textContent = "Saved ✓"; clearTimeout(flash.t); flash.t = setTimeout(() => ($("saved").textContent = ""), 1400); }
function save() {
  settings.enabled = $("enabled").checked;
  settings.liveCount = $("liveCount").checked;
  settings.signoff = $("signoff").checked;
  settings.agent = $("agent").value.trim();
  settings.sites = $("sites").value;
  chrome.storage.local.set({ settings }, flash);
}
chrome.storage.local.get(["settings"], (r) => {
  settings = Object.assign({}, DEFAULTS, (r && r.settings) || {});
  $("enabled").checked = !!settings.enabled;
  $("liveCount").checked = !!settings.liveCount;
  $("signoff").checked = !!settings.signoff;
  $("agent").value = settings.agent || "";
  $("sites").value = settings.sites || "";
  ["enabled", "liveCount", "signoff"].forEach((id) => $(id).addEventListener("change", save));
  ["agent", "sites"].forEach((id) => $(id).addEventListener("input", () => { clearTimeout(save.t); save.t = setTimeout(save, 350); }));
});
$("manage").addEventListener("click", () => { chrome.runtime.openOptionsPage(); window.close(); });

// ---- page diagnostics: shows whether the extension ran on the current tab and what it found
function esc(s) { return String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])); }
function runDiag() {
  const box = $("diag");
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0]; let host = "";
    try { host = new URL(tab.url).hostname; } catch (e) {}
    if (!host) { box.textContent = "Open the Kapture tab, then open this popup again."; return; }
    chrome.storage.local.get(["diag"], (r) => {
      const d = (r && r.diag) || {};
      const rows = Object.keys(d).filter((k) => k.split("|")[0] === host && Date.now() - d[k].t < 6 * 3600 * 1000).map((k) => d[k]);
      if (!rows.length) {
        box.innerHTML = '<span class="no">Extension has not run on this page (' + esc(host) + ').</span><br>1) Refresh the Kapture tab (F5) and open this popup again.<br>2) Still empty? Your company Chrome policy may block extensions on this site \u2013 tell Harshith / IT.';
        return;
      }
      box.innerHTML = '<span class="ok">\u2713 Extension is running on ' + esc(host) + "</span> (" + rows.length + " frame" + (rows.length > 1 ? "s" : "") + ")" +
        rows.map((x) => "<hr>" + (x.top ? "Main page" : "Frame") + ": " + (x.enabled ? "enabled" : '<span class="no">disabled by settings</span>') + "<br>" +
          "Email box found: " + (x.editor ? '<span class="ok">yes</span> ' + esc(x.editorDesc || "") : '<span class="no">not yet</span> \u2013 click inside the email body') +
          (x.click ? "<br>Last click was on: " + esc(x.click) : "")).join("");
    });
  });
}
$("diag").parentElement.addEventListener("toggle", (e) => { if (e.target.open) runDiag(); });
