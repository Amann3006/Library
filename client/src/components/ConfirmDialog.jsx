import { useEffect, useId, useRef } from 'react';

export default function ConfirmDialog({
  isOpen,
  title = 'Confirm Delete',
  message = 'Are you sure you want to delete this item?',
  confirmLabel = 'Delete',
  deleting = false,
  onCancel,
  onConfirm,
}) {
  const dialogRef = useRef(null);
  const cancelBtnRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
      cancelBtnRef.current?.focus();
    } else if (dialog.open && typeof dialog.close === 'function') {
      dialog.returnValue = '';
      dialog.close();
    }
  }, [isOpen]);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onCancel?.();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      closedby="any"
      className="m-auto w-[min(420px,calc(100vw-2rem))] rounded-xl border border-hairline bg-surface p-0 text-ink shadow-2xl"
    >
      <div className="border-b border-hairline px-5 py-4">
        <h1 id={titleId} className="m-0 font-serif text-xl font-bold text-ink">
          {title}
        </h1>
      </div>
      <div className="px-5 py-4 text-sm text-ink-muted">
        <p className="m-0">{message}</p>
      </div>
      <div className="flex justify-end gap-2.5 border-t border-hairline bg-subtle px-5 py-3.5">
        <button
          ref={cancelBtnRef}
          type="button"
          onClick={handleClose}
          disabled={deleting}
          className="min-h-10 rounded-lg border border-hairline-strong bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-parchment disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={deleting}
          className="min-h-10 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800 disabled:opacity-60"
        >
          {deleting ? 'Deleting…' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
