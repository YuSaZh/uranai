export type { Locale } from "@/types/tarot";

export interface TarotCardLocaleOverlay {
  name: string;
  element: string;
  astrology: string;
  keywordsUpright: string[];
  keywordsReversed: string[];
  meaningUpright: string;
  meaningReversed: string;
  loveUpright: string;
  loveReversed: string;
  careerUpright: string;
  careerReversed: string;
  wealthUpright: string;
  wealthReversed: string;
  adviceUpright: string;
  adviceReversed: string;
  affirmation: string;
}
