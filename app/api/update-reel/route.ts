import { type NextRequest, NextResponse } from "next/server"
import googleSheetsService from "@/lib/googleSheetsService"
import { getGoogleSheetsConfig } from "@/lib/envValidation"
import dynamicDPDatabase from "@/lib/dynamicDPDatabase"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { personName, reelType, newUrl, personType } = body

    if (!personName || !reelType || !newUrl) {
      return NextResponse.json({ error: "Missing required fields: personName, reelType, newUrl" }, { status: 400 })
    }

    // Validate URL format
    if (!newUrl.startsWith("http://") && !newUrl.startsWith("https://")) {
      return NextResponse.json(
        { error: "Invalid URL format. URL must start with http:// or https://" },
        { status: 400 },
      )
    }

    const config = getGoogleSheetsConfig()

    // Determine the correct sheet range based on person type
    let range = config.range
    if (personType === "PD") {
      range = config.range.replace("Sheet1", "Production Design Reels")
    }

    // Update the Google Sheet
    await googleSheetsService.updateReelUrl(config.spreadsheetId, personName, reelType, newUrl, range)

    // Force refresh the cache to get the updated data
    await dynamicDPDatabase.forceRefresh()

    return NextResponse.json({
      success: true,
      message: `Successfully updated ${reelType} reel for ${personName}`,
    })
  } catch (error) {
    console.error("Update reel error:", error)
    return NextResponse.json({ error: `Failed to update reel: ${error}` }, { status: 500 })
  }
}
