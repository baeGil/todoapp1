export const VIETNAM_TIMEZONE = "Asia/Ho_Chi_Minh"

export function getVietnamTime(date?: Date): Date {
  const targetDate = date || new Date()
  return new Date(targetDate.toLocaleString("en-US", { timeZone: VIETNAM_TIMEZONE }))
}

export function formatVietnamTime(date: Date, options?: Intl.DateTimeFormatOptions): string {
  return date.toLocaleString("vi-VN", {
    timeZone: VIETNAM_TIMEZONE,
    ...options,
  })
}

export function isToday(date: Date): boolean {
  const today = getVietnamTime()
  const targetDate = getVietnamTime(date)

  return today.toDateString() === targetDate.toDateString()
}

export function getStartOfDay(date?: Date): Date {
  const vietnamDate = getVietnamTime(date)
  vietnamDate.setHours(0, 0, 0, 0)
  return vietnamDate
}

export function getEndOfDay(date?: Date): Date {
  const vietnamDate = getVietnamTime(date)
  vietnamDate.setHours(23, 59, 59, 999)
  return vietnamDate
}
