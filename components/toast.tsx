
"use client";

import {
    createContext,
    useContext,
    useState,
    ReactNode,
    useCallback,
    useEffect,
    useRef,
} from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faCircleCheck,
    faCircleExclamation,
    faCircleInfo,
    faXmark,
} from "@fortawesome/free-solid-svg-icons";

type ToastType = "success" | "error" | "info";

type ToastItem = {
    id: number;
    title: string;
    message: string;
    type: ToastType;
    leaving?: boolean;
};

type ToastContextType = {
    success: (title: string, message: string) => void;
    error: (title: string, message: string) => void;
    info: (title: string, message: string) => void;
};

const ToastContext = createContext<ToastContextType | null>(null);

const TOAST_DURATION = 4000;
const EXIT_DURATION = 300;

const toastStyles = {
    success: {
        icon: faCircleCheck,
        iconColor: "text-emerald-600",
        iconBg: "bg-emerald-50",
        title: "text-emerald-950",
        message: "text-emerald-800/75",
        progress: "bg-emerald-500",
        border: "border-emerald-100",
        label: "Succès",
    },
    error: {
        icon: faCircleExclamation,
        iconColor: "text-red-600",
        iconBg: "bg-red-50",
        title: "text-red-950",
        message: "text-red-800/75",
        progress: "bg-red-500",
        border: "border-red-100",
        label: "Erreur",
    },
    info: {
        icon: faCircleInfo,
        iconColor: "text-blue-600",
        iconBg: "bg-blue-50",
        title: "text-blue-950",
        message: "text-blue-800/75",
        progress: "bg-blue-500",
        border: "border-blue-100",
        label: "Information",
    },
};

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    const timers = useRef(
        new Map<number, ReturnType<typeof setTimeout>>()
    );

    const exitTimers = useRef(
        new Map<number, ReturnType<typeof setTimeout>>()
    );

    const nextId = useRef(0);

    const removeToast = useCallback((id: number) => {
        const timer = timers.current.get(id);

        if (timer) {
            clearTimeout(timer);
            timers.current.delete(id);
        }

        setToasts((prev) =>
            prev.map((toast) =>
                toast.id === id
                    ? { ...toast, leaving: true }
                    : toast
            )
        );

        const existingExitTimer = exitTimers.current.get(id);

        if (existingExitTimer) {
            clearTimeout(existingExitTimer);
        }

        const exitTimer = setTimeout(() => {
            setToasts((prev) =>
                prev.filter((toast) => toast.id !== id)
            );

            exitTimers.current.delete(id);
        }, EXIT_DURATION);

        exitTimers.current.set(id, exitTimer);
    }, []);

    const pushToast = useCallback(
        (type: ToastType, title: string, message: string) => {
            const id = ++nextId.current;

            const newToast: ToastItem = {
                id,
                type,
                title,
                message,
            };

            setToasts((prev) => [...prev, newToast]);

            const timer = setTimeout(() => {
                removeToast(id);
            }, TOAST_DURATION);

            timers.current.set(id, timer);
        },
        [removeToast]
    );

    const success = useCallback(
        (title: string, message: string) => {
            pushToast("success", title, message);
        },
        [pushToast]
    );

    const error = useCallback(
        (title: string, message: string) => {
            pushToast("error", title, message);
        },
        [pushToast]
    );

    const info = useCallback(
        (title: string, message: string) => {
            pushToast("info", title, message);
        },
        [pushToast]
    );

    useEffect(() => {
        return () => {
            timers.current.forEach((timer) => clearTimeout(timer));
            exitTimers.current.forEach((timer) => clearTimeout(timer));

            timers.current.clear();
            exitTimers.current.clear();
        };
    }, []);

    return (
        <ToastContext.Provider value={{ success, error, info }}>
            {children}

            {/* Notifications container */}
            <div
                aria-live="polite"
                aria-atomic="false"
                className="fixed bottom-5 right-5 z-[9999] flex w-[calc(100%-2.5rem)] max-w-[390px] flex-col gap-3 pointer-events-none sm:bottom-7 sm:right-7"
            >
                {toasts.map((toast) => {
                    const style = toastStyles[toast.type];

                    return (
                        <div
                            key={toast.id}
                            role={toast.type === "error" ? "alert" : "status"}
                            className={`pointer-events-auto relative overflow-hidden rounded-2xl border ${style.border} bg-white shadow-[0_12px_40px_rgba(15,23,42,0.12)] transition-all duration-300 ease-out ${
                                toast.leaving
                                    ? "translate-x-8 opacity-0 scale-95"
                                    : "translate-x-0 opacity-100 scale-100 animate-in slide-in-from-right-5 fade-in"
                            }`}
                        >
                            <div className="flex items-start gap-3.5 p-4">
                                {/* Status icon */}
                                <div
                                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${style.iconBg}`}
                                >
                                    <FontAwesomeIcon
                                        icon={style.icon}
                                        className={`${style.iconColor} text-xl`}
                                    />
                                </div>

                                {/* Notification content */}
                                <div className="min-w-0 flex-1 pt-0.5">
                                    <div className="mb-1 flex items-center gap-2">
                                        <span
                                            className={`text-[10px] font-bold uppercase tracking-[0.12em] ${style.iconColor}`}
                                        >
                                            {style.label}
                                        </span>

                                        <span className="h-1 w-1 rounded-full bg-gray-300" />

                                        <span className="text-[10px] font-medium text-gray-400">
                                            Notification
                                        </span>
                                    </div>

                                    <h4
                                        className={`text-sm font-bold leading-5 ${style.title}`}
                                    >
                                        {toast.title}
                                    </h4>

                                    <p
                                        className={`mt-1 break-words text-[13px] leading-5 ${style.message}`}
                                    >
                                        {toast.message}
                                    </p>
                                </div>

                                {/* Close button */}
                                <button
                                    type="button"
                                    onClick={() => removeToast(toast.id)}
                                    aria-label="Fermer la notification"
                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-all duration-200 hover:bg-gray-100 hover:text-gray-700 active:scale-90"
                                >
                                    <FontAwesomeIcon
                                        icon={faXmark}
                                        className="text-sm"
                                    />
                                </button>
                            </div>

                            {/* Progress bar */}
                            <div className="h-[3px] w-full overflow-hidden bg-gray-100">
                                <div
                                    className={`h-full origin-left ${style.progress} ${
                                        toast.leaving
                                            ? "w-0"
                                            : "animate-toast-progress"
                                    }`}
                                    style={{
                                        animationDuration: `${TOAST_DURATION}ms`,
                                        animationTimingFunction: "linear",
                                        animationFillMode: "forwards",
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);

    if (!context) {
        throw new Error("useToast must be used inside ToastProvider");
    }

    return context;
}
