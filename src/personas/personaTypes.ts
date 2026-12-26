import { ImageSourcePropType } from 'react-native';

export type PersonaId = 'hyunmuk' | 'seonnyeo' | 'dongja';

export type CharacterMood = 'idle' | 'sigh' | 'analyzing' | 'roast';

export interface PersonaTheme {
  primary: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
  stageTintOverlay: string;
  ringColor: string;
  emberColor: string;
}

export interface PersonaPortraits {
  idle: ImageSourcePropType;
  analyzing: ImageSourcePropType;
  highlight: ImageSourcePropType;
  sigh?: ImageSourcePropType;
}

export interface PersonaPromptProfile {
  roleTitle: string;
  systemIntro: string;
  speechStyleRules: string;
  intensityDirectives: Record<1 | 2 | 3, string>;
  finalQuoteLabel: string;
  dialogueSystemPrompt: string;
  compactBridgeHeader: string;
}

export interface PersonaCopySet {
  lobbyGenreTag: string;
  lobbyTitle: string;
  lobbySubTitle: string;
  pressStartMain: string;
  pressStartSub: string;
  openingLine: string;
  openingSpotlight: string;
  resetLine: string;
  starterChips: string[];
  followupChips: string[];
  moodLabels: Record<CharacterMood, { text: string; color: string }>;
  alarmPromptLine: string;
  alarmConfirmLine: (timeKo: string) => string;
  reportTitle: string;
  shareHeader: string;
  shareSeal: string;
  nextPersonaId: PersonaId;
  crossReadCta: string;
}

export interface PersonaConfig {
  id: PersonaId;
  symbolTag: string; // 성(星) / 월(月) / 일(日)
  shortName: string; // 현묵 / 담월 / 일랑
  displayName: string; // 박수무당 현묵(玄墨) / 담월(淡月) 선녀 / 일랑(日朗) 동자
  badgeTag: string; // 직설 팩폭 / 온화 위로 / 극존칭 아부
  oneLinePitch: string;
  theme: PersonaTheme;
  portraits: PersonaPortraits;
  prompt: PersonaPromptProfile;
  copy: PersonaCopySet;
}
