import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmDialog } from './ConfirmDialog'

function makeProps(overrides: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) {
  return {
    title: 'Delete color?',
    body: 'Are you sure you want to delete Red?',
    swatch: '#e74c3c',
    confirmLabel: 'Delete',
    cancelLabel: 'Cancel',
    busy: false,
    onConfirm: jest.fn(),
    onCancel: jest.fn(),
    ...overrides
  }
}

describe('Component Tests', () => {
  describe('ConfirmDialog', () => {
    test('renders title, body, and both buttons with type="button"', () => {
      render(<ConfirmDialog {...makeProps()} />)
      expect(screen.getByRole('alertdialog')).toBeInTheDocument()
      expect(screen.getByText('Delete color?')).toBeInTheDocument()
      expect(screen.getByText('Are you sure you want to delete Red?')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Delete' })).toHaveAttribute('type', 'button')
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveAttribute('type', 'button')
    })

    test('exposes only Cancel and Delete as buttons, and nests no button in another', () => {
      render(<ConfirmDialog {...makeProps()} />)
      expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Cancel', 'Delete'])
      expect(document.querySelector('button button')).toBeNull()
    })

    test('moves initial focus to the Cancel button for safe keyboard defaults', () => {
      render(<ConfirmDialog {...makeProps()} />)
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    })

    test('restores focus to the previously focused element on unmount if still connected', () => {
      const trigger = document.createElement('button')
      trigger.textContent = 'Remove color: Red'
      document.body.appendChild(trigger)
      trigger.focus()
      expect(trigger).toHaveFocus()

      const { unmount } = render(<ConfirmDialog {...makeProps()} />)
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()

      unmount()
      expect(trigger).toHaveFocus()
      trigger.remove()
    })

    test('refocuses the Cancel button when leaving the busy state', () => {
      const props = makeProps({ busy: true })
      const { rerender } = render(<ConfirmDialog {...props} />)
      const cancelBtn = screen.getByRole('button', { name: 'Cancel' })
      expect(cancelBtn).toBeDisabled()
      expect(cancelBtn).not.toHaveFocus()

      rerender(<ConfirmDialog {...props} busy={false} />)
      expect(cancelBtn).toHaveFocus()
    })

    test('swatch div has the correct background color', () => {
      render(<ConfirmDialog {...makeProps({ swatch: '#1abc9c' })} />)
      const swatch = document.querySelector('.confirm-icon') as HTMLElement
      expect(swatch.style.background).toBe('rgb(26, 188, 156)')
    })

    test('confirm button calls onConfirm', () => {
      const onConfirm = jest.fn()
      render(<ConfirmDialog {...makeProps({ onConfirm })} />)
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
      expect(onConfirm).toHaveBeenCalledTimes(1)
    })

    test('cancel button calls onCancel', () => {
      const onCancel = jest.fn()
      render(<ConfirmDialog {...makeProps({ onCancel })} />)
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    test('Escape key calls onCancel when not busy', () => {
      const onCancel = jest.fn()
      render(<ConfirmDialog {...makeProps({ onCancel })} />)
      fireEvent.keyDown(globalThis as unknown as Window, { key: 'Escape' })
      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    test('Enter key while focused on Cancel calls onCancel once and does NOT call onConfirm', async () => {
      const user = userEvent.setup()
      const onConfirm = jest.fn()
      const onCancel = jest.fn()
      render(<ConfirmDialog {...makeProps({ onConfirm, onCancel })} />)

      const cancelBtn = screen.getByRole('button', { name: 'Cancel' })
      expect(cancelBtn).toHaveFocus()
      await user.keyboard('{Enter}')

      expect(onCancel).toHaveBeenCalledTimes(1)
      expect(onConfirm).not.toHaveBeenCalled()
    })

    test('Enter key while focused on Delete calls onConfirm once and does NOT call onCancel', async () => {
      const user = userEvent.setup()
      const onConfirm = jest.fn()
      const onCancel = jest.fn()
      render(<ConfirmDialog {...makeProps({ onConfirm, onCancel })} />)

      const confirmBtn = screen.getByRole('button', { name: 'Delete' })
      confirmBtn.focus()
      expect(confirmBtn).toHaveFocus()
      await user.keyboard('{Enter}')

      expect(onConfirm).toHaveBeenCalledTimes(1)
      expect(onCancel).not.toHaveBeenCalled()
    })

    test('Enter key on non-confirm dialog focus does NOT call onConfirm or onCancel', async () => {
      const user = userEvent.setup()
      const onConfirm = jest.fn()
      const onCancel = jest.fn()
      render(<ConfirmDialog {...makeProps({ onConfirm, onCancel })} />)

      const dialog = screen.getByRole('alertdialog')
      dialog.focus()
      expect(dialog).toHaveFocus()
      await user.keyboard('{Enter}')
      fireEvent.keyDown(globalThis as unknown as Window, { key: 'Enter' })

      expect(onConfirm).not.toHaveBeenCalled()
      expect(onCancel).not.toHaveBeenCalled()
    })

    test('Escape key does NOT call onCancel when busy', () => {
      const onCancel = jest.fn()
      render(<ConfirmDialog {...makeProps({ busy: true, onCancel })} />)
      fireEvent.keyDown(globalThis as unknown as Window, { key: 'Escape' })
      expect(onCancel).not.toHaveBeenCalled()
    })

    test('Enter key does NOT call onConfirm or onCancel when busy', async () => {
      const user = userEvent.setup()
      const onConfirm = jest.fn()
      const onCancel = jest.fn()
      render(<ConfirmDialog {...makeProps({ busy: true, onConfirm, onCancel })} />)

      await user.keyboard('{Enter}')
      fireEvent.keyDown(globalThis as unknown as Window, { key: 'Enter' })

      expect(onConfirm).not.toHaveBeenCalled()
      expect(onCancel).not.toHaveBeenCalled()
    })

    test('backdrop click calls onCancel when not busy', () => {
      const onCancel = jest.fn()
      render(<ConfirmDialog {...makeProps({ onCancel })} />)
      fireEvent.click(document.querySelector('.picker-backdrop-dismiss')!)
      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    test('backdrop click does NOT call onCancel when busy', () => {
      const onCancel = jest.fn()
      render(<ConfirmDialog {...makeProps({ busy: true, onCancel })} />)
      fireEvent.click(document.querySelector('.picker-backdrop-dismiss')!)
      expect(onCancel).not.toHaveBeenCalled()
    })

    test('clicking the card itself does NOT call onCancel', () => {
      const onCancel = jest.fn()
      render(<ConfirmDialog {...makeProps({ onCancel })} />)
      fireEvent.click(screen.getByRole('alertdialog'))
      expect(onCancel).not.toHaveBeenCalled()
    })

    test('both buttons are disabled when busy=true', () => {
      render(<ConfirmDialog {...makeProps({ busy: true, confirmLabel: 'Deleting\u2026' })} />)
      expect(screen.getByRole('button', { name: 'Deleting\u2026' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    })

    test('confirmLabel prop is reflected in the button text', () => {
      render(<ConfirmDialog {...makeProps({ confirmLabel: 'Deleting\u2026' })} />)
      expect(screen.getByRole('button', { name: 'Deleting\u2026' })).toBeInTheDocument()
    })

    test('cancelLabel prop is reflected in the button text', () => {
      render(<ConfirmDialog {...makeProps({ cancelLabel: 'No thanks' })} />)
      expect(screen.getByRole('button', { name: 'No thanks' })).toBeInTheDocument()
    })

    test('dialog has correct ARIA attributes', () => {
      render(<ConfirmDialog {...makeProps()} />)
      const dialog = screen.getByRole('alertdialog')
      expect(dialog).toHaveAttribute('aria-modal', 'true')
      expect(dialog).toHaveAttribute('aria-labelledby', 'confirm-title')
      expect(dialog).toHaveAttribute('tabindex', '-1')
    })

    test('removes keydown listener on unmount', () => {
      const onCancel = jest.fn()
      const { unmount } = render(<ConfirmDialog {...makeProps({ onCancel })} />)
      unmount()
      fireEvent.keyDown(globalThis as unknown as Window, { key: 'Escape' })
      expect(onCancel).not.toHaveBeenCalled()
    })

    test('updates Escape handler when busy transitions from false to true', () => {
      const onCancel = jest.fn()
      const props = makeProps({ busy: false, onCancel })
      const { rerender } = render(<ConfirmDialog {...props} />)
      rerender(<ConfirmDialog {...props} busy={true} />)
      fireEvent.keyDown(globalThis as unknown as Window, { key: 'Escape' })
      expect(onCancel).not.toHaveBeenCalled()
    })

    test('title is rendered in the element with id confirm-title', () => {
      render(<ConfirmDialog {...makeProps({ title: 'Really delete?' })} />)
      expect(document.getElementById('confirm-title')).toHaveTextContent('Really delete?')
    })
  })
})
