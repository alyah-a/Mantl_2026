import { type NextRequest, NextResponse } from "next/server"
import googleSheetsService from "@/lib/googleSheetsService"
import dynamicDPDatabase from "@/lib/dynamicDPDatabase"
import { getGoogleSheetsConfig } from "@/lib/envValidation"

export async function POST(request: NextRequest) {
  try {
    const { personName, reelType, reelUrl, personType = "DP" } = await request.json()

    if (!personName || !reelType || !reelUrl) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const config = getGoogleSheetsConfig()
    let range = config.range

    // Use the correct sheet based on person type
    if (personType === "PD") {
      range = range.replace("Sheet1", "Production Design Reels")
    }

    // First, check if the reel type column already exists
    const spreadsheetId = config.spreadsheetId
    const existingReelTypes = await dynamicDPDatabase.getReelTypes(personType)

    // If the reel type doesn't exist, we need to add a new column
    if (!existingReelTypes.includes(reelType)) {
      // Add the new column header
      await googleSheetsService.addReelTypeColumn(spreadsheetId, reelType, range)
    }

    // Now update the reel URL for this person
    await googleSheetsService.updateReelUrl(spreadsheetId, personName, reelType, reelUrl, range)

    // Force refresh the cache
    await dynamicDPDatabase.forceRefresh()

    return NextResponse.json({ success: true, message: "Reel added successfully" })
  } catch (error) {
    console.error("Error adding reel:", error)
    return NextResponse.json({ error: "Failed to add reel", details: String(error) }, { status: 500 })
  }
}
