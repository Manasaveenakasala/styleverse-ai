import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import OccasionStylistPanel from './OccasionStylistPanel'
import {
  generateOccasionRecommendations,
  type OccasionRecommendationResponse,
} from '../services/api'

vi.mock('../services/api', () => ({
  generateOccasionRecommendations: vi.fn(),
}))

const mockDesign = {
  id: 'occasion-1',
  name: 'Elegant Wedding Dress',
  garment: 'Dress',
  color: '#800020',
  fabric: 'Silk',
  pattern: 'Floral',
  fit: 'Slim',
  sleeve_length: 'Long',
  description: 'Elegant wedding outfit',
  styling_tip: 'Pair with gold accessories',
  palette_name: 'Royal Elegance',
  care_instructions: 'Dry clean only',
} as const

const mockResponse: OccasionRecommendationResponse = {
  occasion: 'wedding',
  occasion_name: 'Wedding',
  season: 'Summer',
  preferred_garment: null,
  preferred_color: null,
  variation: 0,
  total_recommendations: 2,
  recommendations: [
    mockDesign,
    {
      ...mockDesign,
      id: 'occasion-2',
      name: 'Elegant Wedding Skirt',
      garment: 'Skirt',
      sleeve_length: 'Sleeveless',
    },
  ],
}

function setup(disabled = false) {
  const user = userEvent.setup()
  const onApply = vi.fn()

  render(
    <OccasionStylistPanel
      disabled={disabled}
      onApply={onApply}
    />
  )

  return { user, onApply }
}

function generateButton() {
  return screen.getByRole('button', {
    name: /Generate Occasion Recommendations/i,
  })
}

describe('OccasionStylistPanel', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(generateOccasionRecommendations)
      .mockResolvedValue(mockResponse)
  })

  it('renders the occasion stylist', () => {
    setup()

    expect(
      screen.getByRole('heading', {
        name: 'AI Occasion Stylist',
      })
    ).toBeInTheDocument()
  })

  it('renders all nine occasion options', () => {
    setup()

    const occasions = [
      'Wedding',
      'Party',
      'Office',
      'Beach',
      'Date Night',
      'Casual',
      'Evening',
      'Winter Outing',
      'Formal Event',
    ]

    for (const occasion of occasions) {
      expect(
        screen.getByRole('button', { name: occasion })
      ).toBeInTheDocument()
    }
  })

  it('selects wedding by default', () => {
    setup()

    expect(
      screen.getByRole('button', { name: 'Wedding' })
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('allows users to change the occasion', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', { name: 'Party' })
    )

    expect(
      screen.getByRole('button', { name: 'Party' })
    ).toHaveAttribute('aria-pressed', 'true')

    expect(
      screen.getByRole('button', { name: 'Wedding' })
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('generates recommendations using default preferences', async () => {
    const { user } = setup()
    await user.click(generateButton())

    expect(
      await screen.findByRole('heading', {
        name: 'Elegant Wedding Dress',
      })
    ).toBeInTheDocument()

    expect(generateOccasionRecommendations)
      .toHaveBeenCalledWith({
        occasion: 'wedding',
        description: '',
        garment: undefined,
        season: undefined,
        variation: 0,
      })
  })

  it('supports personalized design preferences', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', { name: 'Party' })
    )

    await user.selectOptions(
      screen.getByLabelText('Season'), 'Summer'
    )

    await user.selectOptions(
      screen.getByLabelText('Preferred garment'), 'Dress'
    )

    await user.type(
      screen.getByRole('textbox'),
      'Elegant red silk dress'
    )

    await user.click(generateButton())

    expect(generateOccasionRecommendations)
      .toHaveBeenCalledWith({
        occasion: 'party',
        description: 'Elegant red silk dress',
        garment: 'Dress',
        season: 'Summer',
        variation: 0,
      })
  })

  it('applies a recommended design', async () => {
    const { user, onApply } = setup()
    await user.click(generateButton())

    const buttons = await screen.findAllByRole('button', {
      name: /Apply to 3D Studio/i,
    })

    await user.click(buttons[0])

    expect(onApply).toHaveBeenCalledWith(mockDesign)

    expect(
      screen.getByRole('button', {
        name: /Applied to 3D Studio/i,
      })
    ).toBeInTheDocument()
  })

  it('handles garments without sleeves', async () => {
    const { user } = setup()
    await user.click(generateButton())

    expect(
      await screen.findByText(/Not applicable/i)
    ).toBeInTheDocument()
  })

  it('regenerates recommendations', async () => {
    const { user } = setup()
    await user.click(generateButton())

    await user.click(
      await screen.findByRole('button', {
        name: /Regenerate Recommendations/i,
      })
    )

    expect(generateOccasionRecommendations)
      .toHaveBeenLastCalledWith(
        expect.objectContaining({ variation: 1 })
      )
  })

  it('clears recommendations when occasion changes', async () => {
    const { user } = setup()
    await user.click(generateButton())
    await screen.findByRole('status')

    await user.click(
      screen.getByRole('button', { name: 'Beach' })
    )

    expect(screen.queryByRole('status'))
      .not.toBeInTheDocument()
  })

  it('displays API errors', async () => {
    vi.mocked(generateOccasionRecommendations)
      .mockRejectedValueOnce(new Error('Network unavailable'))

    const { user } = setup()
    await user.click(generateButton())

    expect(await screen.findByRole('alert'))
      .toHaveTextContent('Network unavailable')
  })

  it('handles unexpected errors', async () => {
    vi.mocked(generateOccasionRecommendations)
      .mockRejectedValueOnce('Unexpected failure')

    const { user } = setup()
    await user.click(generateButton())

    expect(await screen.findByRole('alert'))
      .toHaveTextContent('Unable to generate occasion recommendations.')
  })

  it('disables controls when busy', () => {
    setup(true)

    expect(generateButton()).toBeDisabled()
    expect(screen.getByRole('textbox')).toBeDisabled()

    expect(
      screen.getByRole('button', { name: 'Wedding' })
    ).toBeDisabled()
  })

  it('disables generation while loading', async () => {
    vi.mocked(generateOccasionRecommendations)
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
