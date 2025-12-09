import { type NextRequest, NextResponse } from "next/server"
import { google } from "googleapis"

export async function POST(request: NextRequest) {
  try {
    const { calendarId, eventId } = await request.json()

    if (!calendarId || !eventId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Initialize Google Calendar API with write permissions
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_CLIENT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      },
      scopes: ["https://www.googleapis.com/auth/calendar"],
    })

    const calendar = google.calendar({ version: "v3", auth })

    // Delete the event
    await calendar.events.delete({
      calendarId,
      eventId,
    })

    return NextResponse.json({
      success: true,
      message: "Booking deleted successfully",
    })
  } catch (error) {
    console.error("Error deleting booking:", error)
    return NextResponse.json(
      { error: "Failed to delete booking", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
