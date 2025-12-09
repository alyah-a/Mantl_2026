"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileText, Sparkles, Search, ExternalLink } from "lucide-react"
import AvailabilityChecker from "@/components/availability-checker"
import DPCalendarView from "@/components/dp-calendar-view"

export default function MantlRepsAgent() {
  const [activeAgent, setActiveAgent] = useState("availability")
  const [clientEmail, setClientEmail] = useState("")
  const [projectBrief, setProjectBrief] = useState("")
  const [selectedDP, setSelectedDP] = useState("")
  const [clientName, setClientName] = useState("")
  const [projectName, setProjectName] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [dailyRate, setDailyRate] = useState("")

  // Deal memo generator state
  const [memoDate, setMemoDate] = useState(new Date().toISOString().split("T")[0])
  const [jobNumber, setJobNumber] = useState("")
  const [productionCompany, setProductionCompany] = useState("")
  const [clientContactName, setClientContactName] = useState("")
  const [projectTitle, setProjectTitle] = useState("")
  const [clientStreet, setClientStreet] = useState("")
  const [clientCity, setClientCity] = useState("")
  const [clientPostal, setClientPostal] = useState("")
  const [directorName, setDirectorName] = useState("")
  const [shootLocation, setShootLocation] = useState("Toronto")
  const [bookedDates, setBookedDates] = useState([{ date: "", type: "Shoot Day", rate: "" }])
  const [repSignedDate, setRepSignedDate] = useState(new Date().toISOString().split("T")[0])
  const [clientSignedDate, setClientSignedDate] = useState(new Date().toISOString().split("T")[0])
  const [selectedAgent, setSelectedAgent] = useState("Arlene Evidente")

  const [results, setResults] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [isEditingMemo, setIsEditingMemo] = useState(false)
  const [editedMemo, setEditedMemo] = useState("")

  const handleAgentAction = async (action: string) => {
    setLoading(true)
    try {
      let response

      if (action === "generate-deal-memo") {
        // Use the new Google Docs API endpoint
        response = await fetch("/api/deal-memo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            memoDate,
            jobNumber,
            productionCompany,
            clientContactName,
            projectTitle,
            clientStreet,
            clientCity,
            clientPostal,
            selectedDP,
            directorName,
            shootLocation,
            bookedDates,
            repSignedDate,
            clientSignedDate,
            selectedAgent,
          }),
        })
      } else {
        // Use the existing agent API for other actions
        response = await fetch("/api/agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            data: {
              clientEmail,
              projectBrief,
              activeAgent,
              selectedDP,
              clientName,
              projectName,
              startDate,
              endDate,
              dailyRate,
              // Deal memo data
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
            },
          }),
        })
      }

      const result = await response.json()
      setResults(result)
    } catch (error) {
      console.error("Agent action failed:", error)
    } finally {
      setLoading(false)
    }
  }

  const addBookedDate = () => {
    setBookedDates([...bookedDates, { date: "", type: "Shoot Day", rate: "" }])
  }

  const removeBookedDate = (index: number) => {
    setBookedDates(bookedDates.filter((_, i) => i !== index))
  }

  const updateBookedDate = (index: number, field: string, value: string) => {
    const updated = bookedDates.map((booking, i) => (i === index ? { ...booking, [field]: value } : booking))
    setBookedDates(updated)
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <header className="border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/mantl-logo.png" alt="Mantl Reps" className="w-8 h-8" />
              <span className="text-xl font-light tracking-wide">MANTL REPS</span>
            </div>
            <div className="text-sm font-light tracking-wide">AI AGENT</div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Hero Section */}
        <div className="text-center mb-16"></div>

        <Tabs value={activeAgent} onValueChange={setActiveAgent} className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-gray-900 border border-gray-800">
            <TabsTrigger
              value="availability"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-black"
            >
              <Search className="w-4 h-4" />
              AVAILABILITY
            </TabsTrigger>
            <TabsTrigger
              value="calendar"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-black"
            >
              <FileText className="w-4 h-4" />
              CALENDAR
            </TabsTrigger>
            <TabsTrigger
              value="deals"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-black"
            >
              <FileText className="w-4 h-4" />
              CONTRACTS
            </TabsTrigger>
          </TabsList>

          <TabsContent value="availability" className="space-y-8 mt-12">
            <AvailabilityChecker />
          </TabsContent>

          <TabsContent value="calendar" className="space-y-8 mt-12">
            <DPCalendarView />
          </TabsContent>

          <TabsContent value="deals" className="space-y-8 mt-12">
            <Card className="bg-gray-900 border-gray-800">
              <CardHeader>
                <CardTitle className="text-2xl font-light tracking-wide text-white">DEAL MEMO GENERATOR</CardTitle>
                <CardDescription className="text-gray-400 font-light">
                  Generate professional deal memos using Google Docs templates with structured inputs
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Date and Job Number Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">DATE OF MEMO</label>
                    <Input
                      type="date"
                      value={memoDate}
                      onChange={(e) => setMemoDate(e.target.value)}
                      className="bg-black border-gray-700 text-white placeholder:text-gray-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">MANTL JOB #</label>
                    <Input
                      placeholder="#25-08-28 MN"
                      value={jobNumber}
                      onChange={(e) => setJobNumber(e.target.value)}
                      className="bg-black border-gray-700 text-white placeholder:text-gray-500"
                    />
                  </div>
                </div>

                {/* DP and Production Company Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">SELECT DP</label>
                    <select
                      className="flex h-12 w-full rounded-md border border-gray-700 bg-black px-4 py-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      value={selectedDP}
                      onChange={(e) => setSelectedDP(e.target.value)}
                    >
                      <option value="">Select a DP...</option>
                      <option value="Marcus Chen">Marcus Chen - Automotive/Cinematic</option>
                      <option value="Sarah Rodriguez">Sarah Rodriguez - Fashion/Beauty</option>
                      <option value="David Kim">David Kim - Comedy/Narrative</option>
                      <option value="Emma Thompson">Emma Thompson - Food/Product</option>
                      <option value="Alex Rivera">Alex Rivera - Tech/Corporate</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">
                      PRODUCTION COMPANY NAME
                    </label>
                    <Input
                      placeholder="Ad Hoc Content"
                      value={productionCompany}
                      onChange={(e) => setProductionCompany(e.target.value)}
                      className="bg-black border-gray-700 text-white placeholder:text-gray-500"
                    />
                  </div>
                </div>

                {/* Client Contact and Project Title Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">
                      CLIENT CONTACT NAME
                    </label>
                    <Input
                      placeholder="Sally Leggett"
                      value={clientContactName}
                      onChange={(e) => setClientContactName(e.target.value)}
                      className="bg-black border-gray-700 text-white placeholder:text-gray-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">PROJECT TITLE</label>
                    <Input
                      placeholder="Xfinity – FWA: Live Sports"
                      value={projectTitle}
                      onChange={(e) => setProjectTitle(e.target.value)}
                      className="bg-black border-gray-700 text-white placeholder:text-gray-500"
                    />
                  </div>
                </div>

                {/* Client Address */}
                <div>
                  <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">CLIENT ADDRESS</label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input
                      placeholder="Street Address"
                      value={clientStreet}
                      onChange={(e) => setClientStreet(e.target.value)}
                      className="bg-black border-gray-700 text-white placeholder:text-gray-500"
                    />
                    <Input
                      placeholder="City, Province/State"
                      value={clientCity}
                      onChange={(e) => setClientCity(e.target.value)}
                      className="bg-black border-gray-700 text-white placeholder:text-gray-500"
                    />
                    <Input
                      placeholder="Postal Code"
                      value={clientPostal}
                      onChange={(e) => setClientPostal(e.target.value)}
                      className="bg-black border-gray-700 text-white placeholder:text-gray-500"
                    />
                  </div>
                </div>

                {/* Director and Location Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">DIRECTOR NAME</label>
                    <Input
                      placeholder="Peter Martin"
                      value={directorName}
                      onChange={(e) => setDirectorName(e.target.value)}
                      className="bg-black border-gray-700 text-white placeholder:text-gray-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">SHOOT LOCATION</label>
                    <Input
                      placeholder="Toronto"
                      value={shootLocation}
                      onChange={(e) => setShootLocation(e.target.value)}
                      className="bg-black border-gray-700 text-white placeholder:text-gray-500"
                    />
                  </div>
                </div>

                {/* Booked Dates & Rates Table */}
                <div>
                  <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">
                    BOOKED DATES & RATES
                  </label>
                  <div className="space-y-3">
                    {bookedDates.map((booking, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border border-gray-700 rounded-lg bg-black"
                      >
                        <Input
                          type="date"
                          value={booking.date}
                          onChange={(e) => updateBookedDate(index, "date", e.target.value)}
                          className="bg-gray-900 border-gray-600 text-white"
                        />
                        <select
                          value={booking.type}
                          onChange={(e) => updateBookedDate(index, "type", e.target.value)}
                          className="flex h-12 w-full rounded-md border border-gray-600 bg-gray-900 px-4 py-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        >
                          <option value="Tech Day">Tech Day</option>
                          <option value="Shoot Day">Shoot Day</option>
                          <option value="Weather Day">Weather Day</option>
                          <option value="Travel Day">Travel Day</option>
                        </select>
                        <Input
                          placeholder="$4,500"
                          value={booking.rate}
                          onChange={(e) => updateBookedDate(index, "rate", e.target.value)}
                          className="bg-gray-900 border-gray-600 text-white placeholder:text-gray-500"
                        />
                        <Button
                          onClick={() => removeBookedDate(index)}
                          variant="outline"
                          size="sm"
                          className="border-gray-600 text-red-400 hover:bg-red-900/20"
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                    <Button
                      onClick={addBookedDate}
                      variant="outline"
                      className="w-full border-gray-700 text-white hover:bg-gray-800 bg-transparent"
                    >
                      + Add Date
                    </Button>
                  </div>
                </div>

                {/* Signature Dates Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">
                      SIGNED DATE (REP)
                    </label>
                    <Input
                      type="date"
                      value={repSignedDate}
                      onChange={(e) => setRepSignedDate(e.target.value)}
                      className="bg-black border-gray-700 text-white placeholder:text-gray-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">
                      SIGNED DATE (CLIENT)
                    </label>
                    <Input
                      type="date"
                      value={clientSignedDate}
                      onChange={(e) => setClientSignedDate(e.target.value)}
                      className="bg-black border-gray-700 text-white placeholder:text-gray-500"
                    />
                  </div>
                </div>

                {/* Agent Selection Row */}
                <div>
                  <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">MANTL AGENT</label>
                  <select
                    className="flex h-12 w-full rounded-md border border-gray-700 bg-black px-4 py-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={selectedAgent}
                    onChange={(e) => setSelectedAgent(e.target.value)}
                  >
                    <option value="Arlene Evidente">Arlene Evidente</option>
                    <option value="Maggie Stephenson">Maggie Stephenson</option>
                    <option value="Monica Remark">Monica Remark</option>
                    <option value="Sara Elgamal">Sara Elgamal</option>
                  </select>
                </div>

                <Button
                  onClick={() => handleAgentAction("generate-deal-memo")}
                  disabled={loading}
                  className="w-full bg-white text-black hover:bg-gray-200 font-light tracking-wide"
                >
                  {loading ? "GENERATING DEAL MEMO..." : "GENERATE DEAL MEMO"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {results && (
          <Card className="mt-12 bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl font-light tracking-wide text-white">
                <Sparkles className="w-6 h-6" />
                AGENT RESULTS
              </CardTitle>
            </CardHeader>
            <CardContent>
              {results.type === "deal-memo" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="font-light tracking-wide text-lg text-white">GOOGLE DOC GENERATED:</h3>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => window.open(results.docLink, "_blank")}
                        className="bg-white text-black hover:bg-gray-200 font-light tracking-wide"
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Open Google Doc
                      </Button>
                    </div>
                  </div>
                  <div className="bg-gray-800 border border-gray-700 rounded-lg p-6">
                    <h4 className="text-sm font-light tracking-wide text-gray-300 mb-2">DEAL MEMO CREATED</h4>
                    <p className="text-gray-400 text-sm mb-4">
                      Your deal memo has been generated as a Google Doc with all the contract details, rates, and terms.
                    </p>
                    <div className="flex items-center gap-2 text-blue-400">
                      <ExternalLink className="w-4 h-4" />
                      <a
                        href={results.docLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-blue-300 transition-colors"
                      >
                        {results.docLink}
                      </a>
                    </div>
                  </div>
                  {results.jobNumber && <div className="text-sm text-gray-400">Job Number: {results.jobNumber}</div>}
                </div>
              )}

              {results.type === "availability" && (
                <div className="space-y-6">
                  <h3 className="font-light tracking-wide text-lg text-white">DP AVAILABILITY STATUS:</h3>
                  {results.availability?.map((dp: any, index: number) => (
                    <div
                      key={index}
                      className="flex justify-between items-center p-4 border border-gray-700 rounded bg-black"
                    >
                      <span className="font-light text-white">{dp.name}</span>
                      <Badge
                        variant={dp.available ? "default" : "destructive"}
                        className={dp.available ? "bg-white text-black" : ""}
                      >
                        {dp.available ? "AVAILABLE" : "BOOKED"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
