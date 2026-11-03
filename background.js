/* Snapdeal Writing Assistant - background worker. Holds the offline dictionary so web pages stay light.
 * It only answers "is this word spelt right?" questions from the extension's own content scripts. */
importScripts("speller.js");

let speller = null, loading = null;
function getSpeller() {
  if (speller) return Promise.resolve(speller);
  if (!loading) {
    loading = fetch(chrome.runtime.getURL("words.txt")).then((r) => r.text()).then((t) => { speller = self.SnapSpell.create(t); return speller; })
      .catch((e) => { loading = null; throw e; });
  }
  return loading;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== "snap-lookup") return;
  getSpeller().then((sp) => {
    const out = { spell: {}, common: {} };
    (msg.spell || []).slice(0, 300).forEach((w) => { out.spell[w] = sp.spell(w); });
    (msg.common || []).slice(0, 300).forEach((w) => { out.common[w] = sp.common(w); });
    sendResponse(out);
  }).catch(() => sendResponse(null));
  return true;   // async response
});
