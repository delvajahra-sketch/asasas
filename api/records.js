import { createClient } from "@supabase/supabase-js";
import { checkAdmin, sendJson } from "../lib/auth.js";
export default async function handler(req, res) {
  if (req.method !== "GET") return sendJson(res, 405, { error: "Method not allowed" });
  if (!checkAdmin(req)) return sendJson(res, 401, { error: "Password admin salah." });
  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const { data, error } = await supabase.from("loan_records").select("*").order("created_at", { ascending: false }).limit(1000);
    if (error) throw error;
    return sendJson(res, 200, { records: data || [] });
  } catch (e) { return sendJson(res, 500, { error: e.message || "Gagal mengambil data." }); }
}