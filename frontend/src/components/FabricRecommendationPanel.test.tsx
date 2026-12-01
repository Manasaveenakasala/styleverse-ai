import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import FabricRecommendationPanel from './FabricRecommendationPanel'
import {
  generateFabricRecommendations,
  type FabricRecommendationResponse,
  type FabricPattern,
} from '../services/api'

vi.mock('../services/api', () => ({
  generateFabricRecommendations: vi.fn(),
}))

const patterns: FabricPattern[] = [
  'Solid',
  'Stripes',
  'Floral',
  'Plaid',
  'Polka Dots',
]

const mockResponse: FabricRecommendationResponse = {
  garment: 'Dress',
  season: 'Summer',
  occasion: 'evening',
  style: 'elegant',
  preferred_fabric: 'Silk',
  preferred_pattern: null,
  variation: 0,
  total_recommendations: 5,
  recommendations: patterns.map((pattern, index) => ({
    id: `fabric-${index}`,
    fabric: index === 0 ? 'Cotton' : 'Silk',
    pattern,
    description: `${pattern} fabric recommendation`,
    care_instructions: 'Wash gently',
    score: 20 - index,
  })),
}

function setup(description = 'Elegant silk dress', disabled = false) {
  const user = userEvent.setup()
  const onApply = vi.fn()

  render(
    <FabricRecommendationPanel
      garment="Dress"
      description={description}
      fabric="Cotton"
      pattern="Solid"
      color="#800020"
      disabled={disabled}
      onApply={onApply}
    />
  )

  return { user, onApply }
}

function generateButton() {
  return screen.getByRole('button', {
    name: /Generate Fabric & Pattern Recommendations/i,
  })
}

describe('FabricRecommendationPanel', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(generateFabricRecommendations)
      .mockResolvedValue(mockResponse)
  })

  it('renders the fabric studio', () => {
    setup()

    expect(
      screen.getByRole('heading', {
        name: 'AI Fabric & Pattern Studio',
      })
    ).toBeInTheDocument()
  })

  it('disables generation for empty descriptions', () => {
    setup('   ')
    expect(generateButton()).toBeDisabled()
    expect(
      screen.getByText('Enter your design description first.')
    ).toBeInTheDocument()
  })

  it('disables controls when busy', () => {
    setup('Elegant dress', true)
    expect(generateButton()).toBeDisabled()
    expect(screen.getByLabelText('Season')).toBeDisabled()
    expect(screen.getByLabelText('Occasion')).toBeDisabled()
  })

  it('generates fabric recommendations', async () => {
    const { user } = setup()
    await user.click(generateButton())

    expect(await screen.findByRole('status'))
      .toHaveTextContent('5 recommendations')

    expect(generateFabricRecommendations)
      .toHaveBeenCalledWith({
        description: 'Elegant silk dress',
        garment: 'Dress',
        season: undefined,
        occasion: undefined,
        variation: 0,
      })
  })

  it('renders all five pattern previews', async () => {
    const { user } = setup()
    await user.click(generateButton())

    for (const pattern of patterns) {
      expect(
        await screen.findByLabelText(`${pattern} pattern preview`)
      ).toBeInTheDocument()
    }
  })

  it('supports season and occasion preferences', async () => {
    const { user } = setup()

    await user.selectOptions(
      screen.getByLabelText('Season'), 'Summer'
    )

    await user.selectOptions(
      screen.getByLabelText('Occasion'), 'evening'
    )

    await user.click(generateButton())

    expect(generateFabricRecommendations)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          season: 'Summer',
          occasion: 'evening',
        })
      )
  })

  it('applies fabric and pattern recommendations', async () => {
    const { user, onApply } = setup()
    await user.click(generateButton())

    const buttons = await screen.findAllByRole('button', {
      name: 'Apply Fabric & Pattern',
    })

    await user.click(buttons[0])

    expect(onApply).toHaveBeenCalledWith('Silk', 'Stripes')
  })

  it('identifies the currently applied recommendation', async () => {
    const { user } = setup()
    await user.click(generateButton())

    expect(
      await screen.findByRole('button', {
        name: /Applied to Design/i,
      })
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('regenerates recommendations', async () => {
    const { user } = setup()
    await user.click(generateButton())

    await user.click(
      await screen.findByRole('button', {
        name: /Regenerate Recommendations/i,
      })
    )

    expect(generateFabricRecommendations)
      .toHaveBeenLastCalledWith(
        expect.objectContaining({ variation: 1 })
      )
  })

  it('clears results when season changes', async () => {
    const { user } = setup()
    await user.click(generateButton())
    await screen.findByRole('status')

    await user.selectOptions(
      screen.getByLabelText('Season'), 'Winter'
    )

    expect(screen.queryByRole('status'))
      .not.toBeInTheDocument()
  })

  it('displays API errors', async () => {
    vi.mocked(generateFabricRecommendations)
      .mockRejectedValueOnce(new Error('Network unavailable'))

    const { user } = setup()
    await user.click(generateButton())

    expect(await screen.findByRole('alert'))
      .toHaveTextContent('Network unavailable')
  })

  it('handles unexpected errors', async () => {
    vi.mocked(generateFabricRecommendations)
      .mockRejectedValueOnce('Unexpected failure')

    const { user } = setup()
    await user.click(generateButton())

    expect(await screen.findByRole('alert'))
      .toHaveTextContent('Unable to generate fabric recommendations.')
  })

  it('disables generation while loading', async () => {
    vi.mocked(generateFabricRecommendations)
      .mockImplementationOnce(() => new Promise(() => {}))

    const { user } = setup()
    await user.click(generateButton())

    expect(
      screen.getByRole('button', {
        name: /Generating recommendations/i,
      })
    ).toBeDisabled()
  })
})
