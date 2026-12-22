import { useEffect } from 'react';
import { Check, Loader2, X } from 'lucide-react';

export type AsyncStatus = 'idle' | 'loading' | 'success' | 'error';

interface StatusIndicatorProps {
    status: AsyncStatus;
    loadingText?: string;
    successText?: string;
    errorText?: string;
    onDismiss?: () => void;
    autoHideMs?: number;
    className?: string;
}

export function StatusIndicator({
    status,
    loadingText = 'Saving...',
    successText = 'Saved',
    errorText = 'Failed',
    onDismiss,
    autoHideMs = 3000,
    className = '',
}: StatusIndicatorProps) {
    useEffect(() => {
        if (!onDismiss || (status !== 'success' && status !== 'error')) return;
        const timer = window.setTimeout(onDismiss, autoHideMs);
        return () => window.clearTimeout(timer);
    }, [status, onDismiss, autoHideMs]);

    if (status === 'idle') return null;

    const styles =
        status === 'loading'
            ? 'border-slate-200 bg-white text-slate-700'
            : status === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-red-200 bg-red-50 text-red-700';

    const label =
        status === 'loading'
            ? loadingText
            : status === 'success'
                ? successText
                : errorText;

    return (
        <div
            role={status === 'error' ? 'alert' : 'status'}
            className={`fixed top-5 right-5 z-50 inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium shadow-sm ${styles} ${className}`}
        >
            {status === 'loading' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {status === 'success' && <Check className="h-3.5 w-3.5" />}
            {status === 'error' && <X className="h-3.5 w-3.5" />}
            <span>{label}</span>
            {onDismiss && status !== 'loading' && (
                <button
                    type="button"
                    onClick={onDismiss}
                    aria-label="Dismiss status"
                    className="ml-1 opacity-60 transition hover:opacity-100"
                >
                    <X className="h-3 w-3" />
                </button>
            )}
        </div>
    );
}