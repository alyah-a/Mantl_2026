"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Edit, Loader2 } from "lucide-react"

interface EditReelDialogProps {
  personName: string
  reelType: string
  currentUrl: string
  personType: "DP" | "PD"
  onSuccess?: () => void
}

export default function EditReelDialog({
  personName,
  reelType,
  currentUrl,
  personType,
  onSuccess,
}: EditReelDialogProps) {
  const [open, setOpen] = useState(false)
  const [newUrl, setNewUrl] = useState(currentUrl)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleUpdate = async () => {
    if (!newUrl.trim()) {
      setError("URL cannot be empty")
      return
    }

    if (!newUrl.startsWith("http://") && !newUrl.startsWith("https://")) {
      setError("URL must start with http:// or https://")
      return
    }

    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/update-reel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personName,
          reelType,
          newUrl,
          personType,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to update reel")
      }

      setOpen(false)
      if (onSuccess) {
        onSuccess()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update reel")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="border-gray-600 text-gray-300 hover:bg-gray-800 hover:text-white bg-transparent"
        >
          <Edit className="w-3 h-3 mr-1" />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-gray-900 border-gray-700 text-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-light tracking-wide">EDIT REEL URL</DialogTitle>
          <DialogDescription className="text-gray-400 font-light">
            Update the {reelType} reel URL for {personName}. Changes will be saved to Google Sheets.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div>
            <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">{personType} NAME</label>
            <Input value={personName} disabled className="bg-gray-800 border-gray-700 text-gray-400" />
          </div>
          <div>
            <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">REEL TYPE</label>
            <Input value={reelType} disabled className="bg-gray-800 border-gray-700 text-gray-400" />
          </div>
          <div>
            <label className="text-sm font-light tracking-wide text-gray-300 mb-2 block">REEL URL</label>
            <Input
              value={newUrl}
              onChange={(e) => {
                setNewUrl(e.target.value)
                setError("")
              }}
              placeholder="https://vimeo.com/..."
              className="bg-black border-gray-700 text-white placeholder:text-gray-500"
            />
          </div>
          {error && <div className="text-red-400 text-sm bg-red-900/20 border border-red-800 rounded p-3">{error}</div>}
        </div>
        <div className="flex gap-3">
          <Button
            onClick={() => setOpen(false)}
            variant="outline"
            className="flex-1 border-gray-700 text-white hover:bg-gray-800"
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleUpdate}
            disabled={loading || newUrl === currentUrl}
            className="flex-1 bg-white text-black hover:bg-gray-200 font-light tracking-wide"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                UPDATING...
              </>
            ) : (
              "UPDATE REEL"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
