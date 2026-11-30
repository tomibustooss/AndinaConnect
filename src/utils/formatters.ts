export function formatClp(amount: number): string {
  return '$' + Math.round(amount).toLocaleString('es-CL');
}

/**
 * Chilean Ley 20.956 cash rounding to nearest 10 CLP:
 * Ending 1-5 rounds down to 0; ending 6-9 rounds up to 10.
 */
export function computeLey20956Rounding(total: number): { roundedTotal: number; diff: number } {
  const rounded = Math.round(total);
  const lastDigit = rounded % 10;
  if (lastDigit === 0) return { roundedTotal: rounded, diff: 0 };
  if (lastDigit <= 5) {
    return { roundedTotal: rounded - lastDigit, diff: -lastDigit };
  }
  const add = 10 - lastDigit;
  return { roundedTotal: rounded + add, diff: add };
}

export function computeTaxBreakdown(grossTotal: number) {
  const total = Math.round(grossTotal);
  const neto = Math.round(total / 1.19);
  const iva = total - neto;
  return { neto, iva, total };
}

export function formatTimeNow(): string {
  const d = new Date();
  return d.toLocaleTimeString('es-CL', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function formatShortTimeNow(): string {
  const d = new Date();
  return d.toLocaleTimeString('es-CL', { hour12: false, hour: '2-digit', minute: '2-digit' }) + ' hrs';
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' + [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
