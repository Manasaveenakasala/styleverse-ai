import { useState } from 'react'

import {
  generateColorPalettes,
  type ColorPaletteResponse,
  type PaletteGarment,
  type PaletteSeason,
} from '../services/api'

type ColorPalettePanelProps = {
  garment: PaletteGarment
  description: string
  color: string
  disabled?: boolean
  onColorSelect: (color: string) => void
}

export default function ColorPalettePanel({
  garment,
  description,
  color,
  disabled = false,
  onColorSelect,
}: ColorPalettePanelProps) {
  const [season, setSeason] =
    useState<PaletteSeason | ''>('')

  const [occasion, setOccasion] = useState('')

  const [result, setResult] =
    useState<ColorPaletteResponse | null>(null)

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [variation, setVariation] = useState(0)

  async function handleGenerate(regenerate = false) {
    if (!description.trim() || isLoading || disabled) {
      return
    }

    const nextVariation = regenerate
      ? variation + 1
      : 0

    setIsLoading(true)
    setError('')

    try {
      const response = await generateColorPalettes({
        description,
        garment,
        season: season || undefined,
        occasion: occasion || undefined,
        variation: nextVariation,
      })

      setResult(response)
      setVariation(nextVariation)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to generate color palettes.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="studio-ai-panel">
      <div className="studio-ai-heading">
        <span className="studio-ai-icon" aria-hidden="true">
          🎨
        </span>

        <div>
          <h3>AI Color Palette Studio</h3>
          <p>
            Discover personalized color combinations
            for your fashion design.
          </p>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gap: '12px',
        margin: '16px 0',
      }}>
        <label htmlFor="palette-season">
          Season
        </label>

        <select
          id="palette-season"
          value={season}
          disabled={isLoading || disabled}
          onChange={(event) => {
            setSeason(event.target.value as PaletteSeason | '')
            setResult(null)
          }}
          style={{
            padding: '12px',
            borderRadius: '8px',
            width: '100%',
          }}
        >
          <option value="">Auto detect</option>
          <option value="Spring">Spring</option>
          <option value="Summer">Summer</option>
          <option value="Autumn">Autumn</option>
          <option value="Winter">Winter</option>
          <option value="All Seasons">All Seasons</option>
        </select>

        <label htmlFor="palette-occasion">
          Occasion
        </label>

        <select
          id="palette-occasion"
          value={occasion}
          disabled={isLoading || disabled}
          onChange={(event) => {
            setOccasion(event.target.value)
            setResult(null)
          }}
          style={{
            padding: '12px',
            borderRadius: '8px',
            width: '100%',
          }}
        >
          <option value="">Auto detect</option>
          <option value="casual">Casual</option>
          <option value="evening">Evening</option>
          <option value="wedding">Wedding</option>
          <option value="party">Party</option>
          <option value="office">Office</option>
          <option value="formal">Formal</option>
          <option value="date">Date Night</option>
          <option value="beach">Beach</option>
        </select>
      </div>

      <button
        type="button"
        className="suggestion-button"
        disabled={
          isLoading ||
          disabled ||
          !description.trim()
        }
        onClick={() => handleGenerate()}
      >
        {isLoading
          ? 'Generating color palettes...'
          : '🎨 Generate Color Palettes'}
      </button>

      {!description.trim() && (
        <p className="suggestion-hint">
          Enter your design description first.
        </p>
      )}

      {error && (
        <p className="design-error" role="alert">
          {error}
        </p>
      )}

      {result && (
        <div style={{
          display: 'grid',
          gap: '16px',
          marginTop: '20px',
        }}>
          <p className="suggestion-hint" role="status">
            {result.total_palettes} palettes recommended
            for {result.garment} · {result.season}
          </p>

          {result.palettes.map((palette) => (
            <div
              key={palette.id}
              style={{
                border: '1px solid rgba(128,128,128,0.25)',
                borderRadius: '12px',
                padding: '14px',
              }}
            >
              <h4 style={{ margin: '0 0 8px' }}>
                {palette.name}
              </h4>

              <p className="suggestion-hint">
                {palette.description}
              </p>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                gap: '6px',
                marginTop: '12px',
              }}>
                {palette.colors.map((hex) => {
                  const selected =
                    color.toLowerCase() === hex.toLowerCase()

                  return (
                    <div key={hex} style={{
                      textAlign: 'center',
                      minWidth: 0,
                    }}>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onColorSelect(hex)}
                        aria-label={`Apply color ${hex}`}
                        aria-pressed={selected}
                        title={`Apply ${hex}`}
                        style={{
                          backgroundColor: hex,
                          width: '100%',
                          height: '48px',
                          borderRadius: '8px',
                          border: '1px solid #999',
                          outline: selected
                            ? '2px solid currentColor'
                            : 'none',
                          outlineOffset: '2px',
                          cursor: disabled
                            ? 'not-allowed'
                            : 'pointer',
                        }}
                      />

                      <span style={{
                        display: 'block',
                        fontSize: '10px',
                        marginTop: '6px',
                        overflowWrap: 'anywhere',
                      }}>
                        {hex}
                      </span>
                    </div>
                  )
                })}
              </div>

              <button
                type="button"
                className="reset-button"
                disabled={disabled}
                style={{
                  width: '100%',
                  marginTop: '12px',
                }}
                onClick={() =>
                  onColorSelect(palette.recommended_color)
                }
              >
                Apply Recommended Color
              </button>
            </div>
          ))}

          <p className="suggestion-hint">
            Selected color: {color.toUpperCase()}
          </p>

          <button
            type="button"
            className="reset-button"
            disabled={
              isLoading ||
              disabled ||
              !description.trim()
            }
            onClick={() => handleGenerate(true)}
          >
            🔄 Regenerate Palettes
          </button>
        </div>
      )}
    </div>
  )
}
