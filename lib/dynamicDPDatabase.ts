import googleSheetsService, { type DPSheetRow } from "./googleSheetsService"
import { getGoogleSheetsConfig } from "./envValidation"

export interface DP {
  name: string
  reels: Record<string, string>
}

export interface PD {
  name: string
  reels: Record<string, string>
}

class DynamicDPDatabase {
  private dpCache: DPSheetRow[] = []
  private pdCache: DPSheetRow[] = []
  private lastDPFetch = 0
  private lastPDFetch = 0
  private cacheTimeout: number = 5 * 60 * 1000 // 5 minutes

  private get config() {
    return getGoogleSheetsConfig()
  }

  private async refreshDPCache(): Promise<void> {
    const now = Date.now()

    if (this.dpCache.length > 0 && now - this.lastDPFetch < this.cacheTimeout) {
      return
    }

    try {
      console.log("[v0] Refreshing DP data from Google Sheet...")
      const config = this.config
      this.dpCache = await googleSheetsService.getDPDataFromSheet(config.spreadsheetId, config.range)
      this.lastDPFetch = now
      console.log(`[v0] DP cache refreshed with ${this.dpCache.length} DPs`)
    } catch (error) {
      console.error("Failed to refresh DP cache:", error)
      if (this.dpCache.length === 0) {
        throw error
      }
    }
  }

  private async refreshPDCache(): Promise<void> {
    const now = Date.now()

    if (this.pdCache.length > 0 && now - this.lastPDFetch < this.cacheTimeout) {
      return
    }

    try {
      console.log("[v0] Refreshing PD data from Google Sheet...")
      const config = this.config
      // Use "Production Design Reels" sheet for PD data
      const pdRange = config.range.replace("Sheet1", "Production Design Reels")
      this.pdCache = await googleSheetsService.getDPDataFromSheet(config.spreadsheetId, pdRange)
      this.lastPDFetch = now
      console.log(`[v0] PD cache refreshed with ${this.pdCache.length} PDs`)
    } catch (error) {
      console.error("Failed to refresh PD cache:", error)
      if (this.pdCache.length === 0) {
        throw error
      }
    }
  }

  async getPersonByName(name: string, personType: "DP" | "PD" = "DP"): Promise<DP | PD | undefined> {
    if (personType === "PD") {
      await this.refreshPDCache()
      const pdData = this.pdCache.find((pd) => pd.name === name)
      if (pdData) {
        console.log(`[v0] PD ${name} reels:`, pdData.reels)
      }
      return pdData ? { name: pdData.name, reels: pdData.reels } : undefined
    } else {
      await this.refreshDPCache()
      const dpData = this.dpCache.find((dp) => dp.name === name)
      if (dpData) {
        console.log(`[v0] DP ${name} reels:`, dpData.reels)
      }
      return dpData ? { name: dpData.name, reels: dpData.reels } : undefined
    }
  }

  async getAllPersons(personType: "DP" | "PD" = "DP"): Promise<(DP | PD)[]> {
    if (personType === "PD") {
      await this.refreshPDCache()
      console.log(
        "[v0] All PDs with reels:",
        this.pdCache.map((pd) => ({
          name: pd.name,
          reelCount: Object.keys(pd.reels).length,
          reelTypes: Object.keys(pd.reels),
          sampleReel: Object.entries(pd.reels)[0],
        })),
      )
      return this.pdCache.map((pd) => ({ name: pd.name, reels: pd.reels }))
    } else {
      await this.refreshDPCache()
      console.log(
        "[v0] All DPs with reels:",
        this.dpCache.map((dp) => ({
          name: dp.name,
          reelCount: Object.keys(dp.reels).length,
          reelTypes: Object.keys(dp.reels),
          sampleReel: Object.entries(dp.reels)[0],
        })),
      )
      return this.dpCache.map((dp) => ({ name: dp.name, reels: dp.reels }))
    }
  }

  async getPersonsWithReelType(reelType: string, personType: "DP" | "PD" = "DP"): Promise<(DP | PD)[]> {
    if (personType === "PD") {
      await this.refreshPDCache()
      return this.pdCache.filter((pd) => pd.reels[reelType]).map((pd) => ({ name: pd.name, reels: pd.reels }))
    } else {
      await this.refreshDPCache()
      return this.dpCache.filter((dp) => dp.reels[reelType]).map((dp) => ({ name: dp.name, reels: dp.reels }))
    }
  }

  async getReelTypes(personType: "DP" | "PD" = "DP"): Promise<string[]> {
    const allReelTypes = new Set<string>()

    if (personType === "PD") {
      await this.refreshPDCache()
      this.pdCache.forEach((pd) => {
        Object.keys(pd.reels).forEach((reelType) => {
          allReelTypes.add(reelType)
        })
      })
    } else {
      await this.refreshDPCache()
      this.dpCache.forEach((dp) => {
        Object.keys(dp.reels).forEach((reelType) => {
          allReelTypes.add(reelType)
        })
      })
    }

    return Array.from(allReelTypes).sort()
  }

  async getCalendarIdForPerson(personName: string, personType: "DP" | "PD" = "DP"): Promise<string | undefined> {
    if (personType === "PD") {
      await this.refreshPDCache()
      console.log(`[v0] Looking for calendar ID for PD: ${personName}`)
      console.log(
        `[v0] Available PDs in cache:`,
        this.pdCache.map((pd) => pd.name),
      )

      const pdData = this.pdCache.find((pd) => pd.name === personName)
      console.log(`[v0] Found PD data:`, pdData)

      const calendarId = pdData?.calendarId || undefined
      console.log(`[v0] Calendar ID for ${personName}: ${calendarId}`)

      return calendarId
    } else {
      await this.refreshDPCache()
      console.log(`[v0] Looking for calendar ID for DP: ${personName}`)
      console.log(
        `[v0] Available DPs in cache:`,
        this.dpCache.map((dp) => dp.name),
      )

      const dpData = this.dpCache.find((dp) => dp.name === personName)
      console.log(`[v0] Found DP data:`, dpData)

      const calendarId = dpData?.calendarId || undefined
      console.log(`[v0] Calendar ID for ${personName}: ${calendarId}`)

      return calendarId
    }
  }

  async getPersonsWithCalendars(personType: "DP" | "PD" = "DP"): Promise<string[]> {
    if (personType === "PD") {
      await this.refreshPDCache()
      return this.pdCache.filter((pd) => pd.calendarId && pd.calendarId.trim() !== "").map((pd) => pd.name)
    } else {
      await this.refreshDPCache()
      return this.dpCache.filter((dp) => dp.calendarId && dp.calendarId.trim() !== "").map((dp) => dp.name)
    }
  }

  async getDPByName(name: string): Promise<DP | undefined> {
    return this.getPersonByName(name, "DP") as Promise<DP | undefined>
  }

  async getAllDPs(): Promise<DP[]> {
    return this.getAllPersons("DP") as Promise<DP[]>
  }

  async getDPsWithReelType(reelType: string): Promise<DP[]> {
    return this.getPersonsWithReelType(reelType, "DP") as Promise<DP[]>
  }

  async getCalendarIdForDP(dpName: string): Promise<string | undefined> {
    return this.getCalendarIdForPerson(dpName, "DP")
  }

  async getDPsWithCalendars(): Promise<string[]> {
    return this.getPersonsWithCalendars("DP")
  }

  async forceRefresh(): Promise<void> {
    this.lastDPFetch = 0
    this.lastPDFetch = 0
    await this.refreshDPCache()
    await this.refreshPDCache()
  }
}

const dynamicDPDatabase = new DynamicDPDatabase()

export default dynamicDPDatabase
