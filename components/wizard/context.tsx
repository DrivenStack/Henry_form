"use client";
import { createContext, useContext } from "react";

export interface WizardCtx { session: string | null }
export const WizardContext = createContext<WizardCtx>({ session: null });
export const useWizard = () => useContext(WizardContext);
