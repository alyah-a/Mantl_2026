import dynamicDPDatabase from "./dynamicDPDatabase"

export async function getCalendarIdForPerson(
  personName: string,
  personType: "DP" | "PD" = "DP",
): Promise<string | undefined> {
  try {
    console.log(`[v0] Fetching calendar ID for ${personType}: ${personName}`)

    if (typeof window === "undefined") {
      console.log(`[v0] Server-side call - using direct database access`)
      const calendarId = await dynamicDPDatabase.getCalendarIdForPerson(personName, personType)
      console.log(`[v0] Direct database result for ${personName}: ${calendarId}`)
      return calendarId
    } else {
      // Client-side: use fetch API
      console.log(`[v0] Client-side call - using fetch API`)
      const response = await fetch(
        `/api/dp-data?action=calendar-id&name=${encodeURIComponent(personName)}&personType=${personType}`,
      )
      if (!response.ok) {
        console.log(`[v0] API response not OK for ${personName}: ${response.status}`)
        return undefined
      }
      const data = await response.json()
      console.log(`[v0] Calendar ID response for ${personName}:`, data)
      return data.calendarId
    }
  } catch (error) {
    console.error(`[v0] Error fetching calendar ID for ${personName}:`, error)
    return undefined
  }
}

export async function getCalendarIdForDP(dpName: string): Promise<string | undefined> {
  return getCalendarIdForPerson(dpName, "DP")
}

export async function getPersonsWithCalendars(personType: "DP" | "PD" = "DP"): Promise<string[]> {
  try {
    const response = await fetch(`/api/dp-data?action=dps-with-calendars&personType=${personType}`)
    if (!response.ok) return []
    const data = await response.json()
    return data.dps
  } catch (error) {
    console.error(`Error fetching ${personType}s with calendars:`, error)
    return []
  }
}

export async function getDPsWithCalendars(): Promise<string[]> {
  return getPersonsWithCalendars("DP")
}
