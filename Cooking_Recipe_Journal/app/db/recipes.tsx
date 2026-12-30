import * as SQLite from 'expo-sqlite';
import { deleteMediaPermanently } from '@/utils/media';

export type Recipe = {
  id: number;
  title: string;
  image_path: string | null;
  video_path: string | null;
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

export type RecipeActivity = {
  id: number;
  recipe_id: number;
  activity_date: string;
  created_at: string;
  recipe: Recipe;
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

type RecipeRow = Omit<Recipe, 'tags'> & {
  tags: string;
};

const toLocalDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseLegacyNotes = (notes: string | null) => {
  const text = notes?.trim() ?? '';
  if (!text) {
    return { ingredients: '', steps: '', personal_notes: '' };
  }

  const markers = ['【食材】', '【烹調步驟】', '【個人備註】'];
  if (!markers.some((marker) => text.includes(marker))) {
    return { ingredients: '', steps: '', personal_notes: text };
  }

  const extract = (label: string) => {
    const regex = new RegExp(`【${label}】\\s*([\\s\\S]*?)(?=\\n*【|$)`);
    return text.match(regex)?.[1].trim() ?? '';
  };

  return {
    ingredients: extract('食材'),
    steps: extract('烹調步驟'),
    personal_notes: extract('個人備註'),
  };
};

const toRecipe = (row: RecipeRow): Recipe => ({
  ...row,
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
      tried_at TEXT,
      ingredients TEXT NOT NULL DEFAULT '',
      steps TEXT NOT NULL DEFAULT '',
      personal_notes TEXT NOT NULL DEFAULT '',
      tags TEXT DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS recipe_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipe_id INTEGER NOT NULL,
      activity_date TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS recipe_activities_date_idx
      ON recipe_activities (activity_date);
  `;

  const db = getDb();
  const activitiesAlreadyExisted =
    db.getAllSync<{ name: string }>(
      `SELECT name FROM sqlite_master
       WHERE type = 'table' AND name = 'recipe_activities'`
    ).length > 0;
  const normalizedTables = db.getAllSync<{ name: string }>(
    `SELECT name FROM sqlite_master
     WHERE type = 'table'
       AND name IN ('recipe_ingredients', 'recipe_steps', 'recipe_tags')`
  );
  const hasNormalizedTables = normalizedTables.length > 0;
  const activityHasRecipeForeignKey =
    db.getAllSync<{ table: string }>(
      'PRAGMA foreign_key_list(recipe_activities)'
    ).some((key) => key.table === 'recipes');
  db.execSync('PRAGMA foreign_keys = OFF;');

  db.withTransactionSync(() => {
    db.execSync(sql);
    const existingColumns = new Set(
      db.getAllSync<{ name: string }>('PRAGMA table_info(recipes)').map(
        (column) => column.name
      )
    );
    const recipeColumns = [
      'ingredients',
      'steps',
      'personal_notes',
      'tried_at',
      'tags',
    ] as const;
    const missingRecipeColumns = recipeColumns.filter(
      (column) => !existingColumns.has(column)
    );

    if (!existingColumns.has('video_path')) {
      db.execSync('ALTER TABLE recipes ADD COLUMN video_path TEXT;');
    }

    for (const column of missingRecipeColumns) {
      const definition =
        column === 'tried_at'
          ? 'TEXT'
          : column === 'tags'
            ? "TEXT DEFAULT '[]'"
            : "TEXT NOT NULL DEFAULT ''";
      db.execSync(`ALTER TABLE recipes ADD COLUMN ${column} ${definition};`);
    }

    if (missingRecipeColumns.length > 0 && existingColumns.has('notes')) {
      const oldRecipes = db.getAllSync<{ id: number; notes: string | null }>(
        'SELECT id, notes FROM recipes'
      );

      for (const oldRecipe of oldRecipes) {
        const fields = parseLegacyNotes(oldRecipe.notes);
        db.runSync(
          `UPDATE recipes
           SET ingredients = ?, steps = ?, personal_notes = ?
           WHERE id = ?`,
          fields.ingredients,
          fields.steps,
          fields.personal_notes,
          oldRecipe.id
        );
      }

      db.execSync('ALTER TABLE recipes DROP COLUMN notes;');
    }

    if (hasNormalizedTables) {
      const recipeIds = db.getAllSync<{ id: number }>('SELECT id FROM recipes');
      const ingredientsByRecipe = new Map<number, string[]>();
      const stepsByRecipe = new Map<number, string[]>();
      const tagsByRecipe = new Map<number, string[]>();

      if (normalizedTables.some((table) => table.name === 'recipe_ingredients')) {
        for (const row of db.getAllSync<{
          recipe_id: number;
          value: string;
        }>(
          'SELECT recipe_id, value FROM recipe_ingredients ORDER BY recipe_id, position'
        )) {
          const items = ingredientsByRecipe.get(row.recipe_id) ?? [];
          items.push(row.value);
          ingredientsByRecipe.set(row.recipe_id, items);
        }
      }

      if (normalizedTables.some((table) => table.name === 'recipe_steps')) {
        for (const row of db.getAllSync<{
          recipe_id: number;
          value: string;
        }>(
          'SELECT recipe_id, value FROM recipe_steps ORDER BY recipe_id, position'
        )) {
          const items = stepsByRecipe.get(row.recipe_id) ?? [];
          items.push(row.value);
          stepsByRecipe.set(row.recipe_id, items);
        }
      }

      if (normalizedTables.some((table) => table.name === 'recipe_tags')) {
        for (const row of db.getAllSync<{
          recipe_id: number;
          name: string;
        }>(
          `SELECT recipe_tags.recipe_id, tags.name
           FROM recipe_tags
           JOIN tags ON tags.id = recipe_tags.tag_id
           ORDER BY recipe_tags.recipe_id, recipe_tags.position`
        )) {
          const items = tagsByRecipe.get(row.recipe_id) ?? [];
          items.push(row.name);
          tagsByRecipe.set(row.recipe_id, items);
        }
      }

      for (const recipe of recipeIds) {
        db.runSync(
          `UPDATE recipes SET ingredients = ?, steps = ?, tags = ?
           WHERE id = ?`,
          (ingredientsByRecipe.get(recipe.id) ?? []).join('\n'),
          (stepsByRecipe.get(recipe.id) ?? []).join('\n'),
          JSON.stringify(tagsByRecipe.get(recipe.id) ?? []),
          recipe.id
        );
      }

      for (const table of normalizedTables) {
        db.execSync(`DROP TABLE ${table.name};`);
      }
    }

    if (!existingColumns.has('tried_at')) {
      const triedRecipes = db.getAllSync<{
        id: number;
        activity_date: string | null;
        image_path: string | null;
        created_at: string;
      }>(
        `SELECT id,
                (SELECT activity_date FROM recipe_activities
                 WHERE recipe_id = recipes.id
                 ORDER BY activity_date DESC, created_at DESC, id DESC
                 LIMIT 1) AS activity_date,
                image_path,
                created_at
         FROM recipes
         WHERE status = 'tried'`
      );

      for (const recipe of triedRecipes) {
        if (recipe.activity_date) {
          db.runSync(
            'UPDATE recipes SET tried_at = ? WHERE id = ?',
            new Date(`${recipe.activity_date}T12:00:00`).toISOString(),
            recipe.id
          );
          continue;
        }

        const match = recipe.image_path?.match(/recipe_(\d+)\.jpg/i);
        const timestamp = match ? Number(match[1]) : Number.NaN;
        const imageDate = new Date(timestamp);
        const triedAt = !Number.isNaN(imageDate.getTime())
          ? imageDate.toISOString()
          : recipe.created_at;
        db.runSync('UPDATE recipes SET tried_at = ? WHERE id = ?', triedAt, recipe.id);
      }
    }

    if (!activitiesAlreadyExisted) {
      const triedRecipes = db.getAllSync<{
        id: number;
        tried_at: string | null;
        image_path: string | null;
        created_at: string;
      }>(
        `SELECT id,
                ${existingColumns.has('tried_at') ? 'tried_at' : 'NULL AS tried_at'},
                image_path,
                created_at
         FROM recipes
         WHERE status = 'tried'`
      );
      const recordedAt = new Date().toISOString();

      for (const recipe of triedRecipes) {
        const match = recipe.image_path?.match(/recipe_(\d+)\.jpg/i);
        const imageTimestamp = match ? Number(match[1]) : Number.NaN;
        const imageDate = new Date(imageTimestamp);
        const dateValue =
          recipe.tried_at ??
          (!Number.isNaN(imageDate.getTime())
            ? imageDate.toISOString()
            : recipe.created_at);
        const parsedDate = new Date(dateValue);
        const activityDate = Number.isNaN(parsedDate.getTime())
          ? dateValue.slice(0, 10)
          : toLocalDateKey(parsedDate);
        db.runSync(
          `INSERT INTO recipe_activities (recipe_id, activity_date, created_at)
           VALUES (?, ?, ?)`,
          recipe.id,
          activityDate,
          recordedAt
        );
      }
    }

    if (activityHasRecipeForeignKey) {
      db.execSync('ALTER TABLE recipe_activities RENAME TO recipe_activities_legacy;');
      db.execSync(`
        CREATE TABLE recipe_activities (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          recipe_id INTEGER NOT NULL,
          activity_date TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        INSERT INTO recipe_activities (id, recipe_id, activity_date, created_at)
        SELECT id, recipe_id, activity_date, created_at
        FROM recipe_activities_legacy;
        DROP TABLE recipe_activities_legacy;
        CREATE INDEX IF NOT EXISTS recipe_activities_date_idx
          ON recipe_activities (activity_date);
      `);
    }

    db.execSync(`
      DROP INDEX IF EXISTS recipe_activities_recipe_id_idx;
      DROP INDEX IF EXISTS recipe_tags_tag_id_idx;
    `);
  });

  isInitialized = true;
};

export const getAllRecipeActivities = (): RecipeActivity[] => {
  const rows = getDb().getAllSync<
    Omit<RecipeActivity, 'recipe'> & { recipe_id: number }
  >(
    `SELECT id, recipe_id, activity_date, created_at
     FROM recipe_activities
     ORDER BY activity_date DESC, created_at DESC, id DESC`
  );

  const recipesById = new Map(
    getAllRecipes().map((recipe) => [recipe.id, recipe] as const)
  );

  return rows.map((row) => {
    const recipe = recipesById.get(row.recipe_id);
    if (!recipe) {
      throw new Error(
        `Activity ${row.id} refers to missing recipe ${row.recipe_id}`
      );
    }
    return { ...row, recipe };
  });
};

export const syncCompletedRecipeActivities = () => {
  const db = getDb();
  const today = toLocalDateKey(new Date());
  const completedActivities = db.getAllSync<{
    recipe_id: number;
    activity_date: string;
    activity_created_at: string;
    status: Recipe['status'];
    tried_at: string | null;
    updated_at: string;
  }>(
    `SELECT recipe_activities.recipe_id,
            MAX(recipe_activities.activity_date) AS activity_date,
            MAX(recipe_activities.created_at) AS activity_created_at,
            recipes.status,
            recipes.tried_at,
            recipes.updated_at
     FROM recipe_activities
     JOIN recipes ON recipes.id = recipe_activities.recipe_id
     WHERE recipe_activities.activity_date <= ?
     GROUP BY recipe_activities.recipe_id`,
    today
  );
  const now = new Date().toISOString();

  db.withTransactionSync(() => {
    for (const activity of completedActivities) {
      const activityCreatedAt = new Date(activity.activity_created_at);
      const recipeUpdatedAt = new Date(activity.updated_at);
      if (
        activity.status === 'pending' &&
        !Number.isNaN(activityCreatedAt.getTime()) &&
        !Number.isNaN(recipeUpdatedAt.getTime()) &&
        recipeUpdatedAt >= activityCreatedAt
      ) {
        continue;
      }

      const currentTriedDate = activity.tried_at
        ? new Date(activity.tried_at)
        : null;
      if (
        activity.status === 'tried' &&
        currentTriedDate &&
        !Number.isNaN(currentTriedDate.getTime()) &&
        toLocalDateKey(currentTriedDate) === activity.activity_date
      ) {
        continue;
      }

      db.runSync(
        'UPDATE recipes SET status = ?, tried_at = ?, updated_at = ? WHERE id = ?',
        'tried',
        new Date(`${activity.activity_date}T12:00:00`).toISOString(),
        now,
        activity.recipe_id
      );
    }
  });
};

export const addRecipeActivity = (recipeId: number, activityDate: string) => {
  const selectedDate = new Date(`${activityDate}T12:00:00`);
  if (
    Number.isNaN(selectedDate.getTime()) ||
    toLocalDateKey(selectedDate) !== activityDate
  ) {
    throw new Error('Invalid activity date');
  }

  const db = getDb();
  const now = new Date().toISOString();
  const isCompleted = activityDate <= toLocalDateKey(new Date());
  db.withTransactionSync(() => {
    const matchingRecipes = db.getAllSync<{ id: number }>(
      'SELECT id FROM recipes WHERE id = ?',
      recipeId
    );
    if (matchingRecipes.length === 0) {
      throw new Error(`Recipe ${recipeId} does not exist`);
    }

    db.runSync(
      `INSERT INTO recipe_activities (recipe_id, activity_date, created_at)
       VALUES (?, ?, ?)`,
      recipeId,
      activityDate,
      now
    );
    if (isCompleted) {
      db.runSync(
        'UPDATE recipes SET status = ?, tried_at = ?, updated_at = ? WHERE id = ?',
        'tried',
        selectedDate.toISOString(),
        now,
        recipeId
      );
    }
  });
};

export const deleteRecipeActivity = (id: number) => {
  const db = getDb();
  db.withTransactionSync(() => {
    const activity = db.getFirstSync<{ recipe_id: number }>(
      'SELECT recipe_id FROM recipe_activities WHERE id = ?',
      id
    );
    if (!activity) return;

    db.runSync('DELETE FROM recipe_activities WHERE id = ?', id);
    const today = toLocalDateKey(new Date());
    const latestActivity = db.getFirstSync<{ activity_date: string }>(
      `SELECT activity_date FROM recipe_activities
       WHERE recipe_id = ? AND activity_date <= ?
       ORDER BY activity_date DESC, created_at DESC, id DESC
       LIMIT 1`,
      activity.recipe_id,
      today
    );
    const now = new Date().toISOString();
    db.runSync(
      'UPDATE recipes SET status = ?, tried_at = ?, updated_at = ? WHERE id = ?',
      latestActivity ? 'tried' : 'pending',
      latestActivity
        ? new Date(`${latestActivity.activity_date}T12:00:00`).toISOString()
        : null,
      now,
      activity.recipe_id
    );
  });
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
  ingredients: string;
  steps: string;
  personal_notes: string;
  tags: string[];
}) => {
  const now = new Date().toISOString();
  const db = getDb();
  let result: ReturnType<typeof db.runSync> | undefined;
  db.withTransactionSync(() => {
    const insertedRecipe = db.runSync(
      `INSERT INTO recipes (title, image_path, video_path, cook_time_min, status, tried_at, ingredients, steps, personal_notes, tags, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      input.title,
      input.image_path,
      input.video_path ?? null,
      input.cook_time_min,
      input.status,
      input.status === 'tried' ? now : null,
      input.ingredients,
      input.steps,
      input.personal_notes,
      JSON.stringify(input.tags),
      now,
      now
    );
    result = insertedRecipe;

    if (input.status === 'tried') {
      db.runSync(
        `INSERT INTO recipe_activities (recipe_id, activity_date, created_at)
         VALUES (?, ?, ?)`,
        insertedRecipe.lastInsertRowId,
        toLocalDateKey(new Date()),
        now
      );
    }
  });

  if (!result) throw new Error('Recipe could not be created');
  return result;
};

export const updateRecipeStatus = (
  id: number,
  status: 'pending' | 'tried'
) => {
  const now = new Date().toISOString();
  const db = getDb();
  let result: ReturnType<typeof db.runSync> | undefined;
  db.withTransactionSync(() => {
    const updateResult = db.runSync(
      'UPDATE recipes SET status = ?, tried_at = ?, updated_at = ? WHERE id = ?',
      status,
      status === 'tried' ? now : null,
      now,
      id
    );
    result = updateResult;
    if (status === 'tried' && updateResult.changes > 0) {
      db.runSync(
        `INSERT INTO recipe_activities (recipe_id, activity_date, created_at)
         VALUES (?, ?, ?)`,
        id,
        toLocalDateKey(new Date()),
        now
      );
    }
  });
  if (!result) throw new Error('Recipe status could not be updated');
  return result;
};

export const deleteRecipeById = (id: number) => {
  const db = getDb();
  let result: ReturnType<typeof db.runSync> | undefined;
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM recipe_activities WHERE recipe_id = ?', id);
    result = db.runSync('DELETE FROM recipes WHERE id = ?', id);
  });
  if (!result) throw new Error('Recipe could not be deleted');
  return result;
};

export const clearRecipes = () => {
  const db = getDb();
  const recipes = db.getAllSync<{
    image_path: string | null;
    video_path: string | null;
  }>('SELECT image_path, video_path FROM recipes');
  const mediaPaths = new Set<string>();
  for (const recipe of recipes) {
    if (recipe.image_path) mediaPaths.add(recipe.image_path);
    if (recipe.video_path) mediaPaths.add(recipe.video_path);
  }

  db.withTransactionSync(() => {
    db.execSync('DELETE FROM recipe_activities; DELETE FROM recipes;');
  });

  for (const uri of mediaPaths) {
    deleteMediaPermanently(uri);
  }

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
  return recipes.filter((recipe) => recipe.tags.includes(tagName)).length;
};

export const renameTag = (oldName: string, newName: string) => {
  const db = getDb();
  db.runSync('UPDATE tags SET name = ? WHERE name = ?', newName, oldName);
  const recipes = getAllRecipes();
  for (const recipe of recipes) {
    if (recipe.tags.includes(oldName)) {
      const nextTags = recipe.tags.map((tag) =>
        tag === oldName ? newName : tag
      );
      db.runSync(
        'UPDATE recipes SET tags = ? WHERE id = ?',
        JSON.stringify(nextTags),
        recipe.id
      );
    }
  }
};

export const updateRecipe = (
  id: number,
  fields: {
    title: string;
    image_path: string | null;
    cook_time_min: number | null;
    tags: string[];
    ingredients: string;
    steps: string;
    personal_notes: string;
  }
) => {
  const now = new Date().toISOString();
  return getDb().runSync(
    `UPDATE recipes
     SET title = ?, image_path = ?, cook_time_min = ?, ingredients = ?,
         steps = ?, personal_notes = ?, tags = ?, updated_at = ?
     WHERE id = ?`,
    fields.title,
    fields.image_path,
    fields.cook_time_min ?? 0,
    fields.ingredients,
    fields.steps,
    fields.personal_notes,
    JSON.stringify(fields.tags),
    now,
    id
  );
};

export const deleteTag = (tagName: string) => {
  const db = getDb();
  db.runSync('DELETE FROM tags WHERE name = ?', tagName);
  const recipes = getAllRecipes();
  for (const recipe of recipes) {
    if (recipe.tags.includes(tagName)) {
      const nextTags = recipe.tags.filter((tag) => tag !== tagName);
      db.runSync(
        'UPDATE recipes SET tags = ? WHERE id = ?',
        JSON.stringify(nextTags),
        recipe.id
      );
    }
  }
};





export default function RecipesDb() {
  return null;
}
