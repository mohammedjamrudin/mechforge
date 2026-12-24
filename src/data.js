const MODES = [
  {
    id: 'Website',
    label: 'Website',
    color: '#dbeafe',
    accent: '#2563eb',
    attachments: ['Image', 'Video', 'Spreadsheet', 'PDF', 'Code'],
    dropdown: {
      label: 'Build tier',
      default: 'Fast',
      options: [
        { value: 'Fast', title: 'Fast', desc: 'One HTML file, no extras. The fastest way to see your idea.' },
        { value: 'Pro', title: 'Pro', desc: 'Best for wireframes that you can reprompt and iterate on, built in React.' },
        { value: 'Max', title: 'Max', desc: 'Fullstack with auth and a database. For sites that need to save and store.' },
      ],
    },
    placeholders: [
      'a minimal portfolio site with a dark theme',
      'a personal financial tracker with charts',
      'a modern SaaS landing page for MechForge',
    ],
  },
  {
    id: 'Mobile App',
    label: 'Mobile App',
    color: '#ede9fe',
    accent: '#7c3aed',
    attachments: ['Spreadsheet', 'PDF', 'Code'],
    dropdown: {
      label: 'Framework',
      default: 'React Native',
      options: [
        { value: 'Auto', title: 'Auto', desc: 'Best framework for the task' },
        { value: 'React Native', title: 'React Native', desc: 'Cross-platform (iOS & Android)' },
        { value: 'Android', title: 'Android', desc: 'Native Android app' },
      ],
    },
    placeholders: [
      'a meditation timer with breathing rings',
      'a daily habit tracker with streak cards',
    ],
  },
  {
    id: 'Code Art',
    label: 'Code Art',
    color: '#fce7f3',
    accent: '#db2777',
    attachments: ['Image', 'Spreadsheet', 'PDF', 'Code'],
    placeholders: [
      'an interactive particle constellation that reacts to cursor',
      'a generative geometric Bauhaus poster',
    ],
  },
  {
    id: 'Code to Video',
    label: 'Code to Video',
    color: '#ffedd5',
    accent: '#ea580c',
    attachments: ['Image', 'Spreadsheet', 'PDF', 'Code'],
    placeholders: [
      'an animated product launch reveal with kinetic typography',
      'a 10-second data story showing growth over time',
    ],
  },
  {
    id: 'PDF',
    label: 'PDF',
    color: '#fee2e2',
    accent: '#dc2626',
    attachments: ['Spreadsheet', 'PDF', 'Code'],
    placeholders: [
      'a crisp 1-page executive project brief',
      'a clean invoice template with itemized totals',
    ],
  },
  {
    id: 'Spreadsheet',
    label: 'Spreadsheet',
    color: '#dcfce7',
    accent: '#16a34a',
    attachments: ['Spreadsheet', 'PDF', 'Code'],
    placeholders: [
      'a monthly household budget with categories and totals',
      'a Q1 product launch milestone tracker',
    ],
  },
  {
    id: 'Image',
    label: 'Image',
    color: '#fef3c7',
    accent: '#d97706',
    attachments: ['Image'],
    dropdown: {
      label: 'Aspect ratio',
      default: 'Auto',
      options: [
        { value: 'Auto', title: 'Auto', desc: 'Let the model decide' },
        { value: '1:1', title: '1:1', desc: '1024 × 1024 · Square' },
        { value: '3:2', title: '3:2', desc: '1536 × 1024 · Landscape' },
        { value: '2:3', title: '2:3', desc: '1024 × 1536 · Portrait' },
        { value: '16:9', title: '16:9', desc: '1792 × 1024 · Wide' },
        { value: '9:16', title: '9:16', desc: '1024 × 1792 · Tall' },
      ],
    },
    placeholders: [
      'a cute cat wearing a tiny astronaut helmet',
      'a sunlit architectural studio with warm wood',
    ],
  },
  {
    id: 'Game',
    label: 'Game',
    color: '#e0e7ff',
    accent: '#4f46e5',
    attachments: ['Image', 'Spreadsheet', 'PDF', 'Code'],
    placeholders: [
      'a retro arcade brick breaker with neon paddles',
      'a fast-paced asteroid dodge survival game',
    ],
  },
  {
    id: 'Text-to-Speech',
    label: 'Text-to-Speech',
    color: '#cffafe',
    accent: '#0891b2',
    attachments: [],
    hasVoiceStyle: true,
    placeholders: [
      'Welcome to MechForge, where your ideas become working software.',
      'A calm guided 30-second breathing exercise.',
    ],
  },
  {
    id: 'Slides',
    label: 'Slides',
    color: '#fae8ff',
    accent: '#c026d3',
    attachments: ['Image'],
    placeholders: [
      'a 5-slide pitch deck for an AI design studio',
      'a quarterly engineering review presentation',
    ],
  },
  {
    id: '3D Asset',
    label: '3D Asset',
    color: '#d1fae5',
    accent: '#059669',
    attachments: ['Image', 'Spreadsheet', 'PDF', 'Code'],
    dropdown: {
      label: 'Quality',
      default: 'Fast',
      options: [
        { value: 'Fast', title: 'Fast', desc: 'A 3D scene in one shot, no extras. The fastest way to see your idea.' },
        { value: 'Max', title: 'Max', desc: 'A real 3D model built in Blender, exported as a .glb you can download.' },
      ],
    },
    placeholders: [
      'a low-poly floating island with a lighthouse',
      'a sleek mechanical keyboard keycap in isometric view',
    ],
  },
  {
    id: 'SVG',
    label: 'SVG',
    color: '#fef9c3',
    accent: '#ca8a04',
    attachments: ['Image'],
    placeholders: [
      'a minimal geometric anvil and spark logo',
      'a clean set of weather icons in vector format',
    ],
  },
];

const DEFAULT_PLACEHOLDERS = [
  'Ask MechForge to build a dashboard for tracking my...',
  'generate a cityscape at golden hour with...',
  'design a minimal logo for a...',
];

const LANGUAGES = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'ar', label: 'العربية', short: 'AR' },
  { code: 'bn', label: 'বাংলা', short: 'BN' },
  { code: 'zh', label: '中文', short: 'ZH' },
  { code: 'fr', label: 'Français', short: 'FR' },
  { code: 'de', label: 'Deutsch', short: 'DE' },
  { code: 'hi', label: 'हिन्दी', short: 'HI' },
  { code: 'it', label: 'Italiano', short: 'IT' },
  { code: 'pt', label: 'Português', short: 'PT' },
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'es', label: 'Español', short: 'ES' },
  { code: 'tr', label: 'Türkçe', short: 'TR' },
  { code: 'ur', label: 'اردو', short: 'UR' },
];

const TRANSLATIONS = {
  en: { hero: 'What are you creating today?', signIn: 'Sign In', leaderboards: 'Leaderboards', models: 'Models', newProject: 'New project', search: 'Search', library: 'Library', blog: 'Blog', methodology: 'Methodology', joinUs: 'Join Us' },
  ar: { hero: 'ماذا تصنع اليوم؟', signIn: 'تسجيل الدخول', leaderboards: 'لوحة الصدارة', models: 'النماذج', newProject: 'مشروع جديد', search: 'بحث', library: 'المكتبة', blog: 'المدونة', methodology: 'المنهجية', joinUs: 'انضم إلينا' },
  bn: { hero: 'আজ আপনি কী তৈরি করছেন?', signIn: 'সাইন ইন', leaderboards: 'লিডারবোর্ড', models: 'মডেল', newProject: 'নতুন প্রজেক্ট', search: 'খুঁজুন', library: 'লাইব্রেরি', blog: 'ব্লগ', methodology: 'পদ্ধতি', joinUs: 'যোগ দিন' },
  zh: { hero: '你今天要创造什么？', signIn: '登录', leaderboards: '排行榜', models: '模型', newProject: '新项目', search: '搜索', library: '资源库', blog: '博客', methodology: '方法论', joinUs: '加入我们' },
  fr: { hero: 'Que créez-vous aujourd’hui ?', signIn: 'Se connecter', leaderboards: 'Classements', models: 'Modèles', newProject: 'Nouveau projet', search: 'Rechercher', library: 'Bibliothèque', blog: 'Blog', methodology: 'Méthodologie', joinUs: 'Rejoindre' },
  de: { hero: 'Was erschaffst du heute?', signIn: 'Anmelden', leaderboards: 'Bestenlisten', models: 'Modelle', newProject: 'Neues Projekt', search: 'Suchen', library: 'Bibliothek', blog: 'Blog', methodology: 'Methodik', joinUs: 'Karriere' },
  hi: { hero: 'आज आप क्या बना रहे हैं?', signIn: 'साइन इन', leaderboards: 'लीडरबोर्ड', models: 'मॉडल्स', newProject: 'नया प्रोजेक्ट', search: 'खोजें', library: 'लाइब्रेरी', blog: 'ब्लॉग', methodology: 'कार्यप्रणाली', joinUs: 'हमसे जुड़ें' },
  it: { hero: 'Cosa stai creando oggi?', signIn: 'Accedi', leaderboards: 'Classifiche', models: 'Modelli', newProject: 'Nuovo progetto', search: 'Cerca', library: 'Libreria', blog: 'Blog', methodology: 'Metodologia', joinUs: 'Unisciti' },
  pt: { hero: 'O que você está criando hoje?', signIn: 'Entrar', leaderboards: 'Rankings', models: 'Modelos', newProject: 'Novo projeto', search: 'Buscar', library: 'Biblioteca', blog: 'Blog', methodology: 'Metodologia', joinUs: 'Carreiras' },
  ru: { hero: 'Что вы создаёте сегодня?', signIn: 'Войти', leaderboards: 'Рейтинги', models: 'Модели', newProject: 'Новый проект', search: 'Поиск', library: 'Библиотека', blog: 'Блог', methodology: 'Методология', joinUs: 'Вакансии' },
  es: { hero: '¿Qué estás creando hoy?', signIn: 'Iniciar sesión', leaderboards: 'Clasificaciones', models: 'Modelos', newProject: 'Nuevo proyecto', search: 'Buscar', library: 'Biblioteca', blog: 'Blog', methodology: 'Metodología', joinUs: 'Únete' },
  tr: { hero: 'Bugün ne oluşturuyorsun?', signIn: 'Giriş Yap', leaderboards: 'Sıralamalar', models: 'Modeller', newProject: 'Yeni proje', search: 'Ara', library: 'Kütüphane', blog: 'Blog', methodology: 'Yöntem', joinUs: 'Katıl' },
  ur: { hero: 'آج آپ کیا بنا رہے ہیں؟', signIn: 'سائن ان', leaderboards: 'لیڈر بورڈ', models: 'ماڈلز', newProject: 'نیا پروجیکٹ', search: 'تلاش', library: 'لائبریری', blog: 'بلاگ', methodology: 'طریقہ کار', joinUs: 'شامل ہوں' },
};

const LEADERBOARD_DATA = [
  { rank: 1, model: 'MechForge-Core 2.5 Pro', provider: 'MechForge', elo: 1384, winRate: '68.4%', category: 'Code', subtab: 'Overall', view: 'DesignArena', license: 'Proprietary' },
  { rank: 2, model: 'Claude Sonnet 4.5', provider: 'Anthropic', elo: 1369, winRate: '65.9%', category: 'Code', subtab: 'Website', view: 'DesignArena', license: 'Proprietary' },
  { rank: 3, model: 'Gemini 2.5 Pro', provider: 'Google', elo: 1358, winRate: '64.2%', category: 'Code', subtab: 'Overall', view: 'Human Intelligence', license: 'Proprietary' },
  { rank: 4, model: 'GPT-5', provider: 'OpenAI', elo: 1349, winRate: '63.1%', category: 'Code', subtab: 'Game Dev', view: 'DesignArena', license: 'Proprietary' },
  { rank: 5, model: 'DeepSeek R2', provider: 'DeepSeek', elo: 1326, winRate: '59.8%', category: 'Code', subtab: 'Mobile Dev', view: 'Human Intelligence', license: 'Open Weights' },
  { rank: 6, model: 'Qwen 3 Coder', provider: 'Alibaba', elo: 1312, winRate: '57.6%', category: 'Code', subtab: '3D Design', view: 'DesignArena', license: 'Open Weights' },
  { rank: 7, model: 'Claude Sonnet 4.5', provider: 'Anthropic', elo: 1352, winRate: '63.5%', category: 'Code', subtab: 'Art & Animation', view: 'DesignArena', license: 'Proprietary' },
  { rank: 8, model: 'Gemini 2.5 Pro', provider: 'Google', elo: 1344, winRate: '62.2%', category: 'Code', subtab: 'Art & Animation', view: 'Human Intelligence', license: 'Proprietary' },
  { rank: 9, model: 'Claude Opus 4', provider: 'Anthropic', elo: 1342, winRate: '62.5%', category: 'Office', subtab: 'Overall', view: 'Human Intelligence', license: 'Proprietary' },
  { rank: 10, model: 'GPT-4o Document Studio', provider: 'OpenAI', elo: 1318, winRate: '58.3%', category: 'Office', subtab: 'Overall', view: 'DesignArena', license: 'Proprietary' },
  { rank: 11, model: 'Imagen 4 Ultra', provider: 'Google', elo: 1365, winRate: '66.1%', category: 'Image', subtab: 'Overall', view: 'DesignArena', license: 'Proprietary' },
  { rank: 12, model: 'FLUX.1 Pro', provider: 'Black Forest Labs', elo: 1334, winRate: '61.0%', category: 'Image', subtab: 'Overall', view: 'Human Intelligence', license: 'Open Weights' },
  { rank: 13, model: 'Veo 3', provider: 'Google', elo: 1355, winRate: '64.8%', category: 'Video', subtab: 'Overall', view: 'DesignArena', license: 'Proprietary' },
  { rank: 14, model: 'Sora Turbo', provider: 'OpenAI', elo: 1338, winRate: '61.7%', category: 'Video', subtab: 'Overall', view: 'Human Intelligence', license: 'Proprietary' },
  { rank: 15, model: 'ElevenLabs Multilingual v3', provider: 'ElevenLabs', elo: 1340, winRate: '62.9%', category: 'Audio', subtab: 'Overall', view: 'Human Intelligence', license: 'Proprietary' },
  { rank: 16, model: 'Gemini Native Audio', provider: 'Google', elo: 1331, winRate: '60.8%', category: 'Audio', subtab: 'Overall', view: 'DesignArena', license: 'Proprietary' },
];

const MODELS_CATALOG = [
  { id: 'mechforge-core-25', name: 'MechForge-Core 2.5 Pro', provider: 'MechForge', io: 'Text → Code / UI', arena: 'Code', license: 'Proprietary', size: 'Frontier', elo: 1384, summary: 'Flagship multi-modal builder for websites, games, and interactive apps.' },
  { id: 'claude-sonnet-45', name: 'Claude Sonnet 4.5', provider: 'Anthropic', io: 'Text → Code / Docs', arena: 'Code', license: 'Proprietary', size: 'Large', elo: 1369, summary: 'High-precision frontend, React, and full-stack reasoning model.' },
  { id: 'gemini-25-pro', name: 'Gemini 2.5 Pro', provider: 'Google', io: 'Multimodal → All', arena: 'Code', license: 'Proprietary', size: 'Frontier', elo: 1358, summary: 'Long-context multimodal engine across code, video, audio, and 3D.' },
  { id: 'gpt-5', name: 'GPT-5', provider: 'OpenAI', io: 'Multimodal → Code / Office', arena: 'Code', license: 'Proprietary', size: 'Frontier', elo: 1349, summary: 'General-purpose reasoning and interactive game/app synthesizer.' },
  { id: 'deepseek-r2', name: 'DeepSeek R2', provider: 'DeepSeek', io: 'Text → Code', arena: 'Code', license: 'Open Weights', size: 'Large', elo: 1326, summary: 'Open-weight reasoning model tuned for algorithms and systems.' },
  { id: 'imagen-4-ultra', name: 'Imagen 4 Ultra', provider: 'Google', io: 'Text → Image', arena: 'Image', license: 'Proprietary', size: 'Medium', elo: 1365, summary: 'Photorealistic and editorial illustration image generator.' },
  { id: 'veo-3', name: 'Veo 3', provider: 'Google', io: 'Text / Code → Video', arena: 'Video', license: 'Proprietary', size: 'Large', elo: 1355, summary: 'High-definition video and motion graphics synthesizer.' },
  { id: 'elevenlabs-v3', name: 'ElevenLabs Multilingual v3', provider: 'ElevenLabs', io: 'Text → Audio', arena: 'Audio', license: 'Proprietary', size: 'Medium', elo: 1340, summary: 'Expressive multilingual speech synthesis with voice style control.' },
];

module.exports = {
  MODES,
  DEFAULT_PLACEHOLDERS,
  LANGUAGES,
  TRANSLATIONS,
  LEADERBOARD_DATA,
  MODELS_CATALOG,
};
