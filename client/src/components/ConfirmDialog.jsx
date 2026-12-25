import { useEffect, useId, useRef } from 'react';

export default function ConfirmDialog({ book, deleting, onCancel, onConfirm }) {
  const dialogRef = useRef(null);
  const cancelBtnRef = useRef(null);
  const titleId = useId();
  const isOpen = Boolean(book);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      // Put initial focus on the safe action in a destructive confirmation.
      cancelBtnRef.current?.focus();
    } else if (dialog.open) {
      dialog.returnValue = '';
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const onPointerDown = (event) => {
      pressedOutside = isOutside(event);
    };
    const onPointerUp = (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog modal-dialog-sm"
      aria-labelledby={titleId}
      onClose={handleClose}
      closedby="any"
    >
      <div className="modal-header">
        <h1 id={titleId} className="modal-title">Delete Book?</h1>
      </div>
      <div className="modal-body">
        <p>
          Remove <strong>{book?.title}</strong> by {book?.author} from the catalog? This action cannot be undone.
        </p>
      </div>
      <div className="modal-actions">
        <button
          ref={cancelBtnRef}
          type="button"
          className="btn btn-secondary"
          onClick={handleClose}
          disabled={deleting}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => onConfirm(book)}
          disabled={deleting}
        >
          {deleting ? 'Deleting…' : 'Delete Book'}
        </button>
      </div>
    </dialog>
  );
}
