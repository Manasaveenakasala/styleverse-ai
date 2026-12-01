import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import ColorPalettePanel from './ColorPalettePanel'
import {
  generateColorPalettes,
  type ColorPaletteResponse,
} from '../services/api'

vi.mock('../services/api', () => ({
  generateColorPalettes: vi.fn(),
}))

const mockResponse: ColorPaletteResponse = {
  garment: 'Dress',
  season: 'Summer',
  occasion: 'evening',
  style: 'elegant',
  preferred_color: null,
  variation: 0,
  total_palettes: 1,
  palettes: [
    {
      id: 'palette-1',
      name: 'Summer Elegance',
      description: 'Elegant summer colors',
      colors: [
        '#800020',
        '#FFFFFF',
        '#D4AF37',
        '#008080',
        '#B57EDC',
      ],
      recommended_color: '#D4AF37',
      tags: ['summer', 'elegant'],
    },
  ],
}

function setup(description = 'Elegant summer dress', disabled = false) {
  const user = userEvent.setup()
  const onColorSelect = vi.fn()

  render(
    <ColorPalettePanel
      garment="Dress"
      description={description}
      color="#800020"
      disabled={disabled}
      onColorSelect={onColorSelect}
    />
  )

  return { user, onColorSelect }
}

function generateButton() {
  return screen.getByRole('button', {
    name: /Generate Color Palettes/i,
  })
}

describe('ColorPalettePanel', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(generateColorPalettes)
      .mockResolvedValue(mockResponse)
  })

  it('renders the palette studio', () => {
    setup()
    expect(
      screen.getByRole('heading', {
        name: 'AI Color Palette Studio',
      })
    ).toBeInTheDocument()
  })

  it('disables generation without a description', () => {
    setup('   ')
    expect(generateButton()).toBeDisabled()
    expect(
      screen.getByText('Enter your design description first.')
    ).toBeInTheDocument()
  })

  it('disables controls when the studio is busy', () => {
    setup('Elegant dress', true)
    expect(generateButton()).toBeDisabled()
    expect(screen.getByLabelText('Season')).toBeDisabled()
    expect(screen.getByLabelText('Occasion')).toBeDisabled()
  })

  it('generates and displays color palettes', async () => {
    const { user } = setup()
    await user.click(generateButton())

    expect(
      await screen.findByRole('heading', {
        name: 'Summer Elegance',
      })
    ).toBeInTheDocument()

    expect(generateColorPalettes).toHaveBeenCalledWith({
      description: 'Elegant summer dress',
      garment: 'Dress',
      season: undefined,
      occasion: undefined,
      variation: 0,
    })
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

    expect(generateColorPalettes).toHaveBeenCalledWith(
      expect.objectContaining({
        season: 'Summer',
        occasion: 'evening',
      })
    )
  })

  it('applies a selected color', async () => {
    const { user, onColorSelect } = setup()
    await user.click(generateButton())

    await user.click(
      await screen.findByRole('button', {
        name: 'Apply color #008080',
      })
    )

    expect(onColorSelect).toHaveBeenCalledWith('#008080')
  })

  it('identifies the current color', async () => {
    const { user } = setup()
    await user.click(generateButton())

    expect(
      await screen.findByRole('button', {
        name: 'Apply color #800020',
      })
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('applies the recommended color', async () => {
    const { user, onColorSelect } = setup()
    await user.click(generateButton())

    await user.click(
      await screen.findByRole('button', {
        name: 'Apply Recommended Color',
      })
    )

    expect(onColorSelect).toHaveBeenCalledWith('#D4AF37')
  })

  it('regenerates palettes with a new variation', async () => {
    const { user } = setup()
    await user.click(generateButton())

    await user.click(
      await screen.findByRole('button', {
        name: /Regenerate Palettes/i,
      })
    )

    expect(generateColorPalettes).toHaveBeenLastCalledWith(
      expect.objectContaining({ variation: 1 })
    )
  })

  it('clears results when preferences change', async () => {
    const { user } = setup()
    await user.click(generateButton())

    await screen.findByText('Summer Elegance')

    await user.selectOptions(
      screen.getByLabelText('Season'), 'Winter'
    )

    expect(
      screen.queryByText('Summer Elegance')
    ).not.toBeInTheDocument()
  })

  it('displays API errors', async () => {
    vi.mocked(generateColorPalettes)
      .mockRejectedValueOnce(new Error('Network unavailable'))

    const { user } = setup()
    await user.click(generateButton())

    expect(await screen.findByRole('alert'))
      .toHaveTextContent('Network unavailable')
  })

  it('handles unexpected errors', async () => {
    vi.mocked(generateColorPalettes)
      .mockRejectedValueOnce('Unexpected failure')

    const { user } = setup()
    await user.click(generateButton())

    expect(await screen.findByRole('alert'))
      .toHaveTextContent('Unable to generate color palettes.')
  })

  it('disables generation while loading', async () => {
    vi.mocked(generateColorPalettes)
      .mockImplementationOnce(() => new Promise(() => {}))

    const { user } = setup()
    await user.click(generateButton())

    expect(
      screen.getByRole('button', {
        name: /Generating color palettes/i,
      })
    ).toBeDisabled()
  })
})
