"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Calendar, ExternalLink, Loader2, Clock, AlertCircle, CheckCircle, HelpCircle, Database } from "lucide-react"
import { DatePicker } from "@/components/ui/date-picker"
import EditReelDialog from "@/components/edit-reel-dialog"

interface AvailabilityResult {
  dpName: string
  status: "Free" | "Hold" | "Booked" | "Other"
  isPartial: boolean
  bookingDetails: string[]
  reelType: string
  reelLink: string
  allReels: Record<string, string>
  hasCalendar: boolean
}

interface AvailabilityResponse {
  results: AvailabilityResult[]
  totalChecked: number
  dateRange: { startDate: string; endDate: string }
  reelTypeFilter: string | null
}

export default function AvailabilityChecker() {
  const [startDate, setStartDate] = useState<Date>()
  const [endDate, setEndDate] = useState<Date>()
  const [selectedReelType, setSelectedReelType] = useState("")
  const [personType, setPersonType] = useState<"DP" | "PD">("DP")
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<AvailabilityResponse | null>(null)
  const [hasSearched, setHasSearched] = useState(false)
  const [reelTypes, setReelTypes] = useState<string[]>([])

  useEffect(() => {
    const loadReelTypes = async () => {
      try {
        const response = await fetch(`/api/dp-data?action=reel-types&personType=${personType}`)
        if (response.ok) {
          const data = await response.json()
          setReelTypes(data.reelTypes)
        } else {
          setReelTypes([])
        }
      } catch (error) {
        console.error("Failed to load reel types:", error)
        setReelTypes([])
      }
    }
    loadReelTypes()
    setSelectedReelType("")
  }, [personType])

  const handleCheckAvailability = async () => {
    if (!startDate || !endDate) {
      alert("Please select both start and end dates")
      return
    }

    setLoading(true)
    setHasSearched(true)

    try {
      const response = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: startDate.toISOString().split("T")[0],
          endDate: endDate.toISOString().split("T")[0],
          reelType: selectedReelType || null,
          personType,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to check availability")
      }

      const data: AvailabilityResponse = await response.json()
      setResults(data)
    } catch (error) {
      console.error("Error checking availability:", error)
      alert("Failed to check availability. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleReelUpdated = () => {
    // Refresh the availability check to show updated reel info
    if (startDate && endDate) {
      handleCheckAvailability()
    }
  }

  const formatReelUrl = (url: string): string => {
    if (!url || url.trim() === "") {
      return "#"
    }

    // If URL doesn't start with http:// or https://, add https://
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      return `https://${url}`
    }

    return url
  }

  const isValidReelUrl = (url: string): boolean => {
    if (!url || url.trim() === "") {
      return false
    }

    // Check if it's a placeholder or invalid URL
    const invalidPatterns = ["vercel.app", "placeholder", "example.com", "#", "localhost"]

    return !invalidPatterns.some((pattern) => url.toLowerCase().includes(pattern))
  }

  const getStatusColor = (status: string, hasCalendar: boolean, bookingDetails: string[]) => {
    const hasCalendarError = bookingDetails.some(
      (detail) => detail.includes("Calendar not configured") || detail.includes("Calendar access error"),
    )

    if (hasCalendarError) {
      return "bg-orange-500 text-white"
    }

    switch (status) {
      case "Free":
        return "bg-green-500 text-white"
      case "Hold":
        return "bg-yellow-500 text-black"
      case "Booked":
        return "bg-red-500 text-white"
      case "Other":
        return "bg-purple-500 text-white"
      default:
        return "bg-gray-500 text-white"
    }
  }

  const getStatusIcon = (status: string, hasCalendar: boolean, bookingDetails: string[]) => {
    const hasCalendarError = bookingDetails.some(
      (detail) => detail.includes("Calendar not configured") || detail.includes("Calendar access error"),
    )

    if (hasCalendarError) {
      return <AlertCircle className="w-4 h-4" />
    }

    switch (status) {
      case "Free":
        return <CheckCircle className="w-4 h-4" />
      case "Hold":
        return <Clock className="w-4 h-4" />
      case "Booked":
        return <AlertCircle className="w-4 h-4" />
      case "Other":
        return <HelpCircle className="w-4 h-4" />
      default:
        return <HelpCircle className="w-4 h-4" />
    }
  }

  const LoadingSkeleton = () => (
    <div className="space-y-3">
      {[...Array(8)].map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border border-gray-700 rounded-lg bg-gray-800">
            <div className="h-4 bg-gray-600 rounded"></div>
            <div className="h-6 bg-gray-600 rounded w-20"></div>
            <div className="h-4 bg-gray-600 rounded"></div>
            <div className="h-4 bg-gray-600 rounded w-16"></div>
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <div className="w-full max-w-6xl mx-auto p-4 space-y-8">
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-2xl font-light tracking-wide text-white flex items-center gap-2">
            <Calendar className="w-6 h-6" />
            {personType === "DP" ? "CINEMATOGRAPHER" : "PRODUCTION DESIGNER"} AVAILABILITY
          </CardTitle>
          <CardDescription className="text-gray-400 font-light">
            Check real-time {personType === "DP" ? "DP" : "PD"} availability using Google Calendar integration with
            FIRM/HOLD/POTENTIAL status recognition.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-end gap-3">
            <span className={`text-sm ${personType === "DP" ? "text-white font-medium" : "text-gray-400"}`}>DP</span>
            <Switch checked={personType === "PD"} onCheckedChange={(checked) => setPersonType(checked ? "PD" : "DP")} />
            <span className={`text-sm ${personType === "PD" ? "text-white font-medium" : "text-gray-400"}`}>PD</span>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-lg p-4">
            <h4 className="text-sm font-light tracking-wide text-gray-300 mb-3">CALENDAR STATUS LEGEND</h4>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded"></div>
                <span className="text-gray-300">FREE</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-yellow-500 rounded"></div>
                <span className="text-gray-300">HOLD</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded"></div>
                <span className="text-gray-300">BOOKED</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-purple-500 rounded"></div>
                <span className="text-gray-300">OTHER</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-500 rounded"></div>
                <span className="text-gray-300">PARTIAL</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-orange-500 rounded"></div>
                <span className="text-gray-300">NO CALENDAR</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">START DATE</label>
              <DatePicker date={startDate} onDateChange={setStartDate} placeholder="Select start date" />
            </div>
            <div>
              <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">END DATE</label>
              <DatePicker date={endDate} onDateChange={setEndDate} placeholder="Select end date" />
            </div>
          </div>

          <div>
            <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">REEL TYPE (OPTIONAL)</label>
            <select
              value={selectedReelType}
              onChange={(e) => setSelectedReelType(e.target.value)}
              className="flex h-12 w-full rounded-md border border-gray-700 bg-black px-4 py-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">All reel types...</option>
              {reelTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <Button
            onClick={handleCheckAvailability}
            disabled={loading}
            className="w-full bg-white text-black hover:bg-gray-200 font-light tracking-wide h-12"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                CHECKING GOOGLE CALENDARS...
              </>
            ) : (
              "CHECK AVAILABILITY"
            )}
          </Button>
        </CardContent>
      </Card>

      {hasSearched && (
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-xl font-light tracking-wide text-white">AVAILABILITY RESULTS</CardTitle>
            <CardDescription className="text-gray-400 font-light">
              {results && (
                <>
                  Showing {results.results.length} of {results.totalChecked} {personType}s for{" "}
                  {new Date(results.dateRange.startDate).toLocaleDateString()} -{" "}
                  {new Date(results.dateRange.endDate).toLocaleDateString()}
                  {results.reelTypeFilter && <> • Filtered by: {results.reelTypeFilter}</>}
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <LoadingSkeleton />
            ) : (
              <div className="space-y-4">
                <div className="hidden md:grid md:grid-cols-5 gap-4 p-4 bg-gray-800 rounded-lg font-light tracking-wide text-gray-300 text-sm">
                  <div>{personType} NAME</div>
                  <div>STATUS / BOOKING DETAILS</div>
                  <div>REEL TYPE</div>
                  <div>REEL LINK</div>
                  <div>ACTIONS</div>
                </div>

                {results?.results.map((result, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 md:grid-cols-5 gap-4 p-4 border border-gray-700 rounded-lg bg-black hover:bg-gray-800 transition-colors"
                  >
                    {/* Mobile View */}
                    <div className="md:hidden space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-2">
                          <h3 className="font-light text-lg text-white">{result.dpName}</h3>
                          {!result.hasCalendar && (
                            <Database className="w-4 h-4 text-gray-500" title="Mock data - no calendar connected" />
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            className={`${getStatusColor(result.status, result.hasCalendar, result.bookingDetails)} flex items-center gap-1`}
                          >
                            {getStatusIcon(result.status, result.hasCalendar, result.bookingDetails)}
                            {result.bookingDetails.some(
                              (detail) =>
                                detail.includes("Calendar not configured") || detail.includes("Calendar access error"),
                            )
                              ? "NO CALENDAR"
                              : result.status}
                          </Badge>
                          {result.isPartial && <Badge className="bg-blue-500 text-white text-xs">PARTIAL</Badge>}
                        </div>
                      </div>
                      {result.bookingDetails.length > 0 && (
                        <div className="text-gray-400 text-sm space-y-1">
                          <span className="text-gray-300 font-medium">
                            {result.status === "Booked"
                              ? "Booked for:"
                              : result.status === "Hold"
                                ? "Holds:"
                                : result.status === "Other"
                                  ? "Other events:"
                                  : "Events:"}
                          </span>
                          {result.bookingDetails.map((booking, i) => (
                            <div key={i} className="text-xs">
                              • {booking}
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="text-gray-300 text-sm">
                        <span className="text-gray-400">Reel: </span>
                        {result.reelType}
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={formatReelUrl(result.reelLink)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 text-sm transition-colors"
                          onClick={(e) => {
                            if (!isValidReelUrl(result.reelLink)) {
                              e.preventDefault()
                              alert(
                                "No valid reel URL available for this person. Please update the reel link in the database.",
                              )
                            }
                          }}
                        >
                          View Reel
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <EditReelDialog
                          personName={result.dpName}
                          reelType={result.reelType}
                          currentUrl={result.reelLink}
                          personType={personType}
                          onSuccess={handleReelUpdated}
                        />
                      </div>
                    </div>

                    {/* Desktop View */}
                    <div className="hidden md:flex md:items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-light text-white">{result.dpName}</span>
                        {!result.hasCalendar && (
                          <Database className="w-4 h-4 text-gray-500" title="Mock data - no calendar connected" />
                        )}
                      </div>
                    </div>
                    <div className="hidden md:flex md:flex-col md:justify-center">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge
                          className={`${getStatusColor(result.status, result.hasCalendar, result.bookingDetails)} flex items-center gap-1`}
                        >
                          {getStatusIcon(result.status, result.hasCalendar, result.bookingDetails)}
                          {result.bookingDetails.some(
                            (detail) =>
                              detail.includes("Calendar not configured") || detail.includes("Calendar access error"),
                          )
                            ? "NO CALENDAR"
                            : result.status}
                        </Badge>
                        {result.isPartial && <Badge className="bg-blue-500 text-white text-xs">PARTIAL</Badge>}
                      </div>
                      {result.bookingDetails.length > 0 && (
                        <div className="text-gray-400 text-xs space-y-1">
                          <div className="text-gray-300 font-medium text-xs mb-1">
                            {result.status === "Booked"
                              ? "Booked for:"
                              : result.status === "Hold"
                                ? "Holds:"
                                : result.status === "Other"
                                  ? "Other events:"
                                  : "Events:"}
                          </div>
                          {result.bookingDetails.map((booking, i) => (
                            <div key={i}>• {booking}</div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="hidden md:flex md:items-center">
                      <span className="text-gray-300 text-sm">{result.reelType}</span>
                    </div>
                    <div className="hidden md:flex md:items-center">
                      <a
                        href={formatReelUrl(result.reelLink)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 text-sm transition-colors"
                        onClick={(e) => {
                          if (!isValidReelUrl(result.reelLink)) {
                            e.preventDefault()
                            alert(
                              "No valid reel URL available for this person. Please update the reel link in the database.",
                            )
                          }
                        }}
                      >
                        View Reel
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="hidden md:flex md:items-center">
                      <EditReelDialog
                        personName={result.dpName}
                        reelType={result.reelType}
                        currentUrl={result.reelLink}
                        personType={personType}
                        onSuccess={handleReelUpdated}
                      />
                    </div>
                  </div>
                ))}

                {results?.results.length === 0 && !loading && (
                  <div className="text-center py-8 text-gray-400">
                    No {personType}s found for the selected criteria. Try adjusting your filters.
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
