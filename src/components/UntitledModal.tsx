import type { ReactNode } from 'react';
import {
  Dialog,
  Heading,
  Modal,
  ModalOverlay,
} from 'react-aria-components';
import { X } from '@phosphor-icons/react';

interface UntitledModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  maxWidthClass?: string;
  children: ReactNode;
}

export function UntitledModal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  maxWidthClass = 'max-w-md',
  children,
}: UntitledModalProps) {
  if (!isOpen) return null;

  return (
    <ModalOverlay
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      isDismissable
      className="modal-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
    >
      <Modal
        className={`flex max-h-[90dvh] w-full flex-col overflow-hidden ${maxWidthClass} rounded-2xl border border-[var(--outline)] bg-[var(--surface-container)] shadow-2xl outline-none`}
      >
        <Dialog className="flex max-h-[90dvh] flex-col overflow-hidden outline-none">
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--outline-variant)] px-5 pt-5 pb-4">
            <div className="flex items-start gap-3">
              {icon && (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] text-[var(--primary)] shadow-xs">
                  {icon}
                </div>
              )}
              <div>
                <Heading
                  slot="title"
                  className="text-base font-bold text-[var(--on-surface)]"
                >
                  {title}
                </Heading>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[var(--on-surface-variant)]">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="rounded-lg p-1.5 text-[var(--on-surface-variant)] transition-colors hover:bg-[var(--surface-container-high)] hover:text-[var(--on-surface)]"
            >
              <X size={18} />
            </button>
          </div>

          <div className="overflow-y-auto p-5">{children}</div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
