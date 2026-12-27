export const money = (value, currency = 'BDT') => {
  const number = Number(value || 0);
  return `${currency} ${number.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

export const compactMoney = (value, currency = 'BDT') => {
  const number = Number(value || 0);
  if (Math.abs(number) >= 1_000_000) return `${currency} ${(number / 1_000_000).toFixed(1)}M`;
  if (Math.abs(number) >= 1_000) return `${currency} ${(number / 1_000).toFixed(1)}k`;
  return money(number, currency);
};

export const number = (value) => Number(value || 0).toLocaleString('en-US');

export const dateShort = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
    : '—';

export const dateTime = (value) =>
  value
    ? new Date(value).toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

export const daysLeft = (value) => {
  if (!value) return null;
  const diff = new Date(value).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0);
  return Math.round(diff / 86_400_000);
};

export const stockTone = (stock, reorder) => {
  if (Number(stock) <= 0) return 'danger';
  if (Number(stock) <= Number(reorder)) return 'warn';
  return 'ok';
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

export const classList = (...parts) => parts.filter(Boolean).join(' ');

export const percent = (value) => `${Number(value || 0).toFixed(1)}%`;

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const addDaysISO = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};
