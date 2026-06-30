export const BRUSH_COLORS = [
  { id: 'black', value: '#000000', label: 'Чёрный' },
  { id: 'red', value: '#ef4444', label: 'Красный' },
  { id: 'blue', value: '#3b82f6', label: 'Синий' },
  { id: 'green', value: '#22c55e', label: 'Зелёный' },
  { id: 'yellow', value: '#eab308', label: 'Жёлтый' },
  { id: 'purple', value: '#a855f7', label: 'Фиолетовый' },
  { id: 'orange', value: '#f97316', label: 'Оранжевый' },
  { id: 'brown', value: '#92400e', label: 'Коричневый' },
];

export const BRUSH_SIZES = [
  { id: 'thin', value: 2, label: 'Тонкая' },
  { id: 'medium', value: 4, label: 'Средняя' },
  { id: 'thick', value: 8, label: 'Толстая' },
];

export const ERASER_SIZE = 20;

export const CHAIN_LENGTHS = [4, 6, 8];
export const DRAW_TIMES = [30, 45, 60];
export const GUESS_TIMES = [15, 20, 30];

export const DEFAULT_SETTINGS = {
  chainLength: 6,
  drawTime: 45,
  guessTime: 20,
  category: 'simple',
  customWord: '',
  customWords: '',
  phoneMode: 'own',
};

export const REACTION_EMOJIS = ['😂', '🤣', '💀', '👏', '🔥', '❤️'];

export const PLAYER_EMOJIS = ['🟠', '🟣', '🔵', '🟢', '🟡', '🔴', '🟤', '⚪'];

export const ARCHIVE_KEY = 'phone-crocodile-archive';
