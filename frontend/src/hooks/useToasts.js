/**
 * Toast notification system.
 * Usage: const { toasts, addToast } = useToasts();
 * addToast({ type: "success"|"warn"|"error", message: "..." });
 */
import { useState, useCallback } from "react";

let _nextId = 1;

export function useToasts() {
    const [toasts, setToasts] = useState([]);

    const addToast = useCallback(({ type = "success", message, duration = 5000 }) => {
        const id = _nextId++;
        setToasts(prev => [...prev, { id, type, message }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration);
    }, []);

    const removeToast = useCallback((id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    return { toasts, addToast, removeToast };
}
