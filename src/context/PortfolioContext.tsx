import { createContext, useContext, type ReactNode } from 'react';
import { portfolio } from '../../shared/portfolio';
import type { PortfolioContent } from '../types/portfolio';

interface PortfolioState {
  data: PortfolioContent;
}

const PortfolioContext = createContext<PortfolioState | undefined>(undefined);

/**
 * Shares the portfolio content with every page. The content is bundled at
 * build time (shared/portfolio.ts), so it's available synchronously — no fetch,
 * no loading or error state. To change it, edit shared/portfolio.ts.
 */
export function PortfolioProvider({ children }: { children: ReactNode }) {
  return <PortfolioContext.Provider value={{ data: portfolio }}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio(): PortfolioState {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used within a PortfolioProvider');
  return ctx;
}
