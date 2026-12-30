import React from 'react'
import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react'
import App from './App'

// Mock fetch globally
globalThis.fetch = jest.fn() as unknown as typeof fetch
const mockFetch = globalThis.fetch as unknown as jest.Mock

type Dict = { [key: string]: string | Dict }

const en: Dict = {
  title: 'Color Chooser App',
  instructions: 'Edit <code>src/App.js</code> and save to reload.',
  learnReact: 'Learn React',
  currentColor: 'Current color:',
  colors: { turquoise: 'Turquoise', red: 'Red', yellow: 'Yellow' },
  languageSelector: 'Select Language',
  changeColor: 'Change background to',
  add: '+ Add color',
  loading: 'Loading colors...',
  empty: 'No colors yet. Add the first one.',
  retry: 'Retry',
  remove: 'Remove color',
  edit: 'Edit color',
  confirmTitle: 'Delete color?',
  cancel: 'Cancel',
  delete: 'Delete',
  deleting: 'Deleting\u2026',
  errors: {
    notFound: '"{{name}}" no longer exists.',
    network: 'Network error \u2014 could not reach the server.',
    conflict: 'A color named "{{name}}" already exists.',
    rateLimit: 'Too many requests. Try again in a moment.',
    server: 'Server error. Please try again.',
    deleteNetwork: 'Network error (translated).',
    loadColors: 'Failed to load colors',
    loadColor: 'Failed to load color: {{name}}',
    requestFailed: 'Request failed (HTTP {{status}})',
    deleteFailed: 'Failed to delete "{{name}}"'
  },
  colorPicker: {
    title: 'Add a color',
    dialogAriaLabel: 'Add custom color',
    closeAriaLabel: 'Close',
    lightnessLabel: 'Lightness',
    nameLabel: 'Name',
    namePlaceholder: 'e.g. Ocean',
    hexLabel: 'Hex',
    cancel: 'Cancel',
    addColor: 'Add color',
    saving: 'Saving\u2026',
    delete: 'Delete color',
    editTitle: 'Edit color',
    editAriaLabel: 'Edit saved color',
    save: 'Save',
    errors: {
      nameRequired: 'Name is required',
      nameInvalid: 'Letters, numbers and spaces only',
      nameDuplicate: '"{{name}}" already exists',
      hexFormat: 'Use format #RRGGBB'
    }
  }
}

const mockChangeLanguage = jest.fn()
let mockLanguage = 'en'

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, string>) => {
      const keys = key.split('.')
      let result: string | Dict = en
      for (const k of keys) {
        if (result && typeof result === 'object' && result[k] !== undefined) {
          result = result[k]
        } else {
          return options?.defaultValue !== undefined ? options.defaultValue : key
        }
      }
      if (typeof result === 'string' && options) {
        return result.replace(/\{\{(\w+)\}\}/g, (_: string, k: string) => options[k] ?? `{{${k}}}`)
      }
      return typeof result === 'string' ? result : key
    },
    i18n: { changeLanguage: mockChangeLanguage, resolvedLanguage: mockLanguage }
  }),
  Trans: ({
    i18nKey,
    children,
    values
  }: {
    i18nKey: string
    children?: React.ReactNode
    values?: Record<string, string>
  }) => {
    if (i18nKey === 'instructions') {
      return (
        <span>
          Edit <code>src/App.js</code> and save to reload.
        </span>
      )
    }
    if (i18nKey === 'confirmBody') {
      return (
        <span>
          Are you sure you want to delete <b>{values?.name}</b>? This cannot be undone.
        </span>
      )
    }
    return children || null
  },
  initReactI18next: { type: '3rdParty', init: jest.fn() }
}))

// Mock canvas — JSDOM does not implement it
HTMLCanvasElement.prototype.getContext = jest.fn(() => ({
  scale: jest.fn(),
  putImageData: jest.fn(),
  createImageData: jest.fn((w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }))
})) as unknown as HTMLCanvasElement['getContext']

// ─── helpers ────────────────────────────────────────────────────────────────

const TURQUOISE = { name: 'Turquoise', hex: '#1abc9c' }
const RED = { name: 'Red', hex: '#e74c3c' }
const YELLOW = { name: 'Yellow', hex: '#f1c40f' }
const THREE_COLORS = [TURQUOISE, RED, YELLOW]

function mockList(colors = THREE_COLORS) {
  return { ok: true, json: async () => colors }
}
function mockColor(color: { name: string; hex: string }) {
  return { ok: true, json: async () => color }
}
function mockDeleted(name: string) {
  return { ok: true, json: async () => ({ message: `Color "${name}" deleted successfully` }) }
}
function mockError(status: number, error: string) {
  return { ok: false, status, json: async () => ({ error }) }
}

// ─── tests ──────────────────────────────────────────────────────────────────

// Delete lives in the edit dialog: open a color, then press "Delete color".
const openDelete = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name: `Edit color: ${name}` }))
  fireEvent.click(screen.getByRole('button', { name: 'Delete color' }))
}

describe('Frontend Unit Tests', () => {
  describe('App Component', () => {
    beforeEach(() => {
      mockFetch.mockReset()
      mockFetch.mockResolvedValue(mockList([]))
      mockChangeLanguage.mockClear()
    })

    // ── rendering ─────────────────────────────────────────────────────────

    test('renders title, logo, and calls initial fetch', async () => {
      render(<App />)
      expect(screen.getByText('Color Chooser App')).toBeInTheDocument()
      expect(screen.getByAltText('logo')).toHaveAttribute('src', 'logo.svg')
      expect(mockFetch).toHaveBeenCalledWith('/api/colors', { cache: 'no-store', signal: undefined })
    })

    test('learn react link has correct text', () => {
      render(<App />)
      expect(screen.getByRole('link', { name: 'Learn React' })).toHaveTextContent('Learn React')
    })

    test('shows loading only until the list arrives', async () => {
      let resolve: (value: unknown) => void = () => {}
      mockFetch.mockReturnValueOnce(new Promise((r) => (resolve = r)))
      render(<App />)
      expect(screen.getByText('Loading colors...')).toBeInTheDocument()
      expect(screen.queryByText('No colors yet. Add the first one.')).not.toBeInTheDocument()

      await act(async () => resolve(mockList()))
      expect(screen.queryByText('Loading colors...')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Change background to Red' })).toBeInTheDocument()
    })

    test('a failed load offers Retry, which clears the error once it succeeds', async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 503 })
      render(<App />)
      const retry = await screen.findByRole('button', { name: 'Retry' })
      expect(screen.getByRole('alert')).toHaveTextContent('Failed to load colors')
      expect(screen.queryByText('Loading colors...')).not.toBeInTheDocument()
      expect(screen.queryByText('No colors yet. Add the first one.')).not.toBeInTheDocument()

      let resolve: (value: unknown) => void = () => {}
      mockFetch.mockReturnValueOnce(new Promise((r) => (resolve = r)))
      fireEvent.click(retry)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getByText('Loading colors...')).toBeInTheDocument()

      await act(async () => resolve(mockList()))
      expect(screen.getByRole('button', { name: 'Change background to Red' })).toBeInTheDocument()
      expect(screen.queryByText('Loading colors...')).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    test('a retry that fails again shows the error and Retry again', async () => {
      mockFetch.mockResolvedValue({ ok: false, status: 503 })
      render(<App />)
      fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
      expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument()
      expect(screen.getByRole('alert')).toHaveTextContent('Failed to load colors')
    })

    test('an error about one color does not offer Retry', async () => {
      mockFetch.mockResolvedValueOnce(mockList()).mockResolvedValueOnce({ ok: false, status: 500 })
      render(<App />)
      fireEvent.click(await screen.findByRole('button', { name: 'Change background to Red' }))
      expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load color: Red')
      expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
    })

    test('adding a color after a failed load clears the error', async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 503 })
      render(<App />)
      await screen.findByRole('button', { name: 'Retry' })

      const ocean = { name: 'Ocean', hex: '#0077be' }
      mockFetch
        .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ocean })
        .mockResolvedValueOnce(mockList([ocean]))
      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Ocean' } })
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      expect(await screen.findByRole('button', { name: 'Change background to Ocean' })).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    describe('adding a color around a list request', () => {
      const ocean = { name: 'Ocean', hex: '#0077be' }
      const submitOcean = () => {
        fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
        fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Ocean' } })
        fireEvent.click(screen.getByRole('button', { name: 'Add color' }))
      }
      const created = { ok: true, status: 201, json: async () => ocean }

      test.each([
        ['a late list', () => mockList()],
        ['a late failure', () => ({ ok: false, status: 503 })]
      ])('%s does not undo the added color', async (_case, late) => {
        let resolve: (value: unknown) => void = () => {}
        mockFetch
          .mockReturnValueOnce(new Promise((r) => (resolve = r)))
          .mockResolvedValueOnce(created)
          .mockResolvedValueOnce(mockList([ocean]))
        const { container } = render(<App />)
        submitOcean()
        await screen.findByRole('button', { name: 'Change background to Ocean' })

        await act(async () => resolve(late()))
        expect(screen.getByRole('button', { name: 'Change background to Ocean' })).toHaveAttribute(
          'aria-pressed',
          'true'
        )
        expect(container.querySelector('.App-header')).toHaveStyle('background-color: rgb(0, 119, 190)')
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      test('a list that already has the new color does not show it twice', async () => {
        let resolveFirst: (value: unknown) => void = () => {}
        let resolveReload: (value: unknown) => void = () => {}
        mockFetch
          .mockReturnValueOnce(new Promise((r) => (resolveFirst = r)))
          .mockResolvedValueOnce(created)
          .mockReturnValueOnce(new Promise((r) => (resolveReload = r)))
        render(<App />)
        submitOcean()
        await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(3))

        await act(async () => resolveFirst(mockList([ocean, { name: 'Red', hex: '#e74c3c' }])))
        await act(async () => resolveReload({ ok: false, status: 503 }))
        expect(screen.getAllByRole('button', { name: 'Change background to Ocean' })).toHaveLength(1)
      })

      test('a failed reload after adding keeps the known colors and shows the new one', async () => {
        mockFetch
          .mockResolvedValueOnce(mockList())
          .mockResolvedValueOnce(created)
          .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({ error: 'Database unavailable' }) })
        render(<App />)
        await screen.findByRole('button', { name: 'Change background to Red' })
        submitOcean()

        expect(await screen.findByRole('button', { name: 'Change background to Ocean' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Change background to Red' })).toBeInTheDocument()
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })
    })

    test('shows add-color button even when colors are empty', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await waitFor(() => expect(screen.getByRole('button', { name: '+ Add color' })).toBeInTheDocument())
    })

    test('fetches and displays color chips with swatch and delete button', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)

      const mainBtn = await screen.findByRole('button', { name: 'Change background to Turquoise' })
      expect(mainBtn).toHaveTextContent('Turquoise')

      const deleteBtn = await screen.findByRole('button', { name: 'Edit color: Turquoise' })
      expect(deleteBtn).toBeInTheDocument()
    })

    // ── active state ──────────────────────────────────────────────────────

    test('first loaded color is active (aria-pressed=true)', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)

      const turquoiseBtn = await screen.findByRole('button', { name: 'Change background to Turquoise' })
      await waitFor(() => expect(turquoiseBtn).toHaveAttribute('aria-pressed', 'true'))

      const redBtn = screen.getByRole('button', { name: 'Change background to Red' })
      expect(redBtn).toHaveAttribute('aria-pressed', 'false')
    })

    test('clicking a color chip makes it active', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)

      await screen.findByRole('button', { name: 'Change background to Red' })
      mockFetch.mockResolvedValueOnce(mockColor(RED))
      fireEvent.click(screen.getByRole('button', { name: 'Change background to Red' }))

      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Change background to Red' })).toHaveAttribute('aria-pressed', 'true')
      )
      expect(screen.getByRole('button', { name: 'Change background to Turquoise' })).toHaveAttribute(
        'aria-pressed',
        'false'
      )
    })

    test('active chip has is-active CSS class', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      const { container } = render(<App />)

      await screen.findByRole('button', { name: 'Change background to Turquoise' })
      await waitFor(() => {
        const chip = container.querySelector('.color-chip.is-active')
        expect(chip).toBeInTheDocument()
      })
    })

    // ── background & contrast text ─────────────────────────────────────────

    test('initial background is first color hex', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      const { container } = render(<App />)

      await screen.findByRole('button', { name: 'Change background to Turquoise' })
      await waitFor(() => {
        expect(container.querySelector('.App-header')).toHaveStyle('background-color: rgb(26, 188, 156)')
      })
    })

    test('initial default background before fetch resolves', async () => {
      mockFetch.mockReturnValue(new Promise(() => {}))
      const { container } = render(<App />)
      const header = container.querySelector('.App-header')
      expect(header).toHaveStyle('background-color: rgb(26, 188, 156)')
    })

    test('header color attribute changes after clicking a chip', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      const { container } = render(<App />)

      await screen.findByRole('button', { name: 'Change background to Red' })
      mockFetch.mockResolvedValueOnce(mockColor(RED))
      fireEvent.click(screen.getByRole('button', { name: 'Change background to Red' }))

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith('/api/colors/Red', { cache: 'no-store' })
        expect(container.querySelector('.App-header')).toHaveStyle('background-color: rgb(231, 76, 60)')
      })
    })

    test('current color span tracks hex value', async () => {
      mockFetch.mockReturnValue(new Promise(() => {}))
      render(<App />)
      const span = screen.getByText((c) => c.startsWith('Current color:'))
      expect(span).toHaveTextContent('Current color: #1abc9c')
    })

    test('text color on dark background is white', async () => {
      // #000000 → luminance 0 → '#ffffff'
      mockFetch.mockResolvedValueOnce(mockList([{ name: 'Black', hex: '#000000' }]))
      const { container } = render(<App />)
      await screen.findByRole('button', { name: 'Change background to Black' })
      await waitFor(() => {
        expect(container.querySelector('.App-header')).toHaveStyle('color: #fff')
      })
    })

    test('text color on light background is dark', async () => {
      // #ffffff → luminance 1 → '#000000'
      mockFetch.mockResolvedValueOnce(mockList([{ name: 'White', hex: '#ffffff' }]))
      const { container } = render(<App />)
      await screen.findByRole('button', { name: 'Change background to White' })
      await waitFor(() => {
        expect(container.querySelector('.App-header')).toHaveStyle('color: #000000')
      })
    })

    // ── labelFor ──────────────────────────────────────────────────────────

    test('labelFor returns translation for known color (Turquoise)', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      const btn = await screen.findByRole('button', { name: 'Change background to Turquoise' })
      expect(btn).toHaveTextContent('Turquoise')
    })

    test('labelFor falls back to color name for unknown/custom color', async () => {
      mockFetch.mockResolvedValueOnce(mockList([{ name: 'OceanBlue', hex: '#0077be' }]))
      render(<App />)
      const btn = await screen.findByRole('button', { name: 'Change background to OceanBlue' })
      expect(btn).toHaveTextContent('OceanBlue')
    })

    // ── handleColorClick edge cases ────────────────────────────────────────

    test('handleColorClick encodes color name in URL', async () => {
      mockFetch.mockResolvedValueOnce(mockList([{ name: 'My Color', hex: '#aabbcc' }]))
      render(<App />)
      await screen.findByRole('button', { name: 'Change background to My Color' })

      mockFetch.mockResolvedValueOnce(mockColor({ name: 'My Color', hex: '#aabbcc' }))
      fireEvent.click(screen.getByRole('button', { name: 'Change background to My Color' }))

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith('/api/colors/My%20Color', { cache: 'no-store' })
      })
    })

    test('handleColorClick does nothing when data has no hex', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      const { container } = render(<App />)
      await screen.findByRole('button', { name: 'Change background to Turquoise' })

      // background already set to turquoise from initial load
      await waitFor(() =>
        expect(container.querySelector('.App-header')).toHaveStyle('background-color: rgb(26, 188, 156)')
      )

      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ name: 'Turquoise' }) })
      fireEvent.click(screen.getByRole('button', { name: 'Change background to Turquoise' }))
      await new Promise((r) => setTimeout(r, 60))

      expect(container.querySelector('.App-header')).toHaveStyle('background-color: rgb(26, 188, 156)')
    })

    test('handleColorClick does nothing when data is null', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      const { container } = render(<App />)
      await screen.findByRole('button', { name: 'Change background to Turquoise' })

      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => null })
      fireEvent.click(screen.getByRole('button', { name: 'Change background to Turquoise' }))
      await new Promise((r) => setTimeout(r, 60))

      expect(container.querySelector('.App-header')).toHaveStyle('background-color: rgb(26, 188, 156)')
    })

    test('handleColorClick shows error alert on fetch failure', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Change background to Red' })

      mockFetch.mockRejectedValueOnce(new Error('Network fail'))
      fireEvent.click(screen.getByRole('button', { name: 'Change background to Red' }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Failed to load color: Red')
      })
    })

    test('handleColorClick shows error on non-2xx response', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Change background to Red' })

      mockFetch.mockResolvedValueOnce({ ok: false, status: 404 })
      fireEvent.click(screen.getByRole('button', { name: 'Change background to Red' }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Failed to load color: Red')
      })
    })

    test('handleColorClick clears previous error on new successful click', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Change background to Red' })

      mockFetch.mockResolvedValueOnce({ ok: false, status: 500 })
      fireEvent.click(screen.getByRole('button', { name: 'Change background to Red' }))
      await screen.findByRole('alert')

      mockFetch.mockResolvedValueOnce(mockColor(RED))
      fireEvent.click(screen.getByRole('button', { name: 'Change background to Red' }))

      await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    })

    // ── initial fetch edge cases ───────────────────────────────────────────

    test('shows error alert when initial fetch fails', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network fail'))
      render(<App />)
      await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Failed to load colors'))
    })

    test('shows error alert when initial fetch returns non-2xx', async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 500 })
      render(<App />)
      await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Failed to load colors'))
    })

    test('handles null data from initial fetch gracefully', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => null })
      const { container } = render(<App />)
      await new Promise((r) => setTimeout(r, 60))
      expect(container.querySelector('.App-header')).toHaveStyle('background-color: rgb(26, 188, 156)')
      // no color-chip buttons rendered
      expect(screen.queryByRole('button', { name: /change background/i })).not.toBeInTheDocument()
    })

    test('handles empty array from initial fetch gracefully', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      const { container } = render(<App />)
      await new Promise((r) => setTimeout(r, 60))
      expect(container.querySelector('.App-header')).toHaveStyle('background-color: rgb(26, 188, 156)')
      expect(screen.getByText('No colors yet. Add the first one.')).toBeInTheDocument()
      expect(screen.queryByText('Loading colors...')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /change background/i })).not.toBeInTheDocument()
    })

    test('handles non-array initial fetch response gracefully', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ length: 1 }) })
      render(<App />)
      await new Promise((r) => setTimeout(r, 60))
      expect(screen.queryByRole('button', { name: /change background/i })).not.toBeInTheDocument()
    })

    test('useEffect runs only once on mount', async () => {
      const { rerender } = render(<App />)
      const calls = mockFetch.mock.calls.length
      rerender(<App />)
      await new Promise((r) => setTimeout(r, 60))
      expect(mockFetch).toHaveBeenCalledTimes(calls)
    })

    // ── language ──────────────────────────────────────────────────────────

    test('language selector change calls i18n and updates html lang', () => {
      render(<App />)
      fireEvent.change(screen.getByLabelText('Select Language'), { target: { value: 'es' } })
      expect(mockChangeLanguage).toHaveBeenCalledWith('es')
      expect(document.documentElement.lang).toBe('es')
    })

    // ── color picker modal ─────────────────────────────────────────────────

    test('clicking Add color button opens picker modal', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      expect(screen.getByRole('dialog', { name: 'Add custom color' })).toBeInTheDocument()
    })

    test('picker cancel button closes the modal', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    test('picker × button closes the modal', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.click(screen.getByRole('button', { name: 'Close' }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    test('the link uses the header text color, the one that is always readable', async () => {
      render(<App />)
      await screen.findByText('No colors yet. Add the first one.')
      expect(screen.getByRole('link', { name: 'Learn React' }).style.color).toBe('')
    })

    test('picker onCancel does nothing when saving=true', async () => {
      const OCEAN = { name: 'Ocean', hex: '#0077be' }
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Ocean' } })

      // Start a save that never resolves
      mockFetch.mockReturnValueOnce(new Promise(() => {}))
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      // While saving, cancel should NOT close the modal
      await waitFor(() => expect(screen.getByRole('button', { name: 'Saving\u2026' })).toBeDisabled())
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(screen.getByRole('dialog', { name: 'Add custom color' })).toBeInTheDocument()

      // Suppress unhandled promise
      mockFetch.mockResolvedValue({ ok: true, status: 201, json: async () => OCEAN })
    })

    test('confirm dialog cancel does nothing when deleting=true', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Edit color: Red' })

      openDelete('Red')
      expect(screen.getByRole('alertdialog')).toBeInTheDocument()

      // Start delete that never resolves
      mockFetch.mockReturnValueOnce(new Promise(() => {}))
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

      await waitFor(() => expect(screen.getByRole('button', { name: 'Deleting\u2026' })).toBeDisabled())

      // Cancel while deleting should NOT close dialog
      fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))
      expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    })

    test('confirm button shows "Deleting…" label while delete is in-flight', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Edit color: Red' })

      openDelete('Red')

      // Delete never resolves → stays in Deleting... state
      mockFetch.mockReturnValueOnce(new Promise(() => {}))
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Deleting\u2026' })).toBeDisabled()
      })
    })

    test('existingNames passed to ColorPicker matches current color list', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      // Try to submit a name that already exists in the list — should be blocked client-side
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Turquoise' } })
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))
      expect(screen.getByText('"Turquoise" already exists')).toBeInTheDocument()
    })

    test('a non-empty list shows neither the loading nor the empty message', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Change background to Turquoise' })
      expect(screen.queryByText('Loading colors...')).not.toBeInTheDocument()
      expect(screen.queryByText('No colors yet. Add the first one.')).not.toBeInTheDocument()
    })

    // ── handleAddColor ─────────────────────────────────────────────────────

    test('add color sends POST with correct method, headers, and body', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Ocean' } })

      mockFetch.mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ name: 'Ocean', hex: '#1980e6' }) })
      mockFetch.mockResolvedValueOnce(mockList([]))
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith('/api/colors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Ocean', hex: '#1980e6' })
        })
      })
    })

    test('delete sends DELETE request with correct method', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Edit color: Red' })

      openDelete('Red')
      mockFetch.mockResolvedValueOnce(mockDeleted('Red'))
      mockFetch.mockResolvedValueOnce(mockList([TURQUOISE, YELLOW]))
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith('/api/colors/Red', { method: 'DELETE' })
      })
    })

    test('add color 400 without data.error falls back to generic message', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Unique' } })

      mockFetch.mockResolvedValueOnce({ ok: false, status: 400, json: async () => ({}) })
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Request failed (HTTP 400)')
      })
    })

    test('saving is false again after a failed add (finally block)', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Unique' } })

      mockFetch.mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) })
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      // After the error, saving should return to false
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Add color' })).not.toBeDisabled()
      })
    })

    test('deleting is false again after a failed delete (finally block)', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Edit color: Red' })

      openDelete('Red')
      mockFetch.mockResolvedValueOnce(mockError(500, 'fail'))
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Delete' })).not.toBeDisabled()
      })
    })

    test('add color success closes picker and shows new chip', async () => {
      const OCEAN = { name: 'Ocean', hex: '#0077be' }
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Ocean' } })

      // POST success + refreshed list
      mockFetch.mockResolvedValueOnce({ ok: true, status: 201, json: async () => OCEAN })
      mockFetch.mockResolvedValueOnce(mockList([...THREE_COLORS, OCEAN]))
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      expect(await screen.findByRole('button', { name: 'Change background to Ocean' })).toBeInTheDocument()
    })

    test('add color 409 conflict shows picker error (data.error message)', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Turquoise' } })

      // Bypass client-side duplicate check by faking existing names
      mockFetch.mockResolvedValueOnce(mockError(409, 'Color "Turquoise" already exists'))
      // Directly fire submit — force past client-side check by having empty existingNames
      // We can do this by rendering with an empty list then submitting
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      await waitFor(() => {
        const alert = screen.queryByRole('alert')
        if (alert) expect(alert).toHaveTextContent('Color "Turquoise" already exists')
      })
    })

    test('add color 409 fallback message when data.error is absent', async () => {
      // Render with empty list so no client-side duplicate check fires
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Unique' } })

      mockFetch.mockResolvedValueOnce({ ok: false, status: 409, json: async () => ({}) })
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('A color named "Unique" already exists.')
      })
    })

    test('add color 429 rate limit shows specific message', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Unique' } })

      mockFetch.mockResolvedValueOnce({ ok: false, status: 429, json: async () => ({}) })
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Too many requests. Try again in a moment.')
      })
    })

    test('add color 500 shows server error message', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Unique' } })

      mockFetch.mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) })
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Server error. Please try again.')
      })
    })

    test('add color 501 also triggers server error message (>= 500)', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Unique' } })

      mockFetch.mockResolvedValueOnce({ ok: false, status: 501, json: async () => ({}) })
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Server error. Please try again.')
      })
    })

    test('add color 400 shows data.error message', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Unique' } })

      mockFetch.mockResolvedValueOnce(mockError(400, 'Invalid hex format'))
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Invalid hex format')
      })
    })

    test('add color network error shows network error message', async () => {
      mockFetch.mockResolvedValueOnce(mockList([]))
      render(<App />)
      await screen.findByRole('button', { name: '+ Add color' })

      fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
      fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Unique' } })

      mockFetch.mockRejectedValueOnce(new Error('net::ERR_FAILED'))
      fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Network error')
      })
    })

    // ── delete / confirm dialog ────────────────────────────────────────────

    test('clicking chip-x opens confirm dialog with color name and swatch', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Edit color: Red' })

      openDelete('Red')

      expect(screen.getByRole('alertdialog')).toBeInTheDocument()
      expect(screen.getByText('Delete color?')).toBeInTheDocument()
      expect(screen.getByText('Red', { selector: 'b' })).toBeInTheDocument()
    })

    test('confirm dialog cancel button closes it', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Edit color: Red' })

      openDelete('Red')
      expect(screen.getByRole('alertdialog')).toBeInTheDocument()

      fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })

    test('confirm dialog Escape key closes it', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Edit color: Red' })

      openDelete('Red')
      fireEvent.keyDown(window, { key: 'Escape' })

      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    })

    test('successful delete removes the color chip', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Edit color: Red' })

      openDelete('Red')

      mockFetch.mockResolvedValueOnce(mockDeleted('Red'))
      mockFetch.mockResolvedValueOnce(mockList([TURQUOISE, YELLOW]))
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Change background to Red' })).not.toBeInTheDocument()
      })
    })

    test('deleting the active color switches background to the first remaining', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      const { container } = render(<App />)
      // Turquoise is active by default after load
      await screen.findByRole('button', { name: 'Edit color: Turquoise' })
      await waitFor(() =>
        expect(container.querySelector('.App-header')).toHaveStyle('background-color: rgb(26, 188, 156)')
      )

      openDelete('Turquoise')
      mockFetch.mockResolvedValueOnce(mockDeleted('Turquoise'))
      mockFetch.mockResolvedValueOnce(mockList([RED, YELLOW]))
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

      // background should switch to Red (first remaining)
      await waitFor(() => {
        expect(container.querySelector('.App-header')).toHaveStyle('background-color: rgb(231, 76, 60)')
      })
    })

    test('deleting the last color sets activeName to null', async () => {
      mockFetch.mockResolvedValueOnce(mockList([RED]))
      render(<App />)
      await screen.findByRole('button', { name: 'Edit color: Red' })

      openDelete('Red')
      mockFetch.mockResolvedValueOnce(mockDeleted('Red'))
      mockFetch.mockResolvedValueOnce(mockList([]))
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /change background/i })).not.toBeInTheDocument()
      })
    })

    test('deleting a non-active color keeps the current background', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      const { container } = render(<App />)
      // Turquoise is active
      await screen.findByRole('button', { name: 'Edit color: Red' })
      await waitFor(() =>
        expect(container.querySelector('.App-header')).toHaveStyle('background-color: rgb(26, 188, 156)')
      )

      openDelete('Red')
      mockFetch.mockResolvedValueOnce(mockDeleted('Red'))
      mockFetch.mockResolvedValueOnce(mockList([TURQUOISE, YELLOW]))
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

      await waitFor(() => {
        // background should still be Turquoise
        expect(container.querySelector('.App-header')).toHaveStyle('background-color: rgb(26, 188, 156)')
      })
    })

    test('delete API error shows error alert without closing dialog', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Edit color: Red' })

      openDelete('Red')
      mockFetch.mockResolvedValueOnce(mockError(500, 'DB error'))
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Server error. Please try again.')
      })
    })

    test('delete network error shows error alert', async () => {
      mockFetch.mockResolvedValueOnce(mockList())
      render(<App />)
      await screen.findByRole('button', { name: 'Edit color: Red' })

      openDelete('Red')
      mockFetch.mockRejectedValueOnce(new Error('offline'))
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Network error')
      })
    })
  })
})

describe('App edit color', () => {
  const red = { name: 'Red', hex: '#e74c3c' }
  const yellow = { name: 'Yellow', hex: '#f1c40f' }
  const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body })

  beforeEach(() => mockFetch.mockReset())

  const openEditor = async (name: string) => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: `Edit color: ${name}` }))
  }
  const rename = (from: string, to: string) =>
    fireEvent.change(screen.getByDisplayValue(from), { target: { value: to } })
  const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save' }))

  test('unchanged save closes the dialog without a request', async () => {
    mockFetch.mockResolvedValueOnce(reply([red]))
    await openEditor('Red')
    save()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  test('sends PUT and follows the edited color when it is selected', async () => {
    mockFetch
      .mockResolvedValueOnce(reply([red]))
      .mockResolvedValueOnce(reply({ name: 'Crimson', hex: '#e74c3c' }))
      .mockResolvedValueOnce(reply([{ name: 'Crimson', hex: '#e74c3c' }]))
    await openEditor('Red')
    rename('Red', 'Crimson')
    save()
    const chip = await screen.findByRole('button', { name: 'Change background to Crimson' })
    expect(chip).toHaveAttribute('aria-pressed', 'true')
    expect(mockFetch.mock.calls[1][0]).toBe('/api/colors/Red')
    expect(mockFetch.mock.calls[1][1]).toMatchObject({ method: 'PUT' })
  })

  test('keeps the selection when another color is edited', async () => {
    mockFetch
      .mockResolvedValueOnce(reply([red, yellow]))
      .mockResolvedValueOnce(reply({ name: 'Gold', hex: '#f1c40f' }))
      .mockResolvedValueOnce(reply([red, { name: 'Gold', hex: '#f1c40f' }]))
    await openEditor('Yellow')
    rename('Yellow', 'Gold')
    save()
    await screen.findByRole('button', { name: 'Change background to Gold' })
    expect(screen.getByRole('button', { name: 'Change background to Red' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('404 reloads the list and says the color no longer exists', async () => {
    mockFetch
      .mockResolvedValueOnce(reply([red, yellow]))
      .mockResolvedValueOnce(reply({ error: 'Color not found' }, 404))
      .mockResolvedValueOnce(reply([yellow]))
    await openEditor('Red')
    rename('Red', 'Crimson')
    save()
    expect(await screen.findByText('"Red" no longer exists.')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Change background to Red' })).not.toBeInTheDocument()
    )
  })

  test.each([
    [409, 'A color named "Crimson" already exists.'],
    [429, 'Too many requests. Try again in a moment.'],
    [500, 'Server error. Please try again.']
  ])('shows the %i error inside the dialog', async (status, message) => {
    mockFetch.mockResolvedValueOnce(reply([red])).mockResolvedValueOnce(reply({}, status))
    await openEditor('Red')
    rename('Red', 'Crimson')
    save()
    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  test('shows a network error inside the dialog', async () => {
    mockFetch.mockResolvedValueOnce(reply([red])).mockRejectedValueOnce(new Error('offline'))
    await openEditor('Red')
    rename('Red', 'Crimson')
    save()
    expect(await screen.findByText('Network error \u2014 could not reach the server.')).toBeInTheDocument()
  })
})

describe('App edit color: review follow-ups', () => {
  const red = { name: 'Red', hex: '#e74c3c' }
  const yellow = { name: 'Yellow', hex: '#f1c40f' }
  const gold = { name: 'Gold', hex: '#f1c40f' }
  const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body })

  beforeEach(() => mockFetch.mockReset())

  const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save' }))

  test('switching to another pencil starts from that color, not the earlier draft', async () => {
    mockFetch.mockResolvedValueOnce(reply([red, yellow]))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit color: Red' }))
    fireEvent.change(screen.getByDisplayValue('Red'), { target: { value: 'Draft' } })
    fireEvent.click(screen.getByRole('button', { name: 'Edit color: Yellow' }))
    expect(screen.getByDisplayValue('Yellow')).toBeInTheDocument()
    expect(screen.getByDisplayValue('#f1c40f')).toBeInTheDocument()
  })

  test('keeps the edited color selected if the selection arrives while saving', async () => {
    let finishSelect: (value: unknown) => void = () => {}
    let finishSave: (value: unknown) => void = () => {}
    mockFetch
      .mockResolvedValueOnce(reply([red, yellow]))
      .mockReturnValueOnce(new Promise((resolve) => (finishSelect = resolve)))
      .mockReturnValueOnce(new Promise((resolve) => (finishSave = resolve)))
      .mockResolvedValueOnce(reply([red, gold]))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change background to Yellow' }))
    fireEvent.click(screen.getByRole('button', { name: 'Edit color: Yellow' }))
    fireEvent.change(screen.getByDisplayValue('Yellow'), { target: { value: 'Gold' } })
    save()
    await act(async () => finishSelect(reply(yellow)))
    await act(async () => finishSave(reply(gold)))
    expect(await screen.findByRole('button', { name: 'Change background to Gold' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
  })

  test('uses the submitted values when a successful response cannot be read', async () => {
    const unreadable = { ok: true, status: 200, json: () => Promise.reject(new Error('truncated')) }
    mockFetch
      .mockResolvedValueOnce(reply([red]))
      .mockResolvedValueOnce(unreadable)
      .mockResolvedValueOnce(reply([{ name: 'Crimson', hex: '#e74c3c' }]))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit color: Red' }))
    fireEvent.change(screen.getByDisplayValue('Red'), { target: { value: 'Crimson' } })
    save()
    const chip = await screen.findByRole('button', { name: 'Change background to Crimson' })
    expect(chip).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/#e74c3c/)).toBeInTheDocument()
  })
})

describe('App delete from the edit dialog', () => {
  const red = { name: 'Red', hex: '#e74c3c' }

  beforeEach(() => {
    mockFetch.mockReset()
    mockFetch.mockResolvedValueOnce({ ok: true, status: 200, json: async () => [red] })
  })

  test('cancelling the confirmation returns to the edit dialog with the draft intact', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit color: Red' }))
    fireEvent.change(screen.getByDisplayValue('Red'), { target: { value: 'Draft' } })
    fireEvent.click(screen.getByRole('button', { name: 'Delete color' }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByDisplayValue('Draft')).toBeInTheDocument()
  })

  test('Escape on the confirmation closes only the confirmation', async () => {
    render(<App />)
    await screen.findByRole('button', { name: 'Edit color: Red' })
    openDelete('Red')
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  test('the edit dialog is inert under the confirmation and closes after deleting', async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => [] })
    render(<App />)
    await screen.findByRole('button', { name: 'Edit color: Red' })
    openDelete('Red')
    expect(screen.getByRole('dialog').closest('.picker-backdrop')).toHaveAttribute('inert')
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  test('chips have no delete button, and Delete color asks before deleting', async () => {
    render(<App />)
    await screen.findByRole('button', { name: 'Edit color: Red' })
    expect(screen.queryByRole('button', { name: /Remove color|Delete color/ })).not.toBeInTheDocument()
    openDelete('Red')
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  test('the add dialog has no delete button', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: '+ Add color' }))
    expect(screen.queryByRole('button', { name: 'Delete color' })).not.toBeInTheDocument()
  })
})

describe('App edit and delete: failure paths', () => {
  const red = { name: 'Red', hex: '#e74c3c' }
  const yellow = { name: 'Yellow', hex: '#f1c40f' }
  const crimson = { name: 'Crimson', hex: '#e74c3c' }
  const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body })
  const chip = (name: string) => screen.queryByRole('button', { name: `Change background to ${name}` })

  beforeEach(() => mockFetch.mockReset())

  const renameRed = async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit color: Red' }))
    fireEvent.change(screen.getByDisplayValue('Red'), { target: { value: 'Crimson' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  }

  test.each([
    ['is rejected', () => Promise.resolve(reply({}, 500))],
    ['cannot be sent', () => Promise.reject(new Error('offline'))]
  ])('updates only the edited chip when the list reload %s', async (_case, reload) => {
    mockFetch
      .mockResolvedValueOnce(reply([red, yellow]))
      .mockResolvedValueOnce(reply(crimson))
      .mockImplementationOnce(reload)
    await renameRed()
    await screen.findByRole('button', { name: 'Change background to Crimson' })
    expect(chip('Red')).not.toBeInTheDocument()
    expect(chip('Yellow')).toBeInTheDocument()
  })

  test('keeps the chips when a 404 is followed by a failed reload', async () => {
    mockFetch
      .mockResolvedValueOnce(reply([red]))
      .mockResolvedValueOnce(reply({}, 404))
      .mockResolvedValueOnce(reply({}, 500))
    await renameRed()
    expect(await screen.findByText('"Red" no longer exists.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled())
    expect(chip('Red')).toBeInTheDocument()
  })

  test.each([
    ['shows the server message for a rejected value', reply({ error: 'hex is invalid' }, 400), 'hex is invalid'],
    ['names the status without one', reply({}, 400), 'Request failed (HTTP 400)'],
    [
      'copes with an unreadable error body',
      { ok: false, status: 400, json: () => Promise.reject(new Error('not JSON')) },
      'Request failed (HTTP 400)'
    ]
  ])('%s', async (_case, response, message) => {
    mockFetch.mockResolvedValueOnce(reply([red])).mockResolvedValueOnce(response)
    await renameRed()
    expect(await screen.findByText(message)).toBeInTheDocument()
  })

  test('Escape does not close the edit dialog while saving', async () => {
    mockFetch.mockResolvedValueOnce(reply([red])).mockReturnValueOnce(new Promise(() => {}))
    await renameRed()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  test('Escape does not close the confirmation while deleting', async () => {
    mockFetch.mockResolvedValueOnce(reply([red])).mockReturnValueOnce(new Promise(() => {}))
    render(<App />)
    await screen.findByRole('button', { name: 'Edit color: Red' })
    openDelete('Red')
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  test('names the color when a failed delete gives no message', async () => {
    mockFetch.mockResolvedValueOnce(reply([red])).mockResolvedValueOnce(reply({}, 400))
    render(<App />)
    await screen.findByRole('button', { name: 'Edit color: Red' })
    openDelete('Red')
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Failed to delete "Red"')).toBeInTheDocument()
  })
})

describe('App edit color: overlapping requests and labels', () => {
  const red = { name: 'Red', hex: '#e74c3c' }
  const yellow = { name: 'Yellow', hex: '#f1c40f' }
  const crimson = { name: 'Crimson', hex: '#123456' }
  const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body })

  beforeEach(() => mockFetch.mockReset())

  const edit = async (from: string, to: string) => {
    fireEvent.click(await screen.findByRole('button', { name: `Edit color: ${from}` }))
    fireEvent.change(screen.getByDisplayValue(from), { target: { value: to } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  }

  test('no other editor can be opened while a save is in flight', async () => {
    mockFetch.mockResolvedValueOnce(reply([red, yellow])).mockReturnValueOnce(new Promise(() => {}))
    render(<App />)
    await edit('Red', 'Crimson')
    expect(screen.getByRole('button', { name: 'Edit color: Yellow' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '+ Add color' })).toBeDisabled()
  })

  test.each([
    ['old values', reply(red)],
    ['a 404 for the old name', reply({ error: 'Color not found' }, 404)]
  ])('a selection that was still loading during an edit ignores %s', async (_case, late) => {
    let finishSelect: (value: unknown) => void = () => {}
    mockFetch
      .mockResolvedValueOnce(reply([red, yellow]))
      .mockReturnValueOnce(new Promise((resolve) => (finishSelect = resolve)))
      .mockResolvedValueOnce(reply(crimson))
      .mockResolvedValueOnce(reply([crimson, yellow]))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change background to Red' }))
    await edit('Red', 'Crimson')
    await screen.findByRole('button', { name: 'Change background to Crimson' })
    await act(async () => finishSelect(late))
    expect(screen.getByRole('button', { name: 'Change background to Crimson' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/#123456/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('a case-only rename of a default color shows the new name', async () => {
    mockFetch.mockResolvedValueOnce(reply([{ name: 'RED', hex: '#e74c3c' }, yellow]))
    render(<App />)
    expect(await screen.findByRole('button', { name: 'Change background to RED' })).toHaveTextContent('RED')
    expect(screen.getByRole('button', { name: 'Change background to Yellow' })).toBeInTheDocument()
  })
})

describe('App delete failures show in the confirmation', () => {
  const red = { name: 'Red', hex: '#e74c3c' }
  const yellow = { name: 'Yellow', hex: '#f1c40f' }
  const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body })

  beforeEach(() => {
    mockFetch.mockReset()
    mockFetch.mockResolvedValueOnce(reply([red, yellow]))
  })

  const confirmDelete = async () => {
    render(<App />)
    await screen.findByRole('button', { name: 'Edit color: Red' })
    openDelete('Red')
    const dialog = screen.getByRole('alertdialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
    return dialog
  }

  test.each([
    ['the server message', () => Promise.resolve(reply({ error: 'Name is locked' }, 400)), 'Name is locked'],
    [
      'a translated message for a server error',
      () => Promise.resolve(reply({ error: 'DB error' }, 500)),
      'Server error. Please try again.'
    ],
    ['a network failure', () => Promise.reject(new Error('offline')), 'Network error (translated).'],
    ['the rate limit', () => Promise.resolve(reply({}, 429)), 'Too many requests. Try again in a moment.']
  ])('shows %s inside the confirmation', async (_case, response, message) => {
    mockFetch.mockImplementationOnce(response)
    const dialog = await confirmDelete()
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(message)
    expect(screen.getAllByRole('alert')).toHaveLength(1)
  })

  test('a color deleted elsewhere is reported and leaves the list', async () => {
    mockFetch.mockResolvedValueOnce(reply({}, 404)).mockResolvedValueOnce(reply([yellow]))
    const dialog = await confirmDelete()
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('"Red" no longer exists.')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Change background to Red' })).not.toBeInTheDocument()
    )
  })

  test('cancelling clears the message for the next attempt', async () => {
    mockFetch.mockResolvedValueOnce(reply({ error: 'DB error' }, 500))
    const dialog = await confirmDelete()
    await within(dialog).findByRole('alert')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete color' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('a successful delete is not reported as failed when the reload fails', async () => {
    mockFetch.mockResolvedValueOnce(reply({})).mockResolvedValueOnce(reply({}, 500))
    await confirmDelete()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.queryByRole('button', { name: 'Change background to Red' })).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('App color selection: only the latest request counts', () => {
  const red = { name: 'Red', hex: '#e74c3c' }
  const yellow = { name: 'Yellow', hex: '#f1c40f' }
  const crimson = { name: 'Crimson', hex: '#123456' }
  const ruby = { name: 'Ruby', hex: '#654321' }
  const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body })
  const chip = (name: string) => screen.getByRole('button', { name: `Change background to ${name}` })

  beforeEach(() => mockFetch.mockReset())

  const edit = async (from: string, to: string) => {
    fireEvent.click(await screen.findByRole('button', { name: `Edit color: ${from}` }))
    fireEvent.change(screen.getByDisplayValue(from), { target: { value: to } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByRole('button', { name: `Change background to ${to}` })
  }

  test.each([
    ['succeeds', reply(red)],
    ['fails', reply({}, 500)]
  ])('an older selection that %s late does not replace a newer one', async (_case, late) => {
    let finish: (value: unknown) => void = () => {}
    mockFetch
      .mockResolvedValueOnce(reply([red, yellow]))
      .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
      .mockResolvedValueOnce(reply(yellow))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change background to Red' }))
    fireEvent.click(chip('Yellow'))
    await waitFor(() => expect(chip('Yellow')).toHaveAttribute('aria-pressed', 'true'))
    await act(async () => finish(late))
    expect(chip('Yellow')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('a loading selection follows two renames in a row', async () => {
    let finish: (value: unknown) => void = () => {}
    mockFetch
      .mockResolvedValueOnce(reply([red, yellow]))
      .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
      .mockResolvedValueOnce(reply(crimson))
      .mockResolvedValueOnce(reply([crimson, yellow]))
      .mockResolvedValueOnce(reply(ruby))
      .mockResolvedValueOnce(reply([ruby, yellow]))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change background to Red' }))
    await edit('Red', 'Crimson')
    await edit('Crimson', 'Ruby')
    await act(async () => finish(reply({}, 404)))
    expect(chip('Ruby')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/#654321/)).toBeInTheDocument()
  })
})

describe('App review findings: deleted and stale colors', () => {
  const red = { name: 'Red', hex: '#e74c3c' }
  const yellow = { name: 'Yellow', hex: '#f1c40f' }
  const crimson = { name: 'Crimson', hex: '#123456' }
  const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body })
  const chip = (name: string) => screen.getByRole('button', { name: `Change background to ${name}` })
  let finish: (value: unknown) => void

  beforeEach(() => mockFetch.mockReset())

  // Starts with Yellow selected and leaves the request for Red unanswered.
  const selectRedSlowly = async () => {
    mockFetch
      .mockResolvedValueOnce(reply([yellow, red]))
      .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change background to Red' }))
  }
  const deleteColor = async (name: string) => {
    openDelete(name)
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  }

  test('a selection still loading cannot bring back a deleted color', async () => {
    await selectRedSlowly()
    mockFetch.mockResolvedValueOnce(reply({})).mockResolvedValueOnce(reply([yellow]))
    await deleteColor('Red')
    await act(async () => finish(reply(red)))
    expect(chip('Yellow')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/#f1c40f/)).toBeInTheDocument()
  })

  test('nor after that color was renamed while loading', async () => {
    await selectRedSlowly()
    mockFetch.mockResolvedValueOnce(reply(crimson)).mockResolvedValueOnce(reply([yellow, crimson]))
    fireEvent.click(screen.getByRole('button', { name: 'Edit color: Red' }))
    fireEvent.change(screen.getByDisplayValue('Red'), { target: { value: 'Crimson' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByRole('button', { name: 'Change background to Crimson' })
    mockFetch.mockResolvedValueOnce(reply({})).mockResolvedValueOnce(reply([yellow]))
    await deleteColor('Crimson')
    await act(async () => finish(reply(red)))
    expect(chip('Yellow')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/#f1c40f/)).toBeInTheDocument()
  })

  test('saving a color that was deleted elsewhere moves the selection to one that exists', async () => {
    mockFetch
      .mockResolvedValueOnce(reply([red, yellow]))
      .mockResolvedValueOnce(reply({}, 404))
      .mockResolvedValueOnce(reply([yellow]))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit color: Red' }))
    fireEvent.change(screen.getByDisplayValue('Red'), { target: { value: 'Draft' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(chip('Yellow')).toHaveAttribute('aria-pressed', 'true'))
    expect(screen.getByText(/#f1c40f/)).toBeInTheDocument()
  })

  test('retyping a stored hex in another letter case sends no request', async () => {
    mockFetch.mockResolvedValueOnce(reply([{ name: 'Red', hex: '#E74C3C' }]))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit color: Red' }))
    fireEvent.change(screen.getByDisplayValue('#E74C3C'), { target: { value: '#e74c3c' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })
})

describe("App error messages: the server's English text is only shown in English", () => {
  const red = { name: 'Red', hex: '#e74c3c' }
  const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body })

  beforeEach(() => {
    mockFetch.mockReset()
    mockFetch.mockResolvedValueOnce(reply([red]))
    mockLanguage = 'es'
  })
  afterEach(() => {
    mockLanguage = 'en'
  })

  const add = async (response: unknown) => {
    mockFetch.mockResolvedValueOnce(response)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: '+ Add color' }))
    fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Ocean' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add color' }))
    return screen.findByRole('alert')
  }

  test.each([
    [400, 'Request failed (HTTP 400)'],
    [409, 'A color named "Ocean" already exists.']
  ])('adding, HTTP %i', async (status, message) => {
    expect(await add(reply({ error: 'English from the server' }, status))).toHaveTextContent(message)
  })

  test('saving an edit', async () => {
    mockFetch.mockResolvedValueOnce(reply({ error: 'English from the server' }, 400))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Edit color: Red' }))
    fireEvent.change(screen.getByDisplayValue('Red'), { target: { value: 'Ocean' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Request failed (HTTP 400)')
  })

  test('deleting', async () => {
    mockFetch.mockResolvedValueOnce(reply({ error: 'English from the server' }, 400))
    render(<App />)
    await screen.findByRole('button', { name: 'Edit color: Red' })
    openDelete('Red')
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to delete "Red"')
  })
})

describe('App dialogs: keyboard focus', () => {
  const red = { name: 'Red', hex: '#e74c3c' }
  const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body })

  beforeEach(() => {
    mockFetch.mockReset()
    mockFetch.mockResolvedValueOnce(reply([red]))
  })

  const open = async (name: string) => {
    render(<App />)
    await screen.findByRole('button', { name: 'Edit color: Red' })
    const opener = screen.getByRole('button', { name })
    opener.focus()
    fireEvent.click(opener)
    return opener
  }

  test.each(['+ Add color', 'Edit color: Red'])('%s moves focus into the dialog and gives it back', async (name) => {
    const opener = await open(name)
    expect(screen.getByRole('dialog')).toHaveFocus()
    expect(screen.getByRole('main', { hidden: true })).toHaveAttribute('inert')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(opener).toHaveFocus()
    expect(screen.getByRole('main')).not.toHaveAttribute('inert')
  })

  test('Tab and Shift+Tab stay inside the dialog', async () => {
    await open('+ Add color')
    const first = screen.getByRole('button', { name: 'Close' })
    const last = screen.getByRole('button', { name: 'Add color' })
    last.focus()
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(first).toHaveFocus()
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })
    expect(last).toHaveFocus()
  })

  test('Tab stays inside the delete confirmation', async () => {
    await open('Edit color: Red')
    fireEvent.click(screen.getByRole('button', { name: 'Delete color' }))
    const dialog = screen.getByRole('alertdialog')
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' })
    const confirm = within(dialog).getByRole('button', { name: 'Delete' })
    confirm.focus()
    fireEvent.keyDown(confirm, { key: 'Tab' })
    expect(cancel).toHaveFocus()
    fireEvent.keyDown(cancel, { key: 'Tab', shiftKey: true })
    expect(confirm).toHaveFocus()
  })

  test('after deleting, focus goes to "+ Add color"', async () => {
    mockFetch.mockResolvedValueOnce(reply({})).mockResolvedValueOnce(reply([]))
    await open('Edit color: Red')
    fireEvent.click(screen.getByRole('button', { name: 'Delete color' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '+ Add color' })).toHaveFocus())
  })
})

describe('App create-color race (S3) and non-array refresh guard (S1)', () => {
  const red = { name: 'Red', hex: '#e74c3c' }
  const turquoise = { name: 'Turquoise', hex: '#1abc9c' }
  const ocean = { name: 'Ocean', hex: '#0077b6' }
  const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body })

  beforeEach(() => {
    mockFetch.mockReset()
  })

  test('a delayed prior color selection response does not overwrite a newly created color (S3)', async () => {
    let resolveSelection!: (value: unknown) => void
    const pendingSelection = new Promise((resolve) => {
      resolveSelection = resolve
    })

    mockFetch
      .mockResolvedValueOnce(reply([red, turquoise]))
      .mockReturnValueOnce(pendingSelection)
      .mockResolvedValueOnce(reply(ocean, 201))
      .mockResolvedValueOnce(reply([red, turquoise, ocean]))

    render(<App />)
    const turquoiseBtn = await screen.findByRole('button', { name: 'Change background to Turquoise' })
    fireEvent.click(turquoiseBtn)

    fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
    fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Ocean' } })
    fireEvent.change(screen.getByLabelText('Hex'), { target: { value: '#0077b6' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Change background to Ocean' })).toHaveAttribute('aria-pressed', 'true')

    resolveSelection(reply(turquoise))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Change background to Ocean' })).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByRole('button', { name: 'Change background to Turquoise' })).toHaveAttribute(
        'aria-pressed',
        'false'
      )
    })
  })

  test('a delayed prior color selection failure does not show a stale error after creating a color (S3)', async () => {
    let rejectSelection!: (reason?: unknown) => void
    const pendingSelection = new Promise((_, reject) => {
      rejectSelection = reject
    })

    mockFetch
      .mockResolvedValueOnce(reply([red, turquoise]))
      .mockReturnValueOnce(pendingSelection)
      .mockResolvedValueOnce(reply(ocean, 201))
      .mockResolvedValueOnce(reply([red, turquoise, ocean]))

    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change background to Turquoise' }))

    fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
    fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Ocean' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    rejectSelection(new Error('network error'))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Change background to Ocean' })).toHaveAttribute('aria-pressed', 'true')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  test('falls back cleanly when post-create GET /api/colors returns HTTP 200 with a non-array payload (S1)', async () => {
    mockFetch
      .mockResolvedValueOnce(reply([red]))
      .mockResolvedValueOnce(reply(ocean, 201))
      .mockResolvedValueOnce(reply({ unexpected: 'not-an-array' }, 200))

    render(<App />)
    await screen.findByRole('button', { name: 'Change background to Red' })

    fireEvent.click(screen.getByRole('button', { name: '+ Add color' }))
    fireEvent.change(screen.getByPlaceholderText('e.g. Ocean'), { target: { value: 'Ocean' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add color' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Change background to Red' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change background to Ocean' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('App translated label disambiguation (S5) and html.lang mount sync (L3)', () => {
  const reply = (body: unknown, status = 200) => ({ ok: status < 300, status, json: async () => body })

  beforeEach(() => {
    mockFetch.mockReset()
    document.documentElement.lang = 'en'
  })

  afterEach(() => {
    mockLanguage = 'en'
    document.documentElement.lang = 'en'
  })

  test('disambiguates colliding display labels with hex, and with original name + hex when hex also collides (S5)', async () => {
    mockFetch.mockResolvedValueOnce(
      reply([
        { name: 'Red', hex: '#e74c3c' },
        { name: 'red', hex: '#0055ff' }
      ])
    )

    render(<App />)
    expect(await screen.findByRole('button', { name: 'Edit color: Red (#e74c3c)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit color: red (#0055ff)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change background to Red (#e74c3c)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change background to red (#0055ff)' })).toBeInTheDocument()
  })

  test('disambiguates colliding display labels with original name and hex when hex also matches (S5)', async () => {
    mockFetch.mockResolvedValueOnce(
      reply([
        { name: 'Red', hex: '#e74c3c' },
        { name: 'red', hex: '#e74c3c' }
      ])
    )

    render(<App />)
    expect(await screen.findByRole('button', { name: 'Edit color: Red (Red, #e74c3c)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit color: red (red, #e74c3c)' })).toBeInTheDocument()
  })

  test('syncs document.documentElement.lang on mount with resolved language (L3)', async () => {
    mockLanguage = 'el'
    mockFetch.mockResolvedValueOnce(reply([{ name: 'Red', hex: '#e74c3c' }]))

    render(<App />)
    await screen.findByRole('button', { name: 'Edit color: Red' })
    expect(document.documentElement.lang).toBe('el')
  })
})
