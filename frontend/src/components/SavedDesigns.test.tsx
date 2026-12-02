
import { describe, it, expect, vi, beforeEach } from 'vitest'

import {
  render,
  screen,
  within,
  fireEvent,
  act,
} from '@testing-library/react'

import userEvent from '@testing-library/user-event'

import SavedDesigns from './SavedDesigns'

import {
  createDesign,
  getSavedDesigns,
  deleteDesign,
  updateDesignFavorite,
  getDesignVersions,
  type SavedDesign,
  type DesignPayload,
} from '../services/api'

vi.mock('../services/api', () => ({
  createDesign: vi.fn(),
  getSavedDesigns: vi.fn(),
  deleteDesign: vi.fn(),
  updateDesignFavorite: vi.fn(),
  getDesignVersions: vi.fn(),
  restoreDesignVersion: vi.fn(),
}))

vi.mock('../utils/exportDesignPDF', () => ({
  exportDesignPDF: vi.fn(),
}))

vi.mock('../utils/exportComparisonPDF', () => ({
  exportComparisonPDF: vi.fn(),
}))

vi.mock('./GarmentViewer', () => ({
  default: () => (
    <div data-testid="mock-garment-viewer">
      Mock 3D Garment
    </div>
  ),
}))

// ==========================================
// TEST DATA
// ==========================================

const dress: SavedDesign = {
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

const jacket: SavedDesign = {
  id: 2,
  garment: 'Jacket',
  color: '#29252b',
  fabric: 'Leather',
  description: 'Modern leather jacket',
  size: 'XL',
  sleeve_length: 'Long',
  fit: 'Oversized',
  pattern: 'Solid',
  created_at: '2026-12-02T10:00:00',
  is_favorite: 1,
}

const pants: SavedDesign = {
  id: 3,
  garment: 'Pants',
  color: '#4779c7',
  fabric: 'Denim',
  description: 'Casual blue jeans',
  size: 'L',
  sleeve_length: 'Sleeveless',
  fit: 'Relaxed',
  pattern: 'Solid',
  created_at: '2026-12-03T10:00:00',
  is_favorite: 0,
}

const designs = [dress, jacket, pants]

// ==========================================
// TEST HELPERS
// ==========================================

function setup(refreshKey = 0) {
  const user = userEvent.setup()
  const onLoadDesign = vi.fn()

  const view = render(
    <SavedDesigns
      refreshKey={refreshKey}
      onLoadDesign={onLoadDesign}
    />
  )

  return {
    user,
    onLoadDesign,
    ...view,
  }
}

async function setupLoaded() {
  const result = setup()

  await screen.findByRole('heading', {
    name: 'Dress #1',
  })

  return result
}

function designCard(id: number) {
  const card = screen.getAllByRole('article').find(
    (article) =>
      within(article).queryByRole('heading', {
        level: 3,
        name: new RegExp(`#${id}$`),
      })
  )

  if (!card) {
    throw new Error(`Design card #${id} not found`)
  }

  return within(card)
}

function visibleDesigns() {
  return screen.queryAllByRole('article').map(
    (article) =>
      within(article).getByRole('heading', {
        level: 3,
      }).textContent
  )
}

function searchInput() {
  return screen.getByRole('searchbox', {
    name: 'Search saved designs',
  })
}

function garmentFilter() {
  return screen.getByLabelText('Filter by garment')
}

function sortSelect() {
  return screen.getByLabelText('Sort saved designs')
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

beforeEach(() => {
  vi.resetAllMocks()

  vi.mocked(getSavedDesigns)
    .mockResolvedValue([...designs])

  vi.mocked(deleteDesign)
    .mockResolvedValue(undefined)

  vi.mocked(getDesignVersions)
    .mockResolvedValue({
      design_id: 1,
      total_versions: 0,
      versions: [],
    })

  vi.spyOn(window, 'confirm')
    .mockReturnValue(true)
})

// ==========================================
// LOADING AND RENDERING
// ==========================================

describe('SavedDesigns loading and rendering', () => {
  it('renders the collection heading', async () => {
    await setupLoaded()

    expect(
      screen.getByRole('heading', {
        name: 'My Saved Designs',
      })
    ).toBeInTheDocument()
  })

  it('loads saved designs from the API', async () => {
    await setupLoaded()

    expect(getSavedDesigns)
      .toHaveBeenCalledTimes(1)

    expect(screen.getAllByRole('article'))
      .toHaveLength(3)
  })

  it('displays saved design properties', async () => {
    await setupLoaded()

    const card = designCard(1)

    expect(
      card.getByText('Elegant evening dress')
    ).toBeInTheDocument()

    expect(
      card.getByText('Silk', { exact: false })
    ).toBeInTheDocument()

    expect(
      card.getByRole('img', {
        name: 'Design color #800020',
      })
    ).toBeInTheDocument()
  })

  it('displays sleeve details for dresses', async () => {
    await setupLoaded()

    expect(
      designCard(1).getByText('Sleeves:')
    ).toBeInTheDocument()
  })

  it('hides sleeve details for pants', async () => {
    await setupLoaded()

    expect(
      designCard(3).queryByText('Sleeves:')
    ).not.toBeInTheDocument()
  })

  it('displays the total design count', async () => {
    await setupLoaded()

    expect(
      screen.getByText('Showing 3 of 3 saved designs')
    ).toBeInTheDocument()
  })

  it('displays the favorite count', async () => {
    await setupLoaded()

    expect(
      screen.getByRole('button', {
        name: /Favorites \(1\)/,
      })
    ).toBeInTheDocument()
  })

  it('displays the loading state', async () => {
    const request = deferred<SavedDesign[]>()

    vi.mocked(getSavedDesigns)
      .mockReturnValue(request.promise)

    setup()

    expect(
      screen.getByText(
        'Loading your fashion collection...'
      )
    ).toBeInTheDocument()

    await act(async () => {
      request.resolve([...designs])
    })

    expect(
      screen.queryByText(
        'Loading your fashion collection...'
      )
    ).not.toBeInTheDocument()
  })

  it('displays an empty collection', async () => {
    vi.mocked(getSavedDesigns)
      .mockResolvedValue([])

    setup()

    expect(
      await screen.findByRole('heading', {
        name: 'No saved designs yet',
      })
    ).toBeInTheDocument()

    expect(screen.queryAllByRole('article'))
      .toHaveLength(0)
  })

  it('displays an API loading error', async () => {
    vi.mocked(getSavedDesigns)
      .mockRejectedValue(new Error('Backend unavailable'))

    setup()

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent('Backend unavailable')
  })

  it('handles unknown loading errors', async () => {
    vi.mocked(getSavedDesigns)
      .mockRejectedValue('Unknown failure')

    setup()

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent(
      'Unable to load saved designs.'
    )
  })

  it('retries loading after an error', async () => {
    vi.mocked(getSavedDesigns)
      .mockRejectedValueOnce(new Error('Load failed'))
      .mockResolvedValueOnce([...designs])

    const { user } = setup()

    await user.click(
      await screen.findByRole('button', {
        name: 'Retry Loading',
      })
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Dress #1',
      })
    ).toBeInTheDocument()

    expect(getSavedDesigns)
      .toHaveBeenCalledTimes(2)
  })

  it('reloads when refreshKey changes', async () => {
    const { rerender, onLoadDesign } =
      await setupLoaded()

    vi.mocked(getSavedDesigns)
      .mockResolvedValue([dress])

    rerender(
      <SavedDesigns
        refreshKey={1}
        onLoadDesign={onLoadDesign}
      />
    )

    expect(
      await screen.findByText(
        'Showing 1 of 1 saved designs'
      )
    ).toBeInTheDocument()

    expect(getSavedDesigns)
      .toHaveBeenCalledTimes(2)
  })

  it('ignores an outdated loading response', async () => {
    const request = deferred<SavedDesign[]>()

    vi.mocked(getSavedDesigns)
      .mockReturnValueOnce(request.promise)
      .mockResolvedValueOnce([jacket])

    const { rerender, onLoadDesign } = setup()

    rerender(
      <SavedDesigns
        refreshKey={1}
        onLoadDesign={onLoadDesign}
      />
    )

    await screen.findByRole('heading', {
      name: 'Jacket #2',
    })

    await act(async () => {
      request.resolve([dress])
    })

    expect(visibleDesigns())
      .toEqual(['Jacket #2'])
  })
})

// ==========================================
// SEARCH AND FILTERS
// ==========================================

describe('SavedDesigns search and filters', () => {
  it.each([
    ['evening', 'Dress #1'],
    ['leather', 'Jacket #2'],
    ['Denim', 'Pants #3'],
    ['FLORAL', 'Dress #1'],
    ['Oversized', 'Jacket #2'],
    ['#800020', 'Dress #1'],
    ['XL', 'Jacket #2'],
    ['  jeans  ', 'Pants #3'],
  ])('searches for %s', async (query, expected) => {
    await setupLoaded()

    fireEvent.change(searchInput(), {
      target: { value: query },
    })

    expect(visibleDesigns())
      .toEqual([expected])
  })

  it('displays no matching designs', async () => {
    await setupLoaded()

    fireEvent.change(searchInput(), {
      target: { value: 'nonexistent design' },
    })

    expect(
      screen.getByRole('heading', {
        name: 'No matching designs',
      })
    ).toBeInTheDocument()
  })

  it.each([
    ['Dress', 'Dress #1'],
    ['Jacket', 'Jacket #2'],
    ['Pants', 'Pants #3'],
  ])('filters by %s', async (garment, expected) => {
    const { user } = await setupLoaded()

    await user.selectOptions(
      garmentFilter(),
      garment
    )

    expect(visibleDesigns())
      .toEqual([expected])
  })

  it('filters favorite designs', async () => {
    const { user } = await setupLoaded()

    await user.click(
      screen.getByRole('button', {
        name: /Favorites \(1\)/,
      })
    )

    expect(visibleDesigns())
      .toEqual(['Jacket #2'])
  })

  it('returns to all designs', async () => {
    const { user } = await setupLoaded()

    await user.click(
      screen.getByRole('button', {
        name: /Favorites \(1\)/,
      })
    )

    await user.click(
      screen.getByRole('button', {
        name: 'All Designs (3)',
      })
    )

    expect(screen.getAllByRole('article'))
      .toHaveLength(3)
  })

  it('combines search and garment filters', async () => {
    const { user } = await setupLoaded()

    await user.selectOptions(
      garmentFilter(),
      'Jacket'
    )

    fireEvent.change(searchInput(), {
      target: { value: 'leather' },
    })

    expect(visibleDesigns())
      .toEqual(['Jacket #2'])
  })

  it('sorts newest designs first by default', async () => {
    await setupLoaded()

    expect(visibleDesigns()).toEqual([
      'Pants #3',
      'Jacket #2',
      'Dress #1',
    ])
  })

  it('sorts oldest designs first', async () => {
    const { user } = await setupLoaded()

    await user.selectOptions(
      sortSelect(),
      'oldest'
    )

    expect(visibleDesigns()).toEqual([
      'Dress #1',
      'Jacket #2',
      'Pants #3',
    ])
  })

  it('sorts by garment name', async () => {
    const { user } = await setupLoaded()

    await user.selectOptions(
      sortSelect(),
      'name'
    )

    expect(visibleDesigns()).toEqual([
      'Dress #1',
      'Jacket #2',
      'Pants #3',
    ])
  })

  it('sorts matching garment names by newest ID', async () => {
    vi.mocked(getSavedDesigns)
      .mockResolvedValue([
        dress,
        { ...dress, id: 4 },
        jacket,
      ])

    const { user } = await setupLoaded()

    await user.selectOptions(
      sortSelect(),
      'name'
    )

    expect(visibleDesigns()).toEqual([
      'Dress #4',
      'Dress #1',
      'Jacket #2',
    ])
  })

  it('clears all filters and sorting', async () => {
    const { user } = await setupLoaded()

    await user.click(
      screen.getByRole('button', {
        name: /Favorites \(1\)/,
      })
    )

    await user.selectOptions(
      garmentFilter(),
      'Jacket'
    )

    await user.selectOptions(
      sortSelect(),
      'oldest'
    )

    fireEvent.change(searchInput(), {
      target: { value: 'leather' },
    })

    await user.click(
      screen.getByRole('button', {
        name: 'Clear Filters',
      })
    )

    expect(searchInput()).toHaveValue('')
    expect(garmentFilter()).toHaveValue('all')
    expect(sortSelect()).toHaveValue('newest')

    expect(visibleDesigns()).toEqual([
      'Pants #3',
      'Jacket #2',
      'Dress #1',
    ])
  })
})

// ==========================================
// FAVORITE FUNCTIONALITY
// ==========================================

describe('SavedDesigns favorite functionality', () => {
  it('adds a design to favorites', async () => {
    vi.mocked(updateDesignFavorite)
      .mockResolvedValue({
        message: 'Favorite updated',
        design: { ...dress, is_favorite: 1 },
      })

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: '♡ Favorite',
      })
    )

    expect(updateDesignFavorite)
      .toHaveBeenCalledWith(1, true)

    expect(
      await designCard(1).findByRole('button', {
        name: '♥ Favorited',
      })
    ).toHaveAttribute('aria-pressed', 'true')

    expect(
      screen.getByText('Design added to favorites.')
    ).toBeInTheDocument()
  })

  it('removes a design from favorites', async () => {
    vi.mocked(updateDesignFavorite)
      .mockResolvedValue({
        message: 'Favorite updated',
        design: { ...jacket, is_favorite: 0 },
      })

    const { user } = await setupLoaded()

    await user.click(
      designCard(2).getByRole('button', {
        name: '♥ Favorited',
      })
    )

    expect(updateDesignFavorite)
      .toHaveBeenCalledWith(2, false)

    expect(
      await designCard(2).findByRole('button', {
        name: '♡ Favorite',
      })
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('removes an unfavorited design from the favorites filter', async () => {
    vi.mocked(updateDesignFavorite)
      .mockResolvedValue({
        message: 'Favorite updated',
        design: { ...jacket, is_favorite: 0 },
      })

    const { user } = await setupLoaded()

    await user.click(
      screen.getByRole('button', {
        name: /Favorites \(1\)/,
      })
    )

    await user.click(
      designCard(2).getByRole('button', {
        name: '♥ Favorited',
      })
    )

    expect(
      await screen.findByRole('heading', {
        name: 'No matching designs',
      })
    ).toBeInTheDocument()
  })

  it('handles favorite update errors', async () => {
    vi.mocked(updateDesignFavorite)
      .mockRejectedValue(new Error('Favorite failed'))

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: '♡ Favorite',
      })
    )

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent('Favorite failed')
  })

  it('disables actions during a favorite update', async () => {
    const request = deferred<
      Awaited<ReturnType<typeof updateDesignFavorite>>
    >()

    vi.mocked(updateDesignFavorite)
      .mockReturnValue(request.promise)

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: '♡ Favorite',
      })
    )

    expect(
      designCard(1).getByRole('button', {
        name: 'Updating...',
      })
    ).toBeDisabled()

    expect(
      designCard(2).getByRole('button', {
        name: 'Delete Design',
      })
    ).toBeDisabled()

    await act(async () => {
      request.resolve({
        message: 'Favorite updated',
        design: { ...dress, is_favorite: 1 },
      })
    })

    expect(
      designCard(2).getByRole('button', {
        name: 'Delete Design',
      })
    ).toBeEnabled()
  })
})

// ==========================================
// DELETE FUNCTIONALITY
// ==========================================

describe('SavedDesigns delete functionality', () => {
  it('deletes a confirmed design', async () => {
    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'Delete Design',
      })
    )

    expect(window.confirm)
      .toHaveBeenCalled()

    expect(deleteDesign)
      .toHaveBeenCalledWith(1)

    expect(
      await screen.findByText(
        'Design deleted successfully.'
      )
    ).toBeInTheDocument()

    expect(visibleDesigns()).toEqual([
      'Pants #3',
      'Jacket #2',
    ])
  })

  it('cancels deletion when confirmation is rejected', async () => {
    vi.mocked(window.confirm)
      .mockReturnValue(false)

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'Delete Design',
      })
    )

    expect(deleteDesign)
      .not.toHaveBeenCalled()

    expect(screen.getAllByRole('article'))
      .toHaveLength(3)
  })

  it('handles delete API errors', async () => {
    vi.mocked(deleteDesign)
      .mockRejectedValue(new Error('Delete failed'))

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'Delete Design',
      })
    )

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent('Delete failed')

    expect(screen.getAllByRole('article'))
      .toHaveLength(3)
  })

  it('displays the deleting state', async () => {
    const request = deferred<
      Awaited<ReturnType<typeof deleteDesign>>
    >()

    vi.mocked(deleteDesign)
      .mockReturnValue(request.promise)

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'Delete Design',
      })
    )

    expect(
      designCard(1).getByRole('button', {
        name: 'Deleting...',
      })
    ).toBeDisabled()

    await act(async () => {
      request.resolve(undefined)
    })

    expect(visibleDesigns())
      .not.toContain('Dress #1')
  })
})

// ==========================================
// DUPLICATE FUNCTIONALITY
// ==========================================

describe('SavedDesigns duplicate functionality', () => {
  it('duplicates a design using its customization properties', async () => {
    vi.mocked(createDesign)
      .mockResolvedValue({
        message: 'Design created',
        design: { ...dress, id: 4 },
      })

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: /Duplicate Design/,
      })
    )

    const expectedPayload: DesignPayload = {
      garment: dress.garment,
      color: dress.color,
      fabric: dress.fabric,
      description: dress.description,
      size: dress.size,
      sleeve_length: dress.sleeve_length,
      fit: dress.fit,
      pattern: dress.pattern,
    }

    expect(createDesign)
      .toHaveBeenCalledWith(expectedPayload)

    expect(
      await screen.findByRole('heading', {
        name: 'Dress #4',
      })
    ).toBeInTheDocument()

    expect(screen.getAllByRole('article'))
      .toHaveLength(4)

    expect(
      screen.getByText(
        'Design #1 duplicated as Design #4.'
      )
    ).toBeInTheDocument()
  })

  it('clears filters after duplication', async () => {
    vi.mocked(createDesign)
      .mockResolvedValue({
        message: 'Design created',
        design: { ...jacket, id: 4, is_favorite: 0 },
      })

    const { user } = await setupLoaded()

    await user.click(
      screen.getByRole('button', {
        name: /Favorites \(1\)/,
      })
    )

    await user.selectOptions(
      garmentFilter(),
      'Jacket'
    )

    await user.selectOptions(
      sortSelect(),
      'oldest'
    )

    fireEvent.change(searchInput(), {
      target: { value: 'leather' },
    })

    await user.click(
      designCard(2).getByRole('button', {
        name: /Duplicate Design/,
      })
    )

    await screen.findByRole('heading', {
      name: 'Jacket #4',
    })

    expect(searchInput()).toHaveValue('')
    expect(garmentFilter()).toHaveValue('all')
    expect(sortSelect()).toHaveValue('newest')

    expect(screen.getAllByRole('article'))
      .toHaveLength(4)
  })

  it('handles duplicate API errors', async () => {
    vi.mocked(createDesign)
      .mockRejectedValue(new Error('Duplicate failed'))

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: /Duplicate Design/,
      })
    )

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent('Duplicate failed')
  })

  it('displays the duplicating state', async () => {
    const request = deferred<
      Awaited<ReturnType<typeof createDesign>>
    >()

    vi.mocked(createDesign)
      .mockReturnValue(request.promise)

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: /Duplicate Design/,
      })
    )

    expect(
      designCard(1).getByRole('button', {
        name: 'Duplicating...',
      })
    ).toBeDisabled()

    await act(async () => {
      request.resolve({
        message: 'Design created',
        design: { ...dress, id: 4 },
      })
    })

    expect(visibleDesigns())
      .toContain('Dress #4')
  })
})

// ==========================================
// STUDIO INTEGRATION AND NOTIFICATIONS
// ==========================================

describe('SavedDesigns Studio and feedback', () => {
  it('loads a saved design into the Studio', async () => {
    const { user, onLoadDesign } =
      await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'Load in Studio',
      })
    )

    expect(onLoadDesign)
      .toHaveBeenCalledWith(dress)

    expect(
      screen.getByText(
        'Design loaded into the studio. Scroll up to customize it.'
      )
    ).toBeInTheDocument()
  })

  it('dismisses a success notification', async () => {
    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'Load in Studio',
      })
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Dismiss notification',
      })
    )

    expect(
      screen.queryByText(
        'Design loaded into the studio. Scroll up to customize it.'
      )
    ).not.toBeInTheDocument()
  })

  it('dismisses an error notification', async () => {
    vi.mocked(deleteDesign)
      .mockRejectedValue(new Error('Delete failed'))

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'Delete Design',
      })
    )

    await screen.findByRole('alert')

    await user.click(
      screen.getByRole('button', {
        name: 'Dismiss notification',
      })
    )

    expect(
      screen.queryByRole('alert')
    ).not.toBeInTheDocument()
  })
})

import {
  restoreDesignVersion,
  type DesignVersion,
} from '../services/api'

// ==========================================
// BATCH 2 - VERSION HISTORY AND COMPARISON
// ==========================================

const version1: DesignVersion = {
  id: 101,
  design_id: 1,
  version_number: 1,
  garment: 'Dress',
  color: '#4779c7',
  fabric: 'Cotton',
  description: 'Elegant evening dress',
  size: 'M',
  sleeve_length: 'Long',
  fit: 'Slim',
  pattern: 'Floral',
  created_at: '2026-12-01T09:00:00',
}

const version2: DesignVersion = {
  ...version1,
  id: 102,
  version_number: 2,
  color: '#800020',
  fabric: 'Silk',
  created_at: '2026-12-01T10:00:00',
}

const version3: DesignVersion = {
  ...version1,
  id: 103,
  version_number: 3,
  created_at: '2026-12-02T10:00:00',
}

function historyResponse(
  versions: DesignVersion[] = [version2, version1],
  designId = 1
) {
  return {
    design_id: designId,
    total_versions: versions.length,
    versions,
  }
}

async function setupHistory(
  versions: DesignVersion[] = [version2, version1]
) {
  vi.mocked(getDesignVersions)
    .mockResolvedValue(historyResponse(versions))

  const result = await setupLoaded()

  await result.user.click(
    designCard(1).getByRole('button', {
      name: 'View Version History',
    })
  )

  await screen.findByText(
    `${versions.length} saved version(s)`
  )

  return result
}

async function setupComparison(
  versions: DesignVersion[] = [version2, version1]
) {
  const result = await setupHistory(versions)

  await result.user.click(
    screen.getByRole('button', {
      name: /Compare Versions/,
    })
  )

  await screen.findByRole('table', {
    name: 'Design version comparison',
  })

  return result
}

function comparisonTable() {
  return within(
    screen.getByRole('table', {
      name: 'Design version comparison',
    })
  )
}

// ==========================================
// VERSION HISTORY TESTS
// ==========================================

describe('SavedDesigns version history', () => {
  it('loads version history for the selected design', async () => {
    await setupHistory()

    expect(getDesignVersions)
      .toHaveBeenCalledWith(1)

    expect(
      screen.getByRole('heading', {
        name: 'Version History',
      })
    ).toBeInTheDocument()
  })

  it('displays the number of saved versions', async () => {
    await setupHistory()

    expect(
      screen.getByText('2 saved version(s)')
    ).toBeInTheDocument()
  })

  it('identifies the latest version', async () => {
    await setupHistory()

    expect(
      screen.getByRole('heading', {
        name: 'Version 2 (Latest)',
      })
    ).toBeInTheDocument()

    expect(
      screen.getByRole('heading', {
        name: 'Version 1',
      })
    ).toBeInTheDocument()
  })

  it('displays version color swatches', async () => {
    await setupHistory()

    expect(
      screen.getByRole('img', {
        name: 'Version color #800020',
      })
    ).toBeInTheDocument()

    expect(
      screen.getByRole('img', {
        name: 'Version color #4779c7',
      })
    ).toBeInTheDocument()
  })

  it('highlights changed properties', async () => {
    await setupHistory()

    expect(
      screen.getByText('(Changed from Cotton)')
    ).toBeInTheDocument()

    expect(
      screen.getByText('(Changed from #4779c7)')
    ).toBeInTheDocument()
  })

  it('closes version history', async () => {
    const { user } = await setupHistory()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'Hide Version History',
      })
    )

    expect(
      screen.queryByRole('heading', {
        name: 'Version History',
      })
    ).not.toBeInTheDocument()
  })

  it('updates the history button accessibility state', async () => {
    const { user } = await setupHistory()

    const button = designCard(1).getByRole(
      'button',
      { name: 'Hide Version History' }
    )

    expect(button)
      .toHaveAttribute('aria-expanded', 'true')

    await user.click(button)

    expect(
      designCard(1).getByRole('button', {
        name: 'View Version History',
      })
    ).toHaveAttribute('aria-expanded', 'false')
  })

  it('displays an empty version history', async () => {
    await setupHistory([])

    expect(
      await screen.findByText('No versions available.')
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('button', {
        name: /Compare Versions/,
      })
    ).not.toBeInTheDocument()
  })

  it('requires two versions for comparison', async () => {
    await setupHistory([version1])

    expect(
      screen.getByText(
        /Save another version of this design/
      )
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('button', {
        name: /Compare Versions/,
      })
    ).not.toBeInTheDocument()
  })

  it('displays the history loading state', async () => {
    const request = deferred<
      Awaited<ReturnType<typeof getDesignVersions>>
    >()

    vi.mocked(getDesignVersions)
      .mockReturnValue(request.promise)

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'View Version History',
      })
    )

    expect(
      screen.getByText('Loading version history...')
    ).toBeInTheDocument()

    await act(async () => {
      request.resolve(historyResponse())
    })

    expect(
      screen.queryByText('Loading version history...')
    ).not.toBeInTheDocument()
  })

  it('handles history API errors', async () => {
    vi.mocked(getDesignVersions)
      .mockRejectedValue(new Error('History unavailable'))

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'View Version History',
      })
    )

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent('History unavailable')
  })

  it('handles unknown history errors', async () => {
    vi.mocked(getDesignVersions)
      .mockRejectedValue('Unknown failure')

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'View Version History',
      })
    )

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent(
      'Unable to load version history.'
    )
  })

  it('switches history to another design', async () => {
    const { user } = await setupHistory()

    vi.mocked(getDesignVersions)
      .mockResolvedValue(historyResponse([], 2))

    await user.click(
      designCard(2).getByRole('button', {
        name: 'View Version History',
      })
    )

    expect(getDesignVersions)
      .toHaveBeenLastCalledWith(2)

    expect(
      designCard(1).queryByRole('heading', {
        name: 'Version History',
      })
    ).not.toBeInTheDocument()

    expect(
      designCard(2).getByRole('heading', {
        name: 'Version History',
      })
    ).toBeInTheDocument()
  })

  it('ignores outdated version history responses', async () => {
    const request = deferred<
      Awaited<ReturnType<typeof getDesignVersions>>
    >()

    vi.mocked(getDesignVersions)
      .mockReturnValueOnce(request.promise)
      .mockResolvedValueOnce(historyResponse([], 2))

    const { user } = await setupLoaded()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'View Version History',
      })
    )

    await user.click(
      designCard(2).getByRole('button', {
        name: 'View Version History',
      })
    )

    await screen.findByText('No versions available.')

    await act(async () => {
      request.resolve(historyResponse())
    })

    expect(
      screen.getByText('No versions available.')
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('heading', {
        name: 'Version 2 (Latest)',
      })
    ).not.toBeInTheDocument()
  })
})

// ==========================================
// VERSION RESTORATION TESTS
// ==========================================

describe('SavedDesigns version restoration', () => {
  it('restores an earlier version', async () => {
    const { user } = await setupHistory()

    vi.mocked(restoreDesignVersion)
      .mockResolvedValue({
        message: 'Version restored',
        design: {
          ...dress,
          color: version1.color,
          fabric: version1.fabric,
        },
        restored_from_version: 1,
        version_number: 3,
      })

    vi.mocked(getDesignVersions)
      .mockResolvedValue(
        historyResponse([version3, version2, version1])
      )

    await user.click(
      screen.getByRole('button', {
        name: 'Restore Version 1',
      })
    )

    expect(window.confirm).toHaveBeenCalled()

    expect(restoreDesignVersion)
      .toHaveBeenCalledWith(1, 1)

    expect(
      await screen.findByText(
        'Design #1 restored from Version 1.'
      )
    ).toBeInTheDocument()

    expect(
      designCard(1).getByRole('img', {
        name: 'Design color #4779c7',
      })
    ).toBeInTheDocument()

    expect(
      await screen.findByRole('heading', {
        name: 'Version 3 (Latest)',
      })
    ).toBeInTheDocument()

    expect(getDesignVersions)
      .toHaveBeenCalledTimes(2)
  })

  it('cancels restoration when confirmation is rejected', async () => {
    const { user } = await setupHistory()

    vi.mocked(window.confirm)
      .mockReturnValue(false)

    await user.click(
      screen.getByRole('button', {
        name: 'Restore Version 1',
      })
    )

    expect(restoreDesignVersion)
      .not.toHaveBeenCalled()

    expect(
      designCard(1).getByRole('img', {
        name: 'Design color #800020',
      })
    ).toBeInTheDocument()
  })

  it('handles restoration API errors', async () => {
    const { user } = await setupHistory()

    vi.mocked(restoreDesignVersion)
      .mockRejectedValue(new Error('Restore failed'))

    await user.click(
      screen.getByRole('button', {
        name: 'Restore Version 1',
      })
    )

    expect(
      await designCard(1).findByRole('alert')
    ).toHaveTextContent('Restore failed')

    expect(
      designCard(1).getByRole('img', {
        name: 'Design color #800020',
      })
    ).toBeInTheDocument()
  })

  it('handles unknown restoration errors', async () => {
    const { user } = await setupHistory()

    vi.mocked(restoreDesignVersion)
      .mockRejectedValue('Unknown failure')

    await user.click(
      screen.getByRole('button', {
        name: 'Restore Version 1',
      })
    )

    expect(
      await designCard(1).findByRole('alert')
    ).toHaveTextContent('Unable to restore design.')
  })

  it('disables actions while restoring', async () => {
    const { user } = await setupHistory()

    const request = deferred<
      Awaited<ReturnType<typeof restoreDesignVersion>>
    >()

    vi.mocked(restoreDesignVersion)
      .mockReturnValue(request.promise)

    await user.click(
      screen.getByRole('button', {
        name: 'Restore Version 1',
      })
    )

    expect(
      screen.getByRole('button', {
        name: 'Restoring...',
      })
    ).toBeDisabled()

    expect(
      designCard(2).getByRole('button', {
        name: 'Delete Design',
      })
    ).toBeDisabled()

    await act(async () => {
      request.resolve({
        message: 'Version restored',
        design: dress,
        restored_from_version: 1,
        version_number: 3,
      })
    })

    expect(
      designCard(2).getByRole('button', {
        name: 'Delete Design',
      })
    ).toBeEnabled()
  })

  it('handles a history refresh failure after restoration', async () => {
    const { user } = await setupHistory()

    vi.mocked(restoreDesignVersion)
      .mockResolvedValue({
        message: 'Version restored',
        design: {
          ...dress,
          color: version1.color,
        },
        restored_from_version: 1,
        version_number: 3,
      })

    vi.mocked(getDesignVersions)
      .mockRejectedValue(new Error('History refresh failed'))

    await user.click(
      screen.getByRole('button', {
        name: 'Restore Version 1',
      })
    )

    expect(
      await screen.findByText(
        'Design #1 restored from Version 1.'
      )
    ).toBeInTheDocument()

    expect(
      await designCard(1).findByRole('alert')
    ).toHaveTextContent('History refresh failed')
  })
})

// ==========================================
// VERSION COMPARISON TESTS
// ==========================================

describe('SavedDesigns version comparison', () => {
  it('opens the version comparison table', async () => {
    await setupComparison()

    expect(
      screen.getByRole('table', {
        name: 'Design version comparison',
      })
    ).toBeInTheDocument()
  })

  it('compares the previous and latest versions', async () => {
    await setupComparison()

    const headers = comparisonTable()
      .getAllByRole('columnheader')
      .map((header) => header.textContent)

    expect(headers).toEqual([
      'Property',
      'V1',
      'V2',
    ])
  })

  it('displays all eight design properties', async () => {
    await setupComparison()

    expect(
      comparisonTable().getAllByRole('rowheader')
    ).toHaveLength(8)
  })

  it('displays the changed property count', async () => {
    await setupComparison()

    expect(
      screen.getByText('2 of 8 properties changed')
    ).toBeInTheDocument()

    expect(
      screen.getByText('6 unchanged properties')
    ).toBeInTheDocument()
  })

  it('highlights changed properties in the table', async () => {
    await setupComparison()

    expect(
      comparisonTable().getAllByText('Changed')
    ).toHaveLength(2)
  })

  it('shows only changed properties', async () => {
    const { user } = await setupComparison()

    await user.click(
      screen.getByRole('checkbox', {
        name: 'Show only changed properties',
      })
    )

    expect(
      comparisonTable().getAllByRole('rowheader')
    ).toHaveLength(2)

    expect(
      comparisonTable().getByRole('rowheader', {
        name: /Color/,
      })
    ).toBeInTheDocument()

    expect(
      comparisonTable().getByRole('rowheader', {
        name: /Fabric/,
      })
    ).toBeInTheDocument()
  })

  it('returns to displaying all properties', async () => {
    const { user } = await setupComparison()

    const checkbox = screen.getByRole('checkbox', {
      name: 'Show only changed properties',
    })

    await user.click(checkbox)
    await user.click(checkbox)

    expect(
      comparisonTable().getAllByRole('rowheader')
    ).toHaveLength(8)
  })

  it('compares versions with identical properties', async () => {
    await setupComparison([version3, version1])

    expect(
      screen.getByText('0 of 8 properties changed')
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        /Both versions have identical design properties/
      )
    ).toBeInTheDocument()
  })

  it('displays no differences for identical versions', async () => {
    const { user } = await setupComparison([
      version3,
      version1,
    ])

    await user.click(
      screen.getByRole('checkbox', {
        name: 'Show only changed properties',
      })
    )

    expect(
      screen.getByText(
        'No differences between these versions.'
      )
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('table', {
        name: 'Design version comparison',
      })
    ).not.toBeInTheDocument()
  })

  it('swaps the compared versions', async () => {
    const { user } = await setupComparison()

    await user.click(
      screen.getByRole('button', {
        name: /Swap/,
      })
    )

    const headers = comparisonTable()
      .getAllByRole('columnheader')
      .map((header) => header.textContent)

    expect(headers).toEqual([
      'Property',
      'V2',
      'V1',
    ])
  })

  it('renders two side-by-side garment previews', async () => {
    await setupComparison()

    expect(
      screen.getAllByTestId('mock-garment-viewer')
    ).toHaveLength(2)
  })

  it('handles unsupported garment previews', async () => {
    await setupComparison([
      {
        ...version2,
        garment: 'Unsupported Garment',
      },
      version1,
    ])

    expect(
      screen.getByText(
        /3D preview is unavailable/
      )
    ).toBeInTheDocument()

    expect(
      screen.getAllByTestId('mock-garment-viewer')
    ).toHaveLength(1)
  })

  it('handles unsupported fabric previews', async () => {
    await setupComparison([
      {
        ...version2,
        fabric: 'Unsupported Fabric',
      },
      version1,
    ])

    expect(
      screen.getByText(
        /3D preview is unavailable/
      )
    ).toBeInTheDocument()
  })

  it('closes the comparison panel', async () => {
    const { user } = await setupComparison()

    await user.click(
      screen.getByRole('button', {
        name: 'Close Comparison',
      })
    )

    expect(
      screen.queryByRole('table', {
        name: 'Design version comparison',
      })
    ).not.toBeInTheDocument()

    expect(
      screen.getByRole('heading', {
        name: 'Version History',
      })
    ).toBeInTheDocument()
  })

  it('hides comparison using the toggle button', async () => {
    const { user } = await setupComparison()

    await user.click(
      screen.getByRole('button', {
        name: 'Hide Comparison',
      })
    )

    expect(
      screen.queryByRole('table', {
        name: 'Design version comparison',
      })
    ).not.toBeInTheDocument()
  })

  it('resets comparison when version history closes', async () => {
    const { user } = await setupComparison()

    await user.click(
      designCard(1).getByRole('button', {
        name: 'Hide Version History',
      })
    )

    expect(
      screen.queryByRole('table', {
        name: 'Design version comparison',
      })
    ).not.toBeInTheDocument()

    expect(
      screen.queryByTestId('mock-garment-viewer')
    ).not.toBeInTheDocument()
  })
})
