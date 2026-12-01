import { useState, useCallback, useMemo } from "react";
import { FaCheckCircle, FaExclamationTriangle, FaInfoCircle, FaTimes } from "react-icons/fa";
import { ToastContext } from "./toast-context";

const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message, type = "info", duration = 3800) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss]
  );

  const confirm = useCallback(
    ({ title = "Confirm Action", message, confirmText = "Confirm", danger = false }) =>
      new Promise((resolve) => {
        setConfirmState({ title, message, confirmText, danger, resolve });
      }),
    []
  );

  const handleConfirmClose = (result) => {
    if (confirmState?.resolve) {
      confirmState.resolve(result);
    }
    setConfirmState(null);
  };

  const contextValue = useMemo(
    () => ({
      toast,
      success: (msg) => toast(msg, "success"),
      error: (msg) => toast(msg, "error"),
      info: (msg) => toast(msg, "info"),
      confirm,
    }),
    [toast, confirm]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      {/* Toast Stack */}
      <div className="fixed top-20 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 text-sm shadow-2xl backdrop-blur-xl border transition-all duration-300 ${
              item.type === "success"
                ? "bg-emerald-950/90 border-emerald-500/40 text-emerald-100"
                : item.type === "error"
                ? "bg-rose-950/90 border-rose-500/40 text-rose-100"
                : "bg-[#0c1411]/95 border-emerald-500/25 text-zinc-100"
            }`}
          >
            <span className="mt-0.5 shrink-0">
              {item.type === "success" ? (
                <FaCheckCircle className="text-emerald-400" />
              ) : item.type === "error" ? (
                <FaExclamationTriangle className="text-rose-400" />
              ) : (
                <FaInfoCircle className="text-emerald-400" />
              )}
            </span>
            <p className="flex-1 leading-snug">{item.message}</p>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              className="text-zinc-400 hover:text-white transition cursor-pointer"
              aria-label="Dismiss notification"
            >
              <FaTimes />
            </button>
          </div>
        ))}
      </div>

      {/* Confirmation Modal */}
      {confirmState && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="glass-panel max-w-md w-full rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">{confirmState.title}</h3>
            <p className="text-sm text-zinc-300 leading-relaxed">
              {confirmState.message}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleConfirmClose(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmClose(true)}
                className={confirmState.danger ? "btn-danger" : "btn-primary"}
              >
                {confirmState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export default ToastProvider;
