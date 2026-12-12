"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { LoadingDots } from "@/components/loading-dots";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  pendingText?: string;
};

export function PendingSubmitButton({ children, pendingText = "جارٍ الحفظ…", disabled, ...props }: Props) {
  const { pending } = useFormStatus();
  return <button {...props} aria-busy={pending || undefined} disabled={pending || disabled} type={props.type ?? "submit"}>
    {pending ? <><LoadingDots />{pendingText}</> : children}
  </button>;
}
