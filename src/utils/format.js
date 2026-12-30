export function fmtINR(v) {
  if (v === undefined || v === null || v === '') return '—';
  const n = Number(v);
  if (Number.isNaN(n)) return String(v);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

export function fmtL(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '—';
  return `₹${(n / 100000).toFixed(1)}L`;
}

export function fmtRange(min, max) {
  const mn = min === '' || min == null ? null : Number(min);
  const mx = max === '' || max == null ? null : Number(max);
  if (mn == null && mx == null) return null;
  if (mn != null && mx != null && mn !== mx) {
    return `${fmtL(mn)} – ${fmtL(mx)}`;
  }
  return fmtL(mn ?? mx);
}

export function toNum(v) {
  if (v === '' || v == null) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function toDateInputValue(str) {
  if (!str) return '';
  const s = String(str).trim();
  if (!s) return '';
  const lower = s.toLowerCase();
  if (lower.includes('current') || lower.includes('present')) return '';

  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) {
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }

  m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (m) {
    return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }

  return '';
}

export function isCurrentJob(exitDate) {
  if (!exitDate) return true;
  const s = String(exitDate).trim().toLowerCase();
  if (!s || s.includes('current') || s.includes('present')) return true;
  return false;
}

export function displayExitDate(exitDate) {
  if (isCurrentJob(exitDate)) return 'Present';
  return exitDate;
}

export function getLastCtc(job) {
  if (!job) return null;
  const end = Number(job.salary_end?.ctc);
  if (Number.isFinite(end) && end > 0) return end;
  const start = Number(job.salary_start?.ctc);
  if (Number.isFinite(start) && start > 0) return start;
  return null;
}

export function getErrorMessage(error, fallback = 'Request failed') {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  if (error.data?.error) return error.data.error;
  if (error.error) return error.error;
  if (error.message) return error.message;
  return fallback;
}