import { useState } from 'react'

import {
  generateOccasionRecommendations,
  type FashionOccasion,
  type PaletteSeason,
  type PaletteGarment,
  type OccasionRecommendation,
  type OccasionRecommendationResponse,
} from '../services/api'

type OccasionStylistPanelProps = {
  disabled?: boolean
  onApply: (recommendation: OccasionRecommendation) => void
}

const OCCASIONS: {
  value: FashionOccasion
  label: string
  icon: string
}[] = [
  { value: 'wedding', label: 'Wedding', icon: '💍' },
  { value: 'party', label: 'Party', icon: '🎉' },
  { value: 'office', label: 'Office', icon: '💼' },
  { value: 'beach', label: 'Beach', icon: '🏖️' },
  { value: 'date', label: 'Date Night', icon: '❤️' },
  { value: 'casual', label: 'Casual', icon: '👕' },
  { value: 'evening', label: 'Evening', icon: '🌙' },
  { value: 'winter', label: 'Winter Outing', icon: '❄️' },
  { value: 'formal', label: 'Formal Event', icon: '✨' },
]

export default function OccasionStylistPanel({
  disabled = false,
  onApply,
}: OccasionStylistPanelProps) {
  const [occasion, setOccasion] =
    useState<FashionOccasion>('wedding')

  const [season, setSeason] =
    useState<PaletteSeason | ''>('')

  const [garment, setGarment] =
    useState<PaletteGarment | ''>('')

  const [description, setDescription] = useState('')

  const [result, setResult] =
    useState<OccasionRecommendationResponse | null>(null)

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [variation, setVariation] = useState(0)
  const [appliedId, setAppliedId] = useState('')

  const isDisabled = disabled || isLoading

  function clearResults() {
    setResult(null)
    setError('')
    setVariation(0)
    setAppliedId('')
  }

  async function handleGenerate(regenerate = false) {
    if (isDisabled) return

    const nextVariation = regenerate
      ? variation + 1
      : 0

    setIsLoading(true)
    setError('')
    setAppliedId('')

    try {
      const response =
        await generateOccasionRecommendations({
          occasion,
          description,
          garment: garment || undefined,
          season: season || undefined,
          variation: nextVariation,
        })

      setResult(response)
      setVariation(nextVariation)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to generate occasion recommendations.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  function handleApply(
    recommendation: OccasionRecommendation
  ) {
    onApply(recommendation)
    setAppliedId(recommendation.id)
  }

  return (
    <div className="studio-ai-panel">

      <div className="studio-ai-heading">
        <span className="studio-ai-icon" aria-hidden="true">
          ✨
        </span>

        <div>
          <h3>AI Occasion Stylist</h3>
          <p>
            Discover personalized fashion designs
            for every occasion.
          </p>
        </div>
      </div>

      <p>
        <strong>Select your occasion</strong>
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '8px',
          margin: '12px 0',
        }}
      >
        {OCCASIONS.map((item) => (
          <button
            key={item.value}
            type="button"
            disabled={isDisabled}
            aria-pressed={occasion === item.value}
            onClick={() => {
              setOccasion(item.value)
              clearResults()
            }}
            style={{
              padding: '12px 6px',
              borderRadius: '10px',
              border:
                occasion === item.value
                  ? '2px solid #a53d78'
                  : '1px solid rgba(128,128,128,0.35)',
              background:
                occasion === item.value
                  ? 'rgba(165,61,120,0.12)'
                  : 'transparent',
              color: 'inherit',
              cursor: isDisabled ? 'default' : 'pointer',
            }}
          >
            <span
              style={{
                display: 'block',
                fontSize: '24px',
                marginBottom: '5px',
              }}
              aria-hidden="true"
            >
              {item.icon}
            </span>

            {item.label}
          </button>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gap: '12px',
          margin: '16px 0',
        }}
      >
        <label htmlFor="occasion-season">
          Season
        </label>

        <select
          id="occasion-season"
          value={season}
          disabled={isDisabled}
          onChange={(event) => {
            setSeason(
              event.target.value as PaletteSeason | ''
            )
            clearResults()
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

        <label htmlFor="occasion-garment">
          Preferred garment
        </label>

        <select
          id="occasion-garment"
          value={garment}
          disabled={isDisabled}
          onChange={(event) => {
            setGarment(
              event.target.value as PaletteGarment | ''
            )
            clearResults()
          }}
          style={{
            padding: '12px',
            borderRadius: '8px',
            width: '100%',
          }}
        >
          <option value="">Recommend for me</option>
          <option value="Dress">Dress</option>
          <option value="Jacket">Jacket</option>
          <option value="Shirt">Shirt</option>
          <option value="Skirt">Skirt</option>
          <option value="Pants">Pants</option>
        </select>

        <label htmlFor="occasion-description">
          Design preferences (optional)
        </label>

        <textarea
          id="occasion-description"
          value={description}
          disabled={isDisabled}
          maxLength={1000}
          rows={3}
          placeholder="Elegant red silk dress with long sleeves"
          onChange={(event) => {
            setDescription(event.target.value)
            clearResults()
          }}
          style={{
            padding: '12px',
            borderRadius: '8px',
            width: '100%',
            boxSizing: 'border-box',
            resize: 'vertical',
          }}
        />

        <p className="suggestion-hint">
          {description.length}/1000 characters
        </p>
      </div>

      <button
        type="button"
        className="suggestion-button"
        disabled={isDisabled}
        onClick={() => handleGenerate()}
      >
        {isLoading
          ? 'Generating recommendations...'
          : '✨ Generate Occasion Recommendations'}
      </button>

      {error && (
        <p className="design-error" role="alert">
          {error}
        </p>
      )}

      {result && (
        <div
          style={{
            display: 'grid',
            gap: '16px',
            marginTop: '20px',
          }}
        >
          <p className="suggestion-hint" role="status">
            {result.total_recommendations} recommendations
            for {result.occasion_name}
            {' · '}
            {result.season}
          </p>

          {result.recommendations.map((recommendation) => (
            <div
              key={recommendation.id}
              style={{
                border:
                  appliedId === recommendation.id
                    ? '2px solid #22c55e'
                    : '1px solid rgba(128,128,128,0.3)',
                borderRadius: '12px',
                padding: '16px',
              }}
            >
              <h4 style={{ margin: '0 0 12px' }}>
                {recommendation.name}
              </h4>

              <div
                style={{
                  height: '75px',
                  borderRadius: '8px',
                  backgroundColor: recommendation.color,
                  border: '1px solid rgba(128,128,128,0.3)',
                }}
                aria-label={`Recommended color ${recommendation.color}`}
              />

              <p className="suggestion-hint">
                {recommendation.color}
                {' · '}
                {recommendation.palette_name}
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '10px',
                  margin: '16px 0',
                }}
              >
                <span>
                  <strong>Garment:</strong>{' '}
                  {recommendation.garment}
                </span>

                <span>
                  <strong>Fabric:</strong>{' '}
                  {recommendation.fabric}
                </span>

                <span>
                  <strong>Pattern:</strong>{' '}
                  {recommendation.pattern}
                </span>

                <span>
                  <strong>Fit:</strong>{' '}
                  {recommendation.fit}
                </span>

                <span>
                  <strong>Sleeves:</strong>{' '}
                  {['Skirt', 'Pants'].includes(
                    recommendation.garment
                  )
                    ? 'Not applicable'
                    : recommendation.sleeve_length}
                </span>
              </div>

              <p>{recommendation.description}</p>

              <p className="suggestion-hint">
                <strong>Styling tip:</strong>{' '}
                {recommendation.styling_tip}
              </p>

              <p className="suggestion-hint">
                <strong>Fabric care:</strong>{' '}
                {recommendation.care_instructions}
              </p>

              <button
                type="button"
                className="reset-button"
                disabled={isDisabled}
                style={{
                  width: '100%',
                  marginTop: '12px',
                }}
                onClick={() => handleApply(recommendation)}
              >
                {appliedId === recommendation.id
                  ? '✓ Applied to 3D Studio'
                  : '✨ Apply to 3D Studio'}
              </button>
            </div>
          ))}

          <button
            type="button"
            className="reset-button"
            disabled={isDisabled}
            onClick={() => handleGenerate(true)}
          >
            🔄 Regenerate Recommendations
          </button>
        </div>
      )}
    </div>
  )
}
