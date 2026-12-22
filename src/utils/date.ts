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
