import { createContext, useContext } from "react";

export const PwaInstallContext = createContext(null);

export const usePwaInstall = () => {
  const ctx = useContext(PwaInstallContext);
  if (!ctx) {
    throw new Error("usePwaInstall must be used inside PwaInstallProvider");
  }
  return ctx;
};
