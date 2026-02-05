
export enum ReadingSlot {
  FASTING = 'Fasting',
  BEFORE_BREAKFAST = 'Before Breakfast',
  AFTER_BREAKFAST = 'After Breakfast',
  BEFORE_LUNCH = 'Before Lunch',
  AFTER_LUNCH = 'After Lunch',
  BEFORE_DINNER = 'Before Dinner',
  AFTER_DINNER = 'After Dinner'
}

export interface User {
  username: string;
  accessKey: string;
}

export interface GlucoseReading {
  id: string;
  date: string; // YYYY-MM-DD
  readings: Partial<Record<ReadingSlot, number>>;
  notes?: string;
}

export interface HealthStats {
  average: number;
  min: number;
  max: number;
  count: number;
  outOfRangeCount: number;
}
