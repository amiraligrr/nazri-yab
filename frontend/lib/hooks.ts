"use client";

import { useCallback, useEffect, useState } from "react";
import { api, apiPage, type Page, type RequestOptions } from "./api";

export function useApi<T>(path: string | null, options: Omit<RequestOptions, "body"> = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [nonce, setNonce] = useState(0);
  const { auth = "user" } = options;

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  useEffect(() => {
    if (!path) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api<T>(path, { auth, signal: controller.signal })
      .then((result) => {
        setData(result);
        setError(null);
      })
      .catch((exception: Error) => {
        if (controller.signal.aborted) return;
        setError(exception.message || "خطا در دریافت اطلاعات");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [path, auth, nonce]);

  return { data, error, loading, reload };
}

export function usePagedApi<T>(path: string | null, options: Omit<RequestOptions, "body"> = {}) {
  const [page, setPage] = useState<Page<T> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [nonce, setNonce] = useState(0);
  const { auth = "user" } = options;

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  useEffect(() => {
    if (!path) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    apiPage<T>(path, { auth, signal: controller.signal })
      .then((result) => {
        setPage(result);
        setError(null);
      })
      .catch((exception: Error) => {
        if (controller.signal.aborted) return;
        setError(exception.message || "خطا در دریافت اطلاعات");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [path, auth, nonce]);

  return { page, error, loading, reload };
}

export function useDebounced<T>(value: T, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
