export interface DP {
  name: string
  reels: Record<string, string>
}

export async function getDPByName(name: string): Promise<DP | undefined> {
  try {
    const response = await fetch(`/api/dp-data?action=dp-by-name&name=${encodeURIComponent(name)}`)
    if (!response.ok) return undefined
    const data = await response.json()
    return data.dp
  } catch (error) {
    console.error("Error fetching DP by name:", error)
    return undefined
  }
}

export async function getAllDPs(): Promise<DP[]> {
  try {
    const response = await fetch("/api/dp-data?action=all-dps")
    if (!response.ok) return []
    const data = await response.json()
    return data.dps
  } catch (error) {
    console.error("Error fetching all DPs:", error)
    return []
  }
}

export async function getDPsWithReelType(reelType: string): Promise<DP[]> {
  try {
    const response = await fetch(`/api/dp-data?action=dps-with-reel-type&reelType=${encodeURIComponent(reelType)}`)
    if (!response.ok) return []
    const data = await response.json()
    return data.dps
  } catch (error) {
    console.error("Error fetching DPs with reel type:", error)
    return []
  }
}

export async function getReelTypes(): Promise<string[]> {
  try {
    const response = await fetch("/api/dp-data?action=reel-types")
    if (!response.ok) return []
    const data = await response.json()
    return data.reelTypes
  } catch (error) {
    console.error("Error fetching reel types:", error)
    return []
  }
}

export async function getCalendarIdForDP(dpName: string): Promise<string | undefined> {
  try {
    const dp = await getDPByName(dpName)
    // Calendar ID would need to be added to the DP interface if needed on client side
    return undefined
  } catch (error) {
    console.error("Error fetching calendar ID:", error)
    return undefined
  }
}

export async function getDPsWithCalendars(): Promise<string[]> {
  try {
    const allDPs = await getAllDPs()
    // This would need server-side implementation to check calendar availability
    return allDPs.map((dp) => dp.name)
  } catch (error) {
    console.error("Error fetching DPs with calendars:", error)
    return []
  }
}

export async function refreshDPCache(): Promise<void> {
  try {
    await fetch("/api/dp-data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "refresh-cache" }),
    })
  } catch (error) {
    console.error("Error refreshing DP cache:", error)
  }
}
