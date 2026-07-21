// گھر کا حساب — AI endpoint (Vercel serverless). App se {question, data} aata hai;
// Gemini Urdu mein jawab deta hai. GEMINI_API_KEY Vercel env var se aati hai.
module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'POST only' });
    return;
  }
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    res.status(500).json({ error: 'GEMINI_API_KEY not set on server' });
    return;
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const question = String(body.question || '').slice(0, 500);
    const dataStr = JSON.stringify(body.data || {}).slice(0, 12000);

    const prompt =
      'تم "گھر کا حساب" ایپ کے مددگار ہو۔ صرف اور صرف اردو میں، مختصر اور صاف جواب دو۔ ' +
      'نیچے گھر کے خرچے کا ڈیٹا JSON میں ہے (entries میں name=چیز، amount=قیمت، entry_date=تاریخ، qty/unit=تعداد)۔ ' +
      'اسی ڈیٹا سے جواب دو۔ اگر ڈیٹا میں نہ ہو تو کہو کہ معلومات موجود نہیں۔ نمبر انگریزی (1,2,3) میں لکھو۔\n\n' +
      'ڈیٹا:\n' + dataStr + '\n\nسوال: ' + question + '\n\nجواب (اردو میں):';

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
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );
      const j = await r.json();
      if (r.ok) {
        const answer = j?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'معذرت، جواب نہیں ملا۔';
        res.status(200).json({ answer, model });
        return;
      }
      lastErr = (j && j.error && j.error.message) || ('HTTP ' + r.status);
    }
    res.status(200).json({ answer: 'معذرت، ابھی جواب نہیں مل سکا۔', debug: lastErr });
  } catch (e) {
    res.status(200).json({ answer: 'معذرت، کچھ مسئلہ ہوا۔', debug: String(e && e.message) });
  }
};
