import { createClient } from "@supabase/supabase-js";
import { checkAdmin, sendJson } from "../lib/auth.js";
const DEFAULTS = {
  id: "main", target_amount: 400000000, initial_capital: 2825000,
  loan_per_person: 200000, back_per_person: 300000,
  start_date: "2026-12-04", cycles: 14,
  deduction_one_date: "2026-12-06", deduction_one_amount: 500000,
  deduction_two_date: "2026-12-10", deduction_two_amount: 3500000,
  extra_label: "PNC", extra_pnc_date: "2026-12-02", extra_back_date: "2026-12-04"
};
export default async function handler(req, res) {
  if (!["GET", "POST"].includes(req.method)) return sendJson(res, 405, { error: "Method not allowed" });
  if (!checkAdmin(req)) return sendJson(res, 401, { error: "Password admin salah." });
  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    if (req.method === "GET") {
      const { data, error } = await supabase.from("app_settings").select("*").eq("id", "main").maybeSingle();
      if (error) throw error;
      return sendJson(res, 200, { settings: { ...DEFAULTS, ...(data || {}) } });
    }
    const allowed = ["target_amount","initial_capital","loan_per_person","back_per_person","start_date","cycles","deduction_one_date","deduction_one_amount","deduction_two_date","deduction_two_amount","extra_label","extra_pnc_date","extra_back_date"];
    const incoming = req.body || {};
    const row = { id: "main" };
    for (const k of allowed) if (incoming[k] !== undefined) row[k] = incoming[k];
    for (const k of ["target_amount","initial_capital","loan_per_person","back_per_person","cycles","deduction_one_amount","deduction_two_amount"]) {
      if (row[k] !== undefined && (!Number.isFinite(Number(row[k])) || Number(row[k]) < 0)) return sendJson(res, 400, { error: `Nilai ${k} tidak valid.` });
      if (row[k] !== undefined) row[k] = Math.round(Number(row[k]));
    }
    const { data, error } = await supabase.from("app_settings").upsert(row, { onConflict: "id" }).select("*").single();
    if (error) throw error;
    return sendJson(res, 200, { ok: true, settings: { ...DEFAULTS, ...data } });
  } catch (e) { return sendJson(res, 500, { error: e.message || "Gagal menyimpan pengaturan." }); }
}