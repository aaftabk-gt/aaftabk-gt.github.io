import { formatDuration, formatMonth, formatPeriod, monthsBetween } from './dates';

describe('dates', () => {
  it('formats a month', () => {
    expect(formatMonth('2021-05')).toBe('May 2021');
  });

  it('rejects malformed dates', () => {
    expect(() => formatMonth('09/20XX')).toThrow();
  });

  it('counts months inclusively', () => {
    expect(monthsBetween('2018-11', '2019-05')).toBe(7);
    expect(monthsBetween('2021-05', '2021-05')).toBe(1);
  });

  it('uses today for a current position', () => {
    expect(monthsBetween('2021-05', null, new Date(2026, 11, 15))).toBe(68);
  });

  it('formats durations', () => {
    expect(formatDuration(7)).toBe('7 mos');
    expect(formatDuration(12)).toBe('1 yr');
    expect(formatDuration(68)).toBe('5 yrs 8 mos');
  });

  it('formats periods', () => {
    expect(formatPeriod('2021-05', null)).toBe('May 2021 – Present');
    expect(formatPeriod('2014-06', '2017-06')).toBe('Jun 2014 – Jun 2017');
    expect(formatPeriod(undefined, '2011-06')).toBe('Jun 2011');
    expect(formatPeriod(undefined, undefined)).toBe('');
  });
});
