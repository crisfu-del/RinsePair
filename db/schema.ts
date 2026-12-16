import { integer, sqliteTable, text, index } from "drizzle-orm/sqlite-core";

// The only credential is a browser-generated consent capability or a server-minted
// equivalent. Keep a one-way digest for checking requests. No event log.
export const participation = sqliteTable("participation", {
  digest: text("digest").primaryKey(),
  joined: integer("joined").notNull(),
  demo: integer("demo").notNull().default(0),
  firstPhoto: integer("first_photo"),
  exported: integer("exported").notNull().default(0),
  reused: integer("reused").notNull().default(0),
  cleanup: integer("cleanup").notNull().default(0),
}, table => [index("participation_joined").on(table.joined)]);
