import * as SQLite from 'expo-sqlite';

export type Recipe = {
  id: number;
  title: string;
  image_path: string | null;
  video_path: string | null;
  cook_time_min: number;
  status: 'pending' | 'tried';
  notes: string;
  created_at: string;
  updated_at: string;
  tags: string[];
};

let _db: SQLite.SQLiteDatabase | null = null;
let isInitialized = false;

const getDb = () => {
  if (!_db) {
    _db = SQLite.openDatabaseSync('db.recipeDb', { useNewConnection: true });
    console.log('SQLite path:', _db.databasePath);
  }
  return _db;
};

type RecipeRow = Omit<Recipe, 'tags' | 'video_path'> & {
  tags: string;
  video_path?: string | null;
};

const toRecipe = (row: RecipeRow): Recipe => ({
  ...row,
  video_path: row.video_path ?? null,
  tags: row.tags ? JSON.parse(row.tags) : [],
});

export const createTable = () => {
  if (isInitialized) return;

  const sql = `
    CREATE TABLE IF NOT EXISTS recipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      image_path TEXT,
      video_path TEXT,
      cook_time_min INTEGER DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT DEFAULT '',
      tags TEXT DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    );
  `;

  try {
    getDb().execSync(sql);
  } catch {
    _db = null;
    getDb().execSync(sql);
  }

  // 讓原本就存在的舊 recipes 表自動補上 video_path 欄位
  try {
    getDb().execSync('ALTER TABLE recipes ADD COLUMN video_path TEXT;');
  } catch {
    // 欄位已存在，忽略
  }

  isInitialized = true;
};

export const getAllRecipes = (): Recipe[] => {
  const rows = getDb().getAllSync<RecipeRow>(
    'SELECT * FROM recipes ORDER BY id DESC'
  );
  return rows.map(toRecipe);
};

export const addRecipe = (input: {
  title: string;
  image_path: string | null;
  video_path?: string | null;
  cook_time_min: number;
  status: 'pending' | 'tried';
  notes: string;
  tags: string[];
}) => {
  const now = new Date().toISOString();
  return getDb().runSync(
    `INSERT INTO recipes (title, image_path, video_path, cook_time_min, status, notes, tags, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.title,
    input.image_path,
    input.video_path ?? null,
    input.cook_time_min,
    input.status,
    input.notes,
    JSON.stringify(input.tags),
    now,
    now
  );
};

export const updateRecipeStatus = (
  id: number,
  status: 'pending' | 'tried'
) => {
  const now = new Date().toISOString();
  return getDb().runSync(
    'UPDATE recipes SET status = ?, updated_at = ? WHERE id = ?',
    status,
    now,
    id
  );
};

export const deleteRecipeById = (id: number) => {
  return getDb().runSync('DELETE FROM recipes WHERE id = ?', id);
};

export const clearRecipes = () => {
  getDb().execSync('DELETE FROM recipes');
  console.log('recipes table emptied');
};

// ─── 標籤管理函式 ────────────────────────────────────────────

export const getAllTags = (): string[] => {
  const rows = getDb().getAllSync<{ name: string }>(
    'SELECT name FROM tags ORDER BY id DESC'
  );
  return rows.map((r) => r.name);
};

export const addTag = (name: string) => {
  return getDb().runSync('INSERT INTO tags (name) VALUES (?)', name);
};

export const countRecipesByTag = (tagName: string): number => {
  const recipes = getAllRecipes();
  return recipes.filter((r) => r.tags.includes(tagName)).length;
};

export const renameTag = (oldName: string, newName: string) => {
  const db = getDb();
  db.runSync('UPDATE tags SET name = ? WHERE name = ?', newName, oldName);
  const recipes = getAllRecipes();
  for (const r of recipes) {
    if (r.tags.includes(oldName)) {
      const nextTags = r.tags.map((t) => (t === oldName ? newName : t));
      db.runSync(
        'UPDATE recipes SET tags = ? WHERE id = ?',
        JSON.stringify(nextTags),
        r.id
      );
    }
  }
};

export const updateRecipe = (
  id: number,
  fields: {
    title: string;
    cook_time_min: number | null;
    notes: string;
  }
) => {
  const now = new Date().toISOString();
  return getDb().runSync(
    `UPDATE recipes
     SET title = ?, cook_time_min = ?, notes = ?, updated_at = ?
     WHERE id = ?`,
    fields.title,
    fields.cook_time_min ?? 0,
    fields.notes,
    now,
    id
  );
};


export const deleteTag = (tagName: string) => {
  const db = getDb();
  db.runSync('DELETE FROM tags WHERE name = ?', tagName);
  const recipes = getAllRecipes();
  for (const r of recipes) {
    if (r.tags.includes(tagName)) {
      const nextTags = r.tags.filter((t) => t !== tagName);
      db.runSync(
        'UPDATE recipes SET tags = ? WHERE id = ?',
        JSON.stringify(nextTags),
        r.id
      );
    }
  }
};





export default function RecipesDb() {
  return null;
}
