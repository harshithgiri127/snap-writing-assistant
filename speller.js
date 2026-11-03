/* Snapdeal Writing Assistant - dictionary lookups (runs in the extension's background worker, or in node for tests).
 * words.txt = one lowercase word per line, most common words first (SCOWL word lists).            */
(function (root) {
  "use strict";
  const COMMON_LIMIT = 40194;           // words before this index are "common everyday words"
  const EXTRA = ("polybag polybags barcode barcodes neft ifsc ekart upi cod ndr rto awb invoice invoices undertaking snapshots snapshot app apps login logins logout signup signin online offline website websites webpage email emails " +
    "inbox ok okay hi hey sms otp upi emi cod awb sku supc pdp rto ofd ndr kyc imei gst mrp url urls faq faqs " +
    "snapdeal whatsapp paytm phonepe gpay flipkart amazon myntra meesho google youtube instagram facebook " +
    "refund refunds refunded refunding prepaid postpaid cashback unboxing pincode pincodes courier couriers " +
    "delhivery ekart bluedart xpressbees shadowfax ecom dtdc wallet wallets netbanking checkout wishlist " +
    "pickup pickups dropoff reschedule rescheduled rescheduling reattempt reattempted undelivered " +
    "unserviceable nonreturnable returnable replaceable resolvable escalate escalated escalation escalations " +
    "delisted listing listings seller sellers sellerhub feedback timestamps timestamp screenshot screenshots " +
    "namaste sir madam ji ma'am dispatch dispatched dispatching invoice invoices tracking trackable " +
    "mobile mobiles smartphone smartphones laptop laptops headphones earphones earbuds charger chargers " +
    "bluetooth wifi usb hdmi amazon cancelled cancelling cancellations misspelt apologise apologised " +
    "apologising apologize apologized kindly regards thanks thankyou helpline ticketing ticket tickets " +
    "macros macro dispositions disposition callback callbacks voicemail whatsapp telegram gmail outlook " +
    "asap fyi eta btw tbd eod mailto tel ids pdf pdfs jpg jpeg png mp4 xlsx docx csv zip html").split(/\s+/);
  const CONTRACTIONS = new Set(("don't doesn't didn't can't couldn't won't wouldn't shouldn't isn't aren't wasn't weren't " +
    "haven't hasn't hadn't mustn't needn't mightn't shan't i'm i've i'll i'd you're you've you'll you'd we're we've " +
    "we'll we'd they're they've they'll they'd he's she's it's that's there's here's what's who's let's how's where's " +
    "when's why's ma'am o'clock y'all").split(/\s+/));

  function edits1(w) {
    const out = new Set(), L = "abcdefghijklmnopqrstuvwxyz";
    for (let i = 0; i <= w.length; i++) {
      const a = w.slice(0, i), b = w.slice(i);
      if (b) out.add(a + b.slice(1));
      if (b.length > 1) out.add(a + b[1] + b[0] + b.slice(2));
      for (let k = 0; k < 26; k++) { const c = L[k]; if (b) out.add(a + c + b.slice(1)); out.add(a + c + b); }
    }
    out.delete(w);
    return out;
  }

  function create(wordsText, userWords) {
    const rank = new Map();
    wordsText.split("\n").forEach((w, i) => { if (w) rank.set(w, i); });
    EXTRA.forEach((w) => { if (!rank.has(w)) rank.set(w, 60000); });
    const user = new Set(userWords || []);
    const has = (w) => rank.has(w) || user.has(w);

    function known(w) {
      if (has(w)) return true;
      if (w.indexOf("'") >= 0) {
        if (CONTRACTIONS.has(w)) return true;
        if (/'s$/.test(w) && has(w.slice(0, -2))) return true;
        return /'(s|re|ve|ll|d|t)$/.test(w);           // unknown contraction shape: do not flag
      }
      const L = w.length;
      // simple inflections of known words
      if (/s$/.test(w) && has(w.slice(0, -1))) return true;
      if (/es$/.test(w) && has(w.slice(0, -2))) return true;
      if (/ies$/.test(w) && has(w.slice(0, -3) + "y")) return true;
      if (/ed$/.test(w) && (has(w.slice(0, -2)) || has(w.slice(0, -1)) || (w[L - 3] === w[L - 4] && has(w.slice(0, -3))))) return true;
      if (/ing$/.test(w) && (has(w.slice(0, -3)) || has(w.slice(0, -3) + "e") || (w[L - 4] === w[L - 5] && has(w.slice(0, -4))))) return true;
      if (/ly$/.test(w) && has(w.slice(0, -2))) return true;
      if (/er$/.test(w) && (has(w.slice(0, -2)) || has(w.slice(0, -1)))) return true;
      if (/ment$/.test(w) && has(w.slice(0, -4))) return true;
      if (/ness$/.test(w) && has(w.slice(0, -4))) return true;
      if (/^(un|re|non|pre|dis|mis)/.test(w)) { const m = w.match(/^(un|re|non|pre|dis|mis)(.+)$/); if (m && m[2].length >= 4 && has(m[2])) return true; }
      // compound of two real words (pickup, checkout, ...)
      for (let i = 5; i <= L - 5; i++) if (has(w.slice(0, i)) && has(w.slice(i))) return true;
      return false;
    }

    function suggest(w) {
      const cands = [];
      const push = (set, d) => { for (const c of set) if (rank.has(c)) cands.push({ c, d, r: rank.get(c) }); };
      const e1 = edits1(w);
      push(e1, 1);
      if (!cands.length && w.length >= 5) {
        const seen = new Set();
        for (const a of e1) for (const b of edits1(a)) { if (seen.has(b) || e1.has(b)) continue; seen.add(b); if (rank.has(b)) cands.push({ c: b, d: 2, r: rank.get(b) }); }
      }
      if (!cands.length) return null;
      cands.sort((x, y) => x.d - y.d || (y.c[0] === w[0]) - (x.c[0] === w[0]) || x.r - y.r);
      const uniq = []; for (const x of cands) if (!uniq.includes(x.c)) uniq.push(x.c);
      return { s: uniq[0], alts: uniq.slice(1, 4), d: cands.find((x) => x.c === uniq[0]).d };
    }

    return {
      // null = fine (or unknown with no close match - never flagged), {s, alts} = misspelt
      spell(w) {
        w = String(w).toLowerCase();
        if (w.length > 24) return null;            // ids, links, pasted junk - never flag, never search
        if (known(w)) return null;
        return suggest(w);
      },
      common(w) { const r = rank.get(String(w).toLowerCase()); return r !== undefined && r < COMMON_LIMIT; },
      setUserWords(arr) { user.clear(); (arr || []).forEach((x) => user.add(x)); }
    };
  }

  const api = { create };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SnapSpell = api;
})(typeof self !== "undefined" ? self : this);
