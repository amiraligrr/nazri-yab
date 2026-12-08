"use client";

import { useEffect, useState } from "react";

export function useQueryParam(key: string) {
  const [value, setValue] = useState<string | null>(null);

  useEffect(() => {
    function read() {
      setValue(new URLSearchParams(window.location.search).get(key));
    }
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [key]);

  return value;
}
