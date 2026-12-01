import { describe, it, expect, vi, beforeEach } from 'vitest'

import {
  checkBackendHealth,
  createDesign,
  updateDesign,
  getSavedDesigns,
  deleteDesign,
  updateDesignFavorite,
  getDesignVersions,
  getDesignVersion,
  restoreDesignVersion,
  generateDesignSuggestion,
  generateColorPalettes,
  generateFabricRecommendations,
  generateOccasionRecommendations,
  generateCompleteDesign,
  type DesignPayload,
  type SavedDesign,
  type ColorPaletteResponse,
  type FabricRecommendationResponse,
  type OccasionRecommendationResponse,
  type CompleteDesignResponse,
} from './api'

const BASE_URL = 'http://127.0.0.1:8000'

const payload: DesignPayload = {
  garment: 'Dress',
  color: '#800020',
  fabric: 'Silk',
  description: 'Elegant burgundy silk dress',
  size: 'M',
  sleeve_length: 'Long',
  fit: 'Slim',
  pattern: 'Floral',
}

const savedDesign: SavedDesign = {
  ...payload,
  id: 1,
  created_at: '2026-12-01T10:00:00Z',
  is_favorite: 0,
}

const version = {
  ...payload,
  id: 1,
  design_id: 1,
  version_number: 1,
  created_at: '2026-12-01T10:00:00Z',
}

const paletteResponse: ColorPaletteResponse = {
  garment: 'Dress',
  season: 'Summer',
  occasion: 'evening',
  style: 'elegant',
  preferred_color: '#800020',
  variation: 0,
  total_palettes: 1,
  palettes: [
    {
      id: 'palette-1',
      name: 'Royal Elegance',
      description: 'Elegant colors',
      colors: ['#800020', '#D4AF37'],
      recommended_color: '#800020',
      tags: ['elegant'],
    },
  ],
}

const fabricResponse: FabricRecommendationResponse = {
  garment: 'Dress',
  season: 'Summer',
  occasion: 'evening',
  style: 'elegant',
  preferred_fabric: 'Silk',
  preferred_pattern: 'Floral',
  variation: 0,
  total_recommendations: 1,
  recommendations: [
    {
      id: 'fabric-1',
      fabric: 'Silk',
      pattern: 'Floral',
      description: 'Elegant silk fabric',
      care_instructions: 'Dry clean only',
      score: 25,
    },
  ],
}

const occasionResponse: OccasionRecommendationResponse = {
  occasion: 'wedding',
  occasion_name: 'Wedding',
  season: 'Summer',
  preferred_garment: 'Dress',
  preferred_color: '#800020',
  variation: 0,
  total_recommendations: 1,
  recommendations: [
    {
      id: 'occasion-1',
      name: 'Wedding Dress',
      garment: 'Dress',
      color: '#800020',
      fabric: 'Silk',
      pattern: 'Floral',
      fit: 'Slim',
      sleeve_length: 'Long',
      description: 'Elegant wedding dress',
      styling_tip: 'Pair with gold accessories',
      palette_name: 'Royal Elegance',
      care_instructions: 'Dry clean only',
    },
  ],
}

const completeResponse: CompleteDesignResponse = {
  prompt: 'Elegant silk dress',
  occasion: 'evening',
  season: 'All Seasons',
  style: 'elegant',
  variation: 0,
  detected_preferences: {
    garment: 'Dress',
    color: '#800020',
    fabric: 'Silk',
    pattern: 'Floral',
    size: 'M',
    fit: 'Slim',
    sleeve_length: 'Long',
  },
  total_designs: 1,
  designs: [
    {
      id: 'complete-1',
      name: 'Royal Evening Dress',
      garment: 'Dress',
      color: '#800020',
      fabric: 'Silk',
      pattern: 'Floral',
      size: 'M',
      fit: 'Slim',
      sleeve_length: 'Long',
      description: 'Elegant silk dress',
      styling_tip: 'Pair with gold accessories',
      care_instructions: 'Dry clean only',
    },
  ],
}

const fetchMock = vi.fn()

function mockSuccess(data: unknown, status = 200) {
  fetchMock.mockResolvedValueOnce({
    ok: true,
    status,
    json: async () => data,
  })
}

function mockError(status: number, data: unknown = {}) {
  fetchMock.mockResolvedValueOnce({
    ok: false,
    status,
    json: async () => data,
  })
}

function expectRequest(
  path: string,
  method: string,
  body?: unknown
) {
  if (body === undefined) {
    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE_URL}${path}`,
      expect.objectContaining({ method })
    )
    return
  }

  expect(fetchMock).toHaveBeenCalledWith(
    `${BASE_URL}${path}`,
    expect.objectContaining({
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
  )
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

// ==========================================
// HEALTH CHECK
// ==========================================

describe('Backend health check', () => {
  it('returns backend health information', async () => {
    const response = {
      status: 'ok',
      app: 'StyleVerse AI',
    }

    mockSuccess(response)

    expect(await checkBackendHealth()).toEqual(response)

    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE_URL}/health`
    )
  })

  it('handles unsuccessful health checks', async () => {
    mockError(503)

    await expect(checkBackendHealth())
      .rejects.toThrow('Backend health check failed: 503')
  })

  it('handles network failures', async () => {
    fetchMock.mockRejectedValueOnce(
      new Error('Network unavailable')
    )

    await expect(checkBackendHealth())
      .rejects.toThrow('Network unavailable')
  })
})

// ==========================================
// CREATE DESIGN
// ==========================================

describe('Create design', () => {
  it('creates a design successfully', async () => {
    const response = {
      message: 'Design created',
      design: savedDesign,
    }

    mockSuccess(response, 201)

    expect(await createDesign(payload)).toEqual(response)

    expectRequest('/designs', 'POST', payload)
  })

  it('handles invalid design details', async () => {
    mockError(422)

    await expect(createDesign(payload))
      .rejects.toThrow(
        'Invalid request. Please check the design details.'
      )
  })

  it('returns the backend error message', async () => {
    mockError(400, {
      detail: 'Invalid garment configuration',
    })

    await expect(createDesign(payload))
      .rejects.toThrow('Invalid garment configuration')
  })

  it('uses a fallback error message', async () => {
    mockError(500)

    await expect(createDesign(payload))
      .rejects.toThrow('Failed to create design: 500')
  })

  it('handles non-JSON error responses', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 502,
      json: async () => {
        throw new Error('Invalid JSON')
      },
    })

    await expect(createDesign(payload))
      .rejects.toThrow('Failed to create design: 502')
  })

  it('handles network failures', async () => {
    fetchMock.mockRejectedValueOnce(
      new Error('Network unavailable')
    )

    await expect(createDesign(payload))
      .rejects.toThrow('Network unavailable')
  })
})

// ==========================================
// UPDATE DESIGN
// ==========================================

describe('Update design', () => {
  it('updates an existing design', async () => {
    const updatedPayload = {
      ...payload,
      color: '#FFFFFF',
    }

    const response = {
      message: 'Design updated',
      design: {
        ...savedDesign,
        color: '#FFFFFF',
      },
      version_number: 2,
    }

    mockSuccess(response)

    expect(
      await updateDesign(1, updatedPayload)
    ).toEqual(response)

    expectRequest('/designs/1', 'PUT', updatedPayload)
  })

  it('handles missing designs', async () => {
    mockError(404)

    await expect(updateDesign(999, payload))
      .rejects.toThrow(
        'Design or design version not found.'
      )
  })

  it('handles server errors', async () => {
    mockError(500)

    await expect(updateDesign(1, payload))
      .rejects.toThrow('Failed to update design: 500')
  })
})

// ==========================================
// GET SAVED DESIGNS
// ==========================================

describe('Saved designs', () => {
  it('returns saved designs', async () => {
    mockSuccess({ designs: [savedDesign] })

    expect(await getSavedDesigns()).toEqual([savedDesign])

    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE_URL}/designs`
    )
  })

  it('returns an empty design collection', async () => {
    mockSuccess({ designs: [] })

    expect(await getSavedDesigns()).toEqual([])
  })

  it('handles retrieval failures', async () => {
    mockError(500)

    await expect(getSavedDesigns())
      .rejects.toThrow('Failed to load saved designs: 500')
  })
})

// ==========================================
// DELETE DESIGN
// ==========================================

describe('Delete design', () => {
  it('deletes a design successfully', async () => {
    mockSuccess(undefined, 204)

    expect(await deleteDesign(1)).toBeUndefined()

    expectRequest('/designs/1', 'DELETE')
  })

  it('handles missing designs', async () => {
    mockError(404)

    await expect(deleteDesign(999))
      .rejects.toThrow(
        'Design or design version not found.'
      )
  })

  it('handles deletion failures', async () => {
    mockError(500)

    await expect(deleteDesign(1))
      .rejects.toThrow('Failed to delete design: 500')
  })
})

// ==========================================
// FAVORITES
// ==========================================

describe('Design favorites', () => {
  it('adds a design to favorites', async () => {
    const response = {
      message: 'Favorite updated',
      design: {
        ...savedDesign,
        is_favorite: 1,
      },
    }

    mockSuccess(response)

    expect(
      await updateDesignFavorite(1, true)
    ).toEqual(response)

    expectRequest(
      '/designs/1/favorite',
      'PATCH',
      { is_favorite: true }
    )
  })

  it('removes a design from favorites', async () => {
    const response = {
      message: 'Favorite updated',
      design: savedDesign,
    }

    mockSuccess(response)

    expect(
      await updateDesignFavorite(1, false)
    ).toEqual(response)

    expectRequest(
      '/designs/1/favorite',
      'PATCH',
      { is_favorite: false }
    )
  })

  it('handles favorite update failures', async () => {
    mockError(500)

    await expect(updateDesignFavorite(1, true))
      .rejects.toThrow('Failed to update favorite: 500')
  })
})

// ==========================================
// VERSION HISTORY
// ==========================================

describe('Design version history', () => {
  it('retrieves design version history', async () => {
    const response = {
      design_id: 1,
      total_versions: 1,
      versions: [version],
    }

    mockSuccess(response)

    expect(await getDesignVersions(1)).toEqual(response)

    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE_URL}/designs/1/versions`
    )
  })

  it('handles version history failures', async () => {
    mockError(500)

    await expect(getDesignVersions(1))
      .rejects.toThrow(
        'Failed to load design version history: 500'
      )
  })

  it('retrieves a specific version', async () => {
    const response = {
      design_id: 1,
      version,
    }

    mockSuccess(response)

    expect(await getDesignVersion(1, 1))
      .toEqual(response)

    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE_URL}/designs/1/versions/1`
    )
  })

  it('handles missing versions', async () => {
    mockError(404)

    await expect(getDesignVersion(1, 999))
      .rejects.toThrow(
        'Design or design version not found.'
      )
  })

  it('handles version retrieval failures', async () => {
    mockError(500)

    await expect(getDesignVersion(1, 1))
      .rejects.toThrow('Failed to load design version: 500')
  })

  it('restores a previous version', async () => {
    const response = {
      message: 'Version restored',
      design: savedDesign,
      restored_from_version: 1,
      version_number: 3,
    }

    mockSuccess(response)

    expect(await restoreDesignVersion(1, 1))
      .toEqual(response)

    expectRequest('/designs/1/restore/1', 'POST')
  })

  it('handles restoration failures', async () => {
    mockError(500)

    await expect(restoreDesignVersion(1, 1))
      .rejects.toThrow(
        'Failed to restore design version: 500'
      )
  })
})

// ==========================================
// BASIC AI DESIGN SUGGESTIONS
// ==========================================

describe('AI design suggestions', () => {
  it('generates a design suggestion', async () => {
    const response = {
      message: 'Suggestion generated',
      design: {
        garment: 'Dress',
        color: '#800020',
        fabric: 'Silk',
        description: 'Elegant silk dress',
      },
    }

    mockSuccess(response)

    expect(
      await generateDesignSuggestion('Elegant silk dress')
    ).toEqual(response)

    expectRequest('/ai/suggest-design', 'POST', {
      description: 'Elegant silk dress',
    })
  })

  it('handles invalid suggestions', async () => {
    mockError(422)

    await expect(generateDesignSuggestion(''))
      .rejects.toThrow(
        'Invalid request. Please check the design details.'
      )
  })

  it('handles suggestion failures', async () => {
    mockError(500)

    await expect(generateDesignSuggestion('Elegant dress'))
      .rejects.toThrow('Failed to generate suggestion: 500')
  })
})

// ==========================================
// COLOR PALETTES
// ==========================================

describe('AI color palettes', () => {
  it('generates palettes with default variation', async () => {
    mockSuccess(paletteResponse)

    expect(
      await generateColorPalettes({
        description: '  Elegant dress  ',
      })
    ).toEqual(paletteResponse)

    expectRequest('/ai/color-palettes', 'POST', {
      description: 'Elegant dress',
      variation: 0,
    })
  })

  it('supports personalized palette preferences', async () => {
    mockSuccess(paletteResponse)

    await generateColorPalettes({
      description: 'Elegant dress',
      garment: 'Dress',
      season: 'Summer',
      occasion: 'evening',
      variation: 2,
    })

    expectRequest('/ai/color-palettes', 'POST', {
      description: 'Elegant dress',
      garment: 'Dress',
      season: 'Summer',
      occasion: 'evening',
      variation: 2,
    })
  })

  it.each(['', '   '])(
    'rejects empty palette descriptions: "%s"',
    async (description) => {
      await expect(
        generateColorPalettes({ description })
      ).rejects.toThrow(
        'Please enter a design description.'
      )

      expect(fetchMock).not.toHaveBeenCalled()
    }
  )

  it('handles palette generation failures', async () => {
    mockError(500)

    await expect(
      generateColorPalettes({
        description: 'Elegant dress',
      })
    ).rejects.toThrow(
      'Failed to generate color palettes: 500'
    )
  })
})

// ==========================================
// FABRIC RECOMMENDATIONS
// ==========================================

describe('AI fabric recommendations', () => {
  it('generates fabric recommendations', async () => {
    mockSuccess(fabricResponse)

    expect(
      await generateFabricRecommendations({
        description: '  Elegant silk dress  ',
      })
    ).toEqual(fabricResponse)

    expectRequest('/ai/fabric-recommendations', 'POST', {
      description: 'Elegant silk dress',
      variation: 0,
    })
  })

  it('supports custom fabric preferences', async () => {
    mockSuccess(fabricResponse)

    await generateFabricRecommendations({
      description: 'Elegant silk dress',
      garment: 'Dress',
      season: 'Summer',
      occasion: 'evening',
      variation: 3,
    })

    expectRequest('/ai/fabric-recommendations', 'POST', {
      description: 'Elegant silk dress',
      garment: 'Dress',
      season: 'Summer',
      occasion: 'evening',
      variation: 3,
    })
  })

  it.each(['', '   '])(
    'rejects empty fabric descriptions: "%s"',
    async (description) => {
      await expect(
        generateFabricRecommendations({ description })
      ).rejects.toThrow(
        'Please enter a design description.'
      )

      expect(fetchMock).not.toHaveBeenCalled()
    }
  )

  it('handles fabric recommendation failures', async () => {
    mockError(500)

    await expect(
      generateFabricRecommendations({
        description: 'Elegant dress',
      })
    ).rejects.toThrow(
      'Failed to generate fabric recommendations: 500'
    )
  })
})

// ==========================================
// OCCASION RECOMMENDATIONS
// ==========================================

describe('AI occasion recommendations', () => {
  it('generates default occasion recommendations', async () => {
    mockSuccess(occasionResponse)

    expect(
      await generateOccasionRecommendations({
        occasion: 'wedding',
      })
    ).toEqual(occasionResponse)

    expectRequest('/ai/occasion-recommendations', 'POST', {
      occasion: 'wedding',
      description: '',
      variation: 0,
    })
  })

  it('supports personalized occasion preferences', async () => {
    mockSuccess(occasionResponse)

    await generateOccasionRecommendations({
      occasion: 'wedding',
      description: '  Elegant silk dress  ',
      garment: 'Dress',
      season: 'Summer',
      variation: 2,
    })

    expectRequest('/ai/occasion-recommendations', 'POST', {
      occasion: 'wedding',
      description: 'Elegant silk dress',
      garment: 'Dress',
      season: 'Summer',
      variation: 2,
    })
  })

  it('handles occasion recommendation failures', async () => {
    mockError(500)

    await expect(
      generateOccasionRecommendations({
        occasion: 'wedding',
      })
    ).rejects.toThrow(
      'Failed to generate occasion recommendations: 500'
    )
  })
})

// ==========================================
// COMPLETE DESIGN GENERATION
// ==========================================

describe('AI complete design generation', () => {
  it('generates a complete design', async () => {
    mockSuccess(completeResponse)

    expect(
      await generateCompleteDesign({
        description: '  Elegant silk dress  ',
      })
    ).toEqual(completeResponse)

    expectRequest('/ai/complete-design', 'POST', {
      description: 'Elegant silk dress',
      variation: 0,
    })
  })

  it('supports design regeneration', async () => {
    mockSuccess(completeResponse)

    await generateCompleteDesign({
      description: 'Elegant silk dress',
      variation: 4,
    })

    expectRequest('/ai/complete-design', 'POST', {
      description: 'Elegant silk dress',
      variation: 4,
    })
  })

  it.each(['', '   '])(
    'rejects empty complete design prompts: "%s"',
    async (description) => {
      await expect(
        generateCompleteDesign({ description })
      ).rejects.toThrow(
        'Please enter a design description.'
      )

      expect(fetchMock).not.toHaveBeenCalled()
    }
  )

  it('handles complete design generation failures', async () => {
    mockError(500)

    await expect(
      generateCompleteDesign({
        description: 'Elegant silk dress',
      })
    ).rejects.toThrow(
      'Failed to generate complete designs: 500'
    )
  })

  it('handles network failures', async () => {
    fetchMock.mockRejectedValueOnce(
      new Error('Network unavailable')
    )

    await expect(
      generateCompleteDesign({
        description: 'Elegant silk dress',
      })
    ).rejects.toThrow('Network unavailable')
  })
})
