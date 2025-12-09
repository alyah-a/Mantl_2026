import { google } from "googleapis"
import { getCalendarIdForPerson } from "./dpCalendarMapping"

interface CalendarEvent {
  id: string
  summary: string
  start: {
    dateTime?: string
    date?: string
  }
  end: {
    dateTime?: string
    date?: string
  }
}

type EventStatus = "free" | "potential" | "hold" | "firm" | "other"
type AvailabilityStatus = "Free" | "Hold" | "Booked" | "Other"

interface DayStatus {
  date: string
  status: EventStatus
  events: CalendarEvent[]
}

interface AvailabilityResult {
  dpName: string
  status: AvailabilityStatus
  isPartial: boolean
  bookingDetails: string[]
  dayStatuses: DayStatus[]
  conflicts: CalendarEvent[]
  calendarId?: string
  hasCalendar: boolean
  summary: {
    freeDays: number
    potentialDays: number
    holdDays: number
    firmDays: number
    otherDays: number
  }
}

function categorizeEventByTitle(title: string): EventStatus {
  const upperTitle = title.toUpperCase()

  if (upperTitle.startsWith("FIRM") || upperTitle.startsWith("FEATURE") ||upperTitle.startsWith("CONFIRMED")) {
    return "firm"
  } else if (
    upperTitle.startsWith("H") ||
    upperTitle.startsWith("1H") ||
    upperTitle.startsWith("2H") ||
    upperTitle.startsWith("ARTISTRY HOLD") ||
    upperTitle.startsWith("HOLD") ||
    upperTitle.startsWith("WPA HOLD")
  ) {
    return "hold"
  } else if (upperTitle.startsWith("POTENTIAL") || upperTitle.startsWith("POT")) {
    return "potential"
  } else if (
    upperTitle.startsWith("DIRLOSS") ||
    upperTitle.startsWith("DIR LOSS") ||
    upperTitle.startsWith("ALTDIR") ||
    upperTitle.startsWith("ALT DP") ||
    upperTitle.startsWith("Cancelled")
  ) {
    return "free" // These are ignored/treated as free
  } else {
    return "other"
  }
}

function getDayStatus(events: CalendarEvent[]): EventStatus {
  let status: EventStatus = "free"

  for (const event of events) {
    const eventStatus = categorizeEventByTitle(event.summary || "")

    // Skip DIRLOSS/ALTDIR events
    if (event.summary?.toUpperCase().startsWith("DIRLOSS") || event.summary?.toUpperCase().startsWith("ALTDIR")) {
      continue
    }

    // Priority order: firm > hold > potential > other > free
    if (eventStatus === "firm") {
      status = "firm"
      break // Firm takes precedence over everything
    } else if (eventStatus === "hold") {
      if (status !== "firm") status = "hold"
    } else if (eventStatus === "potential") {
      if (status !== "firm" && status !== "hold") status = "potential"
    } else if (eventStatus === "other") {
      if (status === "free") status = "other"
    }
  }

  return status
}

function getDateList(startDate: string, endDate: string): string[] {
  const dates: string[] = []
  const start = new Date(startDate)
  const end = new Date(endDate)

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    dates.push(d.toISOString().split("T")[0])
  }

  return dates
}

// Helper function to convert date array to ranges
function formatDateRange(dates: string[]): string {
  if (dates.length === 0) return ""

  // Sort dates to ensure proper ordering
  const sortedDates = dates.sort()

  if (sortedDates.length === 1) {
    return new Date(sortedDates[0]).toLocaleDateString("en-US", { month: "short", day: "numeric" })
  }

  const ranges: string[] = []
  let rangeStart = 0

  for (let i = 1; i <= sortedDates.length; i++) {
    // Check if this is the end of a consecutive range
    const isEndOfRange =
      i === sortedDates.length || new Date(sortedDates[i]).getTime() - new Date(sortedDates[i - 1]).getTime() > 86400000 // More than 1 day

    if (isEndOfRange) {
      const startDate = new Date(sortedDates[rangeStart]).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })

      if (rangeStart === i - 1) {
        // Single date
        ranges.push(startDate)
      } else {
        // Date range - show start and end
        const endDate = new Date(sortedDates[i - 1]).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })
        ranges.push(`${startDate} - ${endDate}`)
      }
      rangeStart = i
    }
  }

  return ranges.join(", ")
}

function determineOverallAvailability(dayStatuses: DayStatus[]): {
  status: AvailabilityStatus
  isPartial: boolean
  bookingDetails: string[]
} {
  const totalDays = dayStatuses.length
  const freeDays = dayStatuses.filter((day) => day.status === "free")
  const firmDays = dayStatuses.filter((day) => day.status === "firm")
  const holdDays = dayStatuses.filter((day) => day.status === "hold")
  const potentialDays = dayStatuses.filter((day) => day.status === "potential")
  const otherDays = dayStatuses.filter((day) => day.status === "other")

  const bookingDetails: string[] = []

  // Helper function to group events by name and create date ranges
  const formatEventRanges = (days: DayStatus[], eventType: "firm" | "hold" | "potential" | "other") => {
    const eventGroups: { [eventName: string]: string[] } = {}

    days.forEach((day) => {
      day.events.forEach((event) => {
        if (
          event.summary &&
          !event.summary.toUpperCase().startsWith("DIRLOSS") &&
          !event.summary.toUpperCase().startsWith("ALTDIR")
        ) {
          const eventStatus = categorizeEventByTitle(event.summary)
          if (eventStatus === eventType) {
            // Clean up the event name for grouping
            const eventName = event.summary.trim()
            if (!eventGroups[eventName]) {
              eventGroups[eventName] = []
            }
            // Only add unique dates
            if (!eventGroups[eventName].includes(day.date)) {
              eventGroups[eventName].push(day.date)
            }
          }
        }
      })
    })

    // Format each event group with date ranges
    Object.entries(eventGroups).forEach(([eventName, dates]) => {
      if (dates.length > 0) {
        const dateRange = formatDateRange(dates)
        bookingDetails.push(`${dateRange}: ${eventName}`)
      }
    })
  }

  // Collect booking details with date ranges
  formatEventRanges(firmDays, "firm")
  formatEventRanges(holdDays, "hold")
  formatEventRanges(potentialDays, "potential")
  formatEventRanges(otherDays, "other")

  // Determine primary status and partial flag
  let primaryStatus: AvailabilityStatus = "Free"
  let isPartial = false

  if (firmDays.length > 0) {
    primaryStatus = "Booked"
    // It's partial if not all days are booked
    isPartial = firmDays.length < totalDays
  } else if (holdDays.length > 0) {
    primaryStatus = "Hold"
    // It's partial if not all days are on hold
    isPartial = holdDays.length < totalDays
  } else if (otherDays.length > 0) {
    primaryStatus = "Other"
    // It's partial if not all days have other events
    isPartial = otherDays.length < totalDays
  } else if (potentialDays.length > 0) {
    // If only potentials, still show as Free but mark as partial
    primaryStatus = "Free"
    isPartial = true
  }

  return { status: primaryStatus, isPartial, bookingDetails }
}

export async function checkDPAvailability(
  dpName: string,
  startDate: string,
  endDate: string,
  calendarId?: string,
  personType: "DP" | "PD" = "DP",
): Promise<AvailabilityResult> {
  console.log(`[v0] Checking availability for ${personType}: ${dpName}`)

  const targetCalendarId = calendarId || (await getCalendarIdForPerson(dpName, personType))

  console.log(`[v0] Calendar ID for ${dpName}: ${targetCalendarId || "NOT FOUND"}`)

  if (!targetCalendarId) {
    console.log(`[v0] No calendar ID found for ${dpName}`)
    return {
      dpName,
      status: "Free" as AvailabilityStatus,
      isPartial: false,
      bookingDetails: ["⚠️ Calendar not configured - unable to check availability"],
      dayStatuses: [],
      conflicts: [],
      calendarId: undefined,
      hasCalendar: false,
      summary: {
        freeDays: 0,
        potentialDays: 0,
        holdDays: 0,
        firmDays: 0,
        otherDays: 0,
      },
    }
  }

  try {
    // Initialize Google Calendar API
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_CLIENT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      },
      scopes: ["https://www.googleapis.com/auth/calendar.readonly"],
    })

    const calendar = google.calendar({ version: "v3", auth })

    // Get list of dates to check
    const dateList = getDateList(startDate, endDate)

    console.log(`[v0] Checking calendar for ${dpName} with ID: ${targetCalendarId}`)

    // Query calendar for events in the date range
    const response = await calendar.events.list({
      calendarId: targetCalendarId,
      timeMin: new Date(startDate).toISOString(),
      timeMax: new Date(endDate + "T23:59:59").toISOString(),
      singleEvents: true,
      orderBy: "startTime",
    })

    const allEvents = (response.data.items || []) as CalendarEvent[]
    console.log(`[v0] Found ${allEvents.length} events for ${dpName}`)

    // Group events by date and determine status for each day
    const dayStatuses: DayStatus[] = dateList.map((date) => {
      const dayEvents = allEvents.filter((event) => {
        const start = new Date(event.start.date || event.start.dateTime || "")
        const end = new Date(event.end.date || event.end.dateTime || "")

        const current = new Date(date)
        current.setHours(0, 0, 0, 0)

        // Google Calendar uses exclusive end dates for all-day events
        const endAdjusted = new Date(end)
        if (event.start.date) endAdjusted.setDate(endAdjusted.getDate() - 1)

        return current >= start && current <= endAdjusted
      })

      const status = getDayStatus(dayEvents)

      return {
        date,
        status,
        events: dayEvents,
      }
    })

    // Get conflicts (non-free days)
    const conflicts = allEvents.filter((event) => {
      const title = event.summary?.toUpperCase() || ""
      return !title.startsWith("DIRLOSS") && !title.startsWith("ALTDIR")
    })

    // Calculate summary statistics
    const summary = {
      freeDays: dayStatuses.filter((day) => day.status === "free").length,
      potentialDays: dayStatuses.filter((day) => day.status === "potential").length,
      holdDays: dayStatuses.filter((day) => day.status === "hold").length,
      firmDays: dayStatuses.filter((day) => day.status === "firm").length,
      otherDays: dayStatuses.filter((day) => day.status === "other").length,
    }

    // Determine overall availability and booking details
    const { status, isPartial, bookingDetails } = determineOverallAvailability(dayStatuses)

    return {
      dpName,
      status,
      isPartial,
      bookingDetails,
      dayStatuses,
      conflicts,
      calendarId: targetCalendarId,
      hasCalendar: true,
      summary,
    }
  } catch (error) {
    console.error(`[v0] Error checking calendar for ${dpName}:`, error)
    // Return error status instead of mock data
    return {
      dpName,
      status: "Free" as AvailabilityStatus,
      isPartial: false,
      bookingDetails: [`❌ Calendar access error: ${error instanceof Error ? error.message : "Unknown error"}`],
      dayStatuses: [],
      conflicts: [],
      calendarId: calendarId,
      hasCalendar: false,
      summary: {
        freeDays: 0,
        potentialDays: 0,
        holdDays: 0,
        firmDays: 0,
        otherDays: 0,
      },
    }
  }
}

export async function checkMultipleDPAvailability(
  dpNames: string[],
  startDate: string,
  endDate: string,
  personType: "DP" | "PD" = "DP",
): Promise<AvailabilityResult[]> {
  const promises = dpNames.map((dpName) => checkDPAvailability(dpName, startDate, endDate, undefined, personType))
  return Promise.all(promises)
}
