import type { TimeSlot } from './types';

export const HOUR_TO_TIME: Record<number, TimeSlot> = {
  1:  { start: '9:00',  end: '9:50'  },
  2:  { start: '9:55',  end: '10:45' },
  3:  { start: '10:55', end: '11:45' },
  4:  { start: '11:50', end: '12:40' },
  5:  { start: '12:50', end: '13:40' },
  6:  { start: '13:45', end: '14:35' },
  7:  { start: '16:10', end: '17:00' },
  8:  { start: '17:05', end: '17:55' },
  9:  { start: '18:05', end: '18:55' },
  10: { start: '19:00', end: '19:50' },
};