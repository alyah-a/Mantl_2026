import { type NextRequest, NextResponse } from "next/server"
import { checkDPAvailability } from "@/lib/googleCalendar"

export async function POST(request: NextRequest) {
  try {
    const { personName, startDate, endDate, personType = "DP" } = await request.json()

    if (!personName || !startDate || !endDate) {
      return NextResponse.json({ error: "Person name, start date, and end date are required" }, { status: 400 })
    }

    const availabilityResult = await checkDPAvailability(personName, startDate, endDate, undefined, personType)

    return NextResponse.json({
      dpName: availabilityResult.dpName,
      status: availabilityResult.status,
      dayStatuses: availabilityResult.dayStatuses,
      hasCalendar: availabilityResult.hasCalendar,
      summary: availabilityResult.summary,
    })
  } catch (error) {
    console.error("Calendar view error:", error)
    return NextResponse.json({ error: "Failed to fetch calendar data" }, { status: 500 })
  }
}
