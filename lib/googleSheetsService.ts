import { google } from "googleapis"
import { validateEnvironmentVariables } from "./envValidation"

export interface DPSheetRow {
  name: string
  calendarId: string
  reels: Record<string, string>
}

export interface GoogleSheetsConfig {
  spreadsheetId: string
  range: string
}

class GoogleSheetsService {
  private sheets: any
  private auth: any

  constructor() {
    this.initializeAuth()
  }

  private async initializeAuth() {
    try {
      const env = validateEnvironmentVariables()

      const credentials = {
        client_email: env.GOOGLE_CLIENT_EMAIL,
        private_key: env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      }

      this.auth = new google.auth.GoogleAuth({
        credentials,
        scopes: ["https://www.googleapis.com/auth/spreadsheets"], // Updated scope to allow both reading and writing to spreadsheets
      })

      this.sheets = google.sheets({ version: "v4", auth: this.auth })
    } catch (error) {
      console.error("Failed to initialize Google Sheets auth:", error)
      throw new Error("Google Sheets authentication failed")
    }
  }

  async getDPDataFromSheet(spreadsheetId: string, range = "Sheet1!A:Z"): Promise<DPSheetRow[]> {
    try {
      if (!this.sheets) {
        await this.initializeAuth()
      }

      const cleanRange = range.replace(/^["']|["']$/g, "")
      console.log(`[v0] Reading Google Sheet: ${spreadsheetId}, range: ${cleanRange}`)

      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId,
        range: cleanRange,
      })

      const rows = response.data.values
      if (!rows || rows.length === 0) {
        console.warn("[v0] No data found in Google Sheet")
        return []
      }

      console.log(`[v0] Found ${rows.length} rows in sheet`)
      const headers = rows[0]
      console.log(`[v0] Headers:`, headers)
      console.log(`[v0] Reel columns (from index 2):`, headers.slice(2))

      const dpData: DPSheetRow[] = []

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i]
        if (!row || row.length === 0) continue

        const dpName = row[0]?.trim()
        const calendarId = row[1]?.trim()

        console.log(`[v0] Processing row ${i}: DP=${dpName}, Calendar=${calendarId}`)
        console.log(`[v0] Row data:`, row)

        if (!dpName) continue

        const reels: Record<string, string> = {}

        for (let j = 2; j < headers.length && j < row.length; j++) {
          const reelType = headers[j]?.trim()
          const reelUrl = row[j]?.trim()

          console.log(`[v0] Column ${j}: ReelType="${reelType}", URL="${reelUrl}"`)

          if (reelType && reelUrl && (reelUrl.startsWith("http") || reelUrl.startsWith("https"))) {
            reels[reelType] = reelUrl
            console.log(`[v0] Added reel: ${reelType} -> ${reelUrl}`)
          } else if (reelType && reelUrl) {
            console.log(`[v0] Skipped reel (not a valid URL): ${reelType} -> ${reelUrl}`)
          }
        }

        console.log(`[v0] Final reels for ${dpName}:`, reels)

        dpData.push({
          name: dpName,
          calendarId: calendarId || "",
          reels,
        })
      }

      console.log(`[v0] Loaded ${dpData.length} DPs from Google Sheet`)
      console.log(
        `[v0] DPs with calendar IDs:`,
        dpData.filter((dp) => dp.calendarId).map((dp) => `${dp.name}: ${dp.calendarId}`),
      )

      console.log(
        `[v0] Reels summary:`,
        dpData.map((dp) => ({
          name: dp.name,
          reelCount: Object.keys(dp.reels).length,
          reelTypes: Object.keys(dp.reels),
        })),
      )

      return dpData
    } catch (error) {
      console.error("[v0] Error reading from Google Sheet:", error)
      throw new Error(`Failed to read DP data from Google Sheet: ${error}`)
    }
  }

  async getReelTypes(spreadsheetId: string, range = "Sheet1!A1:Z1"): Promise<string[]> {
    try {
      if (!this.sheets) {
        await this.initializeAuth()
      }

      const cleanRange = range.replace(/^["']|["']$/g, "")

      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId,
        range: cleanRange,
      })

      const headers = response.data.values?.[0] || []

      return headers.slice(2).filter((header: string) => header?.trim())
    } catch (error) {
      console.error("Error getting reel types from Google Sheet:", error)
      return []
    }
  }

  async updateReelUrl(
    spreadsheetId: string,
    personName: string,
    reelType: string,
    newUrl: string,
    range = "Sheet1!A:Z",
  ): Promise<boolean> {
    try {
      if (!this.sheets) {
        await this.initializeAuth()
      }

      const cleanRange = range.replace(/^["']|["']$/g, "")
      console.log(`[v0] Updating reel for ${personName}, type: ${reelType}, new URL: ${newUrl}`)

      // First, get the current data to find the row and column
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId,
        range: cleanRange,
      })

      const rows = response.data.values
      if (!rows || rows.length === 0) {
        throw new Error("No data found in sheet")
      }

      const headers = rows[0]

      // Find the column index for the reel type
      const reelColumnIndex = headers.findIndex((header: string) => header?.trim() === reelType)
      if (reelColumnIndex === -1) {
        throw new Error(`Reel type "${reelType}" not found in headers`)
      }

      // Find the row index for the person
      const personRowIndex = rows.findIndex(
        (row: string[], index: number) => index > 0 && row[0]?.trim() === personName,
      )
      if (personRowIndex === -1) {
        throw new Error(`Person "${personName}" not found in sheet`)
      }

      // Convert to A1 notation (e.g., "C5")
      const columnLetter = this.columnToLetter(reelColumnIndex)
      const rowNumber = personRowIndex + 1 // +1 because sheets are 1-indexed
      const cellRange = `${columnLetter}${rowNumber}`

      // Extract sheet name from range
      const sheetName = cleanRange.split("!")[0]
      const fullCellRange = `${sheetName}!${cellRange}`

      console.log(`[v0] Updating cell: ${fullCellRange}`)

      // Update the cell
      await this.sheets.spreadsheets.values.update({
        spreadsheetId,
        range: fullCellRange,
        valueInputOption: "RAW",
        requestBody: {
          values: [[newUrl]],
        },
      })

      console.log(`[v0] Successfully updated reel URL for ${personName}`)
      return true
    } catch (error) {
      console.error("[v0] Error updating reel URL in Google Sheet:", error)
      throw new Error(`Failed to update reel URL: ${error}`)
    }
  }

  async addReelTypeColumn(spreadsheetId: string, reelType: string, range = "Sheet1!A:Z"): Promise<boolean> {
    try {
      if (!this.sheets) {
        await this.initializeAuth()
      }

      const cleanRange = range.replace(/^["']|["']$/g, "")
      console.log(`[v0] Adding new reel type column: ${reelType}`)

      // Get current headers
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId,
        range: cleanRange,
      })

      const rows = response.data.values
      if (!rows || rows.length === 0) {
        throw new Error("No data found in sheet")
      }

      const headers = rows[0]
      const nextColumnIndex = headers.length

      // Convert to column letter
      const columnLetter = this.columnToLetter(nextColumnIndex)
      const sheetName = cleanRange.split("!")[0]
      const headerCellRange = `${sheetName}!${columnLetter}1`

      console.log(`[v0] Adding header to cell: ${headerCellRange}`)

      // Add the new header
      await this.sheets.spreadsheets.values.update({
        spreadsheetId,
        range: headerCellRange,
        valueInputOption: "RAW",
        requestBody: {
          values: [[reelType]],
        },
      })

      console.log(`[v0] Successfully added new reel type column: ${reelType}`)
      return true
    } catch (error) {
      console.error("[v0] Error adding reel type column:", error)
      throw new Error(`Failed to add reel type column: ${error}`)
    }
  }

  private columnToLetter(column: number): string {
    let temp: number
    let letter = ""
    while (column >= 0) {
      temp = column % 26
      letter = String.fromCharCode(temp + 65) + letter
      column = Math.floor(column / 26) - 1
    }
    return letter
  }
}

const googleSheetsService = new GoogleSheetsService()

export default googleSheetsService
