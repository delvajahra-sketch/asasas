export function checkAdmin(req) {
  const expected = process.env.FINTECH_ADMIN_PASSWORD;
  const provided = req.headers["x-fintech-admin"];
  return Boolean(expected && provided && provided === expected);
}
export function sendJson(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}