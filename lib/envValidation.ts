export interface RequiredEnvVars {
  GOOGLE_CLIENT_EMAIL: string
  GOOGLE_PRIVATE_KEY: string
  GOOGLE_SHEET_ID: string
  GOOGLE_SHEET_RANGE?: string
  GOOGLE_DOC_TEMPLATE_ID?: string
  GOOGLE_DRIVE_FOLDER_ID?: string
}

export function validateEnvironmentVariables(): RequiredEnvVars {
  const requiredVars = ["GOOGLE_CLIENT_EMAIL", "GOOGLE_PRIVATE_KEY", "GOOGLE_SHEET_ID"]
  const missingVars: string[] = []

  // Check required variables
  for (const varName of requiredVars) {
    if (!process.env[varName]) {
      missingVars.push(varName)
    }
  }

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVars.join(", ")}\n\n` +
        "Please add these to your .env.local file:\n" +
        missingVars.map((v) => `${v}=your-value-here`).join("\n") +
        "\n\nSee README.md for setup instructions.",
    )
  }

  // Validate Google Sheets ID format
  const sheetId = process.env.GOOGLE_SHEET_ID!
  if (!/^[a-zA-Z0-9-_]{44}$/.test(sheetId) && !/^[a-zA-Z0-9-_]{20,}$/.test(sheetId)) {
    console.warn("GOOGLE_SHEET_ID format may be incorrect. Expected a Google Sheets document ID.")
  }

  // Validate private key format
  const privateKey = process.env.GOOGLE_PRIVATE_KEY!
  if (!privateKey.includes("BEGIN PRIVATE KEY")) {
    console.warn("GOOGLE_PRIVATE_KEY format may be incorrect. Expected a PEM-formatted private key.")
  }

  return {
    GOOGLE_CLIENT_EMAIL: process.env.GOOGLE_CLIENT_EMAIL!,
    GOOGLE_PRIVATE_KEY: process.env.GOOGLE_PRIVATE_KEY!,
    GOOGLE_SHEET_ID: process.env.GOOGLE_SHEET_ID!,
    GOOGLE_SHEET_RANGE: process.env.GOOGLE_SHEET_RANGE || "Sheet1!A:Z", // Use a more conservative default range to avoid parsing errors
    GOOGLE_DOC_TEMPLATE_ID: process.env.GOOGLE_DOC_TEMPLATE_ID,
    GOOGLE_DRIVE_FOLDER_ID: process.env.GOOGLE_DRIVE_FOLDER_ID,
  }
}

export function getGoogleSheetsConfig() {
  const env = validateEnvironmentVariables()
  return {
    spreadsheetId: env.GOOGLE_SHEET_ID,
    range: env.GOOGLE_SHEET_RANGE,
  }
}
