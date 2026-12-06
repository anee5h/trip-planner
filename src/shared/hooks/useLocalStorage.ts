import { useState, useEffect } from "react";

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      if (typeof window === "undefined") return initialValue;
      const item = window.localStorage.getItem(key);
      if (!item) return initialValue;
      const parsed: unknown = JSON.parse(item);
      if (parsed === null || parsed === undefined) return initialValue;
      if (Array.isArray(initialValue) && !Array.isArray(parsed)) {
        return initialValue;
      }
      if (
        initialValue !== null &&
        typeof initialValue === "object" &&
        !Array.isArray(initialValue) &&
        (typeof parsed !== "object" || Array.isArray(parsed))
      ) {
        return initialValue;
      }
      return parsed as T;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch (error) {
      console.error(error);
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue] as const;
}
