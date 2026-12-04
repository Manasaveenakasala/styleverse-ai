import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from 'vitest'

import { jsPDF } from 'jspdf'
import { exportDesignPDF } from './exportDesignPDF'
import type { SavedDesign } from '../services/api'

// ==========================================
// MOCK PDF DOCUMENT
// ==========================================

const mockPDF = vi.hoisted(() => ({
  internal: {
    pageSize: {
      getWidth: vi.fn(),
      getHeight: vi.fn(),
    },
  },

  setFillColor: vi.fn(),
  rect: vi.fn(),
  roundedRect: vi.fn(),
  setTextColor: vi.fn(),
  setFont: vi.fn(),
  setFontSize: vi.fn(),
  text: vi.fn(),
  splitTextToSize: vi.fn(),
  setDrawColor: vi.fn(),
  line: vi.fn(),
  addPage: vi.fn(),
  getNumberOfPages: vi.fn(),
  setPage: vi.fn(),
  save: vi.fn(),
}))

vi.mock('jspdf', () => ({
  jsPDF: vi.fn(function () {
    return mockPDF
  }),
}))

// ==========================================
// TEST FIXTURE
// ==========================================

const design: SavedDesign = {
  id: 1,
  garment: 'Dress',
  color: '#800020',
  fabric: 'Silk',
  description: 'Elegant evening dress',
  size: 'M',
  sleeve_length: 'Long',
  fit: 'Slim',
  pattern: 'Floral',
  created_at: '2026-12-01T10:00:00',
  is_favorite: 0,
}

// ==========================================
// HELPERS
// ==========================================

function exportTestDesign(
  overrides: Partial<SavedDesign> = {}
) {
  exportDesignPDF({
    ...design,
    ...overrides,
  })
}

function renderedText(): string {
  return mockPDF.text.mock.calls
    .map(([value]) =>
      Array.isArray(value)
        ? value.join(' ')
        : String(value)
    )
    .join('\n')
}

// ==========================================
// RESET MOCKS
// ==========================================

beforeEach(() => {
  vi.clearAllMocks()

  mockPDF.internal.pageSize.getWidth
    .mockReturnValue(210)

  mockPDF.internal.pageSize.getHeight
    .mockReturnValue(297)

  mockPDF.getNumberOfPages
    .mockReturnValue(1)

  mockPDF.splitTextToSize
    .mockImplementation(
      (value: string) => [value]
    )
})

// ==========================================
// 1. PDF INITIALIZATION AND BRANDING
// ==========================================

describe('PDF initialization and branding', () => {
  it('creates a portrait A4 PDF', () => {
    exportTestDesign()

    expect(jsPDF).toHaveBeenCalledWith({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    })
  })

  it('reads the PDF page dimensions', () => {
    exportTestDesign()

    expect(
      mockPDF.internal.pageSize.getWidth
    ).toHaveBeenCalled()

    expect(
      mockPDF.internal.pageSize.getHeight
    ).toHaveBeenCalled()
  })

  it('renders the StyleVerse branding', () => {
    exportTestDesign()

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        'StyleVerse AI',
        20,
        22
      )

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        'Fashion Design Sheet',
        20,
        31
      )
  })

  it('draws the branded header background', () => {
    exportTestDesign()

    expect(mockPDF.setFillColor)
      .toHaveBeenCalledWith(
        165,
        61,
        120
      )

    expect(mockPDF.rect)
      .toHaveBeenCalledWith(
        0,
        0,
        210,
        42,
        'F'
      )
  })
})

// ==========================================
// 2. GARMENT INFORMATION
// ==========================================

describe('PDF garment information', () => {
  it('renders the garment name and design ID', () => {
    exportTestDesign()

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        'Dress #1',
        20,
        58
      )
  })

  it('renders a different garment and ID', () => {
    exportTestDesign({
      id: 42,
      garment: 'Jacket',
    })

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        'Jacket #42',
        20,
        58
      )
  })

  it('includes the garment detail', () => {
    exportTestDesign()

    expect(renderedText())
      .toContain('Garment:')

    expect(mockPDF.splitTextToSize)
      .toHaveBeenCalledWith(
        'Dress',
        80
      )
  })

  it('includes the fabric detail', () => {
    exportTestDesign()

    expect(renderedText())
      .toContain('Fabric:')

    expect(mockPDF.splitTextToSize)
      .toHaveBeenCalledWith(
        'Silk',
        80
      )
  })

  it('includes the creation timestamp', () => {
    exportTestDesign()

    expect(renderedText())
      .toContain('Created:')

    expect(renderedText())
      .toContain(design.created_at)
  })
})

// ==========================================
// 3. COLOR CONVERSION AND PREVIEW
// ==========================================

describe('PDF color conversion and preview', () => {
  it.each([
    ['#800020', 128, 0, 32],
    ['#FFFFFF', 255, 255, 255],
    ['#000000', 0, 0, 0],
  ])(
    'converts %s to the correct RGB values',
    (color, red, green, blue) => {
      exportTestDesign({ color })

      expect(mockPDF.setFillColor)
        .toHaveBeenCalledWith(
          red,
          green,
          blue
        )
    }
  )

  it('renders the selected color swatch', () => {
    exportTestDesign()

    expect(mockPDF.roundedRect)
      .toHaveBeenCalledWith(
        20,
        68,
        55,
        55,
        5,
        5,
        'F'
      )

    expect(renderedText())
      .toContain('Selected Color')
  })

  it('displays lowercase hex colors in uppercase', () => {
    exportTestDesign({
      color: '#a53d78',
    })

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        '#A53D78',
        20,
        139
      )

    expect(mockPDF.setFillColor)
      .toHaveBeenCalledWith(
        165,
        61,
        120
      )
  })
})

// ==========================================
// 4. FAVORITE STATUS
// ==========================================

describe('PDF favorite status', () => {
  it('displays Yes for favorite designs', () => {
    exportTestDesign({
      is_favorite: 1,
    })

    expect(renderedText())
      .toContain('Favorite:')

    expect(mockPDF.splitTextToSize)
      .toHaveBeenCalledWith(
        'Yes',
        80
      )
  })

  it('displays No for non-favorite designs', () => {
    exportTestDesign({
      is_favorite: 0,
    })

    expect(mockPDF.splitTextToSize)
      .toHaveBeenCalledWith(
        'No',
        80
      )
  })
})

// ==========================================
// 5. DESCRIPTION AND TEXT WRAPPING
// ==========================================

describe('PDF description and text wrapping', () => {
  it('renders the description section', () => {
    exportTestDesign()

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        'Design Description',
        20,
        155
      )

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        design.description,
        20,
        165
      )
  })

  it('wraps descriptions to the available width', () => {
    exportTestDesign()

    expect(mockPDF.splitTextToSize)
      .toHaveBeenCalledWith(
        design.description,
        170
      )
  })

  it('moves the description below multiline details', () => {
    mockPDF.splitTextToSize
      .mockImplementation(
        (value: string) => {
          if (value === 'Silk') {
            return Array.from(
              { length: 8 },
              (_, index) =>
                `Fabric line ${index + 1}`
            )
          }

          return [value]
        }
      )

    exportTestDesign()

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        'Design Description',
        20,
        179
      )

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        design.description,
        20,
        189
      )
  })
})

// ==========================================
// 6. PAGINATION AND FOOTER
// ==========================================

describe('PDF pagination and footer', () => {
  it('keeps a short description on one page', () => {
    exportTestDesign()

    expect(mockPDF.addPage)
      .not.toHaveBeenCalled()

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        'Page 1 of 1',
        190,
        286,
        { align: 'right' }
      )
  })

  it('adds a page when the description overflows', () => {
    const lines = Array.from(
      { length: 30 },
      (_, index) =>
        `Description line ${index + 1}`
    )

    mockPDF.splitTextToSize
      .mockImplementation(
        (value: string) =>
          value === design.description
            ? lines
            : [value]
      )

    mockPDF.getNumberOfPages
      .mockReturnValue(2)

    exportTestDesign()

    expect(mockPDF.addPage)
      .toHaveBeenCalledTimes(1)

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        'Description line 19',
        20,
        25
      )
  })

  it('renders page numbers on every page', () => {
    const lines = Array.from(
      { length: 30 },
      (_, index) => `Line ${index + 1}`
    )

    mockPDF.splitTextToSize
      .mockImplementation(
        (value: string) =>
          value === design.description
            ? lines
            : [value]
      )

    mockPDF.getNumberOfPages
      .mockReturnValue(2)

    exportTestDesign()

    expect(mockPDF.setPage)
      .toHaveBeenNthCalledWith(1, 1)

    expect(mockPDF.setPage)
      .toHaveBeenNthCalledWith(2, 2)

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        'Page 1 of 2',
        190,
        286,
        { align: 'right' }
      )

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        'Page 2 of 2',
        190,
        286,
        { align: 'right' }
      )
  })

  it('renders the branded footer and divider', () => {
    exportTestDesign()

    expect(mockPDF.text)
      .toHaveBeenCalledWith(
        'Created with StyleVerse AI',
        20,
        286
      )

    expect(mockPDF.line)
      .toHaveBeenCalledWith(
        20,
        279,
        190,
        279
      )
  })
})

// ==========================================
// 7. DOWNLOAD AND ERROR HANDLING
// ==========================================

describe('PDF download and error handling', () => {
  it('downloads a PDF with the correct filename', () => {
    exportTestDesign({
      id: 42,
      garment: 'Jacket',
    })

    expect(mockPDF.save)
      .toHaveBeenCalledTimes(1)

    expect(mockPDF.save)
      .toHaveBeenCalledWith(
        'styleverse-jacket-42.pdf'
      )
  })

  it('propagates PDF download errors', () => {
    mockPDF.save
      .mockImplementationOnce(() => {
        throw new Error(
          'PDF download failed'
        )
      })

    expect(() => exportTestDesign())
      .toThrow('PDF download failed')
  })
})
