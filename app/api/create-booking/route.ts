import { type NextRequest, NextResponse } from "next/server"
import { google } from "googleapis"

export async function POST(request: NextRequest) {
  try {
    const { calendarId, startDate, endDate, projectName, notes } = await request.json()

    if (!calendarId || !startDate || !endDate || !projectName) {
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

    const summary = projectName

    // Create the event
    const event = {
      summary,
      description: notes || "",
      start: {
        date: startDate,
      },
      end: {
        // Google Calendar uses exclusive end dates, so we need to add 1 day
        date: new Date(new Date(endDate).getTime() + 86400000).toISOString().split("T")[0],
      },
    }

    const response = await calendar.events.insert({
      calendarId,
      requestBody: event,
    })

    return NextResponse.json({
      success: true,
      eventId: response.data.id,
      message: "Booking created successfully",
    })
  } catch (error) {
    console.error("Error creating booking:", error)
    return NextResponse.json(
      { error: "Failed to create booking", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
