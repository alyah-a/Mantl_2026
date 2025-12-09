"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  ChevronLeft,
  ChevronRight,
  CalendarIcon,
  Loader2,
  User,
  Plus,
  Film,
  ExternalLink,
  Pencil,
  Trash2,
} from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import EditReelDialog from "@/components/edit-reel-dialog"

interface CalendarEvent {
  id: string
  summary: string
  start: {
    dateTime?: string
    date?: string
  }
  end: {
    dateTime?: string
    date?: string
  }
}

interface DayStatus {
  date: string
  status: "free" | "potential" | "hold" | "firm" | "other"
  events: CalendarEvent[]
}

interface CalendarData {
  dpName: string
  status: string
  dayStatuses: DayStatus[]
  hasCalendar: boolean
  calendarId?: string
  summary: {
    freeDays: number
    potentialDays: number
    holdDays: number
    firmDays: number
    otherDays: number
  }
}

export default function DPCalendarView() {
  const [selectedPerson, setSelectedPerson] = useState("")
  const [personType, setPersonType] = useState<"DP" | "PD">("DP")
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [loading, setLoading] = useState(false)
  const [calendarData, setCalendarData] = useState<CalendarData | null>(null)
  const [availablePersons, setAvailablePersons] = useState<string[]>([])
  const [selectedDate, setSelectedDate] = useState<DayStatus | null>(null)
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false)
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingForm, setBookingForm] = useState({
    startDate: "",
    endDate: "",
    projectName: "",
    notes: "",
  })

  const [reelsData, setReelsData] = useState<Record<string, string>>({})
  const [addReelDialogOpen, setAddReelDialogOpen] = useState(false)
  const [addReelLoading, setAddReelLoading] = useState(false)
  const [addReelForm, setAddReelForm] = useState({
    reelType: "",
    reelUrl: "",
  })

  const [editBookingDialogOpen, setEditBookingDialogOpen] = useState(false)
  const [editBookingLoading, setEditBookingLoading] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [editBookingForm, setEditBookingForm] = useState({
    startDate: "",
    endDate: "",
    projectName: "",
    notes: "",
  })

  useEffect(() => {
    const loadPersons = async () => {
      try {
        const response = await fetch(`/api/dp-data?action=all-names&personType=${personType}`)
        if (response.ok) {
          const data = await response.json()
          setAvailablePersons(data.names)
        }
      } catch (error) {
        console.error("Failed to load persons:", error)
      }
    }
    loadPersons()
    setSelectedPerson("")
    setCalendarData(null)
  }, [personType])

  useEffect(() => {
    if (selectedPerson) {
      loadCalendarData()
      loadReelsData() // Load reels when person is selected
    }
  }, [selectedPerson, currentMonth])

  const loadCalendarData = async () => {
    if (!selectedPerson) return

    setLoading(true)
    try {
      const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)
      const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0)

      const response = await fetch("/api/calendar-view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personName: selectedPerson,
          startDate: startOfMonth.toISOString().split("T")[0],
          endDate: endOfMonth.toISOString().split("T")[0],
          personType,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to fetch calendar data")
      }

      const data = await response.json()
      setCalendarData(data)
    } catch (error) {
      console.error("Error loading calendar:", error)
      alert("Failed to load calendar data")
    } finally {
      setLoading(false)
    }
  }

  const loadReelsData = async () => {
    if (!selectedPerson) return

    try {
      const response = await fetch(
        `/api/dp-data?action=get-person&name=${encodeURIComponent(selectedPerson)}&personType=${personType}`,
      )
      if (response.ok) {
        const data = await response.json()
        setReelsData(data.reels || {})
      }
    } catch (error) {
      console.error("Error loading reels:", error)
    }
  }

  const handleBooking = async () => {
    if (!calendarData?.calendarId || !bookingForm.startDate || !bookingForm.endDate || !bookingForm.projectName) {
      alert("Please fill in all required fields")
      return
    }

    setBookingLoading(true)
    try {
      const response = await fetch("/api/create-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          calendarId: calendarData.calendarId,
          startDate: bookingForm.startDate,
          endDate: bookingForm.endDate,
          projectName: bookingForm.projectName,
          notes: bookingForm.notes,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to create booking")
      }

      alert("Booking created successfully!")
      setBookingDialogOpen(false)
      setBookingForm({
        startDate: "",
        endDate: "",
        projectName: "",
        notes: "",
      })
      // Reload calendar data
      loadCalendarData()
    } catch (error) {
      console.error("Error creating booking:", error)
      alert("Failed to create booking")
    } finally {
      setBookingLoading(false)
    }
  }

  const handleUpdateBooking = async () => {
    if (
      !calendarData?.calendarId ||
      !editingEvent ||
      !editBookingForm.startDate ||
      !editBookingForm.endDate ||
      !editBookingForm.projectName
    ) {
      alert("Please fill in all required fields")
      return
    }

    setEditBookingLoading(true)
    try {
      const response = await fetch("/api/update-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          calendarId: calendarData.calendarId,
          eventId: editingEvent.id,
          startDate: editBookingForm.startDate,
          endDate: editBookingForm.endDate,
          projectName: editBookingForm.projectName,
          notes: editBookingForm.notes,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to update booking")
      }

      alert("Booking updated successfully!")
      setEditBookingDialogOpen(false)
      setEditingEvent(null)
      setEditBookingForm({
        startDate: "",
        endDate: "",
        projectName: "",
        notes: "",
      })
      // Reload calendar data
      loadCalendarData()
    } catch (error) {
      console.error("Error updating booking:", error)
      alert("Failed to update booking")
    } finally {
      setEditBookingLoading(false)
    }
  }

  const handleDeleteBooking = async (eventId: string) => {
    if (!calendarData?.calendarId) return

    if (!confirm("Are you sure you want to delete this booking?")) {
      return
    }

    try {
      const response = await fetch("/api/delete-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          calendarId: calendarData.calendarId,
          eventId,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to delete booking")
      }

      alert("Booking deleted successfully!")
      // Reload calendar data
      loadCalendarData()
    } catch (error) {
      console.error("Error deleting booking:", error)
      alert("Failed to delete booking")
    }
  }

  const handleAddReel = async () => {
    if (!addReelForm.reelType.trim() || !addReelForm.reelUrl.trim()) {
      alert("Please fill in both reel type and URL")
      return
    }

    if (!addReelForm.reelUrl.startsWith("http://") && !addReelForm.reelUrl.startsWith("https://")) {
      alert("URL must start with http:// or https://")
      return
    }

    setAddReelLoading(true)
    try {
      const response = await fetch("/api/add-reel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personName: selectedPerson,
          reelType: addReelForm.reelType,
          reelUrl: addReelForm.reelUrl,
          personType,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to add reel")
      }

      alert("Reel added successfully!")
      setAddReelDialogOpen(false)
      setAddReelForm({ reelType: "", reelUrl: "" })
      // Reload reels data
      loadReelsData()
    } catch (error) {
      console.error("Error adding reel:", error)
      alert("Failed to add reel")
    } finally {
      setAddReelLoading(false)
    }
  }

  const getDaysInMonth = () => {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()

    const days: (Date | null)[] = []

    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null)
    }

    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day))
    }

    return days
  }

  const getStatusForDate = (date: Date): DayStatus | null => {
    if (!calendarData) return null

    const dateString = date.toISOString().split("T")[0]
    return calendarData.dayStatuses.find((day) => day.date === dateString) || null
  }

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case "firm":
        return "border-l-4 border-l-red-600 bg-red-50 dark:bg-red-950/20"
      case "hold":
        return "border-l-4 border-l-amber-600 bg-amber-50 dark:bg-amber-950/20"
      case "potential":
        return "border-l-4 border-l-blue-600 bg-blue-50 dark:bg-blue-950/20"
      case "other":
        return "border-l-4 border-l-purple-600 bg-purple-50 dark:bg-purple-950/20"
      default:
        return "hover:bg-gray-50 dark:hover:bg-gray-800/50"
    }
  }

  const getEventBadgeColor = (status: string) => {
    switch (status) {
      case "firm":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
      case "hold":
        return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
      case "potential":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300"
      case "other":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300"
    }
  }

  const getStatusLabel = (status: string | null) => {
    switch (status) {
      case "firm":
        return "Booked"
      case "hold":
        return "Hold"
      case "potential":
        return "Potential"
      case "other":
        return "Other"
      default:
        return "Free"
    }
  }

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
  }

  const goToToday = () => {
    setCurrentMonth(new Date())
  }

  const handleOpenEditDialog = (event: CalendarEvent) => {
    setEditingEvent(event)

    // Parse dates from the event
    const startDate = event.start.date || event.start.dateTime?.split("T")[0] || ""
    let endDate = event.end.date || event.end.dateTime?.split("T")[0] || ""

    // Google Calendar uses exclusive end dates for all-day events, so subtract 1 day
    if (event.end.date) {
      const endDateObj = new Date(endDate)
      endDateObj.setDate(endDateObj.getDate() - 1)
      endDate = endDateObj.toISOString().split("T")[0]
    }

    setEditBookingForm({
      startDate,
      endDate,
      projectName: event.summary || "",
      notes: "", // We don't have description in the current event object
    })
    setEditBookingDialogOpen(true)
  }

  const days = getDaysInMonth()
  const monthName = currentMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })

  return (
    <div className="w-full max-w-7xl mx-auto p-4 space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl flex items-center gap-2">
                <CalendarIcon className="w-6 h-6" />
                Calendar View
              </CardTitle>
              <CardDescription>
                View and manage {personType === "DP" ? "cinematographer" : "production designer"} availability
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-sm ${personType === "DP" ? "font-medium" : "text-muted-foreground"}`}>DP</span>
              <Switch
                checked={personType === "PD"}
                onCheckedChange={(checked) => setPersonType(checked ? "PD" : "DP")}
              />
              <span className={`text-sm ${personType === "PD" ? "font-medium" : "text-muted-foreground"}`}>PD</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <Label htmlFor="person-select" className="text-sm mb-2 flex items-center gap-2">
                <User className="w-4 h-4" />
                Select {personType}
              </Label>
              <Select value={selectedPerson} onValueChange={setSelectedPerson}>
                <SelectTrigger id="person-select">
                  <SelectValue placeholder={`Select a ${personType}...`} />
                </SelectTrigger>
                <SelectContent>
                  {availablePersons.map((person) => (
                    <SelectItem key={person} value={person}>
                      {person}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {selectedPerson && calendarData?.hasCalendar && (
              <div className="flex items-end">
                <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="gap-2">
                      <Plus className="w-4 h-4" />
                      Create Booking
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                      <DialogTitle>Create Booking for {selectedPerson}</DialogTitle>
                      <DialogDescription>Add a new booking to the calendar</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="start-date">Start Date</Label>
                          <Input
                            id="start-date"
                            type="date"
                            value={bookingForm.startDate}
                            onChange={(e) => setBookingForm({ ...bookingForm, startDate: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="end-date">End Date</Label>
                          <Input
                            id="end-date"
                            type="date"
                            value={bookingForm.endDate}
                            onChange={(e) => setBookingForm({ ...bookingForm, endDate: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="project-name">Project Name</Label>
                        <Input
                          id="project-name"
                          placeholder="Enter project name"
                          value={bookingForm.projectName}
                          onChange={(e) => setBookingForm({ ...bookingForm, projectName: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="notes">Notes (Optional)</Label>
                        <Textarea
                          id="notes"
                          placeholder="Additional details..."
                          value={bookingForm.notes}
                          onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setBookingDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleBooking} disabled={bookingLoading}>
                        {bookingLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Booking"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </div>

          <div className="flex items-center gap-6 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 border-l-4 border-l-red-600 bg-red-50 dark:bg-red-950/20"></div>
              <span>Booked</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 border-l-4 border-l-amber-600 bg-amber-50 dark:bg-amber-950/20"></div>
              <span>Hold</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 border-l-4 border-l-blue-600 bg-blue-50 dark:bg-blue-950/20"></div>
              <span>Potential</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 border-l-4 border-l-purple-600 bg-purple-50 dark:bg-purple-950/20"></div>
              <span>Other</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedPerson && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl">{selectedPerson}</CardTitle>
                {calendarData && (
                  <CardDescription>
                    {calendarData.hasCalendar ? (
                      <>
                        {calendarData.summary.freeDays} free · {calendarData.summary.holdDays} holds ·{" "}
                        {calendarData.summary.firmDays} booked
                      </>
                    ) : (
                      "No calendar configured"
                    )}
                  </CardDescription>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={goToToday}>
                  Today
                </Button>
                <Button variant="outline" size="icon" onClick={previousMonth}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-sm font-medium min-w-[160px] text-center">{monthName}</span>
                <Button variant="outline" size="icon" onClick={nextMonth}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <div className="grid grid-cols-7">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                    <div
                      key={day}
                      className="border-b border-r last:border-r-0 bg-muted/50 p-2 text-center text-xs font-medium text-muted-foreground"
                    >
                      {day}
                    </div>
                  ))}

                  {days.map((date, index) => {
                    if (!date) {
                      return (
                        <div
                          key={`empty-${index}`}
                          className="border-b border-r last:border-r-0 min-h-[100px] bg-muted/20"
                        />
                      )
                    }

                    const dayStatus = getStatusForDate(date)
                    const isToday = date.toDateString() === new Date().toDateString()

                    return (
                      <Popover key={index}>
                        <PopoverTrigger asChild>
                          <div
                            className={`border-b border-r last:border-r-0 min-h-[100px] p-2 cursor-pointer transition-colors ${getStatusColor(
                              dayStatus?.status || null,
                            )} ${isToday ? "ring-2 ring-inset ring-blue-500" : ""}`}
                          >
                            <div className={`text-sm mb-1 ${isToday ? "font-bold text-blue-600" : ""}`}>
                              {date.getDate()}
                            </div>
                            {dayStatus && dayStatus.events.length > 0 && (
                              <div className="space-y-1">
                                {dayStatus.events.slice(0, 2).map((event, idx) => (
                                  <div
                                    key={idx}
                                    className="text-xs px-2 py-0.5 rounded truncate bg-background/80 border"
                                  >
                                    {event.summary}
                                  </div>
                                ))}
                                {dayStatus.events.length > 2 && (
                                  <div className="text-xs text-muted-foreground">
                                    +{dayStatus.events.length - 2} more
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </PopoverTrigger>
                        {dayStatus && dayStatus.events.length > 0 && (
                          <PopoverContent className="w-80" align="start">
                            <div className="space-y-3">
                              <div className="font-semibold">
                                {date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                              </div>
                              <div className="space-y-2">
                                {dayStatus.events.map((event, idx) => (
                                  <div key={idx} className="border rounded-lg p-3 space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="font-medium text-sm">{event.summary}</div>
                                      <Badge className={getEventBadgeColor(dayStatus.status)} variant="secondary">
                                        {getStatusLabel(dayStatus.status)}
                                      </Badge>
                                    </div>
                                    <div className="flex gap-2">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="flex-1 gap-2 bg-transparent"
                                        onClick={() => handleOpenEditDialog(event)}
                                      >
                                        <Pencil className="w-3 h-3" />
                                        Edit
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="flex-1 gap-2 text-red-600 hover:text-red-700 hover:bg-red-50 bg-transparent"
                                        onClick={() => handleDeleteBooking(event.id)}
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        Delete
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </PopoverContent>
                        )}
                      </Popover>
                    )
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {selectedPerson && Object.keys(reelsData).length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl flex items-center gap-2">
                  <Film className="w-5 h-5" />
                  Reels
                </CardTitle>
                <CardDescription>View and manage {selectedPerson}'s reels</CardDescription>
              </div>
              <Dialog open={addReelDialogOpen} onOpenChange={setAddReelDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2">
                    <Plus className="w-4 h-4" />
                    Add Reel
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[500px]">
                  <DialogHeader>
                    <DialogTitle>Add New Reel for {selectedPerson}</DialogTitle>
                    <DialogDescription>Add a new reel type and URL</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="reel-type">Reel Type</Label>
                      <Input
                        id="reel-type"
                        placeholder="e.g., Automotive, Fashion, Commercial"
                        value={addReelForm.reelType}
                        onChange={(e) => setAddReelForm({ ...addReelForm, reelType: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reel-url">Reel URL</Label>
                      <Input
                        id="reel-url"
                        placeholder="https://vimeo.com/..."
                        value={addReelForm.reelUrl}
                        onChange={(e) => setAddReelForm({ ...addReelForm, reelUrl: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setAddReelDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleAddReel} disabled={addReelLoading}>
                      {addReelLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Add Reel"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(reelsData).map(([reelType, reelUrl]) => (
                <Card key={reelType} className="border-2">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base font-medium">{reelType}</CardTitle>
                      <EditReelDialog
                        personName={selectedPerson}
                        reelType={reelType}
                        currentUrl={reelUrl}
                        personType={personType}
                        onSuccess={loadReelsData}
                      />
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <a
                      href={reelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 hover:underline break-all"
                    >
                      <ExternalLink className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">{reelUrl}</span>
                    </a>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={editBookingDialogOpen} onOpenChange={setEditBookingDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Booking for {selectedPerson}</DialogTitle>
            <DialogDescription>Update booking details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-start-date">Start Date</Label>
                <Input
                  id="edit-start-date"
                  type="date"
                  value={editBookingForm.startDate}
                  onChange={(e) => setEditBookingForm({ ...editBookingForm, startDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-end-date">End Date</Label>
                <Input
                  id="edit-end-date"
                  type="date"
                  value={editBookingForm.endDate}
                  onChange={(e) => setEditBookingForm({ ...editBookingForm, endDate: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-project-name">Project Name</Label>
              <Input
                id="edit-project-name"
                placeholder="Enter project name"
                value={editBookingForm.projectName}
                onChange={(e) => setEditBookingForm({ ...editBookingForm, projectName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-notes">Notes (Optional)</Label>
              <Textarea
                id="edit-notes"
                placeholder="Additional details..."
                value={editBookingForm.notes}
                onChange={(e) => setEditBookingForm({ ...editBookingForm, notes: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditBookingDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateBooking} disabled={editBookingLoading}>
              {editBookingLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Update Booking"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
