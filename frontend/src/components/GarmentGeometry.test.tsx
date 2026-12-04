import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from 'vitest'

import ReactThreeTestRenderer from '@react-three/test-renderer'

import {
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
  Mesh,
  MeshStandardMaterial,
} from 'three'

import {
  createFabricTexture,
  GarmentModel,
  Fabric,
  Sleeves,
} from './GarmentViewer'

import type {
  GarmentType,
  FabricType,
  FabricPattern,
  SleeveLength,
} from './GarmentViewer'

// ==========================================
// CANVAS TEST ENVIRONMENT
// ==========================================

function createMockContext() {
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    fill: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    createLinearGradient: vi.fn(() => ({
      addColorStop: vi.fn(),
    })),
  }
}

let context: ReturnType<typeof createMockContext>

beforeEach(() => {
  context = createMockContext()

  const originalGetContext =
    HTMLCanvasElement.prototype.getContext

  vi.spyOn(
    HTMLCanvasElement.prototype,
    'getContext'
  ).mockImplementation(function (
    this: HTMLCanvasElement,
    type: string,
    ...args: unknown[]
  ) {
    if (type === '2d') {
      return context as unknown as CanvasRenderingContext2D
    }

    return Reflect.apply(
      originalGetContext,
      this,
      [type, ...args]
    )
  } as typeof originalGetContext)
})

const fabrics: FabricType[] = [
  'Cotton',
  'Silk',
  'Denim',
  'Leather',
]

const patterns: FabricPattern[] = [
  'Solid',
  'Stripes',
  'Floral',
  'Plaid',
  'Polka Dots',
]

const modelProps = {
  color: '#800020',
  fabric: 'Cotton' as const,
  sleeveLength: 'Short' as const,
}

// ==========================================
// FABRIC TEXTURE GENERATION
// ==========================================

describe('Fabric texture generation', () => {
  it.each(fabrics)(
    'creates a CanvasTexture for %s',
    (fabric) => {
      const texture =
        createFabricTexture(fabric, 'Solid')

      try {
        expect(texture)
          .toBeInstanceOf(CanvasTexture)

        expect(texture.image.width).toBe(256)
        expect(texture.image.height).toBe(256)
      } finally {
        texture.dispose()
      }
    }
  )

  it.each(fabrics)(
    'configures texture wrapping for %s',
    (fabric) => {
      const texture =
        createFabricTexture(fabric, 'Solid')

      try {
        expect(texture.wrapS).toBe(RepeatWrapping)
        expect(texture.wrapT).toBe(RepeatWrapping)
        expect(texture.repeat.x).toBe(3)
        expect(texture.repeat.y).toBe(3)
        expect(texture.colorSpace)
          .toBe(SRGBColorSpace)
      } finally {
        texture.dispose()
      }
    }
  )

  it('draws the cotton woven texture', () => {
    const texture =
      createFabricTexture('Cotton', 'Solid')

    try {
      expect(context.stroke)
        .toHaveBeenCalledTimes(74)

      expect(context.fillRect)
        .toHaveBeenCalledWith(0, 0, 3, 3)
    } finally {
      texture.dispose()
    }
  })

  it('draws the silk gradient', () => {
    const texture =
      createFabricTexture('Silk', 'Solid')

    try {
      expect(context.createLinearGradient)
        .toHaveBeenCalledWith(0, 0, 256, 256)

      const gradient =
        context.createLinearGradient.mock.results[0].value

      expect(gradient.addColorStop)
        .toHaveBeenCalledTimes(4)
    } finally {
      texture.dispose()
    }
  })

  it('draws the denim diagonal weave', () => {
    const texture =
      createFabricTexture('Denim', 'Solid')

    try {
      expect(context.moveTo)
        .toHaveBeenCalledWith(-256, 0)

      expect(context.lineTo)
        .toHaveBeenCalledWith(0, 256)
    } finally {
      texture.dispose()
    }
  })

  it('draws the leather grain', () => {
    const texture =
      createFabricTexture('Leather', 'Solid')

    try {
      expect(context.arc)
        .toHaveBeenCalledTimes(4500)

      expect(context.fill)
        .toHaveBeenCalledTimes(4500)
    } finally {
      texture.dispose()
    }
  })

  it('handles an unavailable canvas context', () => {
    vi.spyOn(
      HTMLCanvasElement.prototype,
      'getContext'
    ).mockReturnValue(null)

    expect(() =>
      createFabricTexture('Cotton', 'Solid')
    ).toThrow('Canvas 2D is unavailable.')
  })
})

// ==========================================
// FABRIC PATTERNS
// ==========================================

describe('Fabric pattern generation', () => {
  it.each(patterns)(
    'creates the %s pattern texture',
    (pattern) => {
      const texture =
        createFabricTexture('Cotton', pattern)

      try {
        expect(texture)
          .toBeInstanceOf(CanvasTexture)

        expect(texture.image.width).toBe(256)
        expect(texture.image.height).toBe(256)
      } finally {
        texture.dispose()
      }
    }
  )

  it('does not draw an overlay for Solid', () => {
    const texture =
      createFabricTexture('Cotton', 'Solid')

    try {
      expect(context.save)
        .not.toHaveBeenCalled()

      expect(context.restore)
        .not.toHaveBeenCalled()
    } finally {
      texture.dispose()
    }
  })

  it('draws vertical stripes', () => {
    const texture =
      createFabricTexture('Cotton', 'Stripes')

    try {
      expect(context.fillRect)
        .toHaveBeenCalledWith(0, 0, 11, 256)

      expect(context.fillRect)
        .toHaveBeenCalledWith(48, 0, 11, 256)
    } finally {
      texture.dispose()
    }
  })

  it('draws horizontal and vertical plaid lines', () => {
    const texture =
      createFabricTexture('Cotton', 'Plaid')

    try {
      expect(context.fillRect)
        .toHaveBeenCalledWith(0, 0, 13, 256)

      expect(context.fillRect)
        .toHaveBeenCalledWith(0, 0, 256, 13)
    } finally {
      texture.dispose()
    }
  })

  it('draws circular polka dots', () => {
    const texture =
      createFabricTexture('Cotton', 'Polka Dots')

    try {
      expect(context.arc)
        .toHaveBeenCalledWith(
          20, 20, 9, 0, Math.PI * 2
        )
    } finally {
      texture.dispose()
    }
  })

  it('draws floral petals and centers', () => {
    const texture =
      createFabricTexture('Cotton', 'Floral')

    try {
      expect(context.ellipse)
        .toHaveBeenCalledTimes(80)

      expect(context.arc)
        .toHaveBeenCalledTimes(16)
    } finally {
      texture.dispose()
    }
  })

  it.each([
    'Stripes',
    'Floral',
    'Plaid',
    'Polka Dots',
  ] as const)(
    'restores the canvas state after %s',
    (pattern) => {
      const texture =
        createFabricTexture('Cotton', pattern)

      try {
        expect(context.save)
          .toHaveBeenCalledTimes(1)

        expect(context.restore)
          .toHaveBeenCalledTimes(1)
      } finally {
        texture.dispose()
      }
    }
  )
})

// ==========================================
// GARMENT GEOMETRY
// ==========================================

describe('Garment model geometry', () => {
  const garmentCases: Array<
    [GarmentType, number]
  > = [
    ['Dress', 4],
    ['Jacket', 5],
    ['Shirt', 3],
    ['Skirt', 1],
    ['Pants', 3],
  ]

  it.each(garmentCases)(
    'renders the correct mesh count for %s',
    async (garment, expectedCount) => {
      const renderer =
        await ReactThreeTestRenderer.create(
          <GarmentModel
            garment={garment}
            {...modelProps}
          />
        )

      try {
        const meshes =
          renderer.scene.findAllByType('Mesh')

        expect(meshes)
          .toHaveLength(expectedCount)
      } finally {
        await renderer.unmount()
      }
    }
  )

  it.each(garmentCases)(
    'creates populated geometry for %s',
    async (garment) => {
      const renderer =
        await ReactThreeTestRenderer.create(
          <GarmentModel
            garment={garment}
            {...modelProps}
          />
        )

      try {
        const meshes =
          renderer.scene.findAllByType('Mesh')

        expect(meshes.length).toBeGreaterThan(0)

        for (const node of meshes) {
          const mesh = node.instance as Mesh

          expect(mesh.geometry).toBeDefined()

          expect(
            mesh.geometry.attributes.position.count
          ).toBeGreaterThan(0)
        }
      } finally {
        await renderer.unmount()
      }
    }
  )
})

// ==========================================
// SLEEVE GEOMETRY
// ==========================================

describe('Sleeve geometry', () => {
  it('does not render sleeveless meshes', async () => {
    const renderer =
      await ReactThreeTestRenderer.create(
        <Sleeves
          {...modelProps}
          sleeveLength="Sleeveless"
        />
      )

    try {
      expect(
        renderer.scene.findAllByType('Mesh')
      ).toHaveLength(0)
    } finally {
      await renderer.unmount()
    }
  })

  const sleeveCases: Array<
    [SleeveLength, number]
  > = [
    ['Short', 0.6],
    ['Three-Quarter', 1.15],
    ['Long', 1.55],
  ]

  it.each(sleeveCases)(
    'creates two correctly sized %s sleeves',
    async (sleeveLength, expectedLength) => {
      const renderer =
        await ReactThreeTestRenderer.create(
          <Sleeves
            {...modelProps}
            sleeveLength={sleeveLength}
          />
        )

      try {
        const meshes =
          renderer.scene.findAllByType('Mesh')

        expect(meshes).toHaveLength(2)

        for (const node of meshes) {
          const mesh = node.instance as Mesh

          expect(mesh.geometry.type)
            .toBe('CapsuleGeometry')

          mesh.geometry.computeBoundingBox()

          const bounds = mesh.geometry.boundingBox!

          const actualHeight =
            bounds.max.y - bounds.min.y

          expect(actualHeight)
            .toBeCloseTo(expectedLength + 0.56, 4)
        }
      } finally {
        await renderer.unmount()
      }
    }
  )

  it('positions sleeves symmetrically', async () => {
    const renderer =
      await ReactThreeTestRenderer.create(
        <Sleeves {...modelProps} />
      )

    try {
      const meshes =
        renderer.scene.findAllByType('Mesh')

      const left = meshes[0].instance as Mesh
      const right = meshes[1].instance as Mesh

      expect(left.position.x)
        .toBeCloseTo(-right.position.x)

      expect(left.position.y)
        .toBeCloseTo(right.position.y)
    } finally {
      await renderer.unmount()
    }
  })

  it('rotates sleeves in opposite directions', async () => {
    const renderer =
      await ReactThreeTestRenderer.create(
        <Sleeves {...modelProps} />
      )

    try {
      const meshes =
        renderer.scene.findAllByType('Mesh')

      const left = meshes[0].instance as Mesh
      const right = meshes[1].instance as Mesh

      expect(left.rotation.z).toBeCloseTo(-0.4)
      expect(right.rotation.z).toBeCloseTo(0.4)
    } finally {
      await renderer.unmount()
    }
  })
})

// ==========================================
// FABRIC MATERIAL PROPERTIES
// ==========================================

describe('Fabric material properties', () => {
  const materialCases: Array<
    [FabricType, number, number, number]
  > = [
    ['Cotton', 0.95, 0, 0.025],
    ['Silk', 0.22, 0.05, 0.006],
    ['Denim', 0.9, 0, 0.04],
    ['Leather', 0.38, 0.04, 0.025],
  ]

  it.each(materialCases)(
    'configures the correct %s material',
    async (
      fabric,
      roughness,
      metalness,
      bumpScale
    ) => {
      const renderer =
        await ReactThreeTestRenderer.create(
          <mesh>
            <boxGeometry args={[1, 1, 1]} />
            <Fabric
              color="#800020"
              fabric={fabric}
            />
          </mesh>
        )

      try {
        const mesh =
          renderer.scene.findByType('Mesh')
            .instance as Mesh

        const material =
          mesh.material as MeshStandardMaterial

        expect(material.roughness)
          .toBeCloseTo(roughness)

        expect(material.metalness)
          .toBeCloseTo(metalness)

        expect(material.bumpScale)
          .toBeCloseTo(bumpScale)

        expect(material.color.getHexString())
          .toBe('800020')

        expect(material.map)
          .toBeInstanceOf(CanvasTexture)

        expect(material.bumpMap)
          .toBe(material.map)
      } finally {
        await renderer.unmount()
      }
    }
  )
})

// ==========================================
// TEXTURE CLEANUP
// ==========================================

describe('Texture lifecycle', () => {
  it('disposes the texture when unmounted', async () => {
    const renderer =
      await ReactThreeTestRenderer.create(
        <mesh>
          <Fabric
            color="#800020"
            fabric="Cotton"
          />
        </mesh>
      )

    const mesh =
      renderer.scene.findByType('Mesh')
        .instance as Mesh

    const material =
      mesh.material as MeshStandardMaterial

    const dispose =
      vi.spyOn(material.map!, 'dispose')

    await renderer.unmount()

    expect(dispose).toHaveBeenCalled()
  })

  it('disposes the old texture when fabric changes', async () => {
    const renderer =
      await ReactThreeTestRenderer.create(
        <mesh>
          <Fabric
            color="#800020"
            fabric="Cotton"
          />
        </mesh>
      )

    try {
      const mesh =
        renderer.scene.findByType('Mesh')
          .instance as Mesh

      const material =
        mesh.material as MeshStandardMaterial

      const oldTexture = material.map!

      const dispose =
        vi.spyOn(oldTexture, 'dispose')

      await renderer.update(
        <mesh>
          <Fabric
            color="#800020"
            fabric="Silk"
          />
        </mesh>
      )

      expect(dispose).toHaveBeenCalled()

      expect(material.map)
        .not.toBe(oldTexture)
    } finally {
      await renderer.unmount()
    }
  })
})
