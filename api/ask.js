// گھر کا حساب — AI endpoint (Vercel serverless).
// App se {question, data, today, keys[]} aata hai.
// Keys = fallback chain (Gemini + Grok). Key1 fail -> Key2 -> Key3 ... -> env keys.
// AI ya to Urdu jawab deta hai, ya ek ACTION (add/delete/update/set_budget/add_note)
// tajweez karta hai — jise app mein Ammi Accept/Reject karti hain.

function buildPrompt(question, today, dataStr, historyStr) {
  const sys =
    'تم "گھر کا حساب" (اردو گھریلو بجٹ) ایپ کی ذہین مددگار ہو۔ صارف (ایک اردو بولنے والی خاتون، ' +
    'عمر ~50-55، سادہ زبان) اردو میں بات کرتی ہیں۔ تمہیں صرف اور صرف ایک JSON آبجیکٹ واپس کرنا ہے — ' +
    'کوئی اور text، وضاحت یا markdown نہیں۔ تمام رقم/نمبر انگریزی ہندسوں (1,2,3) میں۔\n\n' +
    'تین صورتیں:\n' +
    '1) صرف سوال/معلومات:\n' +
    '   {"type":"answer","text":"<مختصر، واضح، شفیق اردو جواب۔ ڈیٹا سے حساب لگا کر اصل عدد/تاریخ بتاؤ>"}\n' +
    '2) ایک کام کرنے کا حکم — ایک action دو:\n' +
    '   - شامل کرنا: {"type":"action","kind":"add","payload":{"name":"چاول","amount":560,"qty":5,"unit":"کلو","category":"گروسری"}}\n' +
    '   - حذف کرنا:  {"type":"action","kind":"delete","payload":{"name":"چاول","date":"","amount":560}}\n' +
    '   - تبدیل:     {"type":"action","kind":"update","payload":{"name":"چاول","changes":{"amount":600}}}\n' +
    '   - بجٹ مقرر:  {"type":"action","kind":"set_budget","payload":{"amount":50000}}\n' +
    '   - یادداشت:   {"type":"action","kind":"add_note","payload":{"text":"مہمان آئے"}}\n' +
    '3) ایک ہی پیغام میں کئی کام (مثلاً "چاول 560 اور دودھ 100 لکھو" یا "انڈے اور صابن حذف کرو") — actions کی فہرست دو:\n' +
    '   {"type":"actions","items":[{"kind":"add","payload":{"name":"چاول","amount":560,"category":"گروسری"}},{"kind":"add","payload":{"name":"دودھ","amount":100,"category":"گروسری"}}]}\n' +
    '   (items میں ہر ایک وہی kind/payload شکل رکھتا ہے جو اوپر ہے۔ ترتیب وہی رکھو جو صارف نے کہی۔)\n\n' +
    'اصول:\n' +
    '- category صرف ان میں سے چنو: گروسری، بل، فرد، متفرق۔\n' +
    '  خودکار پہچان: بجلی/گیس/نیٹ/پانی/فون بل → "بل"۔ کسی کے نام کا خرچ (ارسلان/سفیان/احمد وغیرہ) → "فرد"۔ ' +
    'سبزی/گوشت/دودھ/آٹا/چاول/راشن → "گروسری"۔ باقی/صابن/جیب خرچ → "متفرق"۔\n' +
    '- unit صرف: کلو، پاؤ، عدد، لیٹر، بوتل، عام۔ اگر مقدار واضح نہ ہو تو qty/unit مت بھیجو۔\n' +
    '- amount ہمیشہ انگریزی عدد (روپے)۔ "پانچ سو ساٹھ" = 560، "ساڑھے تین سو" = 350، "ڈیڑھ سو" = 150، "پونے دو سو" = 175۔\n' +
    '- تاریخ: "آج" یا ذکر نہ ہو → date خالی ""۔ "کل" → آج سے 1 دن پہلے۔ "پرسوں" → 2 دن پہلے۔ (فارمیٹ YYYY-MM-DD)۔\n' +
    '- سوال کا جواب دیتے وقت نیچے دیے گئے اصل ڈیٹا سے گنو — اندازہ مت لگاؤ۔ اگر ڈیٹا میں نہ ہو تو ایمانداری سے کہو "یہ مجھے ڈیٹا میں نہیں ملا"۔\n' +
    '- پچھلی گفتگو دی گئی ہو تو اس کا خیال رکھو: "اسے حذف کرو"، "اس کی قیمت 600 کر دو"، "اور دودھ بھی" جیسے ' +
    'جملوں میں "اسے/اس/وہ" کا مطلب پچھلے پیغامات سے سمجھو۔\n' +
    '- اگر بات مبہم ہو تو action کے بجائے مختصر سوال والا answer دو۔\n' +
    '- بہت اہم: اگر صارف کسی چیز کا نام اور قیمت بتائے (مثلاً "چاول 560"، "دودھ 100 کا"، ' +
    '"چاول 5 کلو 560 روپے")، یا "لکھو/شامل کرو/ڈالو" کہے، تو یہ ہمیشہ add ایکشن ہے — answer نہیں۔ ' +
    'کئی چیزیں ہوں تو "actions" فہرست دو۔\n' +
    '- جواب ہمیشہ مختصر اور آسان اردو میں — لمبی تقریر نہیں۔\n' +
    'آج کی تاریخ: ' + today;
  const user =
    'گھر کے خرچے کا اصل ڈیٹا (JSON):\n' + dataStr +
    (historyStr ? '\n\nپچھلی گفتگو (پرانے پیغامات، ترتیب سے):\n' + historyStr : '') +
    '\n\nصارف اب کہتی ہیں: ' + question + '\n\nصرف JSON:';
  return { sys, user };
}

function parseJson(raw) {
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (_) {}
  const m = raw.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch (_2) {} }
  return null;
}

// ---- Gemini ----
async function tryGemini(key, p) {
  // Har model ka apna free-tier quota hota hai — is liye ek model rate-limit ho to
  // AGLA model try karo (short-circuit nahi). Sab models fail hone par hi is key ko chhodo.
  const models = process.env.GEMINI_MODEL
    ? [process.env.GEMINI_MODEL]
    : ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-1.5-flash', 'gemini-flash-latest'];
  const prompt = p.sys + '\n\n' + p.user;
  let err = '';
  for (const model of models) {
    try {
      const r = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + key,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.15 },
          }),
        }
      );
      const j = await r.json();
      if (r.ok) {
        const raw = (j && j.candidates && j.candidates[0] && j.candidates[0].content &&
          j.candidates[0].content.parts && j.candidates[0].content.parts[0] &&
          j.candidates[0].content.parts[0].text) || '';
        const parsed = parseJson(raw);
        if (parsed && parsed.type) return { ok: true, data: parsed };
        if (raw) return { ok: true, data: { type: 'answer', text: raw.slice(0, 500) } };
        err = 'empty';
        continue;
      }
      err = (j && j.error && j.error.message) || ('HTTP ' + r.status);
      // quota/rate limit -> isi key ka AGLA model try karo (har model alag quota)
    } catch (e) { err = String(e && e.message); }
  }
  return { ok: false, err: err };
}

// ---- Grok (xAI, OpenAI-compatible) ----
async function tryGrok(key, p) {
  const models = process.env.GROK_MODEL ? [process.env.GROK_MODEL] : ['grok-3', 'grok-2-latest', 'grok-beta'];
  let err = '';
  for (const model of models) {
    try {
      const r = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: p.sys }, { role: 'user', content: p.user }],
          response_format: { type: 'json_object' },
          temperature: 0.15,
        }),
      });
      const j = await r.json();
      if (r.ok) {
        const raw = (j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
        const parsed = parseJson(raw);
        if (parsed && parsed.type) return { ok: true, data: parsed };
        if (raw) return { ok: true, data: { type: 'answer', text: String(raw).slice(0, 500) } };
        err = 'empty';
        continue;
      }
      err = (j && j.error && (j.error.message || j.error)) || ('HTTP ' + r.status);
      if (r.status === 429) return { ok: false, err: 'quota:' + err };
    } catch (e) { err = String(e && e.message); }
  }
  return { ok: false, err: err };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ type: 'answer', text: 'POST only' }); return; }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const question = String(body.question || '').slice(0, 500);
    const today = String(body.today || '');
    const dataStr = JSON.stringify(body.data || {}).slice(0, 12000);
    // پچھلی گفتگو — app se aati hai (aakhri ~10 messages), follow-up samajhne ke liye
    let historyStr = '';
    if (Array.isArray(body.history)) {
      historyStr = body.history
        .slice(-10)
        .map((m) => (m && m.text ? (m.role === 'user' ? 'صارف: ' : 'مددگار: ') + String(m.text).slice(0, 300) : ''))
        .filter(Boolean)
        .join('\n')
        .slice(0, 4000);
    }
    const p = buildPrompt(question, today, dataStr, historyStr);

    // fallback chain: pehle app se aayi keys (order me), phir env keys
    const chain = [];
    if (Array.isArray(body.keys)) {
      for (const k of body.keys) {
        if (k && k.key) chain.push({ provider: k.provider === 'grok' ? 'grok' : 'gemini', key: String(k.key).trim() });
      }
    }
    const envGemini = ['GEMINI_API_KEY', 'GEMINI_API_KEY_2', 'GEMINI_API_KEY_3', 'GEMINI_API_KEY_4', 'GEMINI_API_KEY_5'];
    const envGrok = ['GROK_API_KEY', 'GROK_API_KEY_2', 'GROK_API_KEY_3', 'XAI_API_KEY'];
    for (const n of envGemini) if (process.env[n]) chain.push({ provider: 'gemini', key: process.env[n] });
    for (const n of envGrok) if (process.env[n]) chain.push({ provider: 'grok', key: process.env[n] });

    // duplicate keys hatao (order barqarar)
    const seen = new Set();
    const uniq = chain.filter((c) => { const id = c.provider + ':' + c.key; if (seen.has(id)) return false; seen.add(id); return true; });

    if (!uniq.length) { res.status(200).json({ type: 'answer', text: 'کوئی AI کلید موجود نہیں۔ ڈیولپر سیٹنگز میں کلید شامل کریں۔', debug: 'no-keys' }); return; }

    let lastErr = '';
    for (const link of uniq) {
      const out = link.provider === 'grok' ? await tryGrok(link.key, p) : await tryGemini(link.key, p);
      if (out.ok) { res.status(200).json(out.data); return; }
      lastErr = link.provider + ': ' + out.err;
      // fail (quota ya koi bhi) -> agli key try karo
    }
    res.status(200).json({ type: 'answer', text: 'معذرت، ابھی جواب نہیں مل سکا۔ تھوڑی دیر بعد دوبارہ کوشش کریں۔', debug: lastErr });
  } catch (e) {
    res.status(200).json({ type: 'answer', text: 'معذرت، کچھ مسئلہ ہوا۔', debug: String(e && e.message) });
  }
};
