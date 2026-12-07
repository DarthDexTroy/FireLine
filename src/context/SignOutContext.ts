import { createContext, useContext } from "react";

export const SignOutContext = createContext<() => void>(() => {});

export function useSignOut() {
  return useContext(SignOutContext);
}
