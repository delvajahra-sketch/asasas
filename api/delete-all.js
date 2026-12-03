import { createClient } from "@supabase/supabase-js";
import { checkAdmin, sendJson } from "../lib/auth.js";

export default async function handler(req, res) {
  if (req.method !== "DELETE") return sendJson(res, 405, { error: "Method not allowed" });
  if (!checkAdmin(req)) return sendJson(res, 401, { error: "Password admin salah." });
  if ((req.body || {}).confirmation !== "HAPUS TOTAL") {
    return sendJson(res, 400, { error: "Konfirmasi penghapusan tidak valid." });
  }

  try {
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false } }
    );

    // Hapus baris peminjam terlebih dahulu agar relasi ke batch impor tidak menghalangi.
    const { data: deletedRecords, error: recordsError } = await supabase
      .from("loan_records")
      .delete()
      .not("id", "is", null)
      .select("id");
    if (recordsError) throw recordsError;

    const { data: deletedBatches, error: batchesError } = await supabase
      .from("import_batches")
      .delete()
      .not("id", "is", null)
      .select("id");
    if (batchesError) throw batchesError;

    return sendJson(res, 200, {
      ok: true,
      deleted_records: deletedRecords?.length || 0,
      deleted_batches: deletedBatches?.length || 0
    });
  } catch (e) {
    return sendJson(res, 500, { error: e.message || "Gagal menghapus seluruh data." });
  }
}
