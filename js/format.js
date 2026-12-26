// Shared namespace and number formatting. Loaded first.
var CT = globalThis.CT = globalThis.CT || { data: {}, rules: {}, screens: {} };

CT.money = function (n) {
  const r = Math.round(n);
  return (r < 0 ? '−$' : '$') + Math.abs(r).toLocaleString('en-US');
};
CT.signed = function (n) { return (Math.round(n) > 0 ? '+' : '') + CT.money(n); };
CT.pct = function (n, digits) { return (n * 100).toFixed(digits || 0) + '%'; };
CT.clamp = function (n, lo, hi) { return Math.max(lo, Math.min(hi, n)); };
CT.MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
CT.monthName = function (i) { return CT.MONTHS[i % 12] + ' ' + (CT.data.START_YEAR + Math.floor(i / 12)); };
CT.shortMonth = function (i) { return CT.MONTHS[i % 12].slice(0, 3) + ' ’' + String(CT.data.START_YEAR + Math.floor(i / 12)).slice(2); };
