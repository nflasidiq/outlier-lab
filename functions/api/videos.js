const YOUTUBE_API_URL = 'https://www.googleapis.com/youtube/v3/videos'
const MAX_IDS_PER_REQUEST = 50
const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}

function errorResponse(status, code, message) {
  return jsonResponse({ error: { code, message } }, status)
}

function toCount(value) {
  if (value === undefined || value === null) {
    return null
  }

  const count = Number(value)
  return Number.isFinite(count) ? count : null
}

function normalizeVideo(video) {
  const snippet = video.snippet ?? {}
  const statistics = video.statistics ?? {}
  const contentDetails = video.contentDetails ?? {}
  const thumbnails = snippet.thumbnails ?? {}

  return {
    id: video.id,
    title: snippet.title ?? '',
    thumbnail: thumbnails.medium?.url ?? thumbnails.default?.url ?? '',
    publishedAt: snippet.publishedAt ?? '',
    views: toCount(statistics.viewCount) ?? 0,
    likes: toCount(statistics.likeCount),
    comments: toCount(statistics.commentCount),
    duration: contentDetails.duration ?? '',
  }
}

function isQuotaExceeded(data) {
  const errors = data?.error?.errors
  return (
    Array.isArray(errors) &&
    errors.some(
      (error) =>
        error.reason === 'quotaExceeded' ||
        error.reason === 'dailyLimitExceeded',
    )
  )
}

export async function onRequestGet({ request, env }) {
  const rawIds = new URL(request.url).searchParams.get('ids')
  const requestedIds = rawIds === null ? [] : rawIds.split(',')

  if (
    requestedIds.length === 0 ||
    requestedIds.length > MAX_IDS_PER_REQUEST ||
    requestedIds.some((id) => !VIDEO_ID_PATTERN.test(id))
  ) {
    return errorResponse(
      400,
      'INVALID_IDS',
      'Format ID video tidak valid.',
    )
  }

  const ids = [...new Set(requestedIds)]
  const apiKey = env?.YOUTUBE_API_KEY

  if (typeof apiKey !== 'string' || apiKey.trim() === '') {
    return errorResponse(
      500,
      'SERVER_MISCONFIGURED',
      'Konfigurasi server belum siap.',
    )
  }

  const params = new URLSearchParams({
    part: 'snippet,statistics,contentDetails',
    id: ids.join(','),
    key: apiKey,
  })

  let upstreamResponse
  try {
    upstreamResponse = await fetch(`${YOUTUBE_API_URL}?${params}`)
  } catch {
    return errorResponse(
      502,
      'UPSTREAM_ERROR',
      'YouTube API tidak dapat dihubungi.',
    )
  }

  let data
  try {
    data = await upstreamResponse.json()
  } catch {
    return errorResponse(
      502,
      'UPSTREAM_ERROR',
      'YouTube API mengirim respons yang tidak valid.',
    )
  }

  if (!upstreamResponse.ok) {
    if (upstreamResponse.status === 403 && isQuotaExceeded(data)) {
      return errorResponse(
        503,
        'QUOTA_EXCEEDED',
        'Kuota YouTube API habis.',
      )
    }

    return errorResponse(
      502,
      'UPSTREAM_ERROR',
      'YouTube API tidak dapat memproses permintaan.',
    )
  }

  if (
    !Array.isArray(data.items) ||
    data.items.some((video) => typeof video?.id !== 'string')
  ) {
    return errorResponse(
      502,
      'UPSTREAM_ERROR',
      'YouTube API mengirim respons yang tidak valid.',
    )
  }

  const items = data.items.map(normalizeVideo)
  const returnedIds = new Set(items.map((item) => item.id))
  const missingIds = ids.filter((id) => !returnedIds.has(id))

  return jsonResponse({ items, missingIds })
}
