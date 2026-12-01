import { describe, it, expect, vi } from 'vitest'

import {
  checkBackendHealth,
  generateCompleteDesign,
} from './api'

describe('StyleVerse AI API Service', () => {
  it('exports the backend health check function', () => {
    expect(typeof checkBackendHealth).toBe('function')
  })

  it('rejects an empty complete design prompt', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      generateCompleteDesign({
        description: '',
      })
    ).rejects.toThrow()

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a whitespace-only prompt', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      generateCompleteDesign({
        description: '   ',
      })
    ).rejects.toThrow()

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends a complete design generation request', async () => {
    const mockResponse = {
      prompt: 'Elegant silk dress',
      occasion: 'evening',
      season: 'All Seasons',
      style: 'elegant',
      variation: 0,
      detected_preferences: {},
      total_designs: 0,
      designs: [],
    }

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    })

    vi.stubGlobal('fetch', fetchMock)

    const result = await generateCompleteDesign({
      description: 'Elegant silk dress',
    })

    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:8000/ai/complete-design',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          description: 'Elegant silk dress',
          variation: 0,
        }),
      })
    )

    expect(result).toEqual(mockResponse)
  })

  it('handles network failures', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(
        new Error('Network unavailable')
      )
    )

    await expect(
      generateCompleteDesign({
        description: 'Elegant silk dress',
      })
    ).rejects.toThrow('Network unavailable')
  })
})
