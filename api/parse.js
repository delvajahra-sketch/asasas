import { checkAdmin, sendJson } from "../lib/auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return sendJson(res, 405, { error: "Method not allowed" });
  if (!checkAdmin(req)) return sendJson(res, 401, { error: "Password admin salah." });
  try {
    const { text } = req.body || {};
    if (typeof text !== "string" || text.trim().length < 3) return sendJson(res, 400, { error: "Tempel daftar pinjaman terlebih dahulu." });
    if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY belum diatur di Vercel.");
    const unit = process.env.AMOUNT_UNIT || "thousand";
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const prompt = `Ekstrak teks menjadi JSON. Jangan mengarang nama, angka, atau tanggal. Bahasa Indonesia.
AMOUNT_UNIT=${unit}. Jika "thousand", angka 150 berarti Rp150000; jika "rupiah", angka 150 berarti Rp150. Angka yang ditulis dengan Rp atau pemisah ribuan adalah nominal rupiah sebenarnya.
Tanggal format YYYY-MM-DD jika tahun jelas; jika tidak jelas gunakan null.
Status hanya active, paid, atau galbay. Jangan menetapkan galbay kecuali tertulis jelas.
Setiap baris nama + nominal menjadi satu item.
Input:
${text}`;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              label: { type: "STRING" },
              loan_date: { type: "STRING", nullable: true },
              due_date: { type: "STRING", nullable: true },
              notes: { type: "STRING" },
              records: { type: "ARRAY", items: {
                type: "OBJECT",
                properties: {
                  borrower_name: { type: "STRING" },
                  principal_rupiah: { type: "INTEGER" },
                  status: { type: "STRING", enum: ["active", "paid", "galbay"] },
                  interest_rupiah: { type: "INTEGER" }
                },
                required: ["borrower_name", "principal_rupiah", "status", "interest_rupiah"]
              }}
            },
            required: ["records", "notes"]
          }
        }
      })
    });
    if (!response.ok) throw new Error(`Gemini API (${response.status}): ${await response.text()}`);
    const payload = await response.json();
    const raw = payload.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("");
    if (!raw) throw new Error("Gemini tidak mengembalikan hasil.");
    const parsed = JSON.parse(raw);
    parsed.records = (parsed.records || []).filter(r =>
      typeof r.borrower_name === "string" && r.borrower_name.trim() &&
      Number.isFinite(Number(r.principal_rupiah)) && Number(r.principal_rupiah) > 0
    ).map(r => ({
      borrower_name: r.borrower_name.trim(),
      principal_rupiah: Math.round(Number(r.principal_rupiah)),
      status: ["active", "paid", "galbay"].includes(r.status) ? r.status : "active",
      interest_rupiah: Math.max(0, Math.round(Number(r.interest_rupiah || 0))),
      loan_date: parsed.loan_date || null,
      due_date: parsed.due_date || null
    }));
    if (!parsed.records.length) throw new Error("Tidak ada baris nama dan nominal yang berhasil dibaca.");
    return sendJson(res, 200, parsed);
  } catch (e) {
    return sendJson(res, 500, { error: e.message || "Gagal memproses daftar." });
  }
}