import * as Dialog from '@radix-ui/react-dialog';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SubmissionForm from '../../Submissions/SubmissionForm/SubmissionForm.jsx';
import { submissionPath } from '../../../../redux/submissions/utils.js';
import motion from "../DialogMotion.module.css";
import css from './ProductSubmissionModal.module.css';

export default function ProductSubmissionModal() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const changeOpen = (next) => {
    if (!next && (busy || (dirty && !window.confirm('Discard your unsaved product?')))) return;
    setOpen(next);
    if (!next) setDirty(false);
  };
  return <Dialog.Root open={open} onOpenChange={changeOpen}>
    <Dialog.Trigger asChild><button type="button" className={css.triggerButton}>Add a product</button></Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className={`${css.overlay} ${motion.overlay}`} />
      <Dialog.Content className={`${css.content} ${motion.panel}`} onEscapeKeyDown={(event) => { if (busy) event.preventDefault(); }} onPointerDownOutside={(event) => { if (busy) event.preventDefault(); }}>
        <p className={css.eyebrow}>Artist workspace</p>
        <Dialog.Title className={css.title}>Add a product</Dialog.Title>
        <Dialog.Description className={css.description}>Save a private draft or submit your work for review.</Dialog.Description>
        <Dialog.Close asChild><button type="button" className={css.closeButton} aria-label="Close" disabled={busy}><span aria-hidden="true">&times;</span></button></Dialog.Close>
        <SubmissionForm onDirtyChange={setDirty} onBusyChange={setBusy} onSaved={(submission) => {
          setDirty(false); setOpen(false);
          navigate(submissionPath(submission._id));
        }} />
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
