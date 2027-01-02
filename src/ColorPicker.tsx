import React, { useState, useRef, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { hslToRgb, rgbToHex, hexToRgb, rgbToHsl, readableOn, STRICT_NAME_REGEX } from '@color-app/shared'
import { useDialogFocus, useFocusTrap } from './useDialogFocus'

// ---------- color wheel pixel painter (canvas-specific, web only) ----------
export function paintWheelPixel(img: ImageData, i: number, dx: number, dy: number, dist: number, r: number): void {
  if (dist > r) {
    img.data[i + 3] = 0
    return
  }
  let angle = (Math.atan2(dy, dx) * 180) / Math.PI
  if (angle < 0) angle += 360
  const s = Math.min(1, dist / r)
  const [rr, gg, bb] = hslToRgb(angle, s, 0.5)
  img.data[i] = rr
  img.data[i + 1] = gg
  img.data[i + 2] = bb
  const a = dist > r - 1 ? r - dist : 1
  img.data[i + 3] = Math.max(0, Math.min(255, a * 255))
}

// ---------- Color Wheel canvas ----------
interface ColorWheelProps {
  readonly hue: number
  readonly sat: number
  readonly onChange: (hue: number, sat: number) => void
  readonly size?: number
  readonly disabled?: boolean
}

function ColorWheel({ hue, sat, onChange, size = 220, disabled = false }: ColorWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dragging = useRef(false)

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const dpr = globalThis.devicePixelRatio || 1
    const px = size * dpr
    c.width = px
    c.height = px
    c.style.width = size + 'px'
    c.style.height = size + 'px'
    const r = px / 2
    const img = ctx.createImageData(px, px)
    for (let y = 0; y < px; y++) {
      for (let x = 0; x < px; x++) {
        const dx = x - r,
          dy = y - r
        const dist = Math.hypot(dx, dy)
        const i = (y * px + x) * 4
        paintWheelPixel(img, i, dx, dy, dist, r)
      }
    }
    ctx.putImageData(img, 0, 0)
  }, [size])

  const handlePoint = useCallback(
    (clientX: number, clientY: number) => {
      const c = canvasRef.current
      if (!c) return
      const rect = c.getBoundingClientRect()
      const r = size / 2
      const x = clientX - rect.left - r
      const y = clientY - rect.top - r
      let dist = Math.hypot(x, y)
      if (dist > r) dist = r
      let angle = (Math.atan2(y, x) * 180) / Math.PI
      if (angle < 0) angle += 360
      onChange(angle, Math.min(1, dist / r))
    },
    [onChange, size]
  )

  const onDown = (e: React.MouseEvent | React.TouchEvent) => {
    if (disabled) return
    dragging.current = true
    const t = 'touches' in e ? e.touches[0] : e
    handlePoint(t.clientX, t.clientY)
  }

  useEffect(() => {
    if (disabled) {
      dragging.current = false
      return
    }
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!dragging.current) return
      const t = 'touches' in e ? e.touches[0] : e
      handlePoint(t.clientX, t.clientY)
    }
    const onUp = () => {
      dragging.current = false
    }
    globalThis.addEventListener('mousemove', onMove)
    globalThis.addEventListener('mouseup', onUp)
    globalThis.addEventListener('touchmove', onMove, { passive: false })
    globalThis.addEventListener('touchend', onUp)
    return () => {
      globalThis.removeEventListener('mousemove', onMove)
      globalThis.removeEventListener('mouseup', onUp)
      globalThis.removeEventListener('touchmove', onMove)
      globalThis.removeEventListener('touchend', onUp)
    }
  }, [handlePoint, disabled])

  const r = size / 2
  const rad = (hue * Math.PI) / 180
  const cx = r + Math.cos(rad) * sat * r
  const cy = r + Math.sin(rad) * sat * r

  return (
    <div className='wheel-wrap' style={{ width: size, height: size }}>
      <canvas
        data-testid='color-wheel'
        ref={canvasRef}
        onMouseDown={onDown}
        onTouchStart={onDown}
        className='wheel-canvas'
      />
      <div className='wheel-cursor' style={{ left: cx, top: cy }} />
    </div>
  )
}

// ---------- ColorPicker modal ----------
export interface ColorPickerProps {
  readonly existingNames: string[]
  readonly saving: boolean
  readonly serverError: string | null
  readonly onClearError: () => void
  readonly onConfirm: (color: { readonly name: string; readonly hex: string }) => void
  readonly onCancel: () => void
  /** The saved color being edited; omit to add a new one. */
  readonly initial?: { readonly name: string; readonly hex: string }
  /** Shows "Delete color"; omit where there is nothing to delete. */
  readonly onDelete?: () => void
  /** True while another dialog is on top: ignore input until it closes. */
  readonly covered?: boolean
}

/** Starting wheel position and lightness: the edited color's, or the add-flow default. */
function initialHsl(hex?: string): [number, number, number] {
  const rgb = hex ? hexToRgb(hex) : null
  return rgb ? rgbToHsl(...rgb) : [210, 0.8, 0.5]
}

export function ColorPicker({
  existingNames,
  saving,
  serverError,
  onClearError,
  onConfirm,
  onCancel,
  initial,
  onDelete,
  covered = false
}: ColorPickerProps) {
  const { t } = useTranslation()
  const [startHue, startSat, startLight] = initialHsl(initial?.hex)
  const [hue, setHue] = useState(startHue)
  const [sat, setSat] = useState(startSat)
  const [light, setLight] = useState(startLight)
  const [colorTouched, setColorTouched] = useState(false)
  const [hexDraft, setHexDraft] = useState<string | null>(null)
  const [name, setName] = useState(initial?.name ?? '')
  const [nameError, setNameError] = useState('')
  const [wheelSize, setWheelSize] = useState(220)
  const leftRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = leftRef.current
    if (!el) return
    const compute = () => {
      const w = el.clientWidth || 220
      setWheelSize(Math.max(160, Math.min(260, Math.floor(w))))
    }
    compute()
    if (typeof ResizeObserver === 'undefined') {
      globalThis.addEventListener('resize', compute)
      return () => globalThis.removeEventListener('resize', compute)
    } else {
      const ro = new ResizeObserver(compute)
      ro.observe(el)
      return () => ro.disconnect()
    }
  }, [])

  const [r, g, b] = hslToRgb(hue, sat, light)
  // Keep the stored hex until the user picks a color, so editing only the name never shifts it.
  const hex = initial && !colorTouched ? initial.hex : rgbToHex(r, g, b)

  // The hex field shows the computed color unless the user has typed something
  // that is not (yet) a valid hex; that draft is kept until it parses or the
  // wheel/slider picks a new color. Derived during render instead of syncing
  // state from an effect.
  const hexInput = hexDraft ?? hex
  const hexError = hexDraft === null ? '' : t('colorPicker.errors.hexFormat')

  const onWheelChange = (h: number, s: number) => {
    setHue(h)
    setSat(s)
    setHexDraft(null)
    setColorTouched(true)
  }

  const onHexChange = (v: string) => {
    const rgb = hexToRgb(v.startsWith('#') ? v : '#' + v)
    if (rgb) {
      const [h, s, l] = rgbToHsl(...rgb)
      setHue(h)
      setSat(s)
      setLight(l)
      setHexDraft(null)
      setColorTouched(true)
    } else {
      setHexDraft(v)
    }
  }

  useEffect(() => {
    if (serverError) onClearError()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, hex, hexDraft])

  const submit = () => {
    if (saving) return
    const n = name.trim().normalize('NFC')
    if (!n) {
      setNameError(t('colorPicker.errors.nameRequired'))
      return
    }
    if (!STRICT_NAME_REGEX.test(n)) {
      setNameError(t('colorPicker.errors.nameInvalid'))
      return
    }
    if (
      existingNames.some(
        (e) =>
          e.normalize('NFC') !== initial?.name.normalize('NFC') && e.normalize('NFC').toLowerCase() === n.toLowerCase()
      )
    ) {
      setNameError(t('colorPicker.errors.nameDuplicate', { name: n }))
      return
    }
    if (hexError) return
    onConfirm({ name: n, hex })
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !covered && !saving) onCancel()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onCancel, covered, saving])

  const dialogRef = useRef<HTMLDialogElement>(null)
  useDialogFocus(dialogRef, '.btn-add')
  useFocusTrap(dialogRef, !covered)

  const submitLabel = t(initial ? 'colorPicker.save' : 'colorPicker.addColor')

  const gradRgbMid = hslToRgb(hue, sat, 0.5)
  const sliderBg = `linear-gradient(to right, #000 0%, rgb(${gradRgbMid.join(',')}) 50%, #fff 100%)`

  return (
    <div data-testid='picker-backdrop' className='picker-backdrop' inert={covered}>
      <button
        type='button'
        className='picker-backdrop-dismiss'
        aria-hidden='true'
        tabIndex={-1}
        disabled={saving}
        onClick={onCancel}
      />
      <dialog
        data-testid='color-picker'
        ref={dialogRef}
        tabIndex={-1}
        className='picker-card'
        aria-label={t(initial ? 'colorPicker.editAriaLabel' : 'colorPicker.dialogAriaLabel')}
        open
      >
        <div className='picker-head'>
          <h2 data-testid='picker-title'>{t(initial ? 'colorPicker.editTitle' : 'colorPicker.title')}</h2>
          <button
            data-testid='picker-close'
            type='button'
            className='picker-x'
            onClick={onCancel}
            disabled={saving}
            aria-label={t('colorPicker.closeAriaLabel')}
          >
            ×
          </button>
        </div>

        <div className='picker-body'>
          <div className='picker-left' ref={leftRef}>
            <ColorWheel hue={hue} sat={sat} onChange={onWheelChange} size={wheelSize} disabled={saving} />
            <div className='slider-row'>
              <span className='slider-label'>{t('colorPicker.lightnessLabel')}</span>
              <input
                data-testid='picker-lightness'
                type='range'
                min='0'
                max='100'
                value={Math.round(light * 100)}
                onChange={(e) => {
                  setLight(Number(e.target.value) / 100)
                  setHexDraft(null)
                  setColorTouched(true)
                }}
                style={{ background: sliderBg }}
                className='lightness-slider'
                aria-label={t('colorPicker.lightnessLabel')}
                disabled={saving}
              />
            </div>
          </div>

          <div className='picker-right'>
            <div className='preview' style={{ background: hex, color: readableOn(hex) }}>
              <span data-testid='picker-preview-hex' className='preview-hex'>
                {hex.toUpperCase()}
              </span>
            </div>

            <label className='field'>
              <span>{t('colorPicker.nameLabel')}</span>
              <input
                data-testid='picker-name'
                type='text'
                value={name}
                placeholder={t('colorPicker.namePlaceholder')}
                onChange={(e) => {
                  setName(e.target.value)
                  setNameError('')
                }}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
                maxLength={24}
                aria-invalid={!!nameError}
                disabled={saving}
              />
              {nameError && (
                <em data-testid='picker-field-error' className='err'>
                  {nameError}
                </em>
              )}
            </label>

            <label className='field'>
              <span>{t('colorPicker.hexLabel')}</span>
              <input
                data-testid='picker-hex'
                type='text'
                value={hexInput}
                onChange={(e) => onHexChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
                spellCheck={false}
                aria-invalid={!!hexError}
                disabled={saving}
              />
              {hexError && (
                <em data-testid='picker-field-error' className='err'>
                  {hexError}
                </em>
              )}
            </label>
          </div>
        </div>

        {/* Outside the scrolling body, so the buttons are on screen as soon as the dialog opens. */}
        <div className='picker-foot'>
          <div className='picker-actions'>
            {onDelete && (
              <button
                data-testid='picker-delete'
                type='button'
                className='btn-danger picker-delete'
                onClick={onDelete}
                disabled={saving}
              >
                {t('colorPicker.delete')}
              </button>
            )}
            <button
              data-testid='picker-cancel'
              type='button'
              className='btn-ghost'
              onClick={onCancel}
              disabled={saving}
            >
              {t('colorPicker.cancel')}
            </button>
            <button
              data-testid='picker-submit'
              type='button'
              className='btn-primary'
              onClick={submit}
              disabled={saving}
            >
              {saving ? t('colorPicker.saving') : submitLabel}
            </button>
          </div>

          {serverError && (
            <div data-testid='picker-server-error' className='server-error' role='alert'>
              <span className='server-error-icon' aria-hidden='true'>
                !
              </span>
              <span>{serverError}</span>
            </div>
          )}
        </div>
      </dialog>
    </div>
  )
}
