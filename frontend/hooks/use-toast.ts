"use client";

import { useState, useCallback } from "react";
import type { Toast, ToastType } from "@/components/toast";

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((type: ToastType, message: string, duration = 5000) => {
    const id = Math.random().toString(36).substring(2, 9);
    const toast: Toast = { id, type, message, duration };
    setToasts((prev) => [...prev, toast]);
    return id;
  }, []);

  const closeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const success = useCallback((message: string, duration?: number) => {
    return showToast("success", message, duration);
  }, [showToast]);

  const error = useCallback((message: string, duration?: number) => {
    return showToast("error", message, duration);
  }, [showToast]);

  const warning = useCallback((message: string, duration?: number) => {
    return showToast("warning", message, duration);
  }, [showToast]);

  const info = useCallback((message: string, duration?: number) => {
    return showToast("info", message, duration);
  }, [showToast]);

  return {
    toasts,
    showToast,
    closeToast,
    success,
    error,
    warning,
    info,
  };
}
