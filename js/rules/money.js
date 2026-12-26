// --- деньги ---
export const num = (v) => Number(v) || 0;
export const round = (v) => Math.round(v * 100) / 100;
export function moneyOf(s) {
  const total = round(num(s.price) * (1 - num(s.discount) / 100));
  const paid = round((s.payments || []).reduce((a, p) => a + num(p.amount), 0));
  const shares = round((s.shares || []).reduce((a, p) => a + (total * num(p.percent)) / 100, 0));
  // Часть, оплаченная сертификатом: деньги за неё пришли раньше, при продаже сертификата.
  const cert = Math.min(total, round((s.payments || []).reduce((a, p) => a + (p.certId ? num(p.amount) : 0), 0)));
  return { cert, total, paid, left: round(Math.max(0, total - paid)), shares, net: round(total - shares),
    pct: total ? Math.min(100, Math.round((paid / total) * 100)) : 0 };
}
