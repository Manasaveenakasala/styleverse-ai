import { useState } from 'react'

import {
  generateFabricRecommendations,
  type FabricRecommendationResponse,
  type RecommendedFabric,
  type FabricPattern,
  type PaletteGarment,
  type PaletteSeason,
} from '../services/api'

type FabricRecommendationPanelProps = {
  garment: PaletteGarment
  description: string
  fabric: RecommendedFabric
  pattern: FabricPattern
  color: string
  disabled?: boolean
  onApply: (
    fabric: RecommendedFabric,
    pattern: FabricPattern
  ) => void
}

export default function FabricRecommendationPanel({
  garment,
  description,
  fabric,
  pattern,
  color,
  disabled = false,
  onApply,
}: FabricRecommendationPanelProps) {
  const [season, setSeason] =
    useState<PaletteSeason | ''>('')

  const [occasion, setOccasion] = useState('')

  const [result, setResult] =
    useState<FabricRecommendationResponse | null>(null)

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
      const response = await generateFabricRecommendations({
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
          : 'Unable to generate fabric recommendations.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  function getPatternStyle(selectedPattern: FabricPattern) {
    switch (selectedPattern) {
      case 'Stripes':
        return {
          backgroundColor: color,
          backgroundImage:
            'repeating-linear-gradient(90deg, transparent 0px, transparent 12px, rgba(255,255,255,0.5) 12px, rgba(255,255,255,0.5) 18px)',
        }

      case 'Floral':
        return {
          backgroundColor: color,
          backgroundImage:
            'radial-gradient(circle at 35% 35%, #f8d7e8 8%, transparent 10%), radial-gradient(circle at 65% 65%, #fff0c2 8%, transparent 10%)',
          backgroundSize: '30px 30px',
        }

      case 'Plaid':
        return {
          backgroundColor: color,
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent 0px, transparent 14px, rgba(255,255,255,0.4) 14px, rgba(255,255,255,0.4) 20px), repeating-linear-gradient(90deg, transparent 0px, transparent 14px, rgba(0,0,0,0.3) 14px, rgba(0,0,0,0.3) 20px)',
        }

      case 'Polka Dots':
        return {
          backgroundColor: color,
          backgroundImage:
            'radial-gradient(circle, rgba(255,255,255,0.85) 20%, transparent 22%)',
          backgroundSize: '24px 24px',
        }

      default:
        return {
          backgroundColor: color,
        }
    }
  }

  return (
    <div className="studio-ai-panel">
      <div className="studio-ai-heading">
        <span className="studio-ai-icon" aria-hidden="true">
          🧵
        </span>

        <div>
          <h3>AI Fabric & Pattern Studio</h3>
          <p>
            Discover personalized fabric and pattern
            combinations for your fashion design.
          </p>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gap: '12px',
        margin: '16px 0',
      }}>
        <label htmlFor="fabric-season">
          Season
        </label>

        <select
          id="fabric-season"
          value={season}
          disabled={isLoading || disabled}
          onChange={(event) => {
            setSeason(event.target.value as PaletteSeason | '')
            setResult(null)
            setError('')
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

        <label htmlFor="fabric-occasion">
          Occasion
        </label>

        <select
          id="fabric-occasion"
          value={occasion}
          disabled={isLoading || disabled}
          onChange={(event) => {
            setOccasion(event.target.value)
            setResult(null)
            setError('')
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
          ? 'Generating recommendations...'
          : '🧵 Generate Fabric & Pattern Recommendations'}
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
            {result.total_recommendations} recommendations
            for {result.garment} · {result.season}
          </p>

          {result.recommendations.map((recommendation) => {
            const selected =
              fabric === recommendation.fabric &&
              pattern === recommendation.pattern

            return (
              <div
                key={recommendation.id}
                style={{
                  border: selected
                    ? '2px solid #22c55e'
                    : '1px solid rgba(128,128,128,0.25)',
                  borderRadius: '12px',
                  padding: '14px',
                }}
              >
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                }}>
                  <h4 style={{ margin: 0 }}>
                    {recommendation.fabric}
                  </h4>

                  <span style={{ fontSize: '12px' }}>
                    Score: {recommendation.score}
                  </span>
                </div>

                <div
                  aria-label={`${recommendation.pattern} pattern preview`}
                  style={{
                    ...getPatternStyle(recommendation.pattern),
                    height: '80px',
                    borderRadius: '8px',
                    margin: '12px 0',
                    border: '1px solid rgba(128,128,128,0.3)',
                  }}
                />

                <p>
                  <strong>Pattern:</strong>{' '}
                  {recommendation.pattern}
                </p>

                <p className="suggestion-hint">
                  {recommendation.description}
                </p>

                <p className="suggestion-hint">
                  <strong>Fabric care:</strong>{' '}
                  {recommendation.care_instructions}
                </p>

                <button
                  type="button"
                  className="reset-button"
                  disabled={disabled || isLoading}
                  aria-pressed={selected}
                  style={{
                    width: '100%',
                    marginTop: '12px',
                  }}
                  onClick={() =>
                    onApply(
                      recommendation.fabric,
                      recommendation.pattern
                    )
                  }
                >
                  {selected
                    ? '✓ Applied to Design'
                    : 'Apply Fabric & Pattern'}
                </button>
              </div>
            )
          })}

          <p className="suggestion-hint">
            Selected fabric: {fabric}
            {' · '}
            Selected pattern: {pattern}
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
            🔄 Regenerate Recommendations
          </button>
        </div>
      )}
    </div>
  )
}
