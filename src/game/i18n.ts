import { LanguageCode } from './types';

export interface GameCopy {
  playRun: string;
  activeRunner: string;
  rewards: string;
  runners: string;
  missions: string;
  controls: string;
  runOver: string;
  score: string;
  distance: string;
  voteCollected: string;
  bestScore: string;
  retry: string;
  home: string;
  revive: string;
  paused: string;
  resume: string;
  settings: string;
  swipeHint: string;
}

const TRANSLATIONS: Record<LanguageCode, GameCopy> = {
  en: {
    playRun: 'PLAY RUN',
    activeRunner: 'ACTIVE RUNNER',
    rewards: 'Rewards',
    runners: 'RUNNERS',
    missions: 'MISSIONS',
    controls: 'CONTROLS',
    runOver: 'RUN OVER!',
    score: 'Score',
    distance: 'Distance',
    voteCollected: 'Vote Collected',
    bestScore: 'Best Score',
    retry: 'Retry',
    home: 'Home',
    revive: 'Revive',
    paused: 'Run Paused',
    resume: 'Resume',
    settings: 'Settings',
    swipeHint: 'Swipe Left/Right to Move · Up to Jump · Down to Slide',
  },
  hi: {
    playRun: 'दौड़ शुरू करें',
    activeRunner: 'सक्रिय धावक',
    rewards: 'इनाम',
    runners: 'धावक',
    missions: 'मिशन',
    controls: 'नियंत्रण',
    runOver: 'दौड़ समाप्त!',
    score: 'स्कोर',
    distance: 'दूरी',
    voteCollected: 'वोट मिले',
    bestScore: 'सर्वश्रेष्ठ',
    retry: 'पुनः प्रयास',
    home: 'होम',
    revive: 'पुनर्जीवित',
    paused: 'खेल रुका',
    resume: 'जारी रखें',
    settings: 'सेटिंग्स',
    swipeHint: 'बाएं/दाएं मुड़ें · ऊपर कूदें · नीचे स्लाइड करें',
  },
  ta: {
    playRun: 'விளையாடு',
    activeRunner: 'தற்போதைய வீரர்',
    rewards: 'பரிசுகள்',
    runners: 'வீரர்கள்',
    missions: 'இலக்குகள்',
    controls: 'கட்டுப்பாடு',
    runOver: 'ஆட்டம் முடிந்தது!',
    score: 'மதிப்பெண்',
    distance: 'தூரம்',
    voteCollected: 'வாக்குகள்',
    bestScore: 'சிறந்த மதிப்பெண்',
    retry: 'மீண்டும்',
    home: 'முகப்பு',
    revive: 'தொடரவும்',
    paused: 'நிறுத்தப்பட்டது',
    resume: 'தொடர்',
    settings: 'அமைப்புகள்',
    swipeHint: 'இடது/வலது நகர் · மேல் தாவு · கீழ் சறுக்கு',
  },
  mr: {
    playRun: 'धाव सुरू करा',
    activeRunner: 'सक्रिय धावपटू',
    rewards: 'बक्षिसे',
    runners: 'धावपटू',
    missions: 'मोहिमा',
    controls: 'नियंत्रणे',
    runOver: 'धाव संपली!',
    score: 'गुण',
    distance: 'अंतर',
    voteCollected: 'मिळालेले वोट',
    bestScore: 'सर्वोत्तम गुण',
    retry: 'पुन्हा खेळा',
    home: 'मुख्यपृष्ठ',
    revive: 'पुन्हा सुरू',
    paused: 'खेळ थांबला',
    resume: 'सुरू ठेवा',
    settings: 'सेटिंग्ज',
    swipeHint: 'डावे/उजवे वळा · वर उडी · खाली घसरा',
  },
};

export const LANGUAGE_LABELS: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'mr', label: 'मराठी' },
];

export function getCopy(lang: LanguageCode): GameCopy {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.en;
}
