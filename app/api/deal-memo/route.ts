import { createAndPopulateDoc } from "@/lib/createGoogleDoc"
import { formatBookedDates, calculateFromShootRate } from "@/lib/generateDealMemoText"
import { type NextRequest, NextResponse } from "next/server"

const mockDPData: Record<string, any> = {
  "John Smith": {
    name: "John Smith",
    legalEntity: "John Smith Productions LLC",
    phone: "(555) 123-4567",
    email: "john.smith@email.com",
    address: "123 Main St, Los Angeles, CA 90210",
  },
  "Sarah Johnson": {
    name: "Sarah Johnson",
    legalEntity: "Sarah Johnson DP Services",
    phone: "(555) 234-5678",
    email: "sarah.johnson@email.com",
    address: "456 Oak Ave, Beverly Hills, CA 90212",
  },
  "Mike Chen": {
    name: "Mike Chen",
    legalEntity: "Chen Cinematography Inc",
    phone: "(555) 345-6789",
    email: "mike.chen@email.com",
    address: "789 Pine St, Santa Monica, CA 90401",
  },
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    const {
      memoDate,
      jobNumber,
      clientContactName,
      productionCompany,
      clientStreet,
      clientCity,
      clientPostal,
      selectedDP,
      projectTitle,
      directorName,
      shootLocation,
      repSignedDate,
      clientSignedDate,
      selectedAgent,
      bookedDates,
    } = body

    // Generate job number if not provided
    const finalJobNumber =
      jobNumber ||
      `${new Date().getFullYear().toString().slice(-2)}-${(new Date().getMonth() + 1)
        .toString()
        .padStart(2, "0")}-${Math.floor(Math.random() * 99)
        .toString()
        .padStart(2, "0")} MN`

    const dpFromMock = mockDPData[selectedDP]

    const dpDetails = dpFromMock
      ? {
          legalEntity: dpFromMock.legalEntity,
          phone: dpFromMock.phone,
          email: dpFromMock.email,
          address: dpFromMock.address,
        }
      : {
          legalEntity: selectedDP || "DP Name",
          phone: "(555) 000-0000",
          email: "dp@email.com",
          address: "DP Address",
        }

    // Find shoot day rate for calculations
    const shootDay = bookedDates?.find((booking: any) => booking.type === "Shoot Day")
    const shootRate = shootDay?.rate ? Number.parseFloat(shootDay.rate.replace(/[$,]/g, "")) : 4500

    const { otPer30min, guarantee, mealPenalty } = calculateFromShootRate(shootRate)
    const bookedDatesFormatted = formatBookedDates(bookedDates || [])

    // Format client address
    const clientAddress = [clientStreet, clientCity, clientPostal].filter(Boolean).join(", ")

    const docData = {
      MEMO_DATE: formatDate(memoDate) || formatDate(new Date().toISOString()),
      JOB_NUMBER: finalJobNumber,
      CLIENT_NAME: clientContactName || "[Client Contact Name]",
      CLIENT_COMPANY: productionCompany || "CLIENT COMPANY",
      CLIENT_STREET: clientStreet || "[Client Street]",
      CLIENT_CITY: clientCity || "[Client City]",
      CLIENT_POSTAL: clientPostal || "[Client Postal]",
      DP_LEGAL_ENTITY: dpDetails.legalEntity,
      DP_PHONE: dpDetails.phone,
      DP_EMAIL: dpDetails.email,
      DP_NAME: selectedDP || "DP Name",
      DP_ADDRESS: dpDetails.address,
      PROJECT_TITLE: projectTitle || "PROJECT NAME",
      DIRECTOR_NAME: directorName || "[Director Name]",
      LOCATION: shootLocation || "[Location]",
      BOOKED_DATES: bookedDatesFormatted,
      OT_RATE_30MIN: `$${otPer30min.toFixed(2)}`,
      GUARANTEE_RATE: `$${guarantee.toFixed(2)}`,
      MEAL_PENALTY: `$${mealPenalty.toFixed(2)}`,
      REP_SIGNED_DATE: formatDate(repSignedDate) || formatDate(new Date().toISOString()),
      CLIENT_SIGNED_DATE: formatDate(clientSignedDate) || formatDate(new Date().toISOString()),
      AGENT_NAME: selectedAgent || "Monica Remark",
    }

    const docLink = await createAndPopulateDoc(docData)

    return NextResponse.json({
      docLink,
      jobNumber: finalJobNumber,
      type: "deal-memo",
    })
  } catch (error) {
    console.error("Deal memo generation error:", error)
    return NextResponse.json({ error: "Failed to generate deal memo" }, { status: 500 })
  }
}

function formatDate(dateStr: string): string {
  if (!dateStr) return ""

  const date = new Date(dateStr)
  return date
    .toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
    .replace(/(\d+)/, (match) => {
      const day = Number.parseInt(match)
      const suffix =
        day === 1 || day === 21 || day === 31
          ? "st"
          : day === 2 || day === 22
            ? "nd"
            : day === 3 || day === 23
              ? "rd"
              : "th"
      return day + suffix
    })
}
