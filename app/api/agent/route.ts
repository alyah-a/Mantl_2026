import { type NextRequest, NextResponse } from "next/server"
import { generateText } from "ai"
import { openai } from "@ai-sdk/openai"
import dynamicDPDatabase from "@/lib/dynamicDPDatabase"

const reelDatabase = {
  automotive: ["Dynamic tracking shots", "Engine close-ups", "Lifestyle driving", "Studio beauty shots"],
  comedy: ["Character reactions", "Timing-based cuts", "Everyday situations", "Comedic reveals"],
  cinematic: ["Sweeping camera moves", "Dramatic lighting", "Epic landscapes", "Emotional moments"],
  fashion: ["Model portraits", "Fabric details", "Runway shots", "Lifestyle scenes"],
  food: ["Ingredient prep", "Steam and sizzle", "Final plating", "Appetite appeal"],
  tech: ["Product reveals", "Interface demos", "Clean environments", "Innovation focus"],
  luxury: ["High-end fashion", "Elegant settings", "Luxury car shots", "Elite lifestyle"],
  sports: ["Action shots", "Sports events", "Player interviews", "Dynamic gameplay"],
}

export async function POST(request: NextRequest) {
  try {
    const { action, data } = await request.json()

    switch (action) {
      case "match-dps":
        return await handleDPMatching(data)
      case "check-availability":
        return await handleAvailabilityCheck(data)
      case "generate-deal-memo":
        return await handleDealMemoGeneration(data)
      case "create-reel":
        return await handleReelCreation(data)
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 })
    }
  } catch (error) {
    console.error("Agent error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

async function handleDPMatching(data: any) {
  const { projectBrief, clientEmail } = data

  const { text: analysisText } = await generateText({
    model: openai("gpt-4o"),
    prompt: `Analyze this project brief and extract key information in JSON format:
    "${projectBrief}"
    
    Return a JSON object with these fields:
    - projectType: (automotive, fashion, comedy, etc.)
    - brand: (brand name if mentioned)
    - style: (visual style requirements)
    - budget: (budget hints if mentioned)
    - location: (shooting location if mentioned)
    - dates: (shooting dates if mentioned)
    - keyRequirements: (array of key requirements)
    
    Only return the JSON object, no other text.`,
  })

  let analysis
  try {
    analysis = JSON.parse(analysisText)
  } catch (e) {
    analysis = {
      projectType: "commercial",
      style: "professional",
      keyRequirements: ["professional", "experienced"],
    }
  }

  const allDPs = await dynamicDPDatabase.getAllDPs()

  const dpDatabase = allDPs.map((dp) => ({
    name: dp.name,
    specialties: Object.keys(dp.reels),
    experience: "Professional",
    location: "Various",
    rate: "$3000/day",
    portfolio: Object.keys(dp.reels).slice(0, 4),
    style: "Professional, versatile",
    availability: true,
  }))

  const scoredDPs = dpDatabase.map((dp) => {
    let score = 0
    const reasoning = []

    if (
      dp.specialties.some(
        (spec) =>
          spec.toLowerCase().includes(analysis.projectType?.toLowerCase() || "") ||
          analysis.keyRequirements?.some((req: string) => req.toLowerCase().includes(spec.toLowerCase())),
      )
    ) {
      score += 40
      reasoning.push(`Specializes in ${analysis.projectType}`)
    }

    if (analysis.brand && dp.portfolio.some((brand) => brand.toLowerCase().includes(analysis.brand.toLowerCase()))) {
      score += 30
      reasoning.push(`Has worked with ${analysis.brand}`)
    }

    if (analysis.style && dp.style.toLowerCase().includes(analysis.style.toLowerCase())) {
      score += 20
      reasoning.push(`Style matches: ${analysis.style}`)
    }

    if (analysis.location && dp.location.toLowerCase().includes(analysis.location.toLowerCase())) {
      score += 10
      reasoning.push(`Based in ${analysis.location}`)
    }

    return {
      ...dp,
      matchScore: Math.min(score, 100),
      reasoning: reasoning.join(", ") || "General experience and portfolio fit",
    }
  })

  const topMatches = scoredDPs.sort((a, b) => b.matchScore - a.matchScore).slice(0, 3)

  const { text: email } = await generateText({
    model: openai("gpt-4o"),
    prompt: `Write a professional email to a client presenting these 3 DP options for their project:

    Project Brief: ${projectBrief}
    Client Email: ${clientEmail}

    DP Options:
    ${topMatches
      .map(
        (dp, i) => `
    ${i + 1}. ${dp.name}
    - Experience: ${dp.experience}
    - Specialties: ${dp.specialties.join(", ")}
    - Rate: ${dp.rate}
    - Portfolio: ${dp.portfolio.join(", ")}
    - Style: ${dp.style}
    - Match Reasoning: ${dp.reasoning}
    `,
      )
      .join("\n")}

    Make it professional, highlight why each DP is a good fit, and include their rates and availability. End with next steps.`,
  })

  return NextResponse.json({
    type: "dp-matches",
    matches: topMatches.map((dp) => ({
      name: dp.name,
      specialties: dp.specialties.join(", "),
      matchScore: dp.matchScore,
      reasoning: dp.reasoning,
      rate: dp.rate,
      tags: dp.specialties,
    })),
    email,
  })
}

async function handleAvailabilityCheck(data: any) {
  const allDPs = await dynamicDPDatabase.getAllDPs()

  const availability = allDPs.map((dp) => ({
    name: dp.name,
    available: true,
    calendar: "Open for requested dates",
  }))

  return NextResponse.json({
    type: "availability",
    availability,
  })
}

async function handleDealMemoGeneration(data: any) {
  const {
    selectedDP,
    memoDate,
    jobNumber,
    productionCompany,
    clientContactName,
    projectTitle,
    clientStreet,
    clientCity,
    clientPostal,
    directorName,
    shootLocation,
    bookedDates,
    repSignedDate,
    clientSignedDate,
    selectedAgent,
  } = data

  const finalJobNumber =
    jobNumber ||
    `${new Date().getFullYear().toString().slice(-2)}-${(new Date().getMonth() + 1).toString().padStart(2, "0")}-${Math.floor(
      Math.random() * 99,
    )
      .toString()
      .padStart(2, "0")} MN`

  const formatDate = (dateStr: string) => {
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

  const formattedMemoDate = formatDate(memoDate) || formatDate(new Date().toISOString())

  const dpDetails = (await dynamicDPDatabase.getDPByName(selectedDP)) || {
    name: selectedDP || "DP Name",
    email: "dp@email.com",
    phone: "(000) 000-0000",
    address: "DP Address",
  }

  const clientAddress = [clientStreet, clientCity, clientPostal].filter(Boolean).join("\n")

  const bookedDatesSection =
    bookedDates
      ?.map((booking) => {
        const formattedDate = formatDate(booking.date)

        if (booking.type === "Weather Day") {
          return `${formattedDate}  Weather Day`
        } else if (booking.type === "Tech Day") {
          const rateMatch = booking.rate.match(/[\d,]+\.?\d*/)
          const overFiveRate = rateMatch ? Number.parseFloat(rateMatch[0].replace(/,/g, "")) : 4500
          const underFiveRate = overFiveRate / 2

          return `${formattedDate}  Tech Day @ $${underFiveRate.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (if tech is under 5 hours) or $${overFiveRate.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (if tech is over 5 hours)`
        } else {
          return `${formattedDate}  ${booking.type} @ ${booking.rate} ${booking.type === "Shoot Day" ? "(plus OT @ 1.5x hourly rate after 12 hours)" : ""}`
        }
      })
      .join("\n") || "[Booked Dates]"

  let mealPenaltyRate = 83.33
  let overtimeRate = 250.0

  const shootDay = bookedDates?.find((booking) => booking.type === "Shoot Day")
  if (shootDay && shootDay.rate) {
    const rateMatch = shootDay.rate.match(/[\d,]+\.?\d*/)
    if (rateMatch) {
      const shootDayRate = Number.parseFloat(rateMatch[0].replace(/,/g, ""))
      const hourlyRate = shootDayRate / 12
      const overtimeHourlyRate = hourlyRate * 1.5
      overtimeRate = overtimeHourlyRate / 2
      mealPenaltyRate = overtimeHourlyRate / 6
    }
  }

  const formattedMealPenalty = mealPenaltyRate.toFixed(2)
  const formattedOvertimeRate = overtimeRate.toFixed(2)

  const { text: memo } = await generateText({
    model: openai("gpt-4o"),
    prompt: `Generate a professional deal memo using this EXACT format and structure. Fill in the provided information but maintain the exact formatting, spacing, and language:

MANTLREPS.TV 

${formattedMemoDate}

RE: DEAL MEMO (Mantl Job ${finalJobNumber})

ATTN: ${clientContactName || "[Client Contact Name]"}
${productionCompany || "CLIENT COMPANY"}
${clientAddress || "[Client Address Line 1]\n[Client Address Line 2]\n[Client Address Line 3]"}

Dear ${clientContactName || "[Client Contact]"},
This letter shall confirm the terms of agreement between:

Artist: ${dpDetails.name}, Director of Photography
Artist Contact Info: Mobile: ${dpDetails.phone || "(000) 000-0000"}  Email: ${dpDetails.email || "dp@email.com"}
AND
Company: ${productionCompany || "CLIENT COMPANY"}
Project: ${projectTitle || "PROJECT NAME"}
Director: ${directorName || "[Director Name]"}
Location: ${shootLocation || "[Location]"}

BOOKED DATES/PROJECT RATES:
${bookedDatesSection}

For all dates listed, Artist is not required to render services on any day past midnight. Should Artist be required to render services any day past midnight such day shall be designated on deal memo as a night shoot. Otherwise, Client shall receive written approval from Artist in advance of shoot. Until then Artist is not obligated to work past midnight on any date listed in deal memo not specifically referred to as 'night shoot'.

OVERTIME: After twelve hours on the shoot day, ${dpDetails.name} shall be entitled to an overtime rate at 1.5x his hourly rate. Overtime is calculated in thirty(30) minute segments and an additional $${formattedOvertimeRate} will be charged to client per segment.

GUARANTEE: The services of ${dpDetails.name} and Fees noted herein are for Director of Photography services. ${dpDetails.name} shall be entitled to the full minimum negotiated rate of $10,000.00 on a *pay or play basis.
*Remuneration, if, through no fault of their own, ${dpDetails.name} is released from the contract.

TRAVEL: If Artist is required to stay overnight/travel farther than the ACCP Boundary, the following terms shall apply:

(a) Artist's work shall commence when Artist leaves Artist's principal residence and conclude when Artist returns to principal residence.
(b) When Artist is on location, work shall begin when Artist leaves location accommodations and conclude when Artist returns to location accommodations.
(c) Artist shall receive cash $ 100.00 per diem CAD for travel days and $50.00 per diem CAD for shoot days.
(d) Air travel, travel to and from the airport in both directions, car rental or other ground transportation arranged.
(e) Round trip, Business class in economy.
(f) Accommodations at the same hotel and in a room comparable to that of the director.
(g) Artist shall be reimbursed cell phone roaming costs at $15/per day for all booked days.

Deal memo ${finalJobNumber} continued on page 2...


MANTLREPS.TV 

Deal memo ${finalJobNumber} continued from page 1...

STILLS AND USAGE: The services of ${dpDetails.name} and Fees noted herein are for Director of Photography services ONLY. If still(s) or photograph(s) are used or exhibited in any way or form from footage shot by ${dpDetails.name}, then both a Photographer Day Fee and Photographer Usage Fee or Buy Out Fee shall be applied and must be negotiated in good faith at such time.

POST/TRANSFER: ${dpDetails.name} shall have reasonable consultation rights with Production Company's/director's decision of the final color correct transfer of the project. The Production Company shall provide ${dpDetails.name} with reasonable notice of the date, time and location of the color transfer.

CREW AND EQUIPMENT: ${dpDetails.name} shall have mutual approval of crew and equipment at the producer's discretion.

MEAL PENALTY: Meals must be a minimum of thirty(30) minutes. The first meal, or lunch, can be called between the fourth (4th) and sixth (6th) hours after Artist call time. The second meal must be called no more than six(6) hours after returning back to work from the first meal. Meal penalty is calculated in thirty(30) minute segments and an additional $${formattedMealPenalty} will be charged to client per segment. In addition, if in overtime, and 2nd meal is skipped for the day, an additional $${formattedMealPenalty} is incurred by client.

TURNAROUND: There is a minimum ten(10) hour period 'turnaround' between camera wrap and Artist call time the following day. Encroachment of turnaround is an additional $${formattedMealPenalty} per thirty(30) minutes until a ten(10) hour time frame is calculated.

INSURANCE: For out of province travel, ${dpDetails.name} shall be provided travel and medical insurance.

MISC: ${dpDetails.name} shall be provided with a downloadable HD version of the final project, and any/all director cuts, as well as an uncompressed master.

PAYMENT: Payment shall be made within thirty (30) working days upon completion of ${dpDetails.name} services/ final shoot day. Interest will be charged on any amount not received by the due date of 2% compounded monthly (24% per annum), from the due date until receipt of such amount and all accrued interest.

All payments shall be made via cheque payable to: ${dpDetails.name}

NOTICES: All notices and correspondences and payments for Artist shall be sent to:

${dpDetails.name} - ${dpDetails.address || "DP Address"}

GOOD FAITH: Artist shall commence duties and services in good faith in reliance upon these terms and provisions.

ENTIRE AGREEMENT: This letter shall confirm the primary executory provisions to which we have previously orally agreed and can only be amended or modified in writing. This agreement constitutes the entire agreement between the parties with respect to the subject matter hereof and supersedes all prior or contemporaneous agreements or understandings, whether written or oral, between the parties with respect hereto.

 Agreed and Accepted:              Agreed and Accepted:



${selectedAgent || "Monica Remark"}, For and Behalf of Mantl Reps     ${clientContactName || "[Client Contact]"}, For and Behalf of ${productionCompany || "CLIENT COMPANY"}
Representation Agency for DP ${dpDetails.name}        Date: ${formatDate(repSignedDate) || formattedMemoDate}
Date: ${formatDate(clientSignedDate) || formattedMemoDate}

Use this EXACT format. Do not change the structure, spacing, or standard clauses. Only fill in the bracketed placeholders with the provided information.`,
  })

  return NextResponse.json({
    type: "deal-memo",
    memo,
    jobNumber: finalJobNumber,
    dpDetails,
  })
}

async function handleReelCreation(data: any) {
  const { reelDP, commercialType, brandName, styleDescription } = data

  const selectedDPData = (await dynamicDPDatabase.getDPByName(reelDP)) || {
    name: reelDP || "DP Name",
    specialties: [],
    portfolio: [],
  }

  const dpInfo = selectedDPData
    ? {
        name: selectedDPData.name,
        specialties: Object.keys(selectedDPData.reels),
        portfolio: Object.keys(selectedDPData.reels).slice(0, 4),
      }
    : {
        name: reelDP || "DP Name",
        specialties: [],
        portfolio: [],
      }

  const reelAnalysis = {
    primaryType: commercialType || "cinematic",
    secondaryTypes: [],
    brand: brandName,
    style: styleDescription || "professional",
    mood: "engaging",
  }

  const primaryClips = reelDatabase[reelAnalysis.primaryType as keyof typeof reelDatabase] || []
  const selectedClips = primaryClips.slice(0, 3)

  const dpPortfolio = dpInfo.portfolio?.slice(0, 3) || []

  const reelDescription = `Custom reel created for ${brandName} featuring ${reelDP}'s work. Combines ${commercialType} style with ${styleDescription}. Integrates existing DP portfolio with new ${commercialType} elements.`

  return NextResponse.json({
    type: "reel",
    reelDescription,
    selectedClips,
    dpPortfolio,
    stellaSphereConfig: {
      style: styleDescription,
      mood: reelAnalysis.mood,
      duration: "60-90 seconds",
      format: "16:9 HD",
      dpName: reelDP,
      brand: brandName,
      commercialType: commercialType,
    },
  })
}
