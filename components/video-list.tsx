'use client'

import { ExternalLink } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'

interface Video {
  id: string
  title: string
  url: string
  publishedAt: string
  viewCount: number
  duration: number
  isShort: boolean
}

interface VideoListProps {
  videos: Video[]
  selectedIds: Set<string>
  onSelectionChange: (id: string, selected: boolean) => void
  onSelectAll: () => void
  onDeselectAll: () => void
}

function formatViewCount(count: number): string {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M views`
  }
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K views`
  }
  return `${count} views`
}

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`
}

export function VideoList({
  videos,
  selectedIds,
  onSelectionChange,
  onSelectAll,
  onDeselectAll,
}: VideoListProps) {
  if (videos.length === 0) {
    return (
      <div className="text-center text-sm text-muted-foreground py-8">
        No videos match the current filters
      </div>
    )
  }

  const allSelected = videos.length > 0 && videos.every(v => selectedIds.has(v.id))
  const someSelected = videos.some(v => selectedIds.has(v.id))

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-muted-foreground">
          Video List
        </h3>
        <button
          type="button"
          onClick={allSelected ? onDeselectAll : onSelectAll}
          className="text-xs text-primary hover:underline"
        >
          {allSelected ? 'Deselect all' : 'Select all'}
        </button>
      </div>
      <div className="max-h-80 overflow-y-auto border border-border rounded-lg">
        <ul className="divide-y divide-border">
          {videos.map((video, index) => (
            <li key={video.id} className="p-3 hover:bg-muted/50 transition-colors">
              <div className="flex items-start gap-3">
                <Checkbox
                  id={`video-${video.id}`}
                  checked={selectedIds.has(video.id)}
                  onCheckedChange={(checked) => onSelectionChange(video.id, !!checked)}
                  className="mt-0.5"
                />
                <span className="text-xs text-muted-foreground font-mono min-w-[2.5rem]">
                  {index + 1}.
                </span>
                <div className="flex-1 min-w-0">
                  <a
                    href={video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-foreground hover:text-primary flex items-center gap-1.5 group"
                  >
                    <span className="truncate">{video.title}</span>
                    <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </a>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <span>
                      {new Date(video.publishedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    <span className="text-muted-foreground/50">|</span>
                    <span>{formatViewCount(video.viewCount)}</span>
                    <span className="text-muted-foreground/50">|</span>
                    <span>{formatDuration(video.duration)}</span>
                    {video.isShort && (
                      <>
                        <span className="text-muted-foreground/50">|</span>
                        <span className="text-amber-600">Short</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
