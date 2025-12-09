import { type NextRequest, NextResponse } from "next/server"
import { google } from "googleapis"

export async function POST(request: NextRequest) {
  try {
    const { calendarId, eventId, startDate, endDate, projectName, notes } = await request.json()

    if (!calendarId || !eventId || !startDate || !endDate || !projectName) {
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

    // Update the event
    const event = {
      summary: projectName,
      description: notes || "",
      start: {
        date: startDate,
      },
      end: {
        // Google Calendar uses exclusive end dates, so we need to add 1 day
        date: new Date(new Date(endDate).getTime() + 86400000).toISOString().split("T")[0],
      },
    }

    const response = await calendar.events.update({
      calendarId,
      eventId,
      requestBody: event,
    })

    return NextResponse.json({
      success: true,
      eventId: response.data.id,
      message: "Booking updated successfully",
    })
  } catch (error) {
    console.error("Error updating booking:", error)
    return NextResponse.json(
      { error: "Failed to update booking", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
