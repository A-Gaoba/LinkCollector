'use client'

import Image from 'next/image'
import { Youtube, Video } from 'lucide-react'

interface ChannelCardProps {
  title: string
  thumbnail: string
  videoCount: number
}

export function ChannelCard({ title, thumbnail, videoCount }: ChannelCardProps) {
  return (
    <div className="flex items-center gap-4 p-4 bg-muted/30 rounded-lg border border-border">
      <div className="relative h-16 w-16 rounded-full overflow-hidden bg-muted flex-shrink-0">
        {thumbnail ? (
          <Image
            src={thumbnail}
            alt={`${title} channel thumbnail`}
            fill
            className="object-cover"
            unoptimized
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center">
            <Youtube className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <h2 className="font-semibold text-foreground truncate">{title}</h2>
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1">
          <Video className="h-4 w-4" />
          <span>{videoCount.toLocaleString()} videos found</span>
        </div>
      </div>
    </div>
  )
}
