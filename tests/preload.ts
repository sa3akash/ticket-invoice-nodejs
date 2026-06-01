import { join } from "node:path"
import { PGlite } from "@electric-sql/pglite"
import { mock } from "bun:test"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"
import redis from "ioredis-mock"

console.time("PGLite init")

const pglite = new PGlite()
export const db = drizzle(pglite)

mock.module("??", () => ({ default: () => pglite }))

mock.module("drizzle-orm/bun-sql", () => ({ drizzle }))
mock.module("ioredis", () => ({ Redis: redis, default: redis }))

await migrate(db, {
  migrationsFolder: join(import.meta.dir, "..", "drizzle"),
})

console.timeEnd("PGLite init")
