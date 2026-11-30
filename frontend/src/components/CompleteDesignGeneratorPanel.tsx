import { useState } from 'react'
import {
  generateCompleteDesign,
  type CompleteDesignResponse,
  type CompleteDesignRecommendation,
} from '../services/api'

type CompleteDesignGeneratorPanelProps = {
  disabled?: boolean
  onApply: (design: CompleteDesignRecommendation) => void
}

const EXAMPLE_PROMPTS = [
  {
    label: 'Evening Dress',
    prompt:
      'Elegant burgundy silk evening dress with long sleeves, floral pattern, slim fit and medium size',
  },
  {
    label: 'Beach Vacation',
    prompt:
      'Create a stylish outfit for a summer beach vacation',
  },
  {
    label: 'Leather Jacket',
    prompt:
      'Black leather oversized jacket with long sleeves and XL size',
  },
  {
    label: 'Office Wear',
    prompt:
      'White cotton shirt with stripes and short sleeves in small size',
  },
  {
    label: 'Casual Outfit',
    prompt:
      'Blue denim pants with relaxed fit and large size',
  },
]

export default function CompleteDesignGeneratorPanel({
  disabled = false,
  onApply,
}: CompleteDesignGeneratorPanelProps) {
  const [prompt, setPrompt] = useState('')
  const [result, setResult] =
    useState<CompleteDesignResponse | null>(null)

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [variation, setVariation] = useState(0)
  const [selectedId, setSelectedId] = useState('')

  const isDisabled = disabled || isLoading

  function handlePromptChange(value: string) {
    setPrompt(value)
    setResult(null)
    setError('')
    setVariation(0)
    setSelectedId('')
  }

  async function handleGenerate(regenerate = false) {
    if (isDisabled) return

    if (!prompt.trim()) {
      setError('Please describe your dream outfit.')
      return
    }

    const nextVariation = regenerate
      ? variation + 1
      : 0

    setIsLoading(true)
    setError('')

    try {
      const response = await generateCompleteDesign({
        description: prompt,
        variation: nextVariation,
      })

      setResult(response)
      setVariation(nextVariation)
      setSelectedId('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to generate designs. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  const uniqueDesigns = (result?.designs ?? []).filter(
    (design, index, designs) =>
      designs.findIndex(
        (item) =>
          item.garment === design.garment &&
          item.color.toLowerCase() ===
            design.color.toLowerCase() &&
          item.fabric === design.fabric &&
          item.pattern === design.pattern &&
          item.size === design.size &&
          item.fit === design.fit &&
          item.sleeve_length === design.sleeve_length
      ) === index
  )

  const detectedPreferences = Object.entries(
    result?.detected_preferences ?? {}
  ).filter(([, value]) => value !== null)

  const selectedDesign = uniqueDesigns.find(
    (design) => design.id === selectedId
  )

  return (
    <div className="studio-ai-panel">
      <div className="studio-ai-heading">
        <span className="studio-ai-icon">✨</span>
        <h3>AI Complete Design Generator</h3>
      </div>

      <p>
        Transform your imagination into a complete
        fashion design using natural language.
      </p>

      <label htmlFor="complete-design-prompt">
        Describe your dream outfit
      </label>

      <textarea
        id="complete-design-prompt"
        value={prompt}
        disabled={isDisabled}
        maxLength={1000}
        rows={5}
        placeholder="Example: Elegant burgundy silk evening dress with long sleeves..."
        onChange={(event) =>
          handlePromptChange(event.target.value)
        }
        style={{
          width: '100%',
          boxSizing: 'border-box',
          padding: '12px',
          borderRadius: '10px',
          border: '1px solid #d1d5db',
          resize: 'vertical',
          marginTop: '8px',
        }}
      />

      <p className="suggestion-hint">
        {prompt.length}/1000 characters
      </p>

      <p>
        <strong>Try an example</strong>
      </p>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '16px',
        }}
      >
        {EXAMPLE_PROMPTS.map((example) => (
          <button
            key={example.label}
            type="button"
            className="reset-button"
            disabled={isDisabled}
            onClick={() =>
              handlePromptChange(example.prompt)
            }
          >
            {example.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="suggestion-button"
        disabled={isDisabled || !prompt.trim()}
        onClick={() => handleGenerate()}
      >
        {isLoading
          ? 'Generating your designs...'
          : '✨ Generate Complete Designs'}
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
          aria-live="polite"
        >
          <div>
            <h4>Design Analysis</h4>

            <p>
              <strong>Occasion:</strong>{' '}
              {result.occasion}
            </p>

            <p>
              <strong>Season:</strong>{' '}
              {result.season}
            </p>

            <p>
              <strong>Style:</strong>{' '}
              {result.style}
            </p>
          </div>

          {detectedPreferences.length > 0 && (
            <div
              style={{
                border: '1px solid #d1d5db',
                borderRadius: '12px',
                padding: '14px',
              }}
            >
              <h4>Detected Preferences</h4>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(2, minmax(0, 1fr))',
                  gap: '10px',
                }}
              >
                {detectedPreferences.map(
                  ([key, value]) => (
                    <div key={key}>
                      <small
                        style={{
                          textTransform: 'capitalize',
                        }}
                      >
                        {key.replaceAll('_', ' ')}
                      </small>

                      <div>
                        <strong>{value}</strong>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          <h4>
            Generated Designs ({uniqueDesigns.length})
          </h4>

          {uniqueDesigns.length < result.total_designs && (
            <p className="suggestion-hint">
              Identical garment configurations have
              been combined to avoid duplicate designs.
            </p>
          )}

          {uniqueDesigns.map((design) => {
            const isSelected =
              selectedId === design.id

            return (
              <div
                key={design.id}
                style={{
                  border: isSelected
                    ? '2px solid #a855f7'
                    : '1px solid #d1d5db',
                  borderRadius: '14px',
                  padding: '16px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      width: '56px',
                      height: '56px',
                      backgroundColor: design.color,
                      borderRadius: '12px',
                      border: '1px solid #d1d5db',
                      flexShrink: 0,
                    }}
                  />

                  <div>
                    <h4 style={{ margin: 0 }}>
                      {design.name}
                    </h4>

                    <small>{design.color}</small>
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      'repeat(2, minmax(0, 1fr))',
                    gap: '12px',
                    marginTop: '16px',
                  }}
                >
                  <div>
                    <small>Garment</small>
                    <div><strong>{design.garment}</strong></div>
                  </div>

                  <div>
                    <small>Fabric</small>
                    <div><strong>{design.fabric}</strong></div>
                  </div>

                  <div>
                    <small>Pattern</small>
                    <div><strong>{design.pattern}</strong></div>
                  </div>

                  <div>
                    <small>Size</small>
                    <div><strong>{design.size}</strong></div>
                  </div>

                  <div>
                    <small>Fit</small>
                    <div><strong>{design.fit}</strong></div>
                  </div>

                  {design.garment !== 'Skirt' &&
                    design.garment !== 'Pants' && (
                      <div>
                        <small>Sleeves</small>
                        <div>
                          <strong>
                            {design.sleeve_length}
                          </strong>
                        </div>
                      </div>
                    )}
                </div>

                <p style={{ marginTop: '16px' }}>
                  {design.description}
                </p>

                <p>
                  <strong>💡 Styling Tip:</strong>{' '}
                  {design.styling_tip}
                </p>

                <p>
                  <strong>Care Instructions:</strong>{' '}
                  {design.care_instructions}
                </p>

                <button
                  type="button"
                  className="suggestion-button"
                  disabled={isDisabled}
                  aria-pressed={isSelected}
                  onClick={() => {
                    onApply(design)
                    setSelectedId(design.id)
                  }}
                  style={{
                    width: '100%',
                    marginTop: '12px',
                  }}
                >
                  {isSelected
                    ? '✓ Applied to 3D Studio'
                    : '✨ Apply to 3D Studio'}
                </button>
              </div>
            )
          })}

          {selectedDesign && (
            <p className="suggestion-hint">
              Last applied design: {selectedDesign.name}
            </p>
          )}

          <button
            type="button"
            className="reset-button"
            disabled={isDisabled}
            onClick={() => handleGenerate(true)}
          >
            🔄 Regenerate Designs
          </button>
        </div>
      )}
    </div>
  )
}
