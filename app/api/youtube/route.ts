/**
 * YouTube Data API v3 Route Handler
 * 
 * This route handles:
 * 1. Searching for a YouTube channel by name
 * 2. Fetching the channel's uploads playlist
 * 3. Fetching all videos from the uploads playlist with pagination
 * 4. Filtering out YouTube Shorts (videos 60 seconds or less)
 * 
 * Environment variable required: YOUTUBE_API_KEY
 * 
 * YouTube API Limitations:
 * - Default quota: 10,000 units per day
 * - search.list costs 100 units
 * - channels.list costs 1 unit
 * - playlistItems.list costs 1 unit per request (max 50 items per request)
 * - videos.list costs 1 unit per request (max 50 items per request)
 * - For a channel with 1000 videos, expect ~41 API calls (1 search + 20 playlist pages + 20 video details)
 */

import { NextRequest, NextResponse } from 'next/server'

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3'

interface YouTubeVideo {
  id: string
  title: string
  url: string
  publishedAt: string
  viewCount: number
  duration: number // in seconds
  isShort: boolean
}

interface ChannelInfo {
  id: string
  title: string
  thumbnail: string
  uploadsPlaylistId: string
}

export async function POST(request: NextRequest) {
  try {
    const { channelName } = await request.json()

    if (!channelName || typeof channelName !== 'string') {
      return NextResponse.json(
        { error: 'Channel name is required' },
        { status: 400 }
      )
    }

    const apiKey = process.env.YOUTUBE_API_KEY

    if (!apiKey) {
      return NextResponse.json(
        { error: 'YouTube API key is not configured. Please add YOUTUBE_API_KEY to your environment variables.' },
        { status: 500 }
      )
    }

    // Step 1: Search for the channel by name
    const channelInfo = await searchChannel(channelName.trim(), apiKey)
    
    if (!channelInfo) {
      return NextResponse.json(
        { error: `Channel "${channelName}" not found` },
        { status: 404 }
      )
    }

    // Step 2: Fetch all videos from the uploads playlist
    const videos = await fetchAllVideos(channelInfo.uploadsPlaylistId, apiKey)

    return NextResponse.json({
      channel: {
        id: channelInfo.id,
        title: channelInfo.title,
        thumbnail: channelInfo.thumbnail,
      },
      videos,
      totalVideos: videos.length,
    })
  } catch (error) {
    console.error('YouTube API Error:', error)
    
    if (error instanceof Error) {
      // Handle YouTube API quota errors
      if (error.message.includes('quotaExceeded')) {
        return NextResponse.json(
          { error: 'YouTube API quota exceeded. Please try again tomorrow.' },
          { status: 429 }
        )
      }
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }
    
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}

/**
 * Search for a YouTube channel by name and get its details
 */
async function searchChannel(channelName: string, apiKey: string): Promise<ChannelInfo | null> {
  // First, search for the channel
  const searchUrl = new URL(`${YOUTUBE_API_BASE}/search`)
  searchUrl.searchParams.set('part', 'snippet')
  searchUrl.searchParams.set('q', channelName)
  searchUrl.searchParams.set('type', 'channel')
  searchUrl.searchParams.set('maxResults', '1')
  searchUrl.searchParams.set('key', apiKey)

  const searchResponse = await fetch(searchUrl.toString())
  const searchData = await searchResponse.json()

  if (searchData.error) {
    throw new Error(searchData.error.message || 'Failed to search for channel')
  }

  if (!searchData.items || searchData.items.length === 0) {
    return null
  }

  const channelId = searchData.items[0].snippet.channelId

  // Get channel details including the uploads playlist ID
  const channelUrl = new URL(`${YOUTUBE_API_BASE}/channels`)
  channelUrl.searchParams.set('part', 'snippet,contentDetails')
  channelUrl.searchParams.set('id', channelId)
  channelUrl.searchParams.set('key', apiKey)

  const channelResponse = await fetch(channelUrl.toString())
  const channelData = await channelResponse.json()

  if (channelData.error) {
    throw new Error(channelData.error.message || 'Failed to get channel details')
  }

  if (!channelData.items || channelData.items.length === 0) {
    return null
  }

  const channel = channelData.items[0]
  
  return {
    id: channel.id,
    title: channel.snippet.title,
    thumbnail: channel.snippet.thumbnails?.medium?.url || channel.snippet.thumbnails?.default?.url || '',
    uploadsPlaylistId: channel.contentDetails.relatedPlaylists.uploads,
  }
}

/**
 * Fetch all videos from a playlist using pagination
 * YouTube API returns max 50 items per request
 * Returns all videos with duration and view count for client-side filtering
 */
async function fetchAllVideos(playlistId: string, apiKey: string): Promise<YouTubeVideo[]> {
  const allVideoData: { id: string; title: string; publishedAt: string }[] = []
  let nextPageToken: string | undefined = undefined
  
  // Step 1: Fetch all video IDs and basic info from the playlist
  do {
    const playlistUrl = new URL(`${YOUTUBE_API_BASE}/playlistItems`)
    playlistUrl.searchParams.set('part', 'snippet')
    playlistUrl.searchParams.set('playlistId', playlistId)
    playlistUrl.searchParams.set('maxResults', '50')
    playlistUrl.searchParams.set('key', apiKey)
    
    if (nextPageToken) {
      playlistUrl.searchParams.set('pageToken', nextPageToken)
    }

    const response = await fetch(playlistUrl.toString())
    const data = await response.json()

    if (data.error) {
      throw new Error(data.error.message || 'Failed to fetch videos')
    }

    if (data.items) {
      for (const item of data.items) {
        const videoId = item.snippet.resourceId?.videoId
        if (videoId) {
          allVideoData.push({
            id: videoId,
            title: item.snippet.title,
            publishedAt: item.snippet.publishedAt,
          })
        }
      }
    }

    nextPageToken = data.nextPageToken
  } while (nextPageToken)

  // Step 2: Fetch video durations and view counts in batches of 50
  const videos: YouTubeVideo[] = []
  
  for (let i = 0; i < allVideoData.length; i += 50) {
    const batch = allVideoData.slice(i, i + 50)
    const videoIds = batch.map(v => v.id).join(',')
    
    const videosUrl = new URL(`${YOUTUBE_API_BASE}/videos`)
    videosUrl.searchParams.set('part', 'contentDetails,statistics')
    videosUrl.searchParams.set('id', videoIds)
    videosUrl.searchParams.set('key', apiKey)
    
    const response = await fetch(videosUrl.toString())
    const data = await response.json()
    
    if (data.error) {
      throw new Error(data.error.message || 'Failed to fetch video details')
    }
    
    if (data.items) {
      // Create maps for duration and view count
      const detailsMap = new Map<string, { duration: number; viewCount: number }>()
      for (const item of data.items) {
        const duration = parseDuration(item.contentDetails.duration)
        const viewCount = parseInt(item.statistics?.viewCount || '0', 10)
        detailsMap.set(item.id, { duration, viewCount })
      }
      
      // Add all videos to the list with their details
      for (const videoData of batch) {
        const details = detailsMap.get(videoData.id)
        if (details) {
          videos.push({
            id: videoData.id,
            title: videoData.title,
            url: `https://www.youtube.com/watch?v=${videoData.id}`,
            publishedAt: videoData.publishedAt,
            viewCount: details.viewCount,
            duration: details.duration,
            isShort: details.duration <= 60,
          })
        }
      }
    }
  }

  // Sort by publish date (newest first) by default
  return videos.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  )
}

/**
 * Parse ISO 8601 duration format to seconds
 * Examples: PT1H2M3S (1 hour, 2 minutes, 3 seconds), PT5M30S (5 minutes, 30 seconds), PT45S (45 seconds)
 */
function parseDuration(duration: string): number {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  if (!match) return 0
  
  const hours = parseInt(match[1] || '0', 10)
  const minutes = parseInt(match[2] || '0', 10)
  const seconds = parseInt(match[3] || '0', 10)
  
  return hours * 3600 + minutes * 60 + seconds
}
