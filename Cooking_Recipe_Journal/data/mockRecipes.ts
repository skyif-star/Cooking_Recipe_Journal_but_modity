export type Recipe = {
  id: number;
  title: string;
  image_path: string | null;
  cook_time_min: number;
  status: 'pending' | 'tried';
  tried_at: string | null;
  ingredients: string;
  steps: string;
  personal_notes: string;
  created_at: string;
  updated_at: string;
  tags: string[];
};

export let TAGS_DATA: string[] = ['中餐', '甜品', '煲湯', '麵飯'];

export function updateTagsData(nextTags: string[]) {
  TAGS_DATA = nextTags;
}

export const RECIPES_DATA: Recipe[] = [
  {
    id: 1,
    title: '番茄炒蛋',
    image_path: null,
    cook_time_min: 15,
    status: 'tried',
    tried_at: '2026-12-01T18:20:00Z',
    ingredients: '',
    steps: '',
    personal_notes: '蛋要先炒嫩一點盛起，下次可以加少許糖中和番茄酸味。',
    created_at: '2026-12-01T18:20:00Z',
    updated_at: '2026-12-05T19:10:00Z',
    tags: ['中餐'],
  },
  {
    id: 2,
    title: '芋泥奶凍',
    image_path: null,
    cook_time_min: 40,
    status: 'pending',
    tried_at: null,
    ingredients: '',
    steps: '',
    personal_notes: '想試試看減糖版，冷藏至少 3 小時口感較好。',
    created_at: '2026-12-03T14:00:00Z',
    updated_at: '2026-12-03T14:00:00Z',
    tags: ['甜品'],
  },
  {
    id: 3,
    title: '羅宋湯',
    image_path: null,
    cook_time_min: 90,
    status: 'pending',
    tried_at: null,
    ingredients: '',
    steps: '',
    personal_notes: '牛腩先汆水，加入紅菜頭與西芹慢慢熬煮。',
    created_at: '2026-12-06T11:30:00Z',
    updated_at: '2026-12-06T11:30:00Z',
    tags: ['煲湯', '中餐'],
  },
  {
    id: 4,
    title: '番茄肉醬意粉',
    image_path: null,
    cook_time_min: 35,
    status: 'tried',
    tried_at: '2026-12-10T20:15:00Z',
    ingredients: '',
    steps: '',
    personal_notes: '意粉煮 8 分鐘剛剛好，留一點煮麵水拌醬更濃郁。',
    created_at: '2026-12-10T20:15:00Z',
    updated_at: '2026-12-12T20:45:00Z',
    tags: ['麵飯', '中餐'],
  },
  {
    id: 5,
    title: '滑蛋蝦仁飯',
    image_path: null,
    cook_time_min: 20,
    status: 'tried',
    tried_at: '2026-12-14T19:00:00Z',
    ingredients: '',
    steps: '',
    personal_notes: '蝦仁先用少許生粉和胡椒粉醃 10 分鐘，蛋液關火用餘溫拌勻。',
    created_at: '2026-12-14T19:00:00Z',
    updated_at: '2026-12-15T19:30:00Z',
    tags: ['麵飯', '中餐'],
  },
  {
    id: 6,
    title: '綠豆沙糖水',
    image_path: null,
    cook_time_min: 60,
    status: 'pending',
    tried_at: null,
    ingredients: '',
    steps: '',
    personal_notes: '可以加一小塊陳皮與臭草，最後才放片糖。',
    created_at: '2026-12-18T16:40:00Z',
    updated_at: '2026-12-18T16:40:00Z',
    tags: ['甜品', '煲湯'],
  },
];
