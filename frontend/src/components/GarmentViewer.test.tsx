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

import { Vector3 } from 'three'

const cameraMocks = vi.hoisted(() => ({
  controls: [] as Array<{
    object: {
      position: import('three').Vector3
      up: import('three').Vector3
      lookAt: ReturnType<typeof vi.fn>
    }
    target: import('three').Vector3
    update: ReturnType<typeof vi.fn>
    autoRotate: boolean
    enableDamping: boolean
  }>,
}))

vi.mock('@react-three/fiber', async () => {
  const React = await import('react')
  const { Vector3 } = await import('three')

  const CameraContext = React.createContext({
    position: new Vector3(0, 0, 7),
    up: new Vector3(0, 1, 0),
    lookAt: vi.fn(),
  })

  return {
    Canvas: ({ children }: { children: ReactNode }) => {
      const camera = React.useMemo(() => ({
        position: new Vector3(0, 0, 7),
        up: new Vector3(0, 1, 0),
        lookAt: vi.fn(),
      }), [])

      const controls = React.Children.toArray(children)
        .filter(child =>
          React.isValidElement(child) &&
          typeof child.type === 'function'
        )

      return (
        <CameraContext.Provider value={camera}>
          <div data-testid="mock-3d-canvas">
            <canvas />
            {controls}
          </div>
        </CameraContext.Provider>
      )
    },

    useThree: () => ({
      camera: React.useContext(CameraContext),
    }),
  }
})

vi.mock('@react-three/drei', async () => {
  const React = await import('react')
  const { Vector3 } = await import('three')
  const { useThree } = await import('@react-three/fiber')

  return {
    OrbitControls: React.forwardRef<
      (typeof cameraMocks.controls)[number],
      {
        autoRotate: boolean
        enableDamping: boolean
        minDistance: number
        maxDistance: number
        onEnd: () => void
      }
    >((props, ref) => {
      const { camera } = useThree()

      const controls = React.useMemo(() => ({
        object: {
          position: camera.position,
          up: camera.up,
          lookAt: vi.fn(),
        },
        target: new Vector3(0, 0, 0),
        update: vi.fn(),
        autoRotate: false,
        enableDamping: true,
      }), [camera.position, camera.up])

      React.useImperativeHandle(ref, () => controls, [controls])

      React.useEffect(() => {
        cameraMocks.controls.push(controls)
      }, [controls])

      React.useEffect(() => {
        controls.autoRotate = props.autoRotate
        controls.enableDamping = props.enableDamping
      }, [controls, props.autoRotate, props.enableDamping])

      return (
        <div
          data-testid="mock-orbit-controls"
          data-auto-rotate={String(props.autoRotate)}
          data-min-distance={props.minDistance}
          data-max-distance={props.maxDistance}
        >
          <button
            type="button"
            onClick={props.onEnd}
          >
            Simulate Orbit End
          </button>
        </div>
      )
    }),
  }
})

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
  cameraMocks.controls.length = 0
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

// ==========================================
// BATCH 2 - CAMERA CONTROLS
// ==========================================

function activeControls(index = 0) {
  const controls = cameraMocks.controls[index]

  if (!controls) {
    throw new Error('Camera controls unavailable')
  }

  return controls
}

function cameraButton(
  view: 'Front' | 'Back' | 'Left' | 'Right'
) {
  return screen.getByRole('button', {
    name: `${view} View`,
  })
}

function zoomInButton() {
  return screen.getByRole('button', {
    name: /Zoom In/,
  })
}

function zoomOutButton() {
  return screen.getByRole('button', {
    name: /Zoom Out/,
  })
}

function expectDistance(distance: number) {
  expect(
    screen.getByText(/Camera distance:/)
  ).toHaveTextContent(distance.toFixed(1))
}

// ==========================================
// CAMERA VIEWS
// ==========================================

describe('GarmentViewer camera views', () => {
  it('initializes the camera at distance seven', () => {
    setup()

    expect(
      activeControls().object.position.toArray()
    ).toEqual([0, 0, 7])

    expectDistance(7)
  })

  it('moves the camera to the back view', async () => {
    const { user } = setup()

    await user.click(cameraButton('Back'))

    expect(
      activeControls().object.position.toArray()
    ).toEqual([0, 0, -7])

    expectDetail('View', 'Back')
  })

  it('moves the camera to the left view', async () => {
    const { user } = setup()

    await user.click(cameraButton('Left'))

    expect(
      activeControls().object.position.toArray()
    ).toEqual([-7, 0, 0])

    expectDetail('View', 'Left')
  })

  it('moves the camera to the right view', async () => {
    const { user } = setup()

    await user.click(cameraButton('Right'))

    expect(
      activeControls().object.position.toArray()
    ).toEqual([7, 0, 0])

    expectDetail('View', 'Right')
  })

  it('returns to the front view', async () => {
    const { user } = setup()

    await user.click(cameraButton('Back'))
    await user.click(cameraButton('Front'))

    expect(
      activeControls().object.position.toArray()
    ).toEqual([0, 0, 7])

    expectDetail('View', 'Front')
  })

  it('updates camera button accessibility states', async () => {
    const { user } = setup()

    await user.click(cameraButton('Left'))

    expect(
      cameraButton('Left')
    ).toHaveAttribute('aria-pressed', 'true')

    expect(
      cameraButton('Front')
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('preserves distance when switching views', async () => {
    const { user } = setup()

    await user.click(zoomInButton())
    await user.click(cameraButton('Back'))

    expect(
      activeControls().object.position.length()
    ).toBeCloseTo(6.2)

    expectDistance(6.2)
  })

  it('updates the camera after changing views', async () => {
    const { user } = setup()

    await user.click(cameraButton('Right'))

    expect(
      activeControls().update
    ).toHaveBeenCalled()

    expect(
      activeControls().object.lookAt
    ).toHaveBeenCalledWith(
      activeControls().target
    )
  })

  it('preserves damping after changing views', async () => {
    const { user } = setup()

    await user.click(cameraButton('Back'))

    expect(
      activeControls().enableDamping
    ).toBe(true)
  })

  it('positions the camera relative to its target', async () => {
    const { user } = setup()

    const controls = activeControls()

    controls.target.set(1, 2, 3)
    controls.object.position.set(1, 2, 10)

    await user.click(cameraButton('Right'))

    expect(
      controls.object.position.toArray()
    ).toEqual([8, 2, 3])
  })
})

// ==========================================
// ZOOM CONTROLS
// ==========================================

describe('GarmentViewer zoom controls', () => {
  it('zooms in by 0.8 units', async () => {
    const { user } = setup()

    await user.click(zoomInButton())

    expectDistance(6.2)

    expect(
      activeControls().object.position.length()
    ).toBeCloseTo(6.2)
  })

  it('zooms out by 0.8 units', async () => {
    const { user } = setup()

    await user.click(zoomOutButton())

    expectDistance(7.8)
  })

  it('enforces the minimum zoom distance', async () => {
    const { user } = setup()

    for (let i = 0; i < 7; i++) {
      await user.click(zoomInButton())
    }

    expectDistance(3)

    expect(
      zoomInButton()
    ).toBeDisabled()

    expect(
      activeControls().object.position.length()
    ).toBeCloseTo(3)
  })

  it('enforces the maximum zoom distance', async () => {
    const { user } = setup()

    await user.click(zoomOutButton())
    await user.click(zoomOutButton())

    expectDistance(8)

    expect(
      zoomOutButton()
    ).toBeDisabled()
  })

  it('reenables zoom in after zooming out', async () => {
    const { user } = setup()

    for (let i = 0; i < 7; i++) {
      await user.click(zoomInButton())
    }

    await user.click(zoomOutButton())

    expect(
      zoomInButton()
    ).toBeEnabled()

    expectDistance(3.8)
  })

  it('reenables zoom out after zooming in', async () => {
    const { user } = setup()

    await user.click(zoomOutButton())
    await user.click(zoomOutButton())
    await user.click(zoomInButton())

    expect(
      zoomOutButton()
    ).toBeEnabled()

    expectDistance(7.2)
  })

  it('preserves camera direction when zooming', async () => {
    const { user } = setup()

    await user.click(cameraButton('Left'))
    await user.click(zoomInButton())

    const position =
      activeControls().object.position

    expect(position.x).toBeCloseTo(-6.2)
    expect(position.y).toBeCloseTo(0)
    expect(position.z).toBeCloseTo(0)
  })

  it('updates the camera after zooming', async () => {
    const { user } = setup()

    await user.click(zoomInButton())

    expect(
      activeControls().update
    ).toHaveBeenCalled()
  })

  it('updates distance after orbit interaction', async () => {
    const { user } = setup()

    activeControls().object.position.set(0, 0, 5)

    await user.click(
      screen.getByRole('button', {
        name: 'Simulate Orbit End',
      })
    )

    expectDistance(5)
  })
})

// ==========================================
// CAMERA RESET
// ==========================================

describe('GarmentViewer camera reset', () => {
  it('resets the camera to the front view', async () => {
    const { user } = setup()

    await user.click(cameraButton('Back'))

    await user.click(
      screen.getByRole('button', {
        name: /Reset Camera/,
      })
    )

    expectDetail('View', 'Front')

    expect(
      activeControls().object.position.toArray()
    ).toEqual([0, 0, 7])
  })

  it('resets the zoom distance', async () => {
    const { user } = setup()

    await user.click(zoomInButton())
    await user.click(zoomInButton())

    await user.click(
      screen.getByRole('button', {
        name: /Reset Camera/,
      })
    )

    expectDistance(7)
  })

  it('resets the camera target', async () => {
    const { user } = setup()

    activeControls().target.set(2, 3, 4)

    await user.click(
      screen.getByRole('button', {
        name: /Reset Camera/,
      })
    )

    expect(
      activeControls().target.toArray()
    ).toEqual([0, 0, 0])
  })

  it('resets the camera up direction', async () => {
    const { user } = setup()

    activeControls().object.up.set(1, 0, 0)

    await user.click(
      screen.getByRole('button', {
        name: /Reset Camera/,
      })
    )

    expect(
      activeControls().object.up.toArray()
    ).toEqual([0, 1, 0])
  })

  it('preserves customization when resetting the camera', async () => {
    const { user } = setup({
      fabric: 'Silk',
      size: 'XL',
      fit: 'Slim',
    })

    await user.click(patternButton('Floral'))
    await user.click(cameraButton('Back'))

    await user.click(
      screen.getByRole('button', {
        name: /Reset Camera/,
      })
    )

    expectDetail('Fabric', 'Silk')
    expectDetail('Size', 'XL')
    expectDetail('Fit', 'Slim')
    expectDetail('Pattern', 'Floral')
  })
})

// ==========================================
// AUTOMATIC ROTATION
// ==========================================

describe('GarmentViewer automatic rotation', () => {
  it('starts with rotation disabled', () => {
    setup()

    expect(
      activeControls().autoRotate
    ).toBe(false)

    expect(
      screen.getByRole('button', {
        name: /Auto Rotate/,
      })
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('enables automatic rotation', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: /Auto Rotate/,
      })
    )

    expect(
      activeControls().autoRotate
    ).toBe(true)

    expect(
      screen.getByRole('button', {
        name: /Stop Rotation/,
      })
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('stops automatic rotation', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: /Auto Rotate/,
      })
    )

    await user.click(
      screen.getByRole('button', {
        name: /Stop Rotation/,
      })
    )

    expect(
      activeControls().autoRotate
    ).toBe(false)
  })

  it('stops rotation when switching camera views', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: /Auto Rotate/,
      })
    )

    await user.click(cameraButton('Back'))

    expect(
      activeControls().autoRotate
    ).toBe(false)

    expect(
      screen.getByRole('button', {
        name: /Auto Rotate/,
      })
    ).toBeInTheDocument()
  })

  it('stops rotation when resetting the camera', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: /Auto Rotate/,
      })
    )

    await user.click(
      screen.getByRole('button', {
        name: /Reset Camera/,
      })
    )

    expect(
      activeControls().autoRotate
    ).toBe(false)

    expectDistance(7)
  })
})

// ==========================================
// COMPARISON MODE
// ==========================================

describe('GarmentViewer comparison mode', () => {
  it('displays the version preview label', () => {
    setup({ comparisonMode: true })

    expect(
      screen.getByText('3D Version Preview')
    ).toBeInTheDocument()
  })

  it('hides pattern editing controls', () => {
    setup({
      comparisonMode: true,
      pattern: 'Plaid',
    })

    expect(
      screen.queryByRole('group', {
        name: 'Fabric patterns',
      })
    ).not.toBeInTheDocument()

    expectDetail('Pattern', 'Plaid')
  })

  it('uses compact camera view buttons', () => {
    setup({ comparisonMode: true })

    const group = within(
      screen.getByRole('group', {
        name: '3D camera views',
      })
    )

    expect(group.getAllByRole('button'))
      .toHaveLength(4)

    expect(
      group.getByRole('button', {
        name: 'Front',
      })
    ).toBeInTheDocument()
  })

  it('supports camera movement in comparison mode', async () => {
    const { user } = setup({
      comparisonMode: true,
    })

    await user.click(
      screen.getByRole('button', {
        name: 'Back',
      })
    )

    expectDetail('View', 'Back')

    expect(
      activeControls().object.position.z
    ).toBeCloseTo(-7)
  })

  it('supports zoom in comparison mode', async () => {
    const { user } = setup({
      comparisonMode: true,
    })

    await user.click(zoomInButton())

    expect(
      screen.getByText('Distance: 6.2')
    ).toBeInTheDocument()
  })

  it('supports reset in comparison mode', async () => {
    const { user } = setup({
      comparisonMode: true,
    })

    await user.click(zoomInButton())

    await user.click(
      screen.getByRole('button', {
        name: /Reset/,
      })
    )

    expect(
      screen.getByText('Distance: 7.0')
    ).toBeInTheDocument()
  })

  it.each(['Skirt', 'Pants'] as const)(
    'hides sleeve details for %s',
    (garment) => {
      setup({
        garment,
        comparisonMode: true,
      })

      expect(
        screen.queryByText('Sleeves:')
      ).not.toBeInTheDocument()
    }
  )

  it('keeps comparison camera controls independent', async () => {
    const user = userEvent.setup()

    render(
      <>
        <div data-testid="first-viewer">
          <GarmentViewer
            garment="Dress"
            color="#800020"
            comparisonMode
          />
        </div>

        <div data-testid="second-viewer">
          <GarmentViewer
            garment="Jacket"
            color="#000000"
            comparisonMode
          />
        </div>
      </>
    )

    const first = within(
      screen.getByTestId('first-viewer')
    )

    const second = within(
      screen.getByTestId('second-viewer')
    )

    await user.click(
      first.getByRole('button', {
        name: 'Back',
      })
    )

    expect(
      first.getByRole('button', {
        name: 'Back',
      })
    ).toHaveAttribute('aria-pressed', 'true')

    expect(
      second.getByRole('button', {
        name: 'Front',
      })
    ).toHaveAttribute('aria-pressed', 'true')

    expect(
      activeControls(0).object.position.z
    ).toBeCloseTo(-7)

    expect(
      activeControls(1).object.position.z
    ).toBeCloseTo(7)
  })
})

// ==========================================
// ORBIT CONTROLS CONFIGURATION
// ==========================================

describe('GarmentViewer orbit configuration', () => {
  it('configures minimum and maximum camera distances', () => {
    setup()

    const controls = screen.getByTestId(
      'mock-orbit-controls'
    )

    expect(controls)
      .toHaveAttribute('data-min-distance', '3')

    expect(controls)
      .toHaveAttribute('data-max-distance', '8')
  })

  it('clamps an out-of-range camera distance', async () => {
    const { user } = setup()

    activeControls().object.position.copy(
      new Vector3(0, 0, 12)
    )

    await user.click(cameraButton('Back'))

    expectDistance(8)

    expect(
      activeControls().object.position.z
    ).toBeCloseTo(-8)
  })
})

// ==========================================
// BATCH 3 - PNG EXPORT
// ==========================================

const mockPNGImage =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB'

const pngErrorMessage =
  'Unable to download the 3D preview. Please try again.'

function mockPNGDownload() {
  const downloads: Array<{
    filename: string
    href: string
    attached: boolean
  }> = []

  const toDataURL = vi
    .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
    .mockReturnValue(mockPNGImage)

  const click = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      downloads.push({
        filename: this.download,
        href: this.href,
        attached: document.body.contains(this),
      })
    })

  const consoleError = vi
    .spyOn(console, 'error')
    .mockImplementation(() => {})

  return {
    downloads,
    toDataURL,
    click,
    consoleError,
  }
}

function pngDownloadButton() {
  return screen.getByRole('button', {
    name: /Download.*PNG/i,
  })
}

// ==========================================
// PNG GENERATION AND DOWNLOAD
// ==========================================

describe('GarmentViewer PNG generation', () => {
  it('displays an enabled PNG download button', () => {
    setup()

    expect(pngDownloadButton()).toBeEnabled()
  })

  it('generates the canvas image using PNG format', async () => {
    const { user } = setup()
    const mocks = mockPNGDownload()

    await user.click(pngDownloadButton())

    expect(mocks.toDataURL)
      .toHaveBeenCalledTimes(1)

    expect(mocks.toDataURL)
      .toHaveBeenCalledWith('image/png')
  })

  it('downloads the generated canvas image', async () => {
    const { user } = setup()
    const mocks = mockPNGDownload()

    await user.click(pngDownloadButton())

    expect(mocks.click)
      .toHaveBeenCalledTimes(1)

    expect(mocks.downloads[0].href)
      .toBe(mockPNGImage)
  })

  it('attaches and removes the temporary download link', async () => {
    const { user } = setup()
    const mocks = mockPNGDownload()

    await user.click(pngDownloadButton())

    expect(mocks.downloads[0].attached)
      .toBe(true)

    expect(
      document.querySelectorAll('a[download]')
    ).toHaveLength(0)
  })

  it('supports repeated PNG downloads', async () => {
    const { user } = setup()
    const mocks = mockPNGDownload()

    await user.click(pngDownloadButton())
    await user.click(pngDownloadButton())

    expect(mocks.toDataURL)
      .toHaveBeenCalledTimes(2)

    expect(mocks.downloads)
      .toHaveLength(2)

    expect(screen.queryByRole('alert'))
      .not.toBeInTheDocument()
  })
})

// ==========================================
// GARMENT-SPECIFIC FILENAMES
// ==========================================

describe('GarmentViewer PNG garment filenames', () => {
  it.each([
    'Dress',
    'Jacket',
    'Shirt',
    'Skirt',
    'Pants',
  ] as const)(
    'generates the correct filename for %s',
    async (garment) => {
      const { user } = setup({
        garment,
        fabric: 'Cotton',
        pattern: 'Solid',
      })

      const mocks = mockPNGDownload()

      await user.click(pngDownloadButton())

      expect(mocks.downloads[0].filename)
        .toBe(
          `styleverse-${garment.toLowerCase()}-cotton-solid-front.png`
        )
    }
  )
})

// ==========================================
// FABRIC-SPECIFIC FILENAMES
// ==========================================

describe('GarmentViewer PNG fabric filenames', () => {
  it.each([
    'Cotton',
    'Silk',
    'Denim',
    'Leather',
  ] as const)(
    'includes the selected %s fabric',
    async (fabric) => {
      const { user } = setup({
        garment: 'Dress',
        fabric,
        pattern: 'Solid',
      })

      const mocks = mockPNGDownload()

      await user.click(pngDownloadButton())

      expect(mocks.downloads[0].filename)
        .toBe(
          `styleverse-dress-${fabric.toLowerCase()}-solid-front.png`
        )
    }
  )
})

// ==========================================
// PATTERN-SPECIFIC FILENAMES
// ==========================================

describe('GarmentViewer PNG pattern filenames', () => {
  it.each([
    ['Solid', 'solid'],
    ['Stripes', 'stripes'],
    ['Floral', 'floral'],
    ['Plaid', 'plaid'],
    ['Polka Dots', 'polka-dots'],
  ] as const)(
    'includes the selected %s pattern',
    async (pattern, filenamePattern) => {
      const { user } = setup({
        garment: 'Dress',
        fabric: 'Cotton',
      })

      const mocks = mockPNGDownload()

      await user.click(patternButton(pattern))
      await user.click(pngDownloadButton())

      expect(mocks.downloads[0].filename)
        .toBe(
          `styleverse-dress-cotton-${filenamePattern}-front.png`
        )
    }
  )
})

// ==========================================
// CAMERA-SPECIFIC FILENAMES
// ==========================================

describe('GarmentViewer PNG camera filenames', () => {
  it.each([
    'Front',
    'Back',
    'Left',
    'Right',
  ] as const)(
    'includes the %s camera view',
    async (view) => {
      const { user } = setup({
        garment: 'Jacket',
        fabric: 'Leather',
        pattern: 'Solid',
      })

      const mocks = mockPNGDownload()

      await user.click(cameraButton(view))
      await user.click(pngDownloadButton())

      expect(mocks.downloads[0].filename)
        .toBe(
          `styleverse-jacket-leather-solid-${view.toLowerCase()}.png`
        )
    }
  )
})

// ==========================================
// PNG ERROR HANDLING
// ==========================================

describe('GarmentViewer PNG error handling', () => {
  it('handles a missing 3D canvas', async () => {
    const { user } = setup()
    const mocks = mockPNGDownload()

    const canvasContainer = screen.getByTestId(
      'mock-3d-canvas'
    )

    const canvas =
      canvasContainer.querySelector('canvas')

    expect(canvas).not.toBeNull()

    const parent = canvas!.parentNode!
    const nextSibling = canvas!.nextSibling

    canvas!.remove()

    try {
      await user.click(pngDownloadButton())

      expect(screen.getByRole('alert'))
        .toHaveTextContent(pngErrorMessage)

      expect(mocks.click)
        .not.toHaveBeenCalled()

      expect(mocks.consoleError)
        .toHaveBeenCalledWith(
          'PNG download failed:',
          expect.objectContaining({
            message: '3D canvas not found.',
          })
        )
    } finally {
      parent.insertBefore(canvas!, nextSibling)
    }
  })

  it('handles canvas image generation failures', async () => {
    const { user } = setup()
    const mocks = mockPNGDownload()

    mocks.toDataURL.mockImplementation(() => {
      throw new Error('Canvas generation failed')
    })

    await user.click(pngDownloadButton())

    expect(screen.getByRole('alert'))
      .toHaveTextContent(pngErrorMessage)

    expect(mocks.click)
      .not.toHaveBeenCalled()
  })

  it('handles canvas security errors', async () => {
    const { user } = setup()
    const mocks = mockPNGDownload()

    mocks.toDataURL.mockImplementation(() => {
      throw new DOMException(
        'Canvas is not origin-clean',
        'SecurityError'
      )
    })

    await user.click(pngDownloadButton())

    expect(screen.getByRole('alert'))
      .toHaveTextContent(pngErrorMessage)

    expect(mocks.downloads)
      .toHaveLength(0)
  })

  it('handles download link failures', async () => {
    const { user } = setup()
    const mocks = mockPNGDownload()

    mocks.click.mockImplementation(() => {
      throw new Error('Download failed')
    })

    try {
      await user.click(pngDownloadButton())

      expect(screen.getByRole('alert'))
        .toHaveTextContent(pngErrorMessage)

      expect(mocks.consoleError)
        .toHaveBeenCalledWith(
          'PNG download failed:',
          expect.any(Error)
        )
    } finally {
      document
        .querySelectorAll('a[download]')
        .forEach(link => link.remove())
    }
  })

  it('clears the previous error after a successful retry', async () => {
    const { user } = setup()
    const mocks = mockPNGDownload()

    mocks.toDataURL.mockImplementationOnce(() => {
      throw new Error('Temporary canvas failure')
    })

    await user.click(pngDownloadButton())

    expect(screen.getByRole('alert'))
      .toHaveTextContent(pngErrorMessage)

    await user.click(pngDownloadButton())

    expect(screen.queryByRole('alert'))
      .not.toBeInTheDocument()

    expect(mocks.downloads)
      .toHaveLength(1)
  })
})

// ==========================================
// COMPARISON MODE PNG EXPORT
// ==========================================

describe('GarmentViewer comparison PNG export', () => {
  it('downloads a historical version preview', async () => {
    const { user } = setup({
      garment: 'Dress',
      fabric: 'Silk',
      pattern: 'Floral',
      comparisonMode: true,
    })

    const mocks = mockPNGDownload()

    expect(
      screen.getByRole('button', {
        name: /Download PNG/,
      })
    ).toBeEnabled()

    await user.click(pngDownloadButton())

    expect(mocks.downloads[0].filename)
      .toBe(
        'styleverse-dress-silk-floral-front.png'
      )

    expect(mocks.downloads[0].href)
      .toBe(mockPNGImage)
  })

  it('downloads comparison previews independently', async () => {
    const user = userEvent.setup()

    render(
      <>
        <div data-testid="png-first-viewer">
          <GarmentViewer
            garment="Dress"
            color="#800020"
            fabric="Silk"
            pattern="Floral"
            comparisonMode
          />
        </div>

        <div data-testid="png-second-viewer">
          <GarmentViewer
            garment="Jacket"
            color="#000000"
            fabric="Leather"
            pattern="Plaid"
            comparisonMode
          />
        </div>
      </>
    )

    const mocks = mockPNGDownload()

    const first = within(
      screen.getByTestId('png-first-viewer')
    )

    const second = within(
      screen.getByTestId('png-second-viewer')
    )

    await user.click(
      second.getByRole('button', {
        name: 'Back',
      })
    )

    await user.click(
      first.getByRole('button', {
        name: /Download PNG/,
      })
    )

    await user.click(
      second.getByRole('button', {
        name: /Download PNG/,
      })
    )

    expect(mocks.downloads)
      .toHaveLength(2)

    expect(mocks.downloads[0].filename)
      .toBe(
        'styleverse-dress-silk-floral-front.png'
      )

    expect(mocks.downloads[1].filename)
      .toBe(
        'styleverse-jacket-leather-plaid-back.png'
      )
  })
})
