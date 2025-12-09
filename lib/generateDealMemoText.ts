interface BookedDate {
  date: string
  type: string
  rate: string
}

export function formatBookedDates(bookedDates: BookedDate[]): string {
  return bookedDates
    .map((booking) => {
      const formattedDate = formatDate(booking.date)

      if (booking.type === "Weather Day") {
        return `${formattedDate} — Weather Day`
      } else if (booking.type === "Tech Day") {
        // Parse the rate to get the over 5 hour rate
        const rateMatch = booking.rate.match(/[\d,]+\.?\d*/)
        const overFiveRate = rateMatch ? Number.parseFloat(rateMatch[0].replace(/,/g, "")) : 4500
        const underFiveRate = overFiveRate / 2

        return `${formattedDate} — Tech Day @ $${underFiveRate.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} (if tech is under 5 hours) or $${overFiveRate.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} (if tech is over 5 hours)`
      } else {
        return `${formattedDate} — ${booking.type} @ ${booking.rate}${
          booking.type === "Shoot Day" ? " (plus OT @ 1.5x hourly rate after 12 hours)" : ""
        }`
      }
    })
    .join("\n")
}

export function calculateFromShootRate(shootRate: number | string) {
  const rate = typeof shootRate === "string" ? Number.parseFloat(shootRate.replace(/[$,]/g, "")) : shootRate

  // Calculate: shoot day rate / 12 = hourly rate
  const hourlyRate = rate / 12

  // Calculate: hourly rate * 1.5 = overtime hourly rate
  const overtimeHourlyRate = hourlyRate * 1.5

  // Calculate: overtime hourly rate / 2 = overtime per 30-minute segment
  const otPer30min = overtimeHourlyRate / 2

  // Calculate: 1.5x shoot day rate for guarantee
  const guarantee = rate * 1.5

  // Calculate: overtime hourly rate / 6 = meal penalty per 30-minute segment
  const mealPenalty = overtimeHourlyRate / 6

  return {
    otPer30min,
    guarantee,
    mealPenalty,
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
