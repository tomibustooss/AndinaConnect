import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styles =
          toast.variant === 'success'
            ? 'bg-surface-container-lowest border border-primary/25 text-on-surface'
            : toast.variant === 'error'
              ? 'bg-error-container border border-error/30 text-on-error-container'
              : toast.variant === 'warning'
                ? 'bg-secondary-container border border-secondary/30 text-on-secondary-fixed'
                : 'bg-surface-container-lowest border border-outline-variant/50 text-on-surface';

        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'error'
              ? XCircle
              : toast.variant === 'warning'
                ? AlertTriangle
                : Info;

        const iconColor =
          toast.variant === 'success'
            ? 'text-primary'
            : toast.variant === 'error'
              ? 'text-error'
              : toast.variant === 'warning'
                ? 'text-tertiary'
                : 'text-tertiary';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl p-3.5 shadow-lg flex items-start gap-3 transition-all ${styles}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="text-xs opacity-85 mt-0.5 leading-snug">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-1 rounded-md opacity-70 hover:opacity-100 transition-opacity"
              aria-label="Cerrar notificación"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
