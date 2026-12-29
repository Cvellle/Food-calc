import {
  pgTable,
  serial,
  boolean,
  uuid,
  integer,
  text,
  decimal,
  timestamp,
  jsonb,
  date,
  index,
  primaryKey,
  unique
} from 'drizzle-orm/pg-core';

export const ingredients = pgTable('ingredients', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  quantity: integer('quantity'),
  created_at: timestamp('created_at', {precision: 6}).defaultNow()
});

export const items = pgTable('items', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  category: text('category').notNull()
});

export const nutrients = pgTable('nutrients', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  unit: text('unit').notNull()
});

export const itemNutrients = pgTable(
  'item_nutrients',
  {
    item_id: integer('item_id')
      .notNull()
      .references(() => items.id),
    nutrient_id: integer('nutrient_id')
      .notNull()
      .references(() => nutrients.id),
    per_100g: decimal('per_100g', {precision: 10, scale: 2}).notNull(),
    per_unit: decimal('per_unit', {precision: 10, scale: 2})
  },
  (t) => [primaryKey({columns: [t.item_id, t.nutrient_id]})]
);

export const meals = pgTable('meals', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  image: jsonb('image'),
  // Null for shared meals; owned meals are visible only to their owner
  owner_id: integer('owner_id').references(() => users.id, {
    onDelete: 'cascade'
  })
});

export const mealItems = pgTable(
  'meal_items',
  {
    id: serial('id'),
    meal_id: integer('meal_id')
      .notNull()
      .references(() => meals.id, {onDelete: 'cascade'}),
    item_id: integer('item_id')
      .notNull()
      .references(() => items.id, {onDelete: 'cascade'}),
    quantity: decimal('quantity', {precision: 6, scale: 2}).notNull(),
    measurement: text('measurement').notNull().default('grams')
  },
  (t) => [unique('meal_items_meal_id_item_id_unique').on(t.meal_id, t.item_id)]
);

export const nutrientThresholds = pgTable('nutrient_thresholds', {
  nutrient_id: integer('nutrient_id').primaryKey(),
  nutrient_key: text('nutrient_key'),
  unit: text('unit'),
  min_value: decimal('min_value'),
  max_value: decimal('max_value')
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  roles: jsonb('roles').$type<Record<string, number>>().default({'User': 2001}),
  refresh_token: text('refresh_token'),
  profile_image: jsonb('profile_image'),
  created_at: timestamp('created_at', {withTimezone: true, precision: 6}).defaultNow()
});

export const dailyMeals = pgTable(
  'daily_meals',
  {
    id: serial('id').primaryKey(),
    user_id: integer('user_id')
      .notNull()
      .references(() => users.id, {onDelete: 'cascade'}),
    meal_id: integer('meal_id')
      .notNull()
      .references(() => meals.id),
    consumed_on: date('consumed_on', {mode: 'string'}).notNull()
  },
  (t) => [index('idx_daily_meals_user_date').on(t.user_id, t.consumed_on)]
);

export const chatRooms = pgTable('chat_rooms', {
  // Lowercase name, so that names are unique regardless of case
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  created_at: timestamp('created_at', {withTimezone: true})
    .notNull()
    .defaultNow()
});

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: uuid('id').primaryKey(),
    room_id: text('room_id')
      .notNull()
      .references(() => chatRooms.id, {onDelete: 'cascade'}),
    // Public id of the browser, since guests chat without an account
    sender_id: text('sender_id').notNull(),
    sender_name: text('sender_name').notNull(),
    is_guest: boolean('is_guest').notNull(),
    text: text('text').notNull(),
    sent_at: timestamp('sent_at', {withTimezone: true}).notNull()
  },
  (t) => [index('idx_chat_messages_room_sent').on(t.room_id, t.sent_at)]
);
