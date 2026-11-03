/* Snapdeal Writing Assistant - offline checker (v2).
 * Everything runs inside the browser. No text is ever sent anywhere.
 * SnapCheck.check(text, opts) -> issues[]  (issues.pending = words still waiting for a dictionary answer)
 *   issue: {start,end,text,replacement,type,message,alts?,manual?,dict?}
 *   type: spelling | grammar | punctuation | style | tip
 *   opts: {style:boolean, skipLineAt:number, spell:(w)=>undefined|null|{s,alts}, common:(w)=>undefined|boolean}
 */
(function (root) {
  "use strict";

  // ---------- word lists ----------
  const SPELL = {
    // typing / common mistakes
    recieve: "receive", recieved: "received", recieving: "receiving", reciept: "receipt", recipt: "receipt",
    recived: "received", recevied: "received", definately: "definitely", definatly: "definitely",
    seperate: "separate", seperately: "separately", occured: "occurred", occurence: "occurrence",
    untill: "until", wich: "which", becuase: "because", becasue: "because", beacuse: "because", bcoz: "because",
    bcz: "because", cuz: "because", coz: "because", beleive: "believe", tomorow: "tomorrow", tommorow: "tomorrow",
    tommorrow: "tomorrow", thier: "their", wierd: "weird", alot: "a lot", infact: "in fact", aswell: "as well",
    eventhough: "even though", atleast: "at least", neccessary: "necessary", necesary: "necessary",
    neccesary: "necessary", accomodate: "accommodate", acommodate: "accommodate", responce: "response",
    resposne: "response", reponse: "response", diffrent: "different", diffirent: "different", differnt: "different",
    guarentee: "guarantee", gaurantee: "guarantee", comming: "coming", geting: "getting", begining: "beginning",
    refering: "referring", refered: "referred", preffered: "preferred", prefered: "preferred", writen: "written",
    writting: "writing", usally: "usually", usualy: "usually", ealier: "earlier", relevent: "relevant",
    // service / e-commerce words
    adress: "address", addres: "address", adresses: "addresses", delievery: "delivery", delivary: "delivery",
    delivry: "delivery", delievered: "delivered", deliverd: "delivered", delieved: "delivered",
    dispach: "dispatch", shiping: "shipping", shippment: "shipment", shipement: "shipment",
    prodcut: "product", prodct: "product", produt: "product", cusotmer: "customer", custmer: "customer",
    costumer: "customer", cutomer: "customer", refudn: "refund", refnd: "refund", rufund: "refund",
    refand: "refund", replacment: "replacement", replacemnt: "replacement", retrun: "return", reutrn: "return",
    inconvinience: "inconvenience", inconvenince: "inconvenience", inconvinient: "inconvenient",
    assistence: "assistance", assitance: "assistance", asistance: "assistance", aplogize: "apologize",
    appology: "apology", sory: "sorry", sorrry: "sorry", regrads: "regards", reagrds: "regards",
    regads: "regards", kindy: "kindly", kindley: "kindly", thankyou: "thank you", thanx: "thanks", thx: "thanks",
    tks: "thanks", thnak: "thank", thnaks: "thanks", pls: "please", plz: "please", plss: "please",
    pleas: "please", pelase: "please", abt: "about", acount: "account", accont: "account", accout: "account",
    paymnet: "payment", payement: "payment", paiment: "payment", transction: "transaction",
    tranasction: "transaction", transcation: "transaction", reqeust: "request", requst: "request",
    reuqest: "request", resoultion: "resolution", compalint: "complaint", informtion: "information",
    infomation: "information", informaton: "information", confrim: "confirm", confim: "confirm",
    procesing: "processing", proccessing: "processing", proccess: "process", procssed: "processed",
    initated: "initiated", intiated: "initiated", initaited: "initiated", credted: "credited",
    schedual: "schedule", scheduel: "schedule", avaiable: "available", availble: "available",
    avialable: "available", availabe: "available", sucessful: "successful", successfull: "successful",
    succesful: "successful", sucessfully: "successfully", succesfully: "successfully",
    immediatly: "immediately", imediately: "immediately", immedietly: "immediately", immidiately: "immediately",
    mesage: "message", mesaage: "message", messge: "message", emial: "email", ordr: "order", oder: "order",
    damge: "damage", damged: "damaged", damagd: "damaged", dameged: "damaged", defactive: "defective",
    pakage: "package", packge: "package", packeging: "packaging", packging: "packaging",
    courrier: "courier", coureir: "courier", couriar: "courier", atempt: "attempt", warrenty: "warranty",
    warrany: "warranty", escalte: "escalate", gud: "good", fone: "phone", detials: "details", wil: "will",
    // typing swaps
    teh: "the", hte: "the", adn: "and", yuo: "you", yoru: "your", jsut: "just", knwo: "know",
    wnat: "want", waht: "what", taht: "that", u: "you", ur: "your",
    // missing apostrophes
    cant: "can't", dont: "don't", wont: "won't", doesnt: "doesn't", didnt: "didn't", isnt: "isn't",
    wasnt: "wasn't", arent: "aren't", werent: "weren't", couldnt: "couldn't", shouldnt: "shouldn't",
    wouldnt: "wouldn't", havent: "haven't", hasnt: "hasn't", hadnt: "hadn't", im: "I'm", ive: "I've",
    youre: "you're", theyre: "they're", weve: "we've", youve: "you've", thats: "that's", whats: "what's",
    // proper names, days, months, places, acronyms
    snapdeal: "Snapdeal", kapture: "Kapture", whatsapp: "WhatsApp", paytm: "Paytm", phonepe: "PhonePe",
    flipkart: "Flipkart", google: "Google", india: "India", delhi: "Delhi", mumbai: "Mumbai", gurugram: "Gurugram",
    gurgaon: "Gurgaon", noida: "Noida", bangalore: "Bangalore", bengaluru: "Bengaluru", chennai: "Chennai",
    kolkata: "Kolkata", hyderabad: "Hyderabad", pune: "Pune", jaipur: "Jaipur", lucknow: "Lucknow",
    monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday", thursday: "Thursday",
    friday: "Friday", saturday: "Saturday", sunday: "Sunday", january: "January", february: "February",
    april: "April", june: "June", july: "July", september: "September", october: "October",
    november: "November", december: "December",
    otp: "OTP", upi: "UPI", sms: "SMS", emi: "EMI", awb: "AWB", gst: "GST", mrp: "MRP", faq: "FAQ", faqs: "FAQs", url: "URL"
  };
  const KEEP_LOWER = new Set(["iphone", "ipad", "ipod", "ios", "imac", "macos", "ebay", "eg", "ie", "etc", "asap"]);
  const ODD_OK = new Set(["iPhone", "iPad", "iPod", "iOS", "iMac", "eBay", "macOS", "iCloud", "iTunes", "eMI", "eKart", "ePay", "eCommerce", "eSIM", "mAh", "kWh", "dB"]);
  const ABBREV = new Set(["e.g", "i.e", "etc", "vs", "no", "mr", "mrs", "ms", "dr", "approx", "st", "sr", "jr", "rs", "inc", "ltd", "pvt", "co", "viz", "cf", "est"]);
  const ACRONYMS = new Set(("OTP UPI COD EMI AWB SKU SUPC PDP RTO OFD UD ED CX IVR FAQ FAQS ID IDS UTR IFSC PIN GST MRP URL PNR SMS CC BCC PS NA OK " +
    "KYC IMEI EOD TAT SLA NPR QCF WPD CIP DSQC DRTS DTSS PKT LMS KM QA CMN SF OJT HOD VOC CSAT NEFT RTGS IMPS ATM POS EDI PAN " +
    "UK USA US UAE PDF CSV XLS XLSX DOC DOCX PPT PPTX JPG PNG GIF MP4 AM PM IST EST PST GMT USB HDMI LED LCD TV AC DC UPS PC " +
    "SIM LTE WIFI GPS HR IT ROI KPI SOP RCA CRM ERP API FSN MSN MOQ HSN ASIN DOA RPI IB DDN BLR LOB AHT NPS SD SDF SLAs FIFO FY " +
    "AWBS SMSES OTPS COD IVRS FNDR UDH RFV WFH WFM VOIP GRN PO MIS SS TL").split(/\s+/));
  const AMBIG_CAPS = new Set(["US", "IT", "AM", "NO", "OK"]);
  const A_EXC = /^(uni|use|usu|usa|uti|uro|euro|one|once|ubi|ura|ufo)/i;
  const A_WORDS = new Set(["unique","uniquely","union","unions","unit","units","united","uniform","uniforms","unified","universal","universally","universe","university","universities","unilateral","unisex","use","used","user","users","usage","useful","useless","usual","usually","utility","utilities","european","euro","one","once"]);
  const SHOUT_WORDS = new Set("urgent important now please immediately today note warning must required mandatory attention action reply call do not asap kindly thanks thank you your we are is the and to of for this that read check confirm share send dear hello hi sorry regards help refund order delivery pickup return request registered contact soon keep product ready original packaging how have our courier partner will".split(" "));
  const AN_EXC = new Set(["hour", "hours", "hourly", "honest", "honestly", "honour", "honor", "heir"]);
  const NO_REPEAT = new Set(["that", "had", "very", "bye", "no", "yes", "so", "ha", "knock", "well", "boo"]);
  const NAMES_COMMON = new Set(["will", "mark", "may", "rose", "hope", "grace", "bill", "pat", "rob", "jack", "sue", "dawn", "joy", "faith", "amber", "ruby", "pearl", "iris", "lily", "daisy", "violet", "summer", "autumn", "winter", "spring", "bob", "art", "ray", "gene", "jean", "sky", "wade", "bank", "page", "case", "major", "august", "march", "wednesday", "monday", "friday", "customer", "team", "support", "care", "sir", "madam"]);
  const INTRO = "however|therefore|moreover|additionally|furthermore|unfortunately|meanwhile|otherwise|fortunately|finally|firstly|secondly|thirdly|lastly|regardless|sadly|honestly|basically|specifically";
  const WH = "what|why|how|when|where|who|whom|whose|which";
  const AUX = "is|are|was|were|do|does|did|can|could|will|would|should|may|might|have|has|had|shall|am";
  const SUBJ = "you|i|we|it|they|he|she|there|this|that|your|my|the|any|anyone|someone|everyone|these|those|our|his|her";
  const HONOR_FIX = { sar: "sir", ser: "sir", sirr: "sir", sirji: "sir", maam: "madam", madem: "madam", madm: "madam", mdm: "madam", mam: "madam" };
  const GREET_TYPO_SURE = new Set(["helo", "hllo", "hlo", "hellow", "helloo", "heloo", "hallo", "hlw", "hellp", "hrllo", "gello", "hwllo"]);
  const GREET_TYPO_NEXT = new Set(["hall", "hell", "hullo", "hellp"]);
  const HONOR_WORDS = new Set(["sir", "sar", "ser", "sirr", "madam", "maam", "mam", "madem", "madm", "mdm", "team", "customer", "sirs"]);
  const NAME_NEXT = /^(has|have|had|is|are|was|were|will|would|can|could|called|said|ji|sir|madam|who|did|does|do|not|asked|wants|wanted|needs|needed|requested|raised|contacted|informed|confirmed|mentioned|reported|shared|sent|replied|got|gets|get|may|might|should|shall|must)$/i;
  const GREET_RE = /^(dear|hi|hello|hey|greetings|good\s+(?:morning|afternoon|evening)|namaste)\b/i;
  const CLOSE_ONLY = /^(thanks|thank you|many thanks|with thanks|regards|warm regards|best regards|kind regards|with regards|sincerely|yours sincerely|yours faithfully|best wishes|best|all the best|yours truly|thanks and regards|thanks & regards|cheers)[\s,.!]*$/i;
  const CLOSING_RE = /^(thanks|thank you|regards|warm regards|best regards|kind regards|with regards|many thanks|sincerely|yours sincerely|yours faithfully|cheers|best wishes|thanks and regards|thanks & regards|with thanks)\b/i;
  const SENT_START_AFTER_GREET = /^(how|hope|thanks|thank|greetings|good|i|we|please|hows|is|are|hoping|wishing)\b/i;

  const STYLE = [
    [/\b(?:kindly\s+)?do the needful,?\s+(?:asap|as soon as possible)\b/gi, "take the necessary action at the earliest", "Clearer, more natural wording"],
    [/\b(?:kindly\s+)?do the needful\b/gi, "take the necessary action", "Clearer, more natural wording"],
    [/\b(this is|it is|it's) reading (your|the|my|our)\b/gi, "$1 regarding $2", "Did you mean 'regarding'?"],
    [/\bkindly revert( back)?\b/gi, "kindly reply", "'Revert' can confuse customers; 'reply' is clearer"],
    [/\bplease revert( back)?\b/gi, "please reply", "'Revert' can confuse customers; 'reply' is clearer"],
    [/\brevert back\b/gi, "reply", "'Revert back' is redundant"],
    [/\b(return|reply|repeat|refund) back\b/gi, "$1", "'back' is redundant here"],
    [/\bASAP\b/gi, "as soon as possible", "Write it out in full in a customer email"],
    [/\b(?:we are |we're |i am |i'm |am )?sorry for (?:the )?inconvenience(?: caused)?\b/gi, "we apologize for the inconvenience caused", "Standard apology wording"],
    [/\bwanna\b/gi, "want to", "Too informal for email"],
    [/\bgonna\b/gi, "going to", "Too informal for email"],
    [/\bgotta\b/gi, "have to", "Too informal for email"],
    [/\blemme\b/gi, "let me", "Too informal for email"],
    [/\bi want to inform you\b/gi, "we would like to inform you", "More polite"],
    [/\bi want to tell you\b/gi, "we would like to let you know", "More polite"],
    [/\bas per my knowledge\b/gi, "to the best of my knowledge", "Standard phrase"],
    [/\bprepone\b/gi, "reschedule to an earlier time", "'Prepone' is not understood everywhere"],
    [/\bdiscuss about\b/gi, "discuss", "'Discuss' does not need 'about'"],
    [/\bdue to the fact that\b/gi, "because", "Plain English: shorter and clearer"],
    [/\bat this point in time\b/gi, "currently", "Plain English: shorter and clearer"],
    [/\bat such time as\b/gi, "when", "Plain English: shorter and clearer"],
    [/\bin the event that\b/gi, "if", "Plain English: shorter and clearer"],
    [/\bprior to\b/gi, "before", "Plain English: shorter and clearer"],
    [/\bshould you require (?:any )?(?:further |additional )?assistance\b/gi, "if you need further assistance", "Plain English: friendlier wording"],
    [/\bplease acknowledge receipt of\b/gi, "please confirm that you have received", "Plain English: clearer wording"],
    [/\bpending for (verification|approval|review|confirmation|action)\b/gi, "pending $1", "Plain English: 'pending verification', no 'for'"],
    [/\bI am agree\b/g, "I agree", "Grammar"],
    [/\b(we|you|they) (?:are|were) agree\b/gi, "$1 agree", "Grammar: 'agree' is a verb, no 'are' needed"]
  ];

  // ---------- helpers ----------
  function cap(w) { return w.charAt(0).toUpperCase() + w.slice(1); }
  function applyCase(orig, rep) {
    if (!orig) return rep;
    if (orig.length > 1 && orig === orig.toUpperCase() && /[A-Z]/.test(orig) && rep.length > 1 && orig !== "I") return rep.toUpperCase();
    if (orig[0] === orig[0].toUpperCase() && orig[0] !== orig[0].toLowerCase()) return cap(rep);
    return rep;
  }
  function protectedRanges(text) {
    const out = [];
    const re = /(?:https?:\/\/|www\.)\S+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\S*\d\S*|\b[A-Za-z]+(?:\.[A-Za-z]+){2,}\b|\{\{[^}\n]{1,40}\}\}|\[[A-Za-z][^\]\n]{0,60}\]/g;
    let m;
    while ((m = re.exec(text))) out.push([m.index, m.index + m[0].length]);
    return out;
  }
  function inProtected(ranges, s, e) { for (const [a, b] of ranges) { if (s < b && e > a) return true; } return false; }
  function lineAt(lines, pos) { for (const l of lines) if (pos >= l.s && pos <= l.e) return l; return lines[lines.length - 1]; }

  function isQuestion(raw) {
    let b = raw.trim().replace(/^["'(\[“‘]+/, "").replace(/^(hello|hi|hey|dear\s+\S+|good\s+(?:morning|afternoon|evening))\s*[,.!:]?\s+/i, "").toLowerCase();
    if (!b) return false;
    if (new RegExp("^h[a-z]{1,6}[,!.]?\\s+(" + WH + ")\\s+(" + AUX + ")\\b").test(b)) return true;          // "heloo how are you"
    if (new RegExp("^(" + WH + ")\\s+(" + AUX + ")\\b").test(b)) return true;
    if (new RegExp("^(" + WH + ")\\s+(happened|many|much|long|often|about|soon|else|time|come|old|far)\\b").test(b)) return true;
    if (new RegExp("^(" + AUX + ")\\s+(" + SUBJ + ")\\b").test(b)) return true;
    return false;
  }

  // ---------- main ----------
  function check(text, opts) {
    opts = opts || {};
    if (typeof text === "string") text = text.replace(/\u00a0/g, " ");     // non-breaking spaces behave like spaces (same length, offsets unchanged)
    const issues = [];
    const pending = { spell: new Set(), common: new Set() };
    issues.pending = { spell: [], common: [] };
    if (!text || !text.trim()) return issues;
    const spellFn = typeof opts.spell === "function" ? opts.spell : null;
    const commonFn = typeof opts.common === "function" ? opts.common : null;
    const prot = protectedRanges(text);
    const add = (start, end, replacement, type, message, extra) => {
      const manual = extra && extra.manual;
      if (!manual && start === end && replacement === "") return;
      if (!manual && text.slice(start, end) === replacement) return;
      issues.push(Object.assign({ start, end, text: text.slice(start, end), replacement, type, message }, extra || {}));
    };

    // line table
    const lines = [];
    { let pos = 0; for (const ln of text.split("\n")) { lines.push({ s: pos, e: pos + ln.length, t: ln }); pos += ln.length + 1; } }
    const greetLine = (ln) => GREET_RE.test(ln.t.trim()) && ln.t.trim().split(/\s+/).length <= 8;
    const onGreetLine = (pos) => { const l = lineAt(lines, pos); return !!l && greetLine(l); };

    // is `pos` the first word of a sentence?
    const sentenceStart = (pos) => {
      if (runInStarts.has(pos)) return true;
      let i = pos - 1;
      while (i >= 0 && (text[i] === " " || text[i] === "\t" || text[i] === '"' || text[i] === "'" || text[i] === "(" || text[i] === "“")) i--;
      if (i < 0 || text[i] === "\n") return true;
      if (/[.!?]/.test(text[i])) {
        const before = text.slice(Math.max(0, i - 8), i).match(/([A-Za-z.]+)$/);
        if (text[i] === "." && before && ABBREV.has(before[1].replace(/\.$/, "").toLowerCase())) return false;
        return true;
      }
      return false;
    };

    // ===== 0. greeting names: "Dear harshith giri We have ..." =====
    const nameRanges = [], runInStarts = new Set(), greetInfo = [];
    {
      const NOT_NAME = new Set("is are was were the a an and or of to for in on at it this that with be been have has had do does did not no yes nice good great fine ok okay hope how what when where who why can will would should could may might must just very so then than if but because".split(" "));
      const STARTERS = new Set("we our your thank thanks this please while courier greetings i it as since in hope how kindly with you the to are is regarding following apologies sorry unfortunately due once if upon after before there these those that an a at on by for from and but so then".split(" "));
      for (const ln of lines) {
        const g = /^([ \t]*)(dear|hi|hello|hey|good[ \t]+(?:morning|afternoon|evening))\b([ \t]+)(.*)$/i.exec(ln.t);
        if (!g) continue;
        const rest = g[4];
        if (!rest.trim() || SENT_START_AFTER_GREET.test(rest.trim())) continue;
        const base = ln.s + g[1].length + g[2].length + g[3].length;
        const toks = []; const re = /[A-Za-z][A-Za-z'.-]*/g; let m, lastEnd = 0, runIn = null;
        while ((m = re.exec(rest))) {
          const between = rest.slice(lastEnd, m.index);
          if (toks.length && !/^[ \t]+$/.test(between)) break;          // comma, colon, etc. ends the name
          if (toks.length === 0 && !/^[ \t]*$/.test(between)) break;
          let w = m[0];
          if (/[A-Za-z]{2,}\.+$/.test(w) && !/^(mr|mrs|ms|dr|prof|sr|jr|shri|smt|mx)\.$/i.test(w)) w = w.replace(/\.+$/, "");        // "Hi Rahul." - the full stop is not part of the name
          if (toks.length >= 1 && /^[A-Z]/.test(w) && STARTERS.has(w.toLowerCase())) { runIn = { s: base + m.index }; break; }
          if (toks.length >= 4) break;
          toks.push({ s: base + m.index, e: base + m.index + w.length, w }); lastEnd = m.index + w.length;
        }
        if (!toks.length || toks.length > 4) continue;
        if (toks.some((t) => NOT_NAME.has(t.w.toLowerCase()))) continue;       // 'Hello world is nice' is a sentence, not a name
        if (!runIn) {
          const after = rest.slice(lastEnd).trim();
          if (after && !/^[,:]$/.test(after)) { if (!/^[,:]/.test(after) && !(after === "." && toks.every((t) => /^[A-Z]/.test(t.w) || HONOR_FIX[t.w.toLowerCase()] || /^(sir|madam)$/i.test(t.w)))) continue; }   // something else follows - leave it
        }
        toks.forEach((t) => nameRanges.push(t));
        greetInfo.push({ line: ln, toks, runIn });
        if (runIn) runInStarts.add(runIn.s);
      }
    }
    const inName = (s, e) => nameRanges.some((t) => s < t.e && e > t.s);

    // ===== 1. tokens: spelling map, lone "i", odd capitals, dictionary spelling =====
    {
      const re = /[A-Za-z][A-Za-z']*/g; let m;
      while ((m = re.exec(text))) {
        const w = m[0], s = m.index, e = s + w.length;
        if (inProtected(prot, s, e)) continue;
        if (inName(s, e)) continue;
        const gl = onGreetLine(s);
        const lw = w.toLowerCase();
        // opening-word typos that are real words: "Hall sar" -> "Hello Sir"
        if ((GREET_TYPO_SURE.has(lw) || GREET_TYPO_NEXT.has(lw)) && /^[ \t]*$/.test(text.slice(lineAt(lines, s).s, s))) {
          const nx = /^[ \t]+([A-Za-z']+)/.exec(text.slice(e, lineAt(lines, s).e));
          const lineEnds = !text.slice(e, lineAt(lines, s).e).replace(/[,.!:\s]/g, "");
          if (GREET_TYPO_SURE.has(lw) || lineEnds || (nx && HONOR_WORDS.has(nx[1].toLowerCase()))) { add(s, e, applyCase(w, "hello"), "spelling", "'" + w + "' → 'Hello' (greeting)"); continue; }
        }
        if (Object.prototype.hasOwnProperty.call(HONOR_FIX, lw) && !gl) { add(s, e, applyCase(w, HONOR_FIX[lw]), "spelling", "'" + w + "' → '" + HONOR_FIX[lw] + "'"); continue; }
        if (w === "i") { add(s, e, "I", "grammar", "Write the pronoun 'I' with a capital letter"); continue; }
        if (/^i'(m|ll|ve|d)$/.test(w)) { add(s, e, "I" + w.slice(1), "grammar", "Write 'I' with a capital letter"); continue; }

        // mixed capitals: hELOO, tHANKS, HEllo
        const odd = (/^[a-z]+[A-Z]/.test(w) && !ODD_OK.has(w) && w.length >= 3) || (/^[A-Z]{2,}[a-z]+$/.test(w) && w.length >= 4 && !/^(OKs|OKed|FAQs|SMSes|OTPs|AWBs|CXs)$/.test(w) && !ODD_OK.has(w));
        if (odd) {
          const base = lw;
          let sp = null;
          if (Object.prototype.hasOwnProperty.call(SPELL, base)) sp = { s: SPELL[base] };
          else if (spellFn) { sp = spellFn(base); if (sp === undefined) { pending.spell.add(base); continue; } }
          let target = (sp && sp.s) || base;
          if (sentenceStart(s)) target = cap(target);
          add(s, e, target, "grammar", "Wrong capital letters: '" + w + "' → '" + target + "'", { alts: sp && sp.alts ? sp.alts.slice(0, 2) : undefined });
          continue;
        }

        if (Object.prototype.hasOwnProperty.call(SPELL, lw) && w === lw || (Object.prototype.hasOwnProperty.call(SPELL, lw) && /^[A-Z][a-z]+$/.test(w) && lw.length > 1 && SPELL[lw].toLowerCase() !== lw)) {
          const rep = SPELL[lw];
          if (lw === rep.toLowerCase()) { if (w !== rep && w === lw) add(s, e, rep, "spelling", "Capitalise '" + rep + "'"); }
          else add(s, e, applyCase(w, rep), "spelling", "'" + w + "' → '" + applyCase(w, rep) + "'");
          continue;
        }
        if (Object.prototype.hasOwnProperty.call(SPELL, lw) && w !== lw && w === w.toUpperCase()) continue;

        // dictionary spell-check: only lowercase words (capitalised words are usually names)
        if (spellFn && !gl && /^[a-z][a-z']*$/.test(w) && lw.length >= 4) {
          const sp = spellFn(lw);
          if (sp === undefined) { pending.spell.add(lw); continue; }
          if (sp && sp.s) add(s, e, sp.s, "spelling", "'" + w + "' → '" + sp.s + "'", { alts: sp.alts, dict: true });
        } else if (spellFn && !gl && /^[A-Z][a-z]{3,}$/.test(w) && sentenceStart(s)) {
          // capitalised first word of a sentence ("Wlcome to ..."): only a one-letter slip, and never when it looks like a name doing something
          const nxw = /^[ \t]+([A-Za-z']+)/.exec(text.slice(e, e + 30));
          if (nxw && !NAME_NEXT.test(nxw[1])) {
            const sp = spellFn(lw);
            if (sp === undefined) { pending.spell.add(lw); continue; }
            if (sp && sp.s && sp.d === 1) add(s, e, applyCase(w, sp.s), "spelling", "'" + w + "' → '" + applyCase(w, sp.s) + "'", { alts: sp.alts, dict: true });
          }
        }
      }
    }

    // ===== 2. ALL CAPS shouting =====
    {
      const re = /\b[A-Z]{2,}(?:'[A-Z]{1,2})?\b/g; let m; const toks = [];
      while ((m = re.exec(text))) { if (!inProtected(prot, m.index, m.index + m[0].length)) toks.push({ s: m.index, e: m.index + m[0].length, w: m[0] }); }
      let i = 0;
      while (i < toks.length) {
        let j = i;
        while (j + 1 < toks.length && /^[ ,]+$/.test(text.slice(toks[j].e, toks[j + 1].s)) && text.slice(toks[j].e, toks[j + 1].s).indexOf("\n") < 0) j++;
        const grp = toks.slice(i, j + 1);
        const realAcr = (t) => ACRONYMS.has(t.w) && !(AMBIG_CAPS.has(t.w) && grp.filter((x) => !ACRONYMS.has(x.w)).length >= 2);
        const nonAcr = grp.filter((t) => !realAcr(t));
        const long = nonAcr.filter((t) => t.w.length >= 5);
        const lw = lineAt(lines, grp[0].s), lineWords = ((lw && lw.t) || "").match(/[A-Za-z][A-Za-z']+/g) || [];
        const capsWords = lineWords.filter((x) => x === x.toUpperCase()).length;
        const allCommonShout = nonAcr.length > 0 && nonAcr.every((t) => SHOUT_WORDS.has(t.w.toLowerCase()));
        const shouting = nonAcr.length >= 4 || allCommonShout || (lineWords.length > 0 && capsWords / lineWords.length >= 0.5);
        if (shouting && (nonAcr.length >= 2 || long.length >= 1)) {
          let out = "", pos = grp[0].s;
          grp.forEach((t, k) => {
            out += text.slice(pos, t.s);
            let rep = realAcr(t) ? t.w : t.w.toLowerCase();
            if (!realAcr(t) && Object.prototype.hasOwnProperty.call(SPELL, rep) && SPELL[rep].toLowerCase() === rep) rep = SPELL[rep];
            if (t.w === "I") rep = "I";
            if (k === 0 && sentenceStart(t.s) && rep === rep.toLowerCase()) rep = cap(rep);
            out += rep; pos = t.e;
          });
          add(grp[0].s, grp[grp.length - 1].e, out, "grammar", "Avoid writing in capital letters – it reads as shouting");
        }
        i = j + 1;
      }
    }

    // ===== 3. isolated capital letter in the middle of a sentence ("your Mail") =====
    if (commonFn) {
      const re = /(^|[ ])([A-Z][a-z]{3,})(?=[ .,;!?]|$)/g; let m;
      while ((m = re.exec(text))) {
        const w = m[2], s = m.index + m[1].length, e = s + w.length;
        if (!m[1] || sentenceStart(s) || inProtected(prot, s, e) || onGreetLine(s)) continue;
        const lw = w.toLowerCase();
        if (NAMES_COMMON.has(lw) || (Object.prototype.hasOwnProperty.call(SPELL, lw) && SPELL[lw] === w)) continue;
        const prev = text.slice(0, s - 1).match(/([A-Za-z']+)$/);
        if (!prev || !/^[a-z']+$/.test(prev[1])) continue;                 // previous word must be plain lowercase
        const nextM = /^ ([A-Za-z']+)/.exec(text.slice(e));
        if (nextM && !/^[a-z']+$/.test(nextM[1])) continue;                // next word must be lowercase (or end of sentence)
        const cm = commonFn(lw);
        if (cm === undefined) { pending.common.add(lw); continue; }
        if (cm) add(s, e, lw, "grammar", "Unnecessary capital letter in the middle of a sentence");
      }
    }

    // ===== 4. a / an, repeated words =====
    {
      const re = /\b(a|an|A|An)\s+([A-Za-z][a-z]+)\b/g; let m;
      while ((m = re.exec(text))) {
        const art = m[1], nxt = m[2], lnx = nxt.toLowerCase();
        const s = m.index, e = s + art.length;
        if (inProtected(prot, s, e)) continue;
        const vowel = /^[aeiou]/.test(lnx);
        if (art.toLowerCase() === "a" && vowel && !A_EXC.test(lnx)) add(s, e, art === "A" ? "An" : "an", "grammar", "Use 'an' before a vowel sound ('an " + nxt + "')");
        else if (art.toLowerCase() === "a" && !vowel && AN_EXC.has(lnx)) add(s, e, art === "A" ? "An" : "an", "grammar", "Use 'an' before this sound ('an " + nxt + "')");
        else if (art.toLowerCase() === "an" && vowel && A_WORDS.has(lnx)) add(s, e, art === "An" ? "A" : "a", "grammar", "Use 'a' before this sound ('a " + nxt + "')");
        else if (art.toLowerCase() === "an" && !vowel && !AN_EXC.has(lnx)) add(s, e, art === "An" ? "A" : "a", "grammar", "Use 'a' before a consonant sound ('a " + nxt + "')");
      }
      const rp = /\b([A-Za-z]{2,})([ \t]+)\1\b/gi;
      while ((m = rp.exec(text))) {
        if (NO_REPEAT.has(m[1].toLowerCase())) continue;
        const s = m.index + m[1].length, e = m.index + m[0].length;
        if (inProtected(prot, m.index, e)) continue;
        add(s, e, "", "grammar", "Repeated word '" + m[1] + "'");
      }
    }

    // ===== 5. grammar / apostrophe patterns =====
    {
      const G = [
        [/\b(they|we|you) was\b/gi, (m) => m[1] + " were", "Use 'were' with they/we/you"],
        [/\b(he|she|it) don't\b/gi, (m) => m[1] + " doesn't", "Use 'doesn't' with he/she/it"],
        [/\b(he|she) have\b/gi, (m) => m[1] + " has", "Use 'has' with he/she"],
        [/\b(we|they|you) has\b/gi, (m) => m[1] + " have", "Use 'have' with we/they/you"],
        [/\bI has\b/g, () => "I have", "Use 'have' with 'I'"],
        [/\bI is\b/g, () => "I am", "Use 'am' with 'I'"],
        [/\b(should|could|would|must) of\b/gi, (m) => m[1] + " have", "Use 'have', not 'of'"],
        [/\b(more|less|better|rather|other|faster|sooner|earlier|later|higher|lower|bigger|smaller|greater|longer) then\b/gi, (m) => m[1] + " than", "Use 'than' for comparisons"],
        [/\byour welcome\b/gi, () => "you're welcome", "'You're welcome' = 'you are welcome'"],
        [/\bits (a|an|been|not|going|very|too|so|time|ok|okay|true|possible|important|due|only|just|now|being|our|my|your|difficult|possible|available|pending|done|late|delayed|already|still)\b/gi, (m) => "it's " + m[1], "Use 'it's' (it is / it has)"],
        [/\bit's (own|name|price|colour|color|size|packaging|delivery|status|place|value|way|cost|seller|brand|warranty|quality)\b/gi, (m) => "its " + m[1], "Use 'its' (belonging to it)"],
        [/\byour (welcome|going|not|being|right|wrong|sure|able|always|also|late|correct|eligible|requested|ordered)\b/gi, (m) => "you're " + m[1], "Use 'you're' (you are)"],
        [/\byou're (order|account|mail|email|refund|product|name|address|number|details|request|ticket|complaint|item|phone|mobile|bank|payment|id)\b/gi, (m) => "your " + m[1], "Use 'your' (belonging to you)"],
        [/\bthere (order|account|mail|email|refund|product|address|details|request|ticket|complaint|item|team|payment)\b/gi, (m) => "their " + m[1], "Use 'their' (belonging to them)"],
        [/\btheir (is|are|was|were|will|has|have|isn't|aren't)\b/gi, (m) => "there " + m[1], "Use 'there' here"],
        [/\bthey're (order|account|product|address|details|request|ticket|team|payment)\b/gi, (m) => "their " + m[1], "Use 'their' (belonging to them)"],
        [/\b(order|user|account|customer|employee|transaction|tracking|ticket|seller|product|payment|case|reference|refund|pickup) id\b/g, (m) => m[1] + " ID", "Write 'ID' in capital letters"],
        [/\b(a|the|an) (loose) (money|amount|order)\b/gi, (m) => m[1] + " lose " + m[3], "Did you mean 'lose'?"]
      ];
      for (const [re, fn, msg] of G) {
        re.lastIndex = 0; let m;
        while ((m = re.exec(text))) {
          if (inProtected(prot, m.index, m.index + m[0].length)) continue;
          let rep = fn(m);
          if (m[0][0] === m[0][0].toUpperCase() && m[0][0] !== m[0][0].toLowerCase() && rep[0] === rep[0].toLowerCase()) rep = cap(rep);
          add(m.index, m.index + m[0].length, rep, "grammar", msg);
        }
      }
    }

    // ===== 6. punctuation spacing and symbols =====
    {
      let m;
      const dbl = / {2,}/g;
      while ((m = dbl.exec(text))) {
        const s = m.index, e = s + m[0].length, ln = lineAt(lines, s);
        if (s === ln.s || e === ln.e) continue;
        add(s, e, " ", "punctuation", "Extra space");
      }
      const sp = /(\S)( +)([,.;:!?])/g;
      while ((m = sp.exec(text))) {
        const s = m.index + 1, e = s + m[2].length;
        if (inProtected(prot, s, e) || (m[1] && inProtected(prot, m.index, s) && /[@/]/.test(text.slice(Math.max(0, m.index - 30), s)) && !/\s/.test(text.slice(m.index, s)) && /^\S*[@/]/.test(text.slice(Math.max(0, m.index - 30), s).split(/\s/).pop() || ""))) continue;
        if (m[3] === "." && text.slice(e, e + 3) === "...") continue;
        if (m[3] === ":" && /^\s*[)D(Pp]/.test(text.slice(e + 1, e + 3))) continue;      // emoticons
        add(s, e, "", "punctuation", "Remove the space before '" + m[3] + "'");
      }
      const noSpComma = /([A-Za-z]),(?=[A-Za-z])/g;
      while ((m = noSpComma.exec(text))) { const p = m.index + 1; if (inProtected(prot, p - 1, p + 1)) continue; add(p, p + 1, ", ", "punctuation", "Add a space after the comma"); }
      const noSpSemi = /([A-Za-z]);(?=[A-Za-z])/g;
      while ((m = noSpSemi.exec(text))) { const p = m.index + 1; if (inProtected(prot, p - 1, p + 1)) continue; add(p, p + 1, "; ", "punctuation", "Add a space after the semicolon"); }
      const colon = /([A-Za-z]{2,}):(?=[A-Za-z0-9])/g;
      while ((m = colon.exec(text))) {
        const p = m.index + m[1].length;
        const tokStart = text.lastIndexOf(" ", p) + 1; const tokEnd = (() => { const i = text.slice(p).search(/\s/); return i < 0 ? text.length : p + i; })();
        const tok = text.slice(tokStart, tokEnd);
        if (/^(https?|ftp|mailto|tel|file)/i.test(tok) || /[\/@]/.test(tok)) continue;
        add(p, p + 1, ": ", "punctuation", "Add a space after the colon");
      }
      const noSpStop = /([a-z]{2,})([.?!])(?=[A-Z][a-z])/g;
      while ((m = noSpStop.exec(text))) {
        const p = m.index + m[1].length;
        if (ABBREV.has(m[1].toLowerCase()) || inProtected(prot, m.index, p + 2)) continue;
        add(p, p + 1, m[2] + " ", "punctuation", "Add a space after '" + m[2] + "'");
      }
      if (commonFn) {
        const TLD = /^(com|in|org|net|co|edu|gov|io|info|biz|me|us|uk|app|pdf|doc|docx|xls|xlsx|csv|txt|png|jpg|jpeg|gif|zip|html|htm|php|js|json|mp4|mp3|ppt|pptx)$/i;
        const glue = /\b([a-z]{3,})\.([a-z]{2,})\b/g;
        while ((m = glue.exec(text))) {
          const p = m.index + m[1].length;
          if (inProtected(prot, m.index, m.index + m[0].length) || TLD.test(m[2]) || ABBREV.has(m[1])) continue;
          const nxt = text[m.index + m[0].length];
          if (nxt === "." || nxt === "@" || text[m.index - 1] === "." || text[m.index - 1] === "/" || text[m.index - 1] === "@") continue;
          const cm = commonFn(m[2]);
          if (cm === undefined) { pending.common.add(m[2]); continue; }
          if (cm) add(p, p + 1, ". ", "punctuation", "Add a space after the full stop");
        }
      }
      const rep = /([!?]){2,}/g;
      while ((m = rep.exec(text))) add(m.index, m.index + m[0].length, m[1], "punctuation", "Use a single '" + m[1] + "' – repeated marks look aggressive");
      const dd = /(^|[^.])(\.\.)(?!\.)/g;
      while ((m = dd.exec(text))) add(m.index + m[1].length, m.index + m[1].length + 2, ".", "punctuation", "Use one full stop (or three for an ellipsis)");
      const manyDots = /\.{4,}/g;
      while ((m = manyDots.exec(text))) add(m.index, m.index + m[0].length, "...", "punctuation", "An ellipsis has exactly three dots");
      const cc = /,{2,}/g;
      while ((m = cc.exec(text))) add(m.index, m.index + m[0].length, ",", "punctuation", "Repeated comma");
      const ss = /;{2,}|:{2,}(?!\/)/g;
      while ((m = ss.exec(text))) add(m.index, m.index + m[0].length, m[0][0], "punctuation", "Repeated punctuation");
      // brackets: no spaces just inside; space after a closing bracket
      const inOpen = /\([ \t]+(?=\S)/g;
      while ((m = inOpen.exec(text))) add(m.index + 1, m.index + m[0].length, "", "punctuation", "Remove the space after '('");
      const inClose = /(\S)[ \t]+\)/g;
      while ((m = inClose.exec(text))) add(m.index + 1, m.index + m[0].length - 1, "", "punctuation", "Remove the space before ')'");
      const afterClose = /\)(?=[A-Za-z])/g;
      while ((m = afterClose.exec(text))) { if (inProtected(prot, m.index, m.index + 2)) continue; add(m.index + 1, m.index + 1, " ", "punctuation", "Add a space after ')'"); }
      const beforeOpen = /([A-Za-z])\((?!s\)|es\)|ies\))(?=[A-Za-z])/g;
      while ((m = beforeOpen.exec(text))) { if (inProtected(prot, m.index, m.index + 2)) continue; add(m.index + 1, m.index + 1, " ", "punctuation", "Add a space before '('"); }
      // comma after introductory words ("However we ..." -> "However, we ...")
      const intro = new RegExp("(^|[.!?]\\s+|\\n[ \\t]*)(" + INTRO + ")([ \\t]+)(?=[A-Za-z])", "gi");
      while ((m = intro.exec(text))) { const p = m.index + m[1].length + m[2].length; add(p, p, ",", "punctuation", "Add a comma after '" + m[2] + "'"); }
    }

    // ===== 7. capitalisation at line start and after . ? ! =====
    {
      const capIssue = (s, w, why) => {
        const lw = w.toLowerCase();
        if (KEEP_LOWER.has(lw) || /^[a-z][A-Z]/.test(w) || inProtected(prot, s, s + w.length)) return;
        const existing = issues.find((x) => x.start === s && x.end === s + w.length);
        if (existing) { if (existing.replacement && existing.replacement[0] === existing.replacement[0].toLowerCase()) existing.replacement = cap(existing.replacement); return; }
        add(s, s + w.length, cap(w), "grammar", why);
      };
      for (const ln of lines) {
        const m = /^([ \t]*)([a-z][A-Za-z']*)/.exec(ln.t);
        if (m) capIssue(ln.s + m[1].length, m[2], "Start the sentence with a capital letter");
      }
      const re = /([.!?])(["')”]*)[ ]+([a-z][A-Za-z']*)/g; let m;
      while ((m = re.exec(text))) {
        const before = text.slice(0, m.index).match(/([A-Za-z.]+)$/);
        if (m[1] === "." && before && ABBREV.has(before[1].replace(/\.$/, "").toLowerCase())) continue;
        if (m[1] === "." && before && /^[A-Za-z]$/.test(before[1])) continue;
        if (m[1] === "." && text.slice(m.index - 2, m.index) === "..") continue;
        capIssue(m.index + m[0].length - m[3].length, m[3], "Start the sentence with a capital letter");
      }
    }

    // ===== 8. greetings =====
    for (const gi of greetInfo) {
      for (const t of gi.toks) {
        const lwn = t.w.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(HONOR_FIX, lwn)) { add(t.s, t.e, cap(HONOR_FIX[lwn]), "spelling", "'" + t.w + "' → '" + cap(HONOR_FIX[lwn]) + "'"); continue; }
        if (t.w.length >= 2 && t.w === t.w.toUpperCase() && !ACRONYMS.has(t.w)) { add(t.s, t.e, cap(lwn), "grammar", "Names are written with a capital first letter only"); continue; }
        if (t.w[0] === t.w[0].toUpperCase()) continue;
        add(t.s, t.e, cap(t.w), "grammar", "Capitalise the name");
      }
      const last = gi.toks[gi.toks.length - 1];
      const afterName = text.slice(last.e, gi.line.e);
      if (gi.runIn) {
        const ws = /^[ \t]*/.exec(afterName)[0].length;
        if (!/^[ \t]*[,:]/.test(afterName)) add(last.e, last.e + ws, ", ", "punctuation", "Add a comma after the greeting name");
      } else {
        const trimmed = afterName.replace(/[ \t]+$/, "");
        if (/^[ \t]*\.$/.test(trimmed)) { const dp = gi.line.s + gi.line.t.replace(/[ \t]+$/, "").length - 1; add(dp, dp + 1, ",", "punctuation", "A greeting ends with a comma, not a full stop"); continue; }
        if (/^[ \t]+[,:]$/.test(afterName.replace(/[ \t]+$/, ""))) { /* space before comma handled elsewhere */ }
        else if (!/^[ \t]*[,:]/.test(afterName)) add(gi.line.s + gi.line.t.replace(/[ \t]+$/, "").length, gi.line.s + gi.line.t.replace(/[ \t]+$/, "").length, ",", "punctuation", "Add a comma after the greeting");
      }
    }
    for (const ln of lines) {
      // "Dear Sir or Madam" (not a plain name) still needs its comma
      if (/^[ \t]*dear\b/i.test(ln.t) && !greetInfo.some((g) => g.line === ln)) {
        const tt = ln.t.replace(/[ \t]+$/, "");
        if (tt.split(/\s+/).length <= 6 && !/[,:.!?]$/.test(tt) && !/[,:;.!?]/.test(tt)) add(ln.s + tt.length, ln.s + tt.length, ",", "punctuation", "Add a comma after the greeting");
      }
      // "Hello how are you" -> "Hello, how are you"
      const h = /^([ \t]*)(hello|hi|hey)([ \t]+)(?=(?:how|hope|thanks|thank|greetings|good|i|we|please|hows|is|are|hoping|wishing)\b)/i.exec(ln.t);
      if (h) { const p = ln.s + h[1].length + h[2].length; add(p, p, ",", "punctuation", "Add a comma after the greeting"); }
    }

    // ===== 8b. closing comma, tense, comma splice, semicolon, intro-clause comma =====
    {
      const nonEmptyIdx = lines.map((l, i) => (l.t.trim() ? i : -1)).filter((i) => i >= 0);
      lines.forEach((ln, li) => {
        const tt = ln.t.trim();
        if (!tt || /[,.!]\s*$/.test(tt) || !CLOSE_ONLY.test(tt)) return;
        const end = ln.s + ln.t.replace(/\s+$/, "").length;
        const hasNext = nonEmptyIdx.some((i) => i > li);
        const isThanks = /^(thanks|thank you|many thanks|with thanks)$/i.test(tt);
        if (hasNext || !isThanks) add(end, end, ",", "punctuation", "Add a comma after the closing");
        else add(end, end, ".", "punctuation", "Add a full stop after the closing");
      });
      let m;
      const reRecv = /(^|[.!?]\s+|\n\s*)((?:and\s+)?(?:we|I)\s+)(receive)(\s+(?:your|the)\s+(?:mail|email|message|request|complaint|query|concern)\b)/gi;
      while ((m = reRecv.exec(text))) {
        const st = m.index + m[1].length + m[2].length;
        add(st, st + 7, "received", "grammar", "Past tense: this has already happened – use 'received'");
      }
      const reSplice = /\b((?:thanks|thank you) for (?:contacting|reaching out to|writing to|choosing) (?:us|snapdeal|me))(\s*),(\s+)(we|I)\b/gi;
      while ((m = reSplice.exec(text))) {
        const st = m.index + m[1].length + m[2].length, en = m.index + m[0].length;
        const w = m[4];
        add(st, en, ". " + (w === "I" ? "I" : w.charAt(0).toUpperCase() + w.slice(1)), "punctuation", "Two sentences joined with a comma – use a full stop");
      }
      lines.forEach((ln, li) => {
        const t = ln.t.replace(/\s+$/, "");
        if (!t.endsWith(";") || /^\s*([-*•]|\d+[.)])\s/.test(t) || t.split(/\s+/).length < 5) return;
        let nx = null; for (let k = li + 1; k < lines.length; k++) { if (lines[k].t.trim()) { nx = lines[k].t.trim(); break; } }
        if (!nx || /^([-*•]|\d+[.)])\s/.test(nx) || !/^[A-Za-z]/.test(nx) || nx.split(/\s+/).length < 3) return;
        const pos = ln.s + t.length - 1;
        add(pos, pos + 1, ".", "punctuation", "The next line starts a new sentence – end this one with a full stop");
      });
      const rePl = /\b([A-Za-z]{3,})(['’])s(\s+(?:are|were|have|need|will|can)\b)/g;
      while ((m = rePl.exec(text))) {
        if (/^(it|that|he|she|there|what|who|here|where|how|let|one|everyone|someone|nobody)$/i.test(m[1])) continue;
        const a = m.index + m[1].length;
        add(a, a + 2, "s", "grammar", "Plural, not possessive – use '" + m[1] + "s'");
      }
      const reIts = /\bit['’]s(\s+)(dispatch|own|name|price|value|use|way|purpose|size|colou?r|condition|packaging|original|delivery|return|status|owner|seller|manufacturer|warranty|brand|model|quality|shape|weight|contents?|features|performance|cost|amount|date|number|address|location|journey|route)\b/gi;
      while ((m = reIts.exec(text))) add(m.index, m.index + 4 + 0 + (m[0].charAt(2) === "'" || m[0].charAt(2) === "’" ? 0 : 0), "its", "grammar", "'its' (belonging to it) has no apostrophe");
      const reAwait = /\b(await(?:ing|s|ed)?)( for)\b/gi;
      while ((m = reAwait.exec(text))) add(m.index + m[1].length, m.index + m[0].length, "", "grammar", "'" + m[1] + "' does not need 'for'");
      const reSame = /\b(provide|share|send|submit|confirm|attach|upload|reply with)(\s+)(same)\b/gi;
      while ((m = reSame.exec(text))) { const st = m.index + m[1].length + m[2].length; add(st, st, "the ", "grammar", "Use 'the same'"); }
      const rePlease = /(^|[.!?]\s+|\n\s*)(Please\b[^.!?\n]{5,200}?)\?/g;
      while ((m = rePlease.exec(text))) { if (/\b(can|could|would|will|may)\s+you\b/i.test(m[2])) continue; const q = m.index + m[1].length + m[2].length; add(q, q + 1, ".", "punctuation", "A polite request ('Please …') ends with a full stop, not '?'"); }
      const reSlash = /([A-Za-z])\/ ([A-Za-z])|([A-Za-z]) \/([A-Za-z])/g;
      while ((m = reSlash.exec(text))) { if (inProtected(prot, m.index, m.index + m[0].length)) continue; const sp = m[0].indexOf(" "); add(m.index + sp, m.index + sp + 1, "", "punctuation", "Use the same spacing on both sides of '/' (no space or a space on each side)"); }
      const reFeel = /(feel free to (?:reply|contact us|reach out|get in touch|call us|write to us)[^.,;!?\n]*),(\s+)(we(?:'d|’d| would| will| shall| are| can)\b)/gi;
      while ((m = reFeel.exec(text))) { const st = m.index + m[1].length + 1 + m[2].length; add(st, st, "and ", "punctuation", "Two statements joined with only a comma – add 'and'"); }
      const reMoj = /¬†|Â /g;
      while ((m = reMoj.exec(text))) add(m.index, m.index + m[0].length, " ", "punctuation", "Stray symbols from copy-paste – replace with a space");
      const reIntro = /(^|[.!?]\s+|\n\s*)((?:Once|If|When|After|Before|As soon as|Unless|Although|While|Since)\s+[^,.!?\n;:]{6,100}?)(\s+)(?=(?:(?:we|i|you|our team|the team|it)\s+(?:will|shall|would)\b|please\b|kindly\b|feel free\b))/gi;
      while ((m = reIntro.exec(text))) {
        const st = m.index + m[1].length + m[2].length;
        add(st, st, ",", "punctuation", "Add a comma after the introductory clause");
      }
    }

    // ===== 9. sentence endings: ? for questions, missing full stop =====
    for (const ln of lines) {
      const t = ln.t; if (!t.trim()) continue;
      const trimmedEnd = ln.s + t.replace(/\s+$/, "").length;
      const re = /([.!?]+)(?=["')\]”]*(?:\s|$))/g; let m, start = 0; const sents = [];
      while ((m = re.exec(t))) {
        const body = t.slice(start, m.index);
        if (m[1] === "." && /(^|[^A-Za-z])(e\.g|i\.e|mr|mrs|ms|dr|etc|vs|no|approx|rs|st|inc|ltd|pvt|co|viz|cf)$/i.test(body)) continue;
        if (/^\d+$/.test(body.trim().split(/\s+/).pop() || "") && m[1] === ".") { /* "1." list marker or decimal */ }
        sents.push({ body, term: m[1], ts: ln.s + m.index, te: ln.s + m.index + m[1].length });
        start = m.index + m[1].length;
      }
      const tail = t.slice(start);
      for (const sn of sents) {
        if (/^[.!?]*$/.test(sn.term) && !/\?/.test(sn.term) && sn.term.length <= 3 && sn.term !== "..." && isQuestion(sn.body) && sn.body.trim().split(/\s+/).length >= 2) {
          add(sn.ts, sn.te, "?", "punctuation", "This is a question – end it with '?'", { taken: true });
        }
      }
      // unterminated tail
      const tb = tail.replace(/^[\s"'(“]+/, "").replace(/\s+$/, "");
      if (!tb) continue;
      if (opts.skipLineAt != null && opts.skipLineAt >= ln.s && opts.skipLineAt <= ln.e + 0) continue;
      const words = tb.split(/\s+/).filter((w) => /[A-Za-z]/.test(w));
      const lastCh = tb[tb.length - 1];
      if (!/[A-Za-z0-9)\]"'”]/.test(lastCh)) continue;
      if (/^\s*([-*•]|\d+[.)])\s/.test(t) && !sents.length) continue;
      if (/(https?:\/\/|www\.)\S+$|\S+@\S+\.\S+$/.test(tb)) continue;
      if (/^[^:]{1,40}:\s*\S/.test(tb) && words.length < 9) continue;
      const stripped = tb.replace(GREET_RE, "").trim();
      const q = isQuestion(tb);
      if (greetLine(ln) && !q) continue;
      if (CLOSE_ONLY.test(tb)) continue;
      { // short item lines under a line that ends with ":" are list items - no full stop needed
        const li0 = lines.indexOf(ln); let pv = null;
        for (let k = li0 - 1; k >= 0; k--) { if (!lines[k].t.trim()) break; pv = lines[k].t.trim(); if (/:\s*$/.test(pv)) break; if (k === 0) pv = null; }
        let inListBlock = false;
        for (let k = li0 - 1; k >= 0; k--) { const tk = lines[k].t.trim(); if (!tk) break; if (/:\s*$/.test(tk)) { inListBlock = true; break; } }
        if (inListBlock && !q && words.length <= 14) continue;
      }
      if (/^(subject|sub|re|fw|fwd|return|refund|replacement|ticket(?:\s+(?:no|number|id))?|order(?:\s+(?:id|no|number))?|status|issue|query|note|ref|reference|product|item|awb|tracking|seller|to|cc|bcc|from|date)\s*:/i.test(t.trim())) continue;
      if (!q && words.length < 3) continue;
      if (!q && words.length === 3 && !/^(we|i|you|they|it|he|she|please|kindly|thanks|thank|this|that|our|your|my|there)$/i.test(words[0])) continue;
      if (q && words.length < 2) continue;
      // names / headings / signatures: every word starts with a capital letter
      if (!q && words.length <= 7 && words.every((w) => /^[A-Z0-9(]/.test(w) || /^(and|of|the|for|&|to)$/i.test(w))) continue;
      // signature block after a closing line
      const li = lines.indexOf(ln); let prevNonEmpty = null;
      for (let k = li - 1; k >= 0; k--) { if (lines[k].t.trim()) { prevNonEmpty = lines[k].t.trim(); break; } }
      if (prevNonEmpty && CLOSING_RE.test(prevNonEmpty) && prevNonEmpty.split(/\s+/).length <= 5) continue;
      if (!stripped && !q) continue;
      add(trimmedEnd, trimmedEnd, q ? "?" : ".", "punctuation", q ? "This is a question – end it with '?'" : "Add a full stop at the end of the sentence", { taken: true });
    }

    // ===== 10. brackets and quotes that are not closed (cannot be fixed automatically) =====
    for (const ln of lines) {
      const stack = [];
      for (let i = 0; i < ln.t.length; i++) {
        const c = ln.t[i];
        if (c === "(" || c === "[" || c === "{") stack.push({ c, i });
        else if (c === ")" || c === "]" || c === "}") {
          if (c === ")" && /^\s*(\d+|[a-zA-Z])\)/.test(ln.t.slice(0, i + 1)) && stack.length === 0) continue;   // "1)" list marker
          if (c === ")" && i > 0 && /[:;]/.test(ln.t[i - 1])) continue;                                     // smiley
          const want = c === ")" ? "(" : c === "]" ? "[" : "{";
          if (stack.length && stack[stack.length - 1].c === want) stack.pop();
          else add(ln.s + i, ln.s + i + 1, c, "grammar", "This '" + c + "' has no matching opening bracket", { manual: true });
        }
      }
      stack.forEach((o) => add(ln.s + o.i, ln.s + o.i + 1, o.c, "grammar", "This '" + o.c + "' is never closed", { manual: true }));
      const dq = (ln.t.match(/"/g) || []).length;
      if (dq % 2 === 1) { const i = ln.t.lastIndexOf('"'); add(ln.s + i, ln.s + i + 1, '"', "grammar", "Quotation mark is not closed", { manual: true }); }
      const lq = (ln.t.match(/“/g) || []).length, rq = (ln.t.match(/”/g) || []).length;
      if (lq !== rq) { const i = lq > rq ? ln.t.lastIndexOf("“") : ln.t.lastIndexOf("”"); add(ln.s + i, ln.s + i + 1, ln.t[i], "grammar", "Curly quotation marks do not match", { manual: true }); }
    }

    // ===== 11. style (optional, applied by Polish) =====
    if (opts.style !== false) {
      for (const [re, rep, msg] of STYLE) {
        re.lastIndex = 0; let m;
        while ((m = re.exec(text))) {
          let out;
          if (/^asap$/i.test(m[0])) out = /(^|[.!?]\s+|\n\s*)$/.test(text.slice(0, m.index)) ? cap(rep) : rep;
          else if (rep.indexOf("$") >= 0) out = m[0].replace(new RegExp(re.source, re.flags.replace("g", "")), rep);
          else out = m[0][0] === m[0][0].toUpperCase() && m[0][0] !== m[0][0].toLowerCase() ? cap(rep) : rep;
          add(m.index, m.index + m[0].length, out, "style", msg);
        }
      }
      // exclamation marks (only when used more than once)
      const bang = []; { const re = /!+/g; let m; while ((m = re.exec(text))) bang.push(m); }
      if (bang.length >= 2) bang.forEach((m) => { if (m[0] === "!") add(m.index, m.index + 1, ".", "style", "Avoid exclamation marks in professional emails"); });
      let m;
      const el = /\.{3}|…/g;
      while ((m = el.exec(text))) { if (text[m.index - 1] === ".") continue; add(m.index, m.index + m[0].length, ".", "style", "Avoid ellipses – they can sound hesitant"); }
      const dash = /(\S)[ ]-[ ](\S)/g;
      while ((m = dash.exec(text))) {
        if (/^\d/.test(m[1]) && /^\d/.test(m[2])) add(m.index + 1, m.index + 4, "–", "style", "Use an en dash (–) for ranges");
        else if (/[A-Za-z)]/.test(m[1]) && /[A-Za-z(]/.test(m[2])) add(m.index + 1, m.index + 4, " – ", "style", "Use a dash ( – ) for a break in the sentence, not a hyphen");
      }
      const dh = /[ ]?--[ ]?/g;
      while ((m = dh.exec(text))) add(m.index, m.index + m[0].length, "—", "style", "Use an em dash (—)");
      const sd = /[ ]—[ ]|[ ]—|—[ ]/g;
      while ((m = sd.exec(text))) add(m.index, m.index + m[0].length, "—", "style", "No spaces around an em dash");
    }

    // ===== 12. email format tips (information only) =====
    {
      const nonEmpty = lines.filter((l) => l.t.trim());
      const wordsAll = (text.match(/[A-Za-z]+/g) || []).length;
      if (nonEmpty.length && wordsAll >= 12) {
        const first = nonEmpty[0];
        if (!GREET_RE.test(first.t.trim())) add(first.s, first.s, "", "tip", "Tip: start with a greeting such as “Dear <name>,”", { manual: true });
        const last = nonEmpty[nonEmpty.length - 1];
        const lastWords = last.t.trim().split(/\s+/).length;
        const hasClosing = nonEmpty.some((l) => CLOSING_RE.test(l.t.trim()) && l.t.trim().split(/\s+/).length <= 5);
        if (wordsAll >= 25 && !hasClosing) add(last.e, last.e, "", "tip", "Tip: end with a closing such as “Regards,” and your name", { manual: true });
      }
      for (const ln of lines) {
        const wc = (ln.t.match(/[A-Za-z]+/g) || []).length;
        if (wc > 120) add(ln.s, ln.s, "", "tip", "Tip: this paragraph is very long – split it into shorter ones", { manual: true });
      }
    }

    // ---------- resolve overlaps ----------
    const rank = { spelling: 0, grammar: 1, punctuation: 2, style: 3, tip: 4 };
    issues.sort((a, b) => a.start - b.start || rank[a.type] - rank[b.type] || (a.type === "style" ? b.end - a.end : a.end - b.end));
    const out = []; let lastEnd = -1;
    for (const it of issues) {
      if (it.manual && it.start === it.end) { out.push(it); continue; }              // tips never collide
      if (it.start === it.end) { if (out.length && it.start < lastEnd && out[out.length - 1].end > it.start) continue; out.push(it); continue; }
      if (it.manual) { out.push(it); continue; }
      if (it.start < lastEnd) continue;
      out.push(it); lastEnd = it.end;
    }
    const seen = new Set();
    const final = out.filter((i) => { const k = i.start + ":" + i.end + ":" + i.replacement + ":" + i.type; if (seen.has(k)) return false; seen.add(k); return true; });
    // alternatives follow the capitalisation of the main suggestion
    final.forEach((i) => { if (i.alts && i.alts.length) { const up = i.replacement && i.replacement[0] !== i.replacement[0].toLowerCase(); i.alts = i.alts.map((a) => (up ? cap(a) : a)); } });
    final.pending = { spell: Array.from(pending.spell), common: Array.from(pending.common) };
    return final;
  }

  // Apply issues to a plain string (tests and "Copy text").
  function applyAll(text, issues) {
    const sorted = issues.filter((i) => !i.manual && i.type !== "tip").sort((a, b) => b.start - a.start || b.end - a.end);
    let out = text;
    for (const i of sorted) out = out.slice(0, i.start) + i.replacement + out.slice(i.end);
    return out;
  }

  const api = { check, applyAll, isQuestion };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SnapCheck = api;
})(typeof self !== "undefined" ? self : this);
