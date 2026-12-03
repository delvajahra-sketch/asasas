import { createClient } from "@supabase/supabase-js";
import { checkAdmin, sendJson } from "../lib/auth.js";
export default async function handler(req, res) {
  if (req.method !== "PATCH") return sendJson(res, 405, { error: "Method not allowed" });
  if (!checkAdmin(req)) return sendJson(res, 401, { error: "Password admin salah." });
  try {
    const { id, borrower_name, principal_rupiah, loan_date, due_date, status, interest_rupiah, notes } = req.body || {};
    if (!id) return sendJson(res, 400, { error: "ID data tidak ditemukan." });
    const patch = {};
    if (borrower_name !== undefined) patch.borrower_name = String(borrower_name).trim();
    if (principal_rupiah !== undefined) patch.principal_rupiah = Math.round(Number(principal_rupiah));
    if (loan_date !== undefined) patch.loan_date = loan_date || null;
    if (due_date !== undefined) patch.due_date = due_date || null;
    if (status !== undefined) {
      if (!["active", "paid", "galbay"].includes(status)) return sendJson(res, 400, { error: "Status tidak valid." });
      patch.status = status;
    }
    if (interest_rupiah !== undefined) patch.interest_rupiah = Math.max(0, Math.round(Number(interest_rupiah)));
    if (notes !== undefined) patch.notes = notes || null;
    if (patch.principal_rupiah !== undefined && (!Number.isFinite(patch.principal_rupiah) || patch.principal_rupiah <= 0)) return sendJson(res, 400, { error: "Nominal pokok harus lebih dari nol." });
    if (patch.borrower_name !== undefined && !patch.borrower_name) return sendJson(res, 400, { error: "Nama peminjam tidak boleh kosong." });
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const { data, error } = await supabase.from("loan_records").update(patch).eq("id", id).select("*").single();
    if (error) throw error;
    return sendJson(res, 200, { ok: true, record: data });
  } catch (e) { return sendJson(res, 500, { error: e.message || "Gagal memperbarui data." }); }
}