import type { Invoice } from './billingo';

// A demó ügyfél kitalált számlái. Az aktuális hónapé fizetésre vár, a korábbiak ki vannak fizetve.
const GROSS = 532130; // 419 000 Ft + 27% ÁFA

function iso(d: Date) {
  return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Budapest' });
}

export function demoInvoices(): Invoice[] {
  const now = new Date();
  const list: Invoice[] = [];
  for (let i = 0; i < 6; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1, 12);
    const due = new Date(date.getFullYear(), date.getMonth(), 9, 12);
    const seq = 412 - i * 17;
    list.push({
      id: 900000 + i,
      number: `DEMO-${date.getFullYear()}-${String(seq).padStart(4, '0')}`,
      date: iso(date),
      due: iso(due),
      total: GROSS,
      currency: 'HUF',
      status: i === 0 ? 'open' : 'paid',
      partnerId: null,
    });
  }
  return list;
}

export const DEMO_INVOICE_GROSS = GROSS;
