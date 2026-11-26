import { Button } from './Button'
import { Modal } from './Modal'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  busy?: boolean
  onClose: () => void
  onConfirm: () => void
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  return <Modal open={props.open} title={props.title} description={props.description} onClose={props.onClose} size="sm">
    <div className="modal-actions">
      <Button variant="ghost" onClick={props.onClose}>Keep it</Button>
      <Button variant="danger" loading={props.busy} onClick={props.onConfirm}>{props.confirmLabel}</Button>
    </div>
  </Modal>
}
