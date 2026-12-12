"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function NavigationFeedback() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const locationKey = `${pathname}?${searchParams.toString()}`;

  useEffect(() => {
    setVisible(false);
    if (timer.current) clearTimeout(timer.current);
    if (showTimer.current) clearTimeout(showTimer.current);
  }, [locationKey]);

  useEffect(() => {
    function begin() {
      if (showTimer.current) clearTimeout(showTimer.current);
      showTimer.current = setTimeout(() => setVisible(true), 120);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setVisible(false), 15000);
    }

    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target || anchor.hasAttribute("download")) return;
      const nextUrl = new URL(anchor.href, window.location.href);
      if (nextUrl.origin !== window.location.origin) return;
      const nextKey = `${nextUrl.pathname}?${nextUrl.searchParams.toString()}`;
      if (nextKey !== `${window.location.pathname}?${new URLSearchParams(window.location.search).toString()}`) begin();
    }

    function onSubmit(event: SubmitEvent) {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || form.method.toLowerCase() !== "get") return;
      const nextUrl = new URL(form.action, window.location.href);
      for (const [key, value] of new FormData(form).entries()) {
        if (typeof value === "string" && value) nextUrl.searchParams.set(key, value);
        else nextUrl.searchParams.delete(key);
      }
      const nextKey = `${nextUrl.pathname}?${nextUrl.searchParams.toString()}`;
      const currentKey = `${window.location.pathname}?${new URLSearchParams(window.location.search).toString()}`;
      if (nextKey !== currentKey) begin();
    }

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      if (timer.current) clearTimeout(timer.current);
      if (showTimer.current) clearTimeout(showTimer.current);
    };
  }, []);

  if (!visible) return null;
  return <div aria-live="polite" className="navigation-feedback" role="status"><span aria-hidden="true" className="navigation-feedback-dots"><i /><i /><i /></span><span>جارٍ التحميل</span><span aria-hidden="true" className="navigation-feedback-line" /></div>;
}
