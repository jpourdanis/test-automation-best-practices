import React from 'react'
import logo from './logo.svg'
import './App.css'
import { useTranslation, Trans } from 'react-i18next'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { ColorPicker } from './ColorPicker'
import { ConfirmDialog } from './ConfirmDialog'
import { type Color, apiClient, readableOn } from '@color-app/shared'

const SEEDED_NAMES = new Set(['Red', 'Turquoise', 'Yellow'])

/** An error to show, kept as a translation key so it follows the selected language. */
interface Message {
  key: string
  values?: Record<string, string | number>
  /** Fills {{name}} with the color's label in the current language. */
  color?: string
  /** The API's own wording. It is English, so only the English UI shows it. */
  serverText?: string
}

const App = () => {
  const { t, i18n } = useTranslation()

  const [colors, setColors] = React.useState<Color[]>([])
  const [backgroundColor, setBackgroundColor] = React.useState('#1abc9c')
  const [activeName, setActiveName] = React.useState<string | null>(null)
  const [error, setError] = React.useState<Message | null>(null)
  const [listState, setListState] = React.useState<'loading' | 'loaded' | 'failed'>('loading')

  const [pickerOpen, setPickerOpen] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [pickerError, setPickerError] = React.useState<Message | null>(null)

  const [editTarget, setEditTarget] = React.useState<Color | null>(null)
  // The selection can change while a save is in flight, so the save reads it from here.
  const activeNameRef = React.useRef(activeName)
  React.useEffect(() => {
    activeNameRef.current = activeName
  }, [activeName])

  // Edits saved while a color was still loading, keyed by the name that was requested.
  const editedRef = React.useRef(new Map<string, Color>())
  // Only the reply to the latest click may change the selection or report an error.
  const selectionRef = React.useRef(0)
  const requestedRef = React.useRef('')

  const [confirmTarget, setConfirmTarget] = React.useState<Color | null>(null)
  const [deleting, setDeleting] = React.useState(false)
  const [deleteError, setDeleteError] = React.useState<Message | null>(null)

  // Only the latest load may fill the list; adding a color makes one still on its way stale.
  const loadRef = React.useRef(0)
  const loadColors = React.useCallback(() => {
    const request = ++loadRef.current
    return apiClient
      .getColors()
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`)
        return res.json()
      })
      .then((data: Color[]) => {
        if (request !== loadRef.current) return
        if (Array.isArray(data) && data.length > 0) {
          setColors(data)
          setBackgroundColor(data[0].hex)
          setActiveName(data[0].name)
        }
        setListState('loaded')
      })
      .catch(() => {
        if (request !== loadRef.current) return
        setError({ key: 'errors.loadColors' })
        setListState('failed')
      })
  }, [])

  React.useEffect(() => {
    void loadColors()
  }, [loadColors])

  const retryLoad = () => {
    setError(null)
    setListState('loading')
    void loadColors()
  }

  // Keep <html lang> aligned with the active i18n locale on mount/reload, not only on manual dropdown changes.
  React.useEffect(() => {
    if (i18n.resolvedLanguage) {
      document.documentElement.lang = i18n.resolvedLanguage
    }
  }, [i18n.resolvedLanguage])

  const changeLanguage = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const lang = e.target.value
    i18n.changeLanguage(lang)
    document.documentElement.lang = lang
  }

  const handleColorClick = async (colorName: string) => {
    setError(null)
    editedRef.current.delete(colorName)
    const request = ++selectionRef.current
    requestedRef.current = colorName
    const select = (color: Color) => {
      setBackgroundColor(color.hex)
      setActiveName(color.name)
    }
    try {
      const res = await apiClient.getColor(colorName)
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`)
      const data = await res.json()
      if (request !== selectionRef.current) return
      // An edit saved since the click makes this answer stale.
      const edited = editedRef.current.get(colorName)
      if (edited) select(edited)
      else if (data?.hex) select(data)
    } catch {
      if (request !== selectionRef.current) return
      const edited = editedRef.current.get(colorName)
      if (edited) select(edited)
      else setError({ key: 'errors.loadColor', color: colorName })
    }
  }

  const handleAddColor = async ({ name, hex }: { name: string; hex: string }) => {
    setSaving(true)
    setPickerError(null)
    try {
      const res = await apiClient.createColor({ name, hex })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (res.status === 409) setPickerError({ key: 'errors.conflict', values: { name }, serverText: data.error })
        else if (res.status === 429) setPickerError({ key: 'errors.rateLimit' })
        else if (res.status >= 500) setPickerError({ key: 'errors.server' })
        else setPickerError({ key: 'errors.requestFailed', values: { status: res.status }, serverText: data.error })
        return
      }
      const list = await fetchColors()
      loadRef.current++
      selectionRef.current++
      setColors((current) => list ?? [...current.filter((c) => c.name !== data.name), data])
      setListState('loaded')
      setError(null)
      setBackgroundColor(data.hex)
      setActiveName(data.name)
      setPickerOpen(false)
    } catch {
      setPickerError({ key: 'errors.network' })
    } finally {
      setSaving(false)
    }
  }

  // Reloads the list after an edit; returns null if it can't, so the caller can fall back.
  const fetchColors = async (): Promise<Color[] | null> => {
    try {
      const res = await apiClient.getColors()
      if (!res.ok) return null
      const data = await res.json()
      return Array.isArray(data) ? data : null
    } catch {
      return null
    }
  }

  const closePicker = () => {
    setPickerOpen(false)
    setEditTarget(null)
    setPickerError(null)
  }

  // A color that is gone: drop a reply still on its way, and select one that exists.
  const dropColor = (name: string, list: Color[]) => {
    const requested = requestedRef.current
    if ((editedRef.current.get(requested)?.name ?? requested) === name) selectionRef.current++
    if (activeNameRef.current !== name) return
    if (list.length > 0) {
      setBackgroundColor(list[0].hex)
      setActiveName(list[0].name)
    } else {
      setActiveName(null)
    }
  }

  const handleEditColor = async ({ name, hex }: { name: string; hex: string }) => {
    if (!editTarget) return
    const target = editTarget
    if (name === target.name && hex.toLowerCase() === target.hex.toLowerCase()) {
      closePicker()
      return
    }
    setSaving(true)
    setPickerError(null)
    setError(null)
    try {
      const res = await apiClient.updateColor(target.name, { name, hex })
      // If a successful response can't be read, what was submitted is what got saved.
      const data = await res.json().catch(() => (res.ok ? { name, hex } : {}))
      if (res.ok) {
        // Earlier renames that ended at this color now end at its new values.
        editedRef.current.forEach((color, requested) => {
          if (color.name === target.name) editedRef.current.set(requested, data)
        })
        editedRef.current.set(target.name, data)
        const list = await fetchColors()
        setColors((current) => list ?? current.map((c) => (c.name === target.name ? data : c)))
        if (activeNameRef.current === target.name) {
          setBackgroundColor(data.hex)
          setActiveName(data.name)
        }
        closePicker()
      } else if (res.status === 404) {
        setPickerError({ key: 'errors.notFound', color: target.name })
        const list = await fetchColors()
        if (list) {
          setColors(list)
          dropColor(target.name, list)
        }
      } else if (res.status === 409) {
        setPickerError({ key: 'errors.conflict', values: { name } })
      } else if (res.status === 429) {
        setPickerError({ key: 'errors.rateLimit' })
      } else if (res.status >= 500) {
        setPickerError({ key: 'errors.server' })
      } else {
        setPickerError({ key: 'errors.requestFailed', values: { status: res.status }, serverText: data.error })
      }
    } catch {
      setPickerError({ key: 'errors.network' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteColor = async () => {
    if (!confirmTarget) return
    const target = confirmTarget
    setDeleting(true)
    setError(null)
    setDeleteError(null)
    try {
      const res = await apiClient.deleteColor(target.name)
      const data = await res.json().catch(() => ({}))
      // Failures are shown in the confirmation: the page is hidden behind the dialogs.
      if (res.status === 404) {
        setDeleteError({ key: 'errors.notFound', color: target.name })
        const list = await fetchColors()
        if (list) {
          setColors(list)
          dropColor(target.name, list)
        }
        return
      }
      if (!res.ok) {
        if (res.status === 429) setDeleteError({ key: 'errors.rateLimit' })
        else if (res.status >= 500) setDeleteError({ key: 'errors.server' })
        else setDeleteError({ key: 'errors.deleteFailed', color: target.name, serverText: data.error })
        return
      }
      const list = (await fetchColors()) ?? colors.filter((c) => c.name !== target.name)
      setColors(list)
      dropColor(target.name, list)
      setConfirmTarget(null)
      closePicker()
    } catch {
      setDeleteError({ key: 'errors.deleteNetwork' })
    } finally {
      setDeleting(false)
    }
  }

  const baseLabelFor = (name: string): string => {
    // Only the default colors, spelled exactly as seeded, have translated labels.
    if (!SEEDED_NAMES.has(name)) return name
    const translated = t(`colors.${name.toLowerCase()}`, { defaultValue: '' })
    return translated || name
  }

  // Group colors by their rendered base label (case-insensitive) so we can detect collisions,
  // e.g. seeded "Red" translated to "Rojo" in Spanish alongside a custom color literally named "Rojo".
  const labelGroups = new Map<string, Color[]>()
  for (const color of colors) {
    const key = baseLabelFor(color.name).toLowerCase()
    const group = labelGroups.get(key)
    if (group) group.push(color)
    else labelGroups.set(key, [color])
  }

  // Returns the user-facing label for a color. When multiple colors share the same display label,
  // append the hex code (and the original stored name if their hex values also match) so visible chips,
  // ARIA labels, and delete confirmation dialogs remain unambiguous.
  const labelFor = (c: Pick<Color, 'name'> & Partial<Pick<Color, 'hex'>>): string => {
    const base = baseLabelFor(c.name)
    const group = labelGroups.get(base.toLowerCase())
    if (!group || group.length <= 1) return base
    const resolvedHex = c.hex ?? group.find((item) => item.name === c.name)?.hex
    if (!resolvedHex) return `${base} (${c.name})`
    const hexCollides = group.filter((item) => item.hex.toLowerCase() === resolvedHex.toLowerCase()).length > 1
    return hexCollides ? `${base} (${c.name}, ${resolvedHex})` : `${base} (${resolvedHex})`
  }

  const say = (message: Message | null): string | null => {
    if (!message) return null
    const { key, values, color, serverText } = message
    if (serverText && i18n.resolvedLanguage === 'en') return serverText
    return t(key, { ...values, ...(color && { name: labelFor({ name: color }) }) })
  }

  const textColor = readableOn(backgroundColor)

  return (
    <div className='App'>
      {/* A dialog is open: keep focus and clicks off the page behind it. */}
      <main inert={pickerOpen || editTarget !== null}>
        <header className='App-header' style={{ backgroundColor, color: textColor }}>
          <div className='language-selector'>
            <select
              data-testid='language-select'
              aria-label={t('languageSelector')}
              value={i18n.resolvedLanguage}
              onChange={changeLanguage}
            >
              <option value='en'>English</option>
              <option value='es'>Español</option>
              <option value='el'>Ελληνικά</option>
            </select>
          </div>

          <img src={logo} className='App-logo' alt='logo' />
          <h1>{t('title')}</h1>

          {error && (
            <div data-testid='error-banner' className='error-message' role='alert'>
              {say(error)}
              {listState === 'failed' && (
                <button data-testid='retry' type='button' className='btn-retry' onClick={retryLoad}>
                  {t('retry')}
                </button>
              )}
            </div>
          )}

          <p>
            <Trans i18nKey='instructions'>
              Edit <code>src/App.js</code> and save to reload.
            </Trans>
          </p>

          <a className='App-link' href='https://reactjs.org' target='_blank' rel='noopener noreferrer'>
            {t('learnReact')}
          </a>

          <span aria-live='polite' className='current-color'>
            {t('currentColor')} {backgroundColor}
          </span>

          <div className='btn-group-colors'>
            {listState === 'loading' && <output>{t('loading')}</output>}
            {listState === 'loaded' && colors.length === 0 && <output>{t('empty')}</output>}
            {colors.map((c) => (
              <span
                data-testid='color-chip'
                key={c.name}
                className={`color-chip${activeName === c.name ? ' is-active' : ''}`}
              >
                <button
                  data-testid='color-chip-apply'
                  onClick={() => handleColorClick(c.name)}
                  aria-label={`${t('changeColor')} ${labelFor(c)}`}
                  aria-pressed={activeName === c.name}
                  title={c.hex}
                  className='chip-main'
                >
                  <span className='swatch' style={{ background: c.hex }} />
                  {labelFor(c)}
                </button>
                <button
                  data-testid='color-chip-edit'
                  className='chip-edit'
                  // One save at a time: a second editor would be closed by the first one's reply.
                  disabled={saving}
                  onClick={() => {
                    setPickerError(null)
                    setEditTarget(c)
                  }}
                  aria-label={`${t('edit')}: ${labelFor(c)}`}
                  title={`${t('edit')}: ${labelFor(c)}`}
                >
                  <svg aria-hidden='true' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor'>
                    <path
                      strokeWidth='2.2'
                      strokeLinejoin='round'
                      d='M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z'
                    />
                  </svg>
                </button>
              </span>
            ))}
            <button
              data-testid='add-color'
              className='btn-add'
              disabled={saving}
              onClick={() => {
                setPickerError(null)
                setPickerOpen(true)
              }}
              aria-label={t('add')}
            >
              {t('add')}
            </button>
          </div>
        </header>
      </main>

      {(pickerOpen || editTarget) && (
        <ColorPicker
          // A new target must start from its own values, not the previous draft.
          key={editTarget?.name ?? ''}
          initial={editTarget ?? undefined}
          existingNames={colors.map((c) => c.name)}
          saving={saving}
          serverError={say(pickerError)}
          onClearError={() => setPickerError(null)}
          onConfirm={editTarget ? handleEditColor : handleAddColor}
          onCancel={() => {
            if (!saving) closePicker()
          }}
          onDelete={editTarget ? () => setConfirmTarget(editTarget) : undefined}
          // The confirmation opens on top, so cancelling it returns here with the draft intact.
          covered={confirmTarget !== null}
        />
      )}

      {confirmTarget && (
        <ConfirmDialog
          title={t('confirmTitle')}
          body={<Trans i18nKey='confirmBody' values={{ name: labelFor(confirmTarget) }} components={{ b: <b /> }} />}
          swatch={confirmTarget.hex}
          confirmLabel={deleting ? t('deleting') : t('delete')}
          cancelLabel={t('cancel')}
          busy={deleting}
          error={say(deleteError)}
          onConfirm={handleDeleteColor}
          onCancel={() => {
            if (deleting) return
            setConfirmTarget(null)
            setDeleteError(null)
          }}
        />
      )}

      <Analytics />
      <SpeedInsights />
    </div>
  )
}

export default App
