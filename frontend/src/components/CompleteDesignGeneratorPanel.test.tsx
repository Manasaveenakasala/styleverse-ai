import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import CompleteDesignGeneratorPanel from './CompleteDesignGeneratorPanel'
import {
  generateCompleteDesign,
  type CompleteDesignResponse,
} from '../services/api'

vi.mock('../services/api', () => ({
  generateCompleteDesign: vi.fn(),
}))

const mockDesign = {
  id: 'design-1',
  name: 'Royal Evening Dress',
  garment: 'Dress',
  color: '#800020',
  fabric: 'Silk',
  pattern: 'Floral',
  size: 'M',
  fit: 'Slim',
  sleeve_length: 'Long',
  description: 'Elegant burgundy silk dress',
  styling_tip: 'Pair with gold accessories',
  care_instructions: 'Dry clean only',
} as const

const mockResponse: CompleteDesignResponse = {
  prompt: 'Elegant burgundy silk dress',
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
  designs: [mockDesign],
}

function setup(disabled = false) {
  const onApply = vi.fn()
  const user = userEvent.setup()

  render(
    <CompleteDesignGeneratorPanel
      disabled={disabled}
      onApply={onApply}
    />
  )

  return { user, onApply }
}

describe('CompleteDesignGeneratorPanel', () => {
  beforeEach(() => {
    vi.resetAllMocks()

    vi.mocked(generateCompleteDesign)
      .mockResolvedValue(mockResponse)
  })

  it('renders the generator heading', () => {
    setup()

    expect(
      screen.getByRole('heading', {
        name: /AI Complete Design Generator/i,
      })
    ).toBeInTheDocument()
  })

  it('renders the description input', () => {
    setup()

    expect(
      screen.getByRole('textbox')
    ).toBeInTheDocument()
  })

  it('disables generation when the prompt is empty', () => {
    setup()

    expect(
      screen.getByRole('button', {
        name: /Generate Complete Designs/i,
      })
    ).toBeDisabled()
  })

  it('allows users to enter a custom prompt', async () => {
    const { user } = setup()

    const input = screen.getByRole('textbox')

    await user.type(input, 'Elegant silk dress')

    expect(input).toHaveValue('Elegant silk dress')
  })

  it('enables generation after entering a prompt', async () => {
    const { user } = setup()

    await user.type(
      screen.getByRole('textbox'),
      'Elegant silk dress'
    )

    expect(
      screen.getByRole('button', {
        name: /Generate Complete Designs/i,
      })
    ).toBeEnabled()
  })

  it('populates the prompt from an example', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Evening Dress',
      })
    )

    expect(
      (screen.getByRole('textbox') as HTMLTextAreaElement).value
    ).toContain('burgundy')
  })

  it('generates a complete fashion design', async () => {
    const { user } = setup()

    await user.type(
      screen.getByRole('textbox'),
      'Elegant burgundy silk dress'
    )

    await user.click(
      screen.getByRole('button', {
        name: /Generate Complete Designs/i,
      })
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Royal Evening Dress',
      })
    ).toBeInTheDocument()

    expect(generateCompleteDesign)
      .toHaveBeenCalledWith({
        description: 'Elegant burgundy silk dress',
        variation: 0,
      })
  })

  it('displays generated styling advice', async () => {
    const { user } = setup()

    await user.type(
      screen.getByRole('textbox'),
      'Elegant silk dress'
    )

    await user.click(
      screen.getByRole('button', {
        name: /Generate Complete Designs/i,
      })
    )

    expect(
      await screen.findByText(
        /Pair with gold accessories/i
      )
    ).toBeInTheDocument()
  })

  it('applies the generated design to the studio', async () => {
    const { user, onApply } = setup()

    await user.type(
      screen.getByRole('textbox'),
      'Elegant silk dress'
    )

    await user.click(
      screen.getByRole('button', {
        name: /Generate Complete Designs/i,
      })
    )

    await user.click(
      await screen.findByRole('button', {
        name: /Apply to 3D Studio/i,
      })
    )

    expect(onApply).toHaveBeenCalledWith(mockDesign)
  })

  it('regenerates designs with a new variation', async () => {
    const { user } = setup()

    await user.type(
      screen.getByRole('textbox'),
      'Elegant silk dress'
    )

    await user.click(
      screen.getByRole('button', {
        name: /Generate Complete Designs/i,
      })
    )

    await user.click(
      await screen.findByRole('button', {
        name: /Regenerate Designs/i,
      })
    )

    expect(generateCompleteDesign)
      .toHaveBeenLastCalledWith({
        description: 'Elegant silk dress',
        variation: 1,
      })
  })

  it('displays an API error message', async () => {
    vi.mocked(generateCompleteDesign)
      .mockRejectedValueOnce(
        new Error('Unable to connect to backend')
      )

    const { user } = setup()

    await user.type(
      screen.getByRole('textbox'),
      'Elegant silk dress'
    )

    await user.click(
      screen.getByRole('button', {
        name: /Generate Complete Designs/i,
      })
    )

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent(
      'Unable to connect to backend'
    )
  })

  it('disables controls when the studio is busy', () => {
    setup(true)

    expect(
      screen.getByRole('textbox')
    ).toBeDisabled()

    expect(
      screen.getByRole('button', {
        name: /Generate Complete Designs/i,
      })
    ).toBeDisabled()
  })
})
