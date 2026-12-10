"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  pendingText?: string;
};

export function PendingSubmitButton({ children, pendingText = "جارٍ الحفظ…", disabled, ...props }: Props) {
  const { pending } = useFormStatus();
  return <button {...props} aria-busy={pending || undefined} disabled={pending || disabled} type={props.type ?? "submit"}>
    {pending ? <><LoaderCircle aria-hidden="true" className="admin-spinner" size={16} />{pendingText}</> : children}
  </button>;
}
