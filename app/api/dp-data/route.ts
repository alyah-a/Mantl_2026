import { type NextRequest, NextResponse } from "next/server"
import dynamicDPDatabase from "@/lib/dynamicDPDatabase"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get("action")
    const personType = (searchParams.get("personType") as "DP" | "PD") || "DP"

    switch (action) {
      case "reel-types":
        const reelTypes = await dynamicDPDatabase.getReelTypes(personType)
        return NextResponse.json({ reelTypes })

      case "all-names":
        const allPersons = await dynamicDPDatabase.getAllPersons(personType)
        const names = allPersons.map((person) => person.name).sort()
        return NextResponse.json({ names })

      case "all-dps":
        const allPersonsData = await dynamicDPDatabase.getAllPersons(personType)
        return NextResponse.json({ dps: allPersonsData })

      case "get-person":
        const personNameForGet = searchParams.get("name")
        if (!personNameForGet) {
          return NextResponse.json({ error: `${personType} name required` }, { status: 400 })
        }
        const personData = await dynamicDPDatabase.getPersonByName(personNameForGet, personType)
        if (!personData) {
          return NextResponse.json({ error: `${personType} not found` }, { status: 404 })
        }
        return NextResponse.json(personData)

      case "dp-by-name":
        const personName = searchParams.get("name")
        if (!personName) {
          return NextResponse.json({ error: `${personType} name required` }, { status: 400 })
        }
        const person = await dynamicDPDatabase.getPersonByName(personName, personType)
        return NextResponse.json({ dp: person })

      case "dps-with-reel-type":
        const reelType = searchParams.get("reelType")
        if (!reelType) {
          return NextResponse.json({ error: "Reel type required" }, { status: 400 })
        }
        const personsWithReel = await dynamicDPDatabase.getPersonsWithReelType(reelType, personType)
        return NextResponse.json({ dps: personsWithReel })

      case "calendar-id":
        const personNameForCalendar = searchParams.get("name")
        if (!personNameForCalendar) {
          return NextResponse.json({ error: `${personType} name required` }, { status: 400 })
        }
        const calendarId = await dynamicDPDatabase.getCalendarIdForPerson(personNameForCalendar, personType)
        return NextResponse.json({ calendarId })

      case "dps-with-calendars":
        const personsWithCalendars = await dynamicDPDatabase.getPersonsWithCalendars(personType)
        return NextResponse.json({ dps: personsWithCalendars })

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 })
    }
  } catch (error) {
    console.error("DP data API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { action } = await request.json()

    if (action === "refresh-cache") {
      await dynamicDPDatabase.forceRefresh()
      return NextResponse.json({ success: true, message: "Cache refreshed" })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("DP data API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
