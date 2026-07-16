/**
 * The content/chat shapes live in one place — shared/types.ts — so the app and
 * the /api/chat function can't drift. This re-export lets existing frontend
 * imports (`../types/portfolio`) keep working unchanged.
 */
export type {
  ContactInfo,
  Profile,
  Experience,
  Project,
  SkillGroup,
  Stat,
  PortfolioContent,
  AnswerLength,
  ChatMessage,
  ChatResponse,
} from '../../shared/types';
