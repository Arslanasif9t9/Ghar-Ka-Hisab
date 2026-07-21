// گھر کا حساب — AI endpoint (Vercel serverless).
// App se {question, data, today} aata hai. Gemini ya to Urdu jawab deta hai,
// ya ek ACTION (add/delete/update/set_budget/add_note) tajweez karta hai — jise
// app mein Ammi Accept/Reject karti hain.
module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ type: 'answer', text: 'POST only' }); return; }
  const key = process.env.GEMINI_API_KEY;
  if (!key) { res.status(500).json({ type: 'answer', text: 'GEMINI_API_KEY not set' }); return; }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const question = String(body.question || '').slice(0, 500);
    const today = String(body.today || '');
    const dataStr = JSON.stringify(body.data || {}).slice(0, 12000);

    const prompt =
      'تم "گھر کا حساب" (اردو گھریلو بجٹ) ایپ کے مددگار ہو۔ ' +
      'صارف اردو میں بات کرتا ہے۔ تمہیں صرف JSON واپس کرنا ہے (کوئی اور text نہیں)۔\n\n' +
      'اگر صارف صرف سوال پوچھے (معلومات چاہے) تو:\n' +
      '{"type":"answer","text":"<مختصر اردو جواب، نمبر انگریزی 1,2,3 میں>"}\n\n' +
      'اگر صارف کوئی کام کرنے کو کہے تو ایک action دو:\n' +
      '- چیز شامل کرنا: {"type":"action","kind":"add","payload":{"name":"چاول","amount":560,"qty":5,"unit":"کلو","category":"گروسری"}}\n' +
      '- چیز حذف کرنا: {"type":"action","kind":"delete","payload":{"name":"چاول","date":"YYYY-MM-DD یا خالی","amount":560}}\n' +
      '- چیز تبدیل کرنا: {"type":"action","kind":"update","payload":{"name":"چاول","changes":{"amount":600}}}\n' +
      '- بجٹ مقرر: {"type":"action","kind":"set_budget","payload":{"amount":50000}}\n' +
      '- یادداشت: {"type":"action","kind":"add_note","payload":{"text":"مہمان آئے"}}\n\n' +
      'category صرف ان میں سے: گروسری، بل، فرد، متفرق۔ unit صرف: کلو، پاؤ، عدد، لیٹر، بوتل، عام۔\n' +
      'amount ہمیشہ انگریزی نمبر۔ اگر تاریخ کا ذکر نہ ہو تو date خالی چھوڑ دو (آج مان لیا جائے گا)۔\n' +
      'آج کی تاریخ: ' + today + '\n\n' +
      'گھر کے خرچے کا ڈیٹا (JSON):\n' + dataStr + '\n\n' +
      'صارف: ' + question + '\n\nJSON:';

    const models = process.env.GEMINI_MODEL
      ? [process.env.GEMINI_MODEL]
      : ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-flash-latest'];

    let lastErr = '';
    for (const model of models) {
      const r = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + key,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
          }),
        }
      );
      const j = await r.json();
      if (r.ok) {
        const raw = j?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        let parsed = null;
        try { parsed = JSON.parse(raw); } catch (_) {
          const m = raw.match(/\{[\s\S]*\}/);
          if (m) { try { parsed = JSON.parse(m[0]); } catch (_2) {} }
        }
        if (parsed && parsed.type) { res.status(200).json(parsed); return; }
        res.status(200).json({ type: 'answer', text: raw.slice(0, 500) || 'معذرت، جواب نہیں ملا۔' });
        return;
      }
      lastErr = (j && j.error && j.error.message) || ('HTTP ' + r.status);
    }
    res.status(200).json({ type: 'answer', text: 'معذرت، ابھی جواب نہیں مل سکا۔ دوبارہ کوشش کریں۔', debug: lastErr });
  } catch (e) {
    res.status(200).json({ type: 'answer', text: 'معذرت، کچھ مسئلہ ہوا۔', debug: String(e && e.message) });
  }
};
