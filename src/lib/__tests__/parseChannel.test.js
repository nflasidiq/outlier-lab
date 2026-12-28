import { describe, expect, it } from 'vitest'
import { parseChannelInput } from '../parseChannel.js'

const CHANNEL_ID = `UC${'a'.repeat(22)}`

describe('parseChannelInput', () => {
  it.each([
    ['https://www.youtube.com/@NoSignal', 'handle', '@NoSignal'],
    ['@NoSignal', 'handle', '@NoSignal'],
    ['https://www.youtube.com/@NoSignal/videos', 'handle', '@NoSignal'],
    [`https://www.youtube.com/channel/${CHANNEL_ID}`, 'id', CHANNEL_ID],
    ['https://www.youtube.com/user/NamaLama', 'username', 'NamaLama'],
  ])('parses %s as a %s selector', (input, type, value) => {
    expect(parseChannelInput(input)).toEqual({ type, value })
  })

  it('accepts Unicode letters in handles', () => {
    expect(parseChannelInput('@Café')).toEqual({
      type: 'handle',
      value: '@Café',
    })
  })

  it('asks the user to use an @ link for /c/ URLs', () => {
    expect(
      parseChannelInput('https://www.youtube.com/c/NamaCustom'),
    ).toEqual({
      error: 'UNSUPPORTED_CHANNEL_URL',
      message:
        'Link /c/ belum bisa dipakai. Buka channel di YouTube, lalu salin link yang berawalan @ dari address bar.',
    })
  })

  it('identifies a pasted video link', () => {
    expect(
      parseChannelInput(
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      ),
    ).toEqual({
      error: 'IS_VIDEO_LINK',
      message: 'Ini link video, pakai tab Long atau Shorts.',
    })
  })

  it.each(['', 'teks ngawur', 'https://example.com/@NoSignal'])(
    'returns INVALID_INPUT for unsupported input "%s"',
    (input) => {
      expect(parseChannelInput(input)).toMatchObject({
        error: 'INVALID_INPUT',
      })
    },
  )
})
