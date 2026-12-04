import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isInfo = toast.type === 'info';
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-md animate-fade-up ${
              isError
                ? 'bg-red-50/95 border-red-200 text-red-900'
                : isInfo
                  ? 'bg-white/95 border-[#E8DFCE] text-[#143628]'
                  : 'bg-[#143628] border-[#1E4D38] text-[#FAF7F0]'
            }`}
          >
            <span className="mt-0.5 shrink-0">
              {isError ? (
                <AlertCircle className="w-4 h-4 text-red-600" />
              ) : isInfo ? (
                <Info className="w-4 h-4 text-[#2D6A4F]" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#A7D7BE]" />
              )}
            </span>
            <p className="text-sm font-medium flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-70 hover:opacity-100 transition-opacity p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
