/** Today's calendar date in Asia/Dhaka as a UTC-midnight Date (for @db.Date columns). */
export const dhakaToday = (): Date => {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
  return new Date(`${ymd}T00:00:00.000Z`);
};

export const toDateOnly = (value: string | Date): Date => {
  const d = typeof value === 'string' ? new Date(value) : value;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

export const nightsBetween = (from: Date, to: Date) =>
  Math.round((toDateOnly(to).getTime() - toDateOnly(from).getTime()) / 86_400_000);

const dhakaClock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const dhakaDay = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short' });

/** "08:30" in Asia/Dhaka. */
export const dhakaTime = (d: Date) => dhakaClock.format(d);
/** "24 Dec" in Asia/Dhaka. */
export const dhakaShortDate = (d: Date) => dhakaDay.format(d);
/** YYYY-MM-DD of a @db.Date column. */
export const ymd = (d: Date) => d.toISOString().slice(0, 10);
