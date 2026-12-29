import { createContext, useContext } from 'react';

/** Closes the account pages, whichever one is open, and shows again the page they opened over. */
export const FinishContext = createContext<() => void>(() => undefined);
export const useFinish = () => useContext(FinishContext);
