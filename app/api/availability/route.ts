import { type NextRequest, NextResponse } from "next/server"
import { checkMultipleDPAvailability } from "@/lib/googleCalendar"
import dynamicDPDatabase from "@/lib/dynamicDPDatabase"

export async function POST(request: NextRequest) {
  try {
    const { startDate, endDate, reelType, specificDPs, personType = "DP" } = await request.json()

    if (!startDate || !endDate) {
      return NextResponse.json({ error: "Start date and end date are required" }, { status: 400 })
    }

    let targetPersons: string[] = []

    if (specificDPs && specificDPs.length > 0) {
      targetPersons = specificDPs
    } else if (reelType) {
      const personsWithReelType = await dynamicDPDatabase.getPersonsWithReelType(reelType, personType)
      targetPersons = personsWithReelType.map((person) => person.name)
    } else {
      const allPersons = await dynamicDPDatabase.getAllPersons(personType)
      targetPersons = allPersons.map((person) => person.name)
    }

    const availabilityResults = await checkMultipleDPAvailability(targetPersons, startDate, endDate, personType)

    const enhancedResults = await Promise.all(
      availabilityResults.map(async (result) => {
        const personData = await dynamicDPDatabase.getPersonByName(result.dpName, personType)
        const availableReels = personData?.reels || {}

        let bestReelType = personType === "PD" ? "Best Commercial Reel" : "MANTL GENERAL REEL"
        let bestReelLink = availableReels[bestReelType] || ""

        if (reelType && availableReels[reelType]) {
          bestReelType = reelType
          bestReelLink = availableReels[reelType]
        } else if (availableReels["Best Commercial Reel"]) {
          bestReelType = "Best Commercial Reel"
          bestReelLink = availableReels["Best Commercial Reel"]
        } else if (personType === "DP" && availableReels["MANTL GENERAL REEL"]) {
          bestReelType = "MANTL GENERAL REEL"
          bestReelLink = availableReels["MANTL GENERAL REEL"]
        }

        return {
          ...result,
          reelType: bestReelType,
          reelLink: bestReelLink,
          allReels: availableReels,
        }
      }),
    )

    const sortedResults = enhancedResults.sort((a, b) => {
      const statusOrder = { Free: 0, Hold: 1, Other: 2, Booked: 3 }
      const statusDiff = statusOrder[a.status] - statusOrder[b.status]

      if (statusDiff !== 0) return statusDiff

      if (a.hasCalendar && !b.hasCalendar) return -1
      if (!a.hasCalendar && b.hasCalendar) return 1

      return 0
    })

    return NextResponse.json({
      results: sortedResults,
      totalChecked: targetPersons.length,
      dateRange: { startDate, endDate },
      reelTypeFilter: reelType || null,
    })
  } catch (error) {
    console.error("Availability check error:", error)
    return NextResponse.json({ error: "Failed to check availability" }, { status: 500 })
  }
}
