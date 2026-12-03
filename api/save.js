import { createClient } from "@supabase/supabase-js";
import { checkAdmin, sendJson } from "../lib/auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return sendJson(res, 405, { error: "Method not allowed" });
  if (!checkAdmin(req)) return sendJson(res, 401, { error: "Password admin salah." });
  try {
    const { records, label, source_text, parsed_data } = req.body || {};
    if (!Array.isArray(records) || !records.length) return sendJson(res, 400, { error: "Tidak ada data untuk disimpan." });
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const clean = records.map(r => ({
      borrower_name: String(r.borrower_name || "").trim(),
      principal_rupiah: Math.round(Number(r.principal_rupiah)),
      loan_date: r.loan_date || null,
      due_date: r.due_date || null,
      status: ["active", "paid", "galbay"].includes(r.status) ? r.status : "active",
      interest_rupiah: Math.max(0, Math.round(Number(r.interest_rupiah || 0))),
      source: "web"
    }));
    if (clean.some(r => !r.borrower_name || !Number.isFinite(r.principal_rupiah) || r.principal_rupiah <= 0)) return sendJson(res, 400, { error: "Ada nama atau nominal yang tidak valid." });
    const { data: batch, error: batchError } = await supabase.from("import_batches").insert({
      batch_label: label || null, source_text: source_text || "", parsed_data: parsed_data || { records: clean },
      record_count: clean.length, total_principal_rupiah: clean.reduce((s, r) => s + r.principal_rupiah, 0)
    }).select("id").single();
    if (batchError) throw batchError;
    const rows = clean.map(r => ({ ...r, import_batch_id: batch.id }));
    const { error: insertError } = await supabase.from("loan_records").insert(rows);
    if (insertError) {
      await supabase.from("import_batches").delete().eq("id", batch.id);
      throw insertError;
    }
    return sendJson(res, 200, { ok: true, count: clean.length, total: clean.reduce((s, r) => s + r.principal_rupiah, 0), batch_id: batch.id });
  } catch (e) {
    return sendJson(res, 500, { error: e.message || "Gagal menyimpan data." });
  }
}