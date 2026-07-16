import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import type { PortfolioContent } from '../types/portfolio';

interface PortfolioState {
  data: PortfolioContent | null;
  loading: boolean;
  error: string | null;
}

const PortfolioContext = createContext<PortfolioState | undefined>(undefined);

/**
 * Fetches the portfolio content once and shares it with every page, so the
 * hero, sub-pages and the AI agent all render from the same source.
 */
export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PortfolioState>({ data: null, loading: true, error: null });

  useEffect(() => {
    let active = true;
    api
      .getPortfolio()
      .then((data) => active && setState({ data, loading: false, error: null }))
      .catch((err: Error) => active && setState({ data: null, loading: false, error: err.message }));
    return () => {
      active = false;
    };
  }, []);

  return <PortfolioContext.Provider value={state}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio(): PortfolioState {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used within a PortfolioProvider');
  return ctx;
}
