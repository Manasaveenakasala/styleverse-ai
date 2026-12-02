import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from 'vitest'

import {
  render,
  screen,
  within,
} from '@testing-library/react'

import userEvent from '@testing-library/user-event'

import type {
  ComponentProps,
  ReactNode,
} from 'react'

import GarmentViewer from './GarmentViewer'

import type {
  GarmentType,
  FabricType,
  GarmentSize,
  GarmentFit,
  FabricPattern,
  SleeveLength,
} from './GarmentViewer'

// ==========================================
// MOCK WEBGL ENVIRONMENT
// ==========================================

vi.mock('@react-three/fiber', () => ({
  Canvas: ({
    children,
  }: {
    children: ReactNode
  }) => {
    void children

    return (
      <div data-testid="mock-3d-canvas">
        <canvas />
      </div>
    )
  },

  useThree: vi.fn(),
}))

vi.mock('@react-three/drei', () => ({
  OrbitControls: vi.fn(() => null),
}))

// ==========================================
// TEST FIXTURES
// ==========================================

type ViewerProps = ComponentProps<
  typeof GarmentViewer
>

const defaultProps: ViewerProps = {
  garment: 'Dress',
  color: '#800020',
}

function setup(
  overrides: Partial<ViewerProps> = {}
) {
  const user = userEvent.setup()

  const props = {
    ...defaultProps,
    ...overrides,
  }

  const result = render(
    <GarmentViewer {...props} />
  )

  return {
    user,
    props,
    ...result,
  }
}

function patternGroup() {
  return within(
    screen.getByRole('group', {
      name: 'Fabric patterns',
    })
  )
}

function patternButton(
  pattern: FabricPattern
) {
  return patternGroup().getByRole(
    'button',
    { name: pattern }
  )
}

function expectDetail(
  label: string,
  value: string
) {
  const detail = screen.getByText(
    `${label}:`,
    { exact: true }
  )

  expect(detail).toHaveTextContent(
    `${label}: ${value}`
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

// ==========================================
// DEFAULT RENDERING
// ==========================================

describe('GarmentViewer default rendering', () => {
  it('renders the 3D canvas container', () => {
    setup()

    expect(
      screen.getByTestId('mock-3d-canvas')
    ).toBeInTheDocument()
  })

  it('renders the fabric pattern selector', () => {
    setup()

    expect(
      screen.getByRole('heading', {
        name: 'Fabric Pattern',
      })
    ).toBeInTheDocument()

    expect(
      patternGroup().getAllByRole('button')
    ).toHaveLength(5)
  })

  it('uses the correct default customization', () => {
    setup()

    expectDetail('Fabric', 'Cotton')
    expectDetail('Pattern', 'Solid')
    expectDetail('Size', 'M')
    expectDetail('Fit', 'Regular')
  })

  it('starts with the front camera view', () => {
    setup()

    expectDetail('View', 'Front')

    expect(
      screen.getByRole('button', {
        name: 'Front View',
      })
    ).toHaveAttribute(
      'aria-pressed',
      'true'
    )

    expect(
      screen.getByText(/Camera distance:/)
    ).toHaveTextContent('7.0')
  })

  it('displays viewer instructions', () => {
    setup()

    expect(
      screen.getByText(
        'Select a pattern • Drag to rotate • Scroll to zoom'
      )
    ).toBeInTheDocument()
  })
})

// ==========================================
// GARMENT TYPES
// ==========================================

describe('GarmentViewer garment types', () => {
  const garments: GarmentType[] = [
    'Dress',
    'Jacket',
    'Shirt',
    'Skirt',
    'Pants',
  ]

  it.each(garments)(
    'displays %s in comparison mode',
    (garment) => {
      setup({
        garment,
        comparisonMode: true,
      })

      expectDetail('Garment', garment)

      expect(
        screen.getByTestId('mock-3d-canvas')
      ).toBeInTheDocument()
    }
  )
})

// ==========================================
// FABRIC CUSTOMIZATION
// ==========================================

describe('GarmentViewer fabrics', () => {
  const fabrics: FabricType[] = [
    'Cotton',
    'Silk',
    'Denim',
    'Leather',
  ]

  it.each(fabrics)(
    'displays the selected %s fabric',
    (fabric) => {
      setup({ fabric })

      expectDetail('Fabric', fabric)
    }
  )
})

// ==========================================
// FABRIC PATTERNS
// ==========================================

describe('GarmentViewer fabric patterns', () => {
  const patterns: FabricPattern[] = [
    'Solid',
    'Stripes',
    'Floral',
    'Plaid',
    'Polka Dots',
  ]

  it.each(patterns)(
    'supports the %s pattern',
    async (pattern) => {
      const { user } = setup()

      await user.click(
        patternButton(pattern)
      )

      expect(
        patternButton(pattern)
      ).toHaveAttribute(
        'aria-pressed',
        'true'
      )

      expectDetail('Pattern', pattern)
    }
  )

  it('deselects the previous pattern', async () => {
    const { user } = setup()

    await user.click(
      patternButton('Floral')
    )

    expect(
      patternButton('Solid')
    ).toHaveAttribute(
      'aria-pressed',
      'false'
    )

    expect(
      patternButton('Floral')
    ).toHaveAttribute(
      'aria-pressed',
      'true'
    )
  })

  it('calls the pattern change callback', async () => {
    const onPatternChange = vi.fn()

    const { user } = setup({
      onPatternChange,
    })

    await user.click(
      patternButton('Plaid')
    )

    expect(onPatternChange)
      .toHaveBeenCalledTimes(1)

    expect(onPatternChange)
      .toHaveBeenCalledWith('Plaid')
  })

  it('supports a controlled pattern', async () => {
    const onPatternChange = vi.fn()

    const { user } = setup({
      pattern: 'Stripes',
      onPatternChange,
    })

    await user.click(
      patternButton('Floral')
    )

    expect(onPatternChange)
      .toHaveBeenCalledWith('Floral')

    expect(
      patternButton('Stripes')
    ).toHaveAttribute(
      'aria-pressed',
      'true'
    )

    expectDetail('Pattern', 'Stripes')
  })

  it('updates when the controlled pattern changes', () => {
    const { rerender } = setup({
      pattern: 'Solid',
    })

    rerender(
      <GarmentViewer
        {...defaultProps}
        pattern="Polka Dots"
      />
    )

    expect(
      patternButton('Polka Dots')
    ).toHaveAttribute(
      'aria-pressed',
      'true'
    )

    expectDetail('Pattern', 'Polka Dots')
  })
})

// ==========================================
// GARMENT SIZES
// ==========================================

describe('GarmentViewer garment sizes', () => {
  const sizes: GarmentSize[] = [
    'XS',
    'S',
    'M',
    'L',
    'XL',
    'XXL',
  ]

  it.each(sizes)(
    'displays size %s',
    (size) => {
      setup({ size })

      expectDetail('Size', size)
    }
  )
})

// ==========================================
// GARMENT FITS
// ==========================================

describe('GarmentViewer garment fits', () => {
  const fits: GarmentFit[] = [
    'Slim',
    'Regular',
    'Relaxed',
    'Oversized',
  ]

  it.each(fits)(
    'displays the %s fit',
    (fit) => {
      setup({ fit })

      expectDetail('Fit', fit)
    }
  )
})

// ==========================================
// SLEEVE CUSTOMIZATION
// ==========================================

describe('GarmentViewer sleeve lengths', () => {
  const sleeveLengths: SleeveLength[] = [
    'Sleeveless',
    'Short',
    'Three-Quarter',
    'Long',
  ]

  it.each(sleeveLengths)(
    'displays %s sleeves in comparison mode',
    (sleeveLength) => {
      setup({
        garment: 'Dress',
        sleeveLength,
        comparisonMode: true,
      })

      expectDetail(
        'Sleeves',
        sleeveLength
      )
    }
  )
})

// ==========================================
// PROP UPDATES
// ==========================================

describe('GarmentViewer prop updates', () => {
  it('updates fabric when props change', () => {
    const { rerender } = setup({
      fabric: 'Cotton',
    })

    rerender(
      <GarmentViewer
        {...defaultProps}
        fabric="Silk"
      />
    )

    expectDetail('Fabric', 'Silk')
  })

  it('updates size and fit when props change', () => {
    const { rerender } = setup({
      size: 'M',
      fit: 'Regular',
    })

    rerender(
      <GarmentViewer
        {...defaultProps}
        size="XXL"
        fit="Oversized"
      />
    )

    expectDetail('Size', 'XXL')
    expectDetail('Fit', 'Oversized')
  })

  it('keeps the selected pattern when color changes', async () => {
    const { user, rerender } = setup()

    await user.click(
      patternButton('Floral')
    )

    rerender(
      <GarmentViewer
        garment="Dress"
        color="#FFFFFF"
      />
    )

    expectDetail('Pattern', 'Floral')

    expect(
      patternButton('Floral')
    ).toHaveAttribute(
      'aria-pressed',
      'true'
    )
  })
})
