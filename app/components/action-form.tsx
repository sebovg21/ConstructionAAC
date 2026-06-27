"use client";

import { useActionState } from "react";
import { ActionState, initialActionState } from "@/lib/action-state";

type ActionFormProps = {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
};

export function ActionForm({ action, children, className }: ActionFormProps) {
  const [state, formAction] = useActionState(action, initialActionState);

  return (
    <form action={formAction} className={className}>
      {children}
      {state.message ? (
        <p className={state.ok ? "form-message form-message-success" : "form-message form-message-error"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
