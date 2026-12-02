"use client";

import { useEffect } from "react";

/**
 * Dialogs, menus and toasts render at the end of <body>, outside the admin wrapper: give
 * <body> the admin font while an admin page is open.
 */
export function AdminBodyFont({ className }: { className: string }) {
  useEffect(() => {
    const classes = className.split(" ").filter(Boolean);
    document.body.classList.add(...classes);
    return () => document.body.classList.remove(...classes);
  }, [className]);
  return null;
}
