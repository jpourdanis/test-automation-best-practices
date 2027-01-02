import React, { useEffect, useRef } from 'react'
import { useFocusTrap } from './useDialogFocus'

export interface ConfirmDialogProps {
  title: string
  body: React.ReactNode
  swatch: string
  confirmLabel: string
  cancelLabel: string
  busy: boolean
  error?: string | null
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  title,
  body,
  swatch,
  confirmLabel,
  cancelLabel,
  busy,
  error,
  onConfirm,
  onCancel
}: Readonly<ConfirmDialogProps>) {
  const cancelBtnRef = useRef<HTMLButtonElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  useFocusTrap(cardRef)

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    return () => {
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus()
      }
    }
  }, [])

  useEffect(() => {
    if (!busy) {
      cancelBtnRef.current?.focus()
    }
  }, [busy])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel()
    }
    globalThis.addEventListener('keydown', onKey)
    return () => globalThis.removeEventListener('keydown', onKey)
  }, [busy, onCancel])

  return (
    <div className='picker-backdrop'>
      {/* Pointer shortcut only: keyboard and screen reader users have Cancel and Escape. */}
      <button
        type='button'
        className='picker-backdrop-dismiss'
        aria-hidden='true'
        tabIndex={-1}
        onClick={onCancel}
        disabled={busy}
      />
      <div
        ref={cardRef}
        data-testid='confirm-dialog'
        className='confirm-card'
        role='alertdialog'
        aria-modal='true'
        aria-labelledby='confirm-title'
        tabIndex={-1}
      >
        <div className='confirm-icon' style={{ background: swatch }} aria-hidden='true' />
        <h2 id='confirm-title'>{title}</h2>
        <p className='confirm-body'>{body}</p>
        {error && (
          <div className='server-error confirm-error' role='alert'>
            <span className='server-error-icon' aria-hidden='true'>
              !
            </span>
            <span>{error}</span>
          </div>
        )}
        <div className='picker-actions'>
          <button ref={cancelBtnRef} type='button' className='btn-ghost' onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </button>
          <button type='button' data-testid='confirm-accept' className='btn-danger' onClick={onConfirm} disabled={busy}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
