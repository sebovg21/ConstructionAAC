export type ActionState = {
  message: string | null;
  ok: boolean;
};

export const initialActionState: ActionState = {
  message: null,
  ok: false,
};

export function successState(message: string): ActionState {
  return {
    message,
    ok: true,
  };
}

export function errorState(message = "Something went wrong. Please check the form and try again."): ActionState {
  return {
    message,
    ok: false,
  };
}
