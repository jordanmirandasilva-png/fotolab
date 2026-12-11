"use client";
import { createContext, useContext } from "react";
export type CreateApi = { open: (query?: string, capture?: boolean) => void; busy: boolean };
export const CreateCtx = createContext<CreateApi>({ open: () => {}, busy: false });
export const useCreate = () => useContext(CreateCtx);
