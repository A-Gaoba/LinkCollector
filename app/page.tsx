'use client'

import { useState, useMemo, FormEvent } from 'react'
import { Download, Youtube } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChannelCard } from '@/components/channel-card'
import { VideoList } from '@/components/video-list'
import { StatusMessage } from '@/components/status-message'
import { FilterPanel, SortOption } from '@/components/filter-panel'

interface Video {
  id: string
  title: string
  url: string
  publishedAt: string
  viewCount: number
  duration: number
  isShort: boolean
}

interface ChannelData {
  id: string
  title: string
  thumbnail: string
}

type Status = 'idle' | 'searching' | 'fetching' | 'ready' | 'error'

export default function Home() {
  const [channelName, setChannelName] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [channel, setChannel] = useState<ChannelData | null>(null)
  const [videos, setVideos] = useState<Video[]>([])
  
  // Filter states
  const [includeShorts, setIncludeShorts] = useState(false)
  const [sortBy, setSortBy] = useState<SortOption>('recent')
  const [minViews, setMinViews] = useState(0)
  const [exportLimit, setExportLimit] = useState(20)
  
  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Apply filters and sorting
  const filteredVideos = useMemo(() => {
    let result = [...videos]
    
    console.log("[v0] Total videos before filtering:", result.length)
    console.log("[v0] includeShorts:", includeShorts)
    
    // Filter out Shorts if not included
    if (!includeShorts) {
      result = result.filter(v => !v.isShort)
      console.log("[v0] After filtering Shorts:", result.length)
    }
    
    // Filter by minimum views
    if (minViews > 0) {
      result = result.filter(v => v.viewCount >= minViews)
      console.log("[v0] After filtering by minViews:", result.length)
    }
    
    // Sort
    switch (sortBy) {
      case 'recent':
        result.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
        break
      case 'oldest':
        result.sort((a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime())
        break
      case 'views':
        result.sort((a, b) => b.viewCount - a.viewCount)
        break
    }
    
    console.log("[v0] Final filtered videos:", result.length)
    
    return result
  }, [videos, includeShorts, sortBy, minViews])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    
    const trimmedName = channelName.trim()
    if (!trimmedName) {
      setStatus('error')
      setErrorMessage('Please enter a channel name')
      return
    }

    // Reset state
    setChannel(null)
    setVideos([])
    setSelectedIds(new Set())
    setErrorMessage('')
    setStatus('searching')

    try {
      setStatus('fetching')
      
      const response = await fetch('/api/youtube', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelName: trimmedName }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch videos')
      }

      setChannel(data.channel)
      setVideos(data.videos)
      // Select all non-short videos by default
      const initialSelection = new Set(
        data.videos
          .filter((v: Video) => !v.isShort)
          .map((v: Video) => v.id)
      )
      setSelectedIds(initialSelection)
      setStatus('ready')
    } catch (error) {
      setStatus('error')
      setErrorMessage(error instanceof Error ? error.message : 'An unexpected error occurred')
    }
  }

  const handleSelectionChange = (id: string, selected: boolean) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (selected) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return next
    })
  }

  const handleSelectAll = () => {
    setSelectedIds(new Set(filteredVideos.map(v => v.id)))
  }

  const handleDeselectAll = () => {
    // Only deselect videos that are currently visible (filtered)
    setSelectedIds(prev => {
      const filteredIds = new Set(filteredVideos.map(v => v.id))
      const next = new Set(prev)
      for (const id of filteredIds) {
        next.delete(id)
      }
      return next
    })
  }

  const handleDownload = () => {
    // Get selected videos in current sort order
    const selectedVideos = filteredVideos.filter(v => selectedIds.has(v.id))
    
    if (selectedVideos.length === 0) return

    // Apply export limit
    const videosToExport = selectedVideos.slice(0, exportLimit)
    
    // Generate txt file content with one URL per line
    const content = videosToExport.map(video => video.url).join('\n')
    
    // Create and download the file
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${channel?.title || 'channel'}-videos.txt`.replace(/[^a-zA-Z0-9-_\.]/g, '-')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const isLoading = status === 'searching' || status === 'fetching'
  const selectedInFiltered = filteredVideos.filter(v => selectedIds.has(v.id)).length

  return (
    <main className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Youtube className="h-8 w-8 text-red-600" />
            <h1 className="text-2xl font-bold text-foreground">
              YouTube Channel Video Exporter
            </h1>
          </div>
          <p className="text-muted-foreground">
            Export video links from any YouTube channel to a text file
          </p>
        </div>

        {/* Main Card */}
        <Card>
          <CardHeader>
            <CardTitle>Fetch Channel Videos</CardTitle>
            <CardDescription>
              Enter a YouTube channel name to retrieve video links
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Search Form */}
            <form onSubmit={handleSubmit} className="flex gap-3">
              <Input
                type="text"
                placeholder="Enter channel name (e.g., Fireship)"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                disabled={isLoading}
                className="flex-1"
              />
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Fetching...' : 'Fetch Videos'}
              </Button>
            </form>

            {/* Status Message */}
            <div className="mt-4">
              <StatusMessage status={status} errorMessage={errorMessage} />
            </div>

            {/* Results */}
            {channel && (
              <div className="mt-6 space-y-4">
                <ChannelCard
                  title={channel.title}
                  thumbnail={channel.thumbnail}
                  videoCount={videos.length}
                />

                {/* Filter Panel */}
                {videos.length > 0 && (
                  <FilterPanel
                    includeShorts={includeShorts}
                    onIncludeShortsChange={setIncludeShorts}
                    sortBy={sortBy}
                    onSortByChange={setSortBy}
                    minViews={minViews}
                    onMinViewsChange={setMinViews}
                    exportLimit={exportLimit}
                    onExportLimitChange={setExportLimit}
                    totalVideos={videos.length}
                    filteredCount={filteredVideos.length}
                    selectedCount={selectedInFiltered}
                  />
                )}

                {/* Download Button */}
                {selectedInFiltered > 0 && (
                  <Button
                    onClick={handleDownload}
                    className="w-full"
                    variant="secondary"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download {Math.min(selectedInFiltered, exportLimit)} video links as .txt
                    {selectedInFiltered > exportLimit && (
                      <span className="ml-1 text-amber-600">
                        (limit: {exportLimit})
                      </span>
                    )}
                  </Button>
                )}

                {/* Video List */}
                <VideoList
                  videos={filteredVideos}
                  selectedIds={selectedIds}
                  onSelectionChange={handleSelectionChange}
                  onSelectAll={handleSelectAll}
                  onDeselectAll={handleDeselectAll}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-8">
          Powered by YouTube Data API v3. Daily quota limits apply.
        </p>
      </div>
    </main>
  )
}
