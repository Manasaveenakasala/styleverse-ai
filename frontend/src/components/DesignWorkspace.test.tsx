import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  render,
  screen,
  within,
  fireEvent,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'

import DesignWorkspace from './DesignWorkspace'
import type GarmentViewer from './GarmentViewer'

vi.mock('./GarmentViewer', () => ({
  default: (props: ComponentProps<typeof GarmentViewer>) => (
    <div data-testid="mock-garment-viewer">
      <span data-testid="viewer-garment">
        {props.garment}
      </span>
      <span data-testid="viewer-color">
        {props.color}
      </span>
      <span data-testid="viewer-fabric">
        {props.fabric}
      </span>
      <span data-testid="viewer-size">
        {props.size}
      </span>
      <span data-testid="viewer-sleeves">
        {props.sleeveLength}
      </span>
      <span data-testid="viewer-fit">
        {props.fit}
      </span>
      <span data-testid="viewer-pattern">
        {props.pattern}
      </span>

      <button
        onClick={() => props.onPatternChange?.('Plaid')}
      >
        Change Viewer Pattern
      </button>
    </div>
  ),
}))

vi.mock('./ColorPalettePanel', () => ({
  default: ({
    onColorSelect,
  }: {
    onColorSelect: (color: string) => void
  }) => (
    <button onClick={() => onColorSelect('#008080')}>
      Mock Apply Palette
    </button>
  ),
}))

vi.mock('./FabricRecommendationPanel', () => ({
  default: ({
    onApply,
  }: {
    onApply: (fabric: string, pattern: string) => void
  }) => (
    <button onClick={() => onApply('Silk', 'Floral')}>
      Mock Apply Fabric
    </button>
  ),
}))

vi.mock('./OccasionStylistPanel', () => ({
  default: ({
    onApply,
  }: {
    onApply: (design: object) => void
  }) => (
    <button
      onClick={() =>
        onApply({
          garment: 'Jacket',
          color: '#29252B',
          fabric: 'Leather',
          pattern: 'Solid',
          fit: 'Oversized',
          sleeve_length: 'Long',
          description: 'Elegant leather jacket',
        })
      }
    >
      Mock Apply Occasion
    </button>
  ),
}))

vi.mock('./CompleteDesignGeneratorPanel', () => ({
  default: ({
    onApply,
  }: {
    onApply: (design: object) => void
  }) => (
    <button
      onClick={() =>
        onApply({
          garment: 'Dress',
          color: '#800020',
          fabric: 'Silk',
          pattern: 'Floral',
          size: 'XL',
          fit: 'Slim',
          sleeve_length: 'Long',
          description: 'Elegant burgundy silk dress',
        })
      }
    >
      Mock Apply Complete Design
    </button>
  ),
}))

vi.mock('../services/api', () => ({
  createDesign: vi.fn(),
  updateDesign: vi.fn(),
  generateDesignSuggestion: vi.fn(),
}))

function setup() {
  const user = userEvent.setup()
  const onDesignSaved = vi.fn()

  render(
    <DesignWorkspace
      onDesignSaved={onDesignSaved}
      selectedDesign={null}
      selectionVersion={0}
    />
  )

  return { user, onDesignSaved }
}

function getGroup(name: string) {
  return within(screen.getByRole('group', { name }))
}

function descriptionInput() {
  return screen.getByLabelText('Describe your vision')
}

function saveButton() {
  return screen.getByRole('button', {
    name: 'Create & Save Design',
  })
}

function suggestionButton() {
  return screen.getByRole('button', {
    name: /Generate Design Suggestion/i,
  })
}

describe('DesignWorkspace customization', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('renders the design workspace', () => {
    setup()

    expect(
      screen.getByRole('heading', {
        name: 'Create your look',
      })
    ).toBeInTheDocument()

    expect(
      screen.getByTestId('mock-garment-viewer')
    ).toBeInTheDocument()
  })

  it('renders the default garment', () => {
    setup()

    expect(screen.getByTestId('viewer-garment'))
      .toHaveTextContent('Dress')
  })

  it('renders all five garment options', () => {
    setup()

    const group = getGroup('Choose your garment')

    for (const garment of [
      'Dress',
      'Jacket',
      'Shirt',
      'Skirt',
      'Pants',
    ]) {
      expect(
        group.getByRole('button', { name: garment })
      ).toBeInTheDocument()
    }
  })

  it.each([
    'Dress',
    'Jacket',
    'Shirt',
    'Skirt',
    'Pants',
  ])('selects the %s garment', async (garment) => {
    const { user } = setup()

    const button = getGroup('Choose your garment')
      .getByRole('button', { name: garment })

    await user.click(button)

    expect(button)
      .toHaveAttribute('aria-pressed', 'true')

    expect(screen.getByTestId('viewer-garment'))
      .toHaveTextContent(garment)
  })

  it('updates the custom garment color', () => {
    setup()

    fireEvent.change(
      screen.getByLabelText('Custom garment color'),
      { target: { value: '#123456' } }
    )

    expect(screen.getByTestId('viewer-color'))
      .toHaveTextContent('#123456')
  })

  it('selects a preset garment color', async () => {
    const { user } = setup()

    const buttons = getGroup('Preset garment colors')
      .getAllByRole('button')

    await user.click(buttons[0])

    expect(buttons[0])
      .toHaveAttribute('aria-pressed', 'true')
  })

  it.each([
    'Cotton',
    'Silk',
    'Denim',
    'Leather',
  ])('selects %s fabric', async (fabric) => {
    const { user } = setup()

    const button = getGroup('Select your fabric')
      .getByRole('button', {
        name: new RegExp(fabric, 'i'),
      })

    await user.click(button)

    expect(button)
      .toHaveAttribute('aria-pressed', 'true')

    expect(screen.getByTestId('viewer-fabric'))
      .toHaveTextContent(fabric)
  })

  it.each([
    'Solid',
    'Stripes',
    'Floral',
    'Plaid',
    'Polka Dots',
  ])('selects the %s pattern', async (pattern) => {
    const { user } = setup()

    await user.click(
      getGroup('Choose your fabric pattern')
        .getByRole('button', { name: pattern })
    )

    expect(screen.getByTestId('viewer-pattern'))
      .toHaveTextContent(pattern)
  })

  it.each([
    'XS',
    'S',
    'M',
    'L',
    'XL',
    'XXL',
  ])('selects garment size %s', async (size) => {
    const { user } = setup()

    await user.click(
      getGroup('Choose your size')
        .getByRole('button', { name: `Size ${size}` })
    )

    expect(screen.getByTestId('viewer-size'))
      .toHaveTextContent(size)
  })

  it.each([
    'Slim',
    'Regular',
    'Relaxed',
    'Oversized',
  ])('selects %s garment fit', async (fit) => {
    const { user } = setup()

    await user.click(
      getGroup('Garment fit')
        .getByRole('button', { name: fit })
    )

    expect(screen.getByTestId('viewer-fit'))
      .toHaveTextContent(fit)
  })

  it.each([
    ['Sleeveless', 'Sleeveless'],
    ['Short', 'Short'],
    ['3/4 Sleeve', 'Three-Quarter'],
    ['Long', 'Long'],
  ])('selects %s sleeves', async (label, value) => {
    const { user } = setup()

    await user.click(
      getGroup('Sleeve length')
        .getByRole('button', { name: label })
    )

    expect(screen.getByTestId('viewer-sleeves'))
      .toHaveTextContent(value)
  })

  it.each(['Skirt', 'Pants'])(
    'hides sleeve controls for %s',
    async (garment) => {
      const { user } = setup()

      await user.click(
        getGroup('Choose your garment')
          .getByRole('button', { name: garment })
      )

      expect(
        screen.queryByRole('group', {
          name: 'Sleeve length',
        })
      ).not.toBeInTheDocument()
    }
  )

  it('updates the design description', async () => {
    const { user } = setup()

    await user.type(
      descriptionInput(),
      'Elegant silk dress'
    )

    expect(descriptionInput())
      .toHaveValue('Elegant silk dress')
  })

  it('disables saving without a description', () => {
    setup()
    expect(saveButton()).toBeDisabled()
  })

  it('disables saving for whitespace descriptions', async () => {
    const { user } = setup()

    await user.type(descriptionInput(), '   ')

    expect(saveButton()).toBeDisabled()
  })

  it('enables saving with a valid description', async () => {
    const { user } = setup()

    await user.type(
      descriptionInput(),
      'Elegant silk dress'
    )

    expect(saveButton()).toBeEnabled()
  })

  it('disables AI suggestions for short descriptions', async () => {
    const { user } = setup()

    await user.type(descriptionInput(), 'Dress')

    expect(suggestionButton()).toBeDisabled()
  })

  it('enables AI suggestions for longer descriptions', async () => {
    const { user } = setup()

    await user.type(
      descriptionInput(),
      'Elegant silk dress'
    )

    expect(suggestionButton()).toBeEnabled()
  })

  it('limits descriptions to 1000 characters', () => {
    setup()

    expect(descriptionInput())
      .toHaveAttribute('maxlength', '1000')
  })

  it('resets the design workspace', async () => {
    const { user } = setup()

    await user.click(
      getGroup('Choose your garment')
        .getByRole('button', { name: 'Jacket' })
    )

    await user.type(
      descriptionInput(),
      'Modern leather jacket'
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Reset Design',
      })
    )

    expect(screen.getByTestId('viewer-garment'))
      .toHaveTextContent('Dress')

    expect(descriptionInput()).toHaveValue('')
    expect(saveButton()).toBeDisabled()
  })

  it('applies an AI palette color', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Mock Apply Palette',
      })
    )

    expect(screen.getByTestId('viewer-color'))
      .toHaveTextContent('#008080')
  })

  it('applies AI fabric and pattern recommendations', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Mock Apply Fabric',
      })
    )

    expect(screen.getByTestId('viewer-fabric'))
      .toHaveTextContent('Silk')

    expect(screen.getByTestId('viewer-pattern'))
      .toHaveTextContent('Floral')
  })

  it('applies an AI occasion recommendation', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Mock Apply Occasion',
      })
    )

    expect(screen.getByTestId('viewer-garment'))
      .toHaveTextContent('Jacket')

    expect(screen.getByTestId('viewer-fabric'))
      .toHaveTextContent('Leather')

    expect(screen.getByTestId('viewer-fit'))
      .toHaveTextContent('Oversized')

    expect(screen.getByTestId('viewer-sleeves'))
      .toHaveTextContent('Long')

    expect(descriptionInput())
      .toHaveValue('Elegant leather jacket')
  })

  it('applies a complete AI-generated design', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Mock Apply Complete Design',
      })
    )

    expect(screen.getByTestId('viewer-garment'))
      .toHaveTextContent('Dress')

    expect(screen.getByTestId('viewer-color'))
      .toHaveTextContent('#800020')

    expect(screen.getByTestId('viewer-fabric'))
      .toHaveTextContent('Silk')

    expect(screen.getByTestId('viewer-pattern'))
      .toHaveTextContent('Floral')

    expect(screen.getByTestId('viewer-size'))
      .toHaveTextContent('XL')

    expect(screen.getByTestId('viewer-fit'))
      .toHaveTextContent('Slim')

    expect(screen.getByTestId('viewer-sleeves'))
      .toHaveTextContent('Long')

    expect(descriptionInput())
      .toHaveValue('Elegant burgundy silk dress')
  })

  it('updates the workspace from the viewer pattern control', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Change Viewer Pattern',
      })
    )

    expect(screen.getByTestId('viewer-pattern'))
      .toHaveTextContent('Plaid')

    expect(
      getGroup('Choose your fabric pattern')
        .getByRole('button', { name: 'Plaid' })
    ).toHaveAttribute('aria-pressed', 'true')
  })
})

import { act, waitFor } from '@testing-library/react'

import {
  createDesign,
  updateDesign,
  generateDesignSuggestion,
  type SavedDesign,
  type DesignPayload,
} from '../services/api'

const defaultPayload: DesignPayload = {
  garment: 'Dress',
  color: '#a53d78',
  fabric: 'Cotton',
  description: 'Elegant silk dress',
  size: 'M',
  sleeve_length: 'Short',
  fit: 'Regular',
  pattern: 'Solid',
}

const savedDesignFixture: SavedDesign = {
  ...defaultPayload,
  id: 101,
  created_at: '2026-12-01T10:00:00',
  is_favorite: 0,
}

const existingDesign: SavedDesign = {
  ...savedDesignFixture,
  id: 202,
  garment: 'Jacket',
  color: '#29252b',
  fabric: 'Leather',
  description: 'Modern leather jacket',
  size: 'XL',
  sleeve_length: 'Long',
  fit: 'Oversized',
  pattern: 'Plaid',
}

const suggestionFixture = {
  message: 'Suggestion generated',
  design: {
    garment: 'Dress',
    color: '#800020',
    fabric: 'Silk',
    description: 'Elegant burgundy silk dress',
  },
}

function setupBusinessLogic(
  selectedDesign: SavedDesign | null = null
) {
  const user = userEvent.setup()
  const onDesignSaved = vi.fn()

  const view = render(
    <DesignWorkspace
      onDesignSaved={onDesignSaved}
      selectedDesign={selectedDesign}
      selectionVersion={0}
    />
  )

  return {
    user,
    onDesignSaved,
    ...view,
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void

  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })

  return { promise, resolve, reject }
}

describe('DesignWorkspace business logic', () => {
  beforeEach(() => {
    vi.resetAllMocks()

    vi.mocked(createDesign).mockResolvedValue({
      message: 'Design created',
      design: savedDesignFixture,
    })

    vi.mocked(updateDesign).mockResolvedValue({
      message: 'Design updated',
      design: existingDesign,
      version_number: 2,
    })

    vi.mocked(generateDesignSuggestion)
      .mockResolvedValue(suggestionFixture)
  })

  it('creates a new design with the correct payload', async () => {
    const { user, onDesignSaved } = setupBusinessLogic()

    fireEvent.change(descriptionInput(), {
      target: { value: '  Elegant silk dress  ' },
    })

    await user.click(saveButton())

    expect(createDesign).toHaveBeenCalledTimes(1)

    expect(createDesign)
      .toHaveBeenCalledWith(defaultPayload)

    expect(updateDesign).not.toHaveBeenCalled()

    expect(
      await screen.findByRole('heading', {
        name: 'Design Saved Successfully!',
      })
    ).toBeInTheDocument()

    expect(onDesignSaved).toHaveBeenCalledTimes(1)
  })

  it('saves customized garment properties', async () => {
    const { user } = setupBusinessLogic()

    await user.click(
      screen.getByRole('button', {
        name: 'Mock Apply Complete Design',
      })
    )

    await user.click(saveButton())

    expect(createDesign).toHaveBeenCalledWith({
      garment: 'Dress',
      color: '#800020',
      fabric: 'Silk',
      description: 'Elegant burgundy silk dress',
      size: 'XL',
      sleeve_length: 'Long',
      fit: 'Slim',
      pattern: 'Floral',
    })
  })

  it('displays the saved design ID', async () => {
    const { user } = setupBusinessLogic()

    fireEvent.change(descriptionInput(), {
      target: { value: defaultPayload.description },
    })

    await user.click(saveButton())

    expect(
      await screen.findByText(
        'Design #101 created and saved successfully!'
      )
    ).toBeInTheDocument()
  })

  it('displays a save API error', async () => {
    vi.mocked(createDesign).mockRejectedValue(
      new Error('Database unavailable')
    )

    const { user, onDesignSaved } = setupBusinessLogic()

    fireEvent.change(descriptionInput(), {
      target: { value: defaultPayload.description },
    })

    await user.click(saveButton())

    expect(await screen.findByRole('alert'))
      .toHaveTextContent('Database unavailable')

    expect(onDesignSaved).not.toHaveBeenCalled()
    expect(saveButton()).toBeEnabled()
  })

  it('handles unknown save errors', async () => {
    vi.mocked(createDesign).mockRejectedValue(
      'Unexpected failure'
    )

    const { user } = setupBusinessLogic()

    fireEvent.change(descriptionInput(), {
      target: { value: defaultPayload.description },
    })

    await user.click(saveButton())

    expect(await screen.findByRole('alert'))
      .toHaveTextContent(
        'Unable to save design. Please try again.'
      )
  })

  it('clears save errors when the design changes', async () => {
    vi.mocked(createDesign).mockRejectedValue(
      new Error('Save failed')
    )

    const { user } = setupBusinessLogic()

    fireEvent.change(descriptionInput(), {
      target: { value: defaultPayload.description },
    })

    await user.click(saveButton())
    await screen.findByRole('alert')

    await user.click(
      getGroup('Choose your garment')
        .getByRole('button', { name: 'Jacket' })
    )

    expect(screen.queryByRole('alert'))
      .not.toBeInTheDocument()
  })

  it('disables actions while saving', async () => {
    const request = deferred<
      Awaited<ReturnType<typeof createDesign>>
    >()

    vi.mocked(createDesign)
      .mockReturnValue(request.promise)

    const { user } = setupBusinessLogic()

    fireEvent.change(descriptionInput(), {
      target: { value: defaultPayload.description },
    })

    await user.click(saveButton())

    expect(
      screen.getByRole('button', {
        name: 'Saving your design...',
      })
    ).toBeDisabled()

    expect(suggestionButton()).toBeDisabled()

    expect(
      screen.getByRole('button', {
        name: 'Reset Design',
      })
    ).toBeDisabled()

    await act(async () => {
      request.resolve({
        message: 'Design created',
        design: savedDesignFixture,
      })
    })

    expect(saveButton()).toBeEnabled()
  })

  it('loads a saved design into edit mode', async () => {
    setupBusinessLogic(existingDesign)

    expect(
      await screen.findByRole('heading', {
        name: 'Edit your look',
      })
    ).toBeInTheDocument()

    expect(screen.getByTestId('viewer-garment'))
      .toHaveTextContent('Jacket')

    expect(screen.getByTestId('viewer-color'))
      .toHaveTextContent('#29252b')

    expect(screen.getByTestId('viewer-fabric'))
      .toHaveTextContent('Leather')

    expect(screen.getByTestId('viewer-size'))
      .toHaveTextContent('XL')

    expect(screen.getByTestId('viewer-sleeves'))
      .toHaveTextContent('Long')

    expect(screen.getByTestId('viewer-fit'))
      .toHaveTextContent('Oversized')

    expect(screen.getByTestId('viewer-pattern'))
      .toHaveTextContent('Plaid')

    expect(descriptionInput())
      .toHaveValue(existingDesign.description)
  })

  it('updates the original saved design', async () => {
    const { user, onDesignSaved } =
      setupBusinessLogic(existingDesign)

    const updateButton = await screen.findByRole(
      'button',
      { name: 'Update Existing Design #202' }
    )

    fireEvent.change(descriptionInput(), {
      target: { value: 'Updated leather jacket' },
    })

    await user.click(updateButton)

    expect(updateDesign).toHaveBeenCalledWith(
      202,
      {
        garment: 'Jacket',
        color: '#29252b',
        fabric: 'Leather',
        description: 'Updated leather jacket',
        size: 'XL',
        sleeve_length: 'Long',
        fit: 'Oversized',
        pattern: 'Plaid',
      }
    )

    expect(createDesign).not.toHaveBeenCalled()

    expect(
      await screen.findByRole('heading', {
        name: 'Design Updated Successfully!',
      })
    ).toBeInTheDocument()

    expect(onDesignSaved).toHaveBeenCalledTimes(1)
  })

  it('handles an update failure', async () => {
    vi.mocked(updateDesign).mockRejectedValue(
      new Error('Update failed')
    )

    const { user, onDesignSaved } =
      setupBusinessLogic(existingDesign)

    await user.click(
      await screen.findByRole('button', {
        name: 'Update Existing Design #202',
      })
    )

    expect(await screen.findByRole('alert'))
      .toHaveTextContent('Update failed')

    expect(onDesignSaved).not.toHaveBeenCalled()
  })

  it('exits edit mode and resets the workspace', async () => {
    const { user } = setupBusinessLogic(existingDesign)

    await user.click(
      await screen.findByRole('button', {
        name: 'Exit Edit Mode',
      })
    )

    expect(
      screen.getByRole('heading', {
        name: 'Create your look',
      })
    ).toBeInTheDocument()

    expect(descriptionInput()).toHaveValue('')

    expect(screen.getByTestId('viewer-garment'))
      .toHaveTextContent('Dress')

    expect(
      screen.getByText(
        'Edit mode closed. You can now create a new design.'
      )
    ).toBeInTheDocument()
  })

  it('cancels editing and resets the design', async () => {
    const { user } = setupBusinessLogic(existingDesign)

    await user.click(
      await screen.findByRole('button', {
        name: 'Cancel Editing & Reset',
      })
    )

    expect(saveButton()).toBeDisabled()

    expect(descriptionInput()).toHaveValue('')
  })

  it('loads another saved design when selection changes', async () => {
    const { rerender, onDesignSaved } =
      setupBusinessLogic(existingDesign)

    await screen.findByRole('button', {
      name: 'Update Existing Design #202',
    })

    rerender(
      <DesignWorkspace
        onDesignSaved={onDesignSaved}
        selectedDesign={savedDesignFixture}
        selectionVersion={1}
      />
    )

    expect(
      await screen.findByRole('button', {
        name: 'Update Existing Design #101',
      })
    ).toBeInTheDocument()

    expect(screen.getByTestId('viewer-garment'))
      .toHaveTextContent('Dress')
  })

  it('generates and applies an AI suggestion', async () => {
    const { user } = setupBusinessLogic()

    fireEvent.change(descriptionInput(), {
      target: { value: '  Elegant evening dress  ' },
    })

    await user.click(suggestionButton())

    expect(generateDesignSuggestion)
      .toHaveBeenCalledWith('Elegant evening dress')

    await waitFor(() => {
      expect(descriptionInput()).toHaveValue(
        suggestionFixture.design.description
      )
    })

    expect(screen.getByTestId('viewer-color'))
      .toHaveTextContent('#800020')

    expect(screen.getByTestId('viewer-fabric'))
      .toHaveTextContent('Silk')

    expect(
      screen.getByText(
        'Your fashion suggestion is ready! Review the preview and save your design.'
      )
    ).toBeInTheDocument()
  })

  it('applies an AI suggestion while preserving edit mode', async () => {
    const { user } = setupBusinessLogic(existingDesign)

    await screen.findByRole('button', {
      name: 'Update Existing Design #202',
    })

    await user.click(suggestionButton())

    expect(
      await screen.findByText(
        'AI suggestion applied. Review your changes and update the existing design.'
      )
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Update Existing Design #202',
      })
    ).toBeInTheDocument()
  })

  it('displays an AI suggestion API error', async () => {
    vi.mocked(generateDesignSuggestion)
      .mockRejectedValue(new Error('AI service unavailable'))

    const { user } = setupBusinessLogic()

    fireEvent.change(descriptionInput(), {
      target: { value: defaultPayload.description },
    })

    await user.click(suggestionButton())

    expect(await screen.findByRole('alert'))
      .toHaveTextContent('AI service unavailable')

    expect(suggestionButton()).toBeEnabled()
  })

  it('handles unknown AI suggestion errors', async () => {
    vi.mocked(generateDesignSuggestion)
      .mockRejectedValue('Unexpected failure')

    const { user } = setupBusinessLogic()

    fireEvent.change(descriptionInput(), {
      target: { value: defaultPayload.description },
    })

    await user.click(suggestionButton())

    expect(await screen.findByRole('alert'))
      .toHaveTextContent(
        'Unable to generate a fashion suggestion.'
      )
  })

  it('disables actions while generating a suggestion', async () => {
    const request = deferred<
      Awaited<ReturnType<typeof generateDesignSuggestion>>
    >()

    vi.mocked(generateDesignSuggestion)
      .mockReturnValue(request.promise)

    const { user } = setupBusinessLogic()

    fireEvent.change(descriptionInput(), {
      target: { value: defaultPayload.description },
    })

    await user.click(suggestionButton())

    expect(
      screen.getByRole('button', {
        name: 'Generating your suggestion...',
      })
    ).toBeDisabled()

    expect(saveButton()).toBeDisabled()

    await act(async () => {
      request.resolve(suggestionFixture)
    })

    expect(suggestionButton()).toBeEnabled()
  })

  it('ignores an outdated AI suggestion after loading a saved design', async () => {
    const request = deferred<
      Awaited<ReturnType<typeof generateDesignSuggestion>>
    >()

    vi.mocked(generateDesignSuggestion)
      .mockReturnValue(request.promise)

    const { user, rerender, onDesignSaved } =
      setupBusinessLogic()

    fireEvent.change(descriptionInput(), {
      target: { value: defaultPayload.description },
    })

    await user.click(suggestionButton())

    rerender(
      <DesignWorkspace
        onDesignSaved={onDesignSaved}
        selectedDesign={existingDesign}
        selectionVersion={1}
      />
    )

    await screen.findByRole('button', {
      name: 'Update Existing Design #202',
    })

    await act(async () => {
      request.resolve(suggestionFixture)
    })

    expect(descriptionInput())
      .toHaveValue(existingDesign.description)

    expect(screen.getByTestId('viewer-garment'))
      .toHaveTextContent('Jacket')
  })

  it('ignores an outdated save response after loading another design', async () => {
    const request = deferred<
      Awaited<ReturnType<typeof createDesign>>
    >()

    vi.mocked(createDesign)
      .mockReturnValue(request.promise)

    const { user, rerender, onDesignSaved } =
      setupBusinessLogic()

    fireEvent.change(descriptionInput(), {
      target: { value: defaultPayload.description },
    })

    await user.click(saveButton())

    rerender(
      <DesignWorkspace
        onDesignSaved={onDesignSaved}
        selectedDesign={existingDesign}
        selectionVersion={1}
      />
    )

    await screen.findByRole('button', {
      name: 'Update Existing Design #202',
    })

    await act(async () => {
      request.resolve({
        message: 'Design created',
        design: savedDesignFixture,
      })
    })

    expect(
      screen.queryByRole('heading', {
        name: 'Design Saved Successfully!',
      })
    ).not.toBeInTheDocument()

    expect(descriptionInput())
      .toHaveValue(existingDesign.description)

    expect(onDesignSaved).not.toHaveBeenCalled()
  })
})
