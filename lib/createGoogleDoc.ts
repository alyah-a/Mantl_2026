import { google } from "googleapis"

interface DocData {
  MEMO_DATE: string
  JOB_NUMBER: string
  CLIENT_NAME: string
  CLIENT_COMPANY: string
  CLIENT_STREET: string
  CLIENT_CITY: string
  CLIENT_POSTAL: string
  DP_LEGAL_ENTITY: string
  DP_PHONE: string
  DP_EMAIL: string
  DP_NAME: string
  DP_ADDRESS: string
  PROJECT_TITLE: string
  DIRECTOR_NAME: string
  LOCATION: string
  BOOKED_DATES: string
  OT_RATE_30MIN: string
  GUARANTEE_RATE: string
  MEAL_PENALTY: string
  REP_SIGNED_DATE: string
  CLIENT_SIGNED_DATE: string
  AGENT_NAME: string
}

export async function createAndPopulateDoc(docData: DocData): Promise<string> {
  console.log("🔑 Checking credentials...")
  console.log("Client email:", process.env.GOOGLE_CLIENT_EMAIL ? "✅ Set" : "❌ Missing")
  console.log("Private key:", process.env.GOOGLE_PRIVATE_KEY ? "✅ Set" : "❌ Missing")
  console.log("Template ID:", process.env.GOOGLE_DOC_TEMPLATE_ID ? "✅ Set" : "❌ Missing")
  console.log("Folder ID:", process.env.GOOGLE_DRIVE_FOLDER_ID ? "✅ Set" : "❌ Missing")

  if (!process.env.GOOGLE_DOC_TEMPLATE_ID) {
    throw new Error("GOOGLE_DOC_TEMPLATE_ID environment variable is required")
  }

  if (!process.env.GOOGLE_DRIVE_FOLDER_ID) {
    throw new Error("GOOGLE_DRIVE_FOLDER_ID environment variable is required")
  }

  // Initialize Google APIs
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/documents", "https://www.googleapis.com/auth/drive"],
  })

  const docs = google.docs({ version: "v1", auth })
  const drive = google.drive({ version: "v3", auth })

  try {
    console.log("🔍 Verifying template document access...")
    try {
      await drive.files.get({
        fileId: process.env.GOOGLE_DOC_TEMPLATE_ID,
      })
      console.log("✅ Template document is accessible")
    } catch (templateError) {
      console.error("❌ Template document error:", templateError)
      throw new Error(
        `Cannot access template document with ID: ${process.env.GOOGLE_DOC_TEMPLATE_ID}. Please check that the document exists and is shared with the service account.`,
      )
    }

    // Step 1: Copy the template document
    console.log("📄 Copying Google Docs template with ID:", process.env.GOOGLE_DOC_TEMPLATE_ID)
    const copyResponse = await drive.files.copy({
      fileId: process.env.GOOGLE_DOC_TEMPLATE_ID,
      requestBody: {
        name: `Deal Memo - ${docData.JOB_NUMBER} - ${docData.DP_NAME}`,
        parents: [process.env.GOOGLE_DRIVE_FOLDER_ID],
      },
    })

    const newDocId = copyResponse.data.id
    if (!newDocId) {
      throw new Error("Failed to create document copy")
    }

    // Step 2: Replace all placeholders in the document
    const requests = Object.entries(docData).map(([key, value]) => ({
      replaceAllText: {
        containsText: {
          text: `{{${key}}}`,
          matchCase: false,
        },
        replaceText: value || "",
      },
    }))

    // Execute all replacements in a single batch
    await docs.documents.batchUpdate({
      documentId: newDocId,
      requestBody: {
        requests,
      },
    })

    // Step 3: Make the document shareable and get the link
    await drive.permissions.create({
      fileId: newDocId,
      requestBody: {
        role: "reader",
        type: "anyone",
      },
    })

    // Return the shareable link
    return `https://docs.google.com/document/d/${newDocId}/edit`
  } catch (error) {
    console.error("Error creating Google Doc:", error)
    if (error instanceof Error) {
      throw new Error(`Failed to create Google Doc: ${error.message}`)
    }
    throw new Error("Failed to create Google Doc")
  }
}
