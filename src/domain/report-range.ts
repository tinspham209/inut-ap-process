const REPORTING_TIME_ZONE = "Asia/Ho_Chi_Minh";

export interface ReportRange {
  start: string;
  end: string;
  month: string;
  startDate: string;
  endDate: string;
}

function monthParts(value: string): { year: number; month: number } | undefined {
  const match = /^(0[1-9]|1[0-2])-(\d{4})$/.exec(value);
  if (!match || match[2] === "0000") return undefined;
  return { month: Number(match[1]), year: Number(match[2]) };
}

function monthIndex(value: { year: number; month: number }): number {
  return value.year * 12 + value.month;
}

export function monthInVietnam(date: Date): string {
  if (!Number.isFinite(date.getTime())) throw new Error("Invalid report date");
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: REPORTING_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    era: "short",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const era = parts.find((part) => part.type === "era")?.value;
  if (!year || !month || era !== "AD" || Number(year) > 9999) {
    throw new Error("Unable to determine the Vietnam reporting month");
  }
  return `${month}-${year.padStart(4, "0")}`;
}

export function createReportRange(
  asOf: Date,
  startInput?: string,
  endInput?: string,
): ReportRange | undefined {
  const current = monthInVietnam(asOf);
  if ((startInput === undefined) !== (endInput === undefined)) return undefined;
  const start = startInput ?? current;
  const end = endInput ?? current;
  const first = monthParts(start);
  const last = monthParts(end);
  const currentParts = monthParts(current);
  if (
    !first || !last || !currentParts ||
    monthIndex(first) > monthIndex(last) ||
    monthIndex(last) > monthIndex(currentParts)
  ) return undefined;
  const leap = last.year % 4 === 0 && (last.year % 100 !== 0 || last.year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][last.month - 1];
  return {
    start,
    end,
    month: start === end ? start : `${start} đến ${end}`,
    startDate: `01-${start}`,
    endDate: `${days}-${end}`,
  };
}

export function isInReportRange(date: Date, range: ReportRange): boolean {
  const value = monthParts(monthInVietnam(date));
  const start = monthParts(range.start);
  const end = monthParts(range.end);
  if (!value || !start || !end) throw new Error("Invalid report range");
  return monthIndex(value) >= monthIndex(start) && monthIndex(value) <= monthIndex(end);
}
