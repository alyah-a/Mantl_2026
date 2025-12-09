# Mantl Reps AI Agent

AI-powered agent for managing cinematographer (DP) bookings, availability checking, and deal memo generation using Google Sheets integration.

## Features

- **Dynamic DP Database**: Reads DP information and reels from Google Sheets instead of hard-coded data
- **Real-time Availability**: Checks DP availability using Google Calendar integration
- **Deal Memo Generation**: Automated deal memo creation with Google Docs integration
- **Reel Management**: Dynamic reel categorization and matching based on project requirements

## Environment Variables

Create a `.env.local` file in the root directory with the following variables:

### Required Google Service Account Credentials
\`\`\`
GOOGLE_CLIENT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour private key here\n-----END PRIVATE KEY-----"
\`\`\`

### Google Sheets Configuration
\`\`\`
GOOGLE_SHEET_ID=your-google-sheet-id-here
GOOGLE_SHEET_RANGE=Sheet1!A:Z
\`\`\`

### Google Docs Configuration (for deal memos)
\`\`\`
GOOGLE_DOC_TEMPLATE_ID=your-template-document-id
GOOGLE_DRIVE_FOLDER_ID=your-destination-folder-id
\`\`\`

## Google Sheets Setup

Your Google Sheet should have the following structure:

| Column A | Column B | Column C | Column D | ... |
|----------|----------|----------|----------|-----|
| DP NAME | CALENDAR ID | BEST COMMERCIAL REEL | MANTL GENERAL REEL | ... |
| James Arthurs | calendar-id@group.calendar.google.com | https://bit.ly/... | https://bit.ly/... | ... |

- **Column A**: DP Name (required)
- **Column B**: Google Calendar ID (optional, for availability checking)
- **Columns C+**: Reel categories with corresponding URLs

## Google Service Account Setup

1. Create a Google Cloud Project
2. Enable Google Sheets API, Google Calendar API, and Google Drive API
3. Create a Service Account and download the JSON key
4. Share your Google Sheet with the service account email
5. Grant calendar access to the service account for availability checking

## Installation

\`\`\`bash
npm install
npm run dev
\`\`\`

## Usage

The system automatically reads DP data from your configured Google Sheet, eliminating the need to update hard-coded databases when reels change or new DPs are added.

### Key Benefits

- **Easy Updates**: Change reel URLs directly in Google Sheets
- **Real-time Data**: No code deployments needed for DP database changes  
- **Scalable**: Add new DPs and reel categories without code changes
- **Collaborative**: Multiple team members can update the sheet
