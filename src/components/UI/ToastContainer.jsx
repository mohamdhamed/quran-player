import { memo } from 'react';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import PropTypes from 'prop-types';

/**
 * Toast Component — متناسق مع هوية «مصحف ومسك» في الوضعين الداكن والفاتح
 */
function Toast({ toast, onDismiss }) {
    const { id, message, type } = toast;

    const icons = {
        success: <CheckCircle size={18} className="text-medinan flex-shrink-0" />,
        error: <AlertCircle size={18} className="text-red-400 flex-shrink-0" />,
        warning: <AlertTriangle size={18} className="text-accent flex-shrink-0" />,
        info: <Info size={18} className="text-accent flex-shrink-0" />
    };

    const borderColors = {
        success: 'border-medinan/50',
        error: 'border-red-500/50',
        warning: 'border-accent/50',
        info: 'border-accent/40'
    };

    return (
        <div
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border bg-surface-raised shadow-xl animate-slideIn ${borderColors[type] || borderColors.info}`}
            role="alert"
        >
            {icons[type] || icons.info}

            <p className="text-content text-sm flex-1 font-medium">{message}</p>

            <button
                type="button"
                onClick={() => onDismiss(id)}
                className="p-1 hover:bg-surface-overlay rounded-lg transition-colors"
                aria-label="إغلاق"
            >
                <X size={16} className="text-content-secondary" />
            </button>
        </div>
    );
}

Toast.propTypes = {
    toast: PropTypes.shape({
        id: PropTypes.number.isRequired,
        message: PropTypes.string.isRequired,
        type: PropTypes.oneOf(['success', 'error', 'warning', 'info'])
    }).isRequired,
    onDismiss: PropTypes.func.isRequired
};

/**
 * Toast Container
 */
function ToastContainer({ toasts, onDismiss }) {
    if (toasts.length === 0) return null;

    return (
        <div
            className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] sm:w-full"
            aria-live="polite"
            aria-label="الإشعارات"
        >
            {toasts.map(toast => (
                <Toast key={toast.id} toast={toast} onDismiss={onDismiss} />
            ))}
        </div>
    );
}

ToastContainer.propTypes = {
    toasts: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.number.isRequired,
        message: PropTypes.string.isRequired,
        type: PropTypes.oneOf(['success', 'error', 'warning', 'info'])
    })).isRequired,
    onDismiss: PropTypes.func.isRequired
};

export default memo(ToastContainer);
export { Toast };
