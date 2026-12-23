export const SCHEDULE_HOUR_START = 8
export const SCHEDULE_HOUR_END = 20

export function getScheduleHours(): number[] {
  const hours: number[] = []
  for (let h = SCHEDULE_HOUR_START; h <= SCHEDULE_HOUR_END; h++) {
    hours.push(h)
  }
  return hours
}

export function formatHour(h: number): string {
  return `${h}:00`
}

export function isValidHour(h: number | null | undefined): h is number {
  return h != null && h >= SCHEDULE_HOUR_START && h <= SCHEDULE_HOUR_END
}
