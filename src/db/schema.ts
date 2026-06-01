import { pgTable, serial, text, integer, timestamp, boolean, varchar, index, primaryKey, uniqueIndex, real, date } from "drizzle-orm/pg-core";
import { relations} from "drizzle-orm";


// ==========================================
// MOVIES
// ==========================================

export const movies = pgTable("movies", {
  id: serial("id").primaryKey(),
  tmdbId: integer("tmdb_id").notNull(),
  title: text("title").notNull(),
  slug: varchar("slug", { length: 191 }).notNull(),
  releaseDate: date("release_date").notNull(),
  duration: integer("duration"), // minutes
  plotSummary: text("plot_summary"),
  posterUrl: varchar("poster_url", { length: 255 }),
  backdropUrl: varchar("backdrop_url", { length: 255 }),
  rating: real("rating"), // out of 10
  genre: varchar("genre", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});


// ==========================================
// SHOWTIMES
// ==========================================

export const showtimes = pgTable("showtimes", {
  id: serial("id").primaryKey(),
  movieId: integer("movie_id").notNull().references(() => movies.id, { onDelete: "cascade" }),
  cinemaId: integer("cinema_id").notNull().references(() => cinemas.id, { onDelete: "cascade" }),
  startTime: timestamp("start_time").notNull(),
  price: integer("price").notNull(), // Bangladesh Taka
  createdAt: timestamp("created_at").defaultNow().notNull(),
});


// ==========================================
// CINEMAS
// ==========================================

export const cinemas = pgTable("cinemas", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 191 }).notNull(),
  location: varchar("location", { length: 255 }).notNull(),
  totalScreens: integer("total_screens").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});


// ==========================================
// SEATS
// ==========================================

export const seats = pgTable("seats", {
  id: serial("id").primaryKey(),
  screenId: integer("screen_id").notNull().references(() => screens.id, { onDelete: "cascade" }),
  row: varchar("row", { length: 20 }).notNull(),
  seatNumber: varchar("seat_number", { length: 20 }).notNull(),
  isPremium: boolean("is_premium").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});


// ==========================================
// SCREENS
// ==========================================

export const screens = pgTable("screens", {
  id: serial("id").primaryKey(),
  cinemaId: integer("cinema_id").notNull().references(() => cinemas.id, { onDelete: "cascade" }),
  screenNumber: varchar("screen_number", { length: 50 }).notNull(),
  capacity: integer("capacity").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});


// ==========================================
// USERS & AUTH
// ==========================================

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 191 }).notNull(),
  email: varchar("email", { length: 191 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(), // hashed
  role: varchar("role", { length: 20 }).notNull().default("user"), // 'admin', 'staff', 'user'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: varchar("token", { length: 191 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});


// ==========================================
// BOOKINGS
// ==========================================

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  showtimeId: integer("showtime_id").notNull().references(() => showtimes.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  totalAmount: integer("total_amount").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"), // 'pending', 'confirmed', 'cancelled'
  paymentMethod: varchar("payment_method", { length: 20 }), // 'card', 'mobile_banking'
  paymentId: varchar("payment_id", { length: 191 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});


// ==========================================
// BOOKED SEATS
// ==========================================

export const bookedSeats = pgTable("booked_seats", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  seatId: integer("seat_id").notNull().references(() => seats.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});


// ==========================================
// RELATIONSHIPS
// ==========================================

export const moviesRelations = relations(movies, ({ many }) => ({
  showtimes: many(showtimes),
}));

export const cinemasRelations = relations(cinemas, ({ many }) => ({
  screens: many(screens),
}));

export const screensRelations = relations(screens, ({ one, many }) => ({
  cinema: one(cinemas, {
    fields: [screens.cinemaId],
    references: [cinemas.id],
  }),
  seats: many(seats),
}));

export const seatsRelations = relations(seats, ({ one, many }) => ({
  screen: one(screens, {
    fields: [seats.screenId],
    references: [screens.id],
  }),
  bookedSeats: many(bookedSeats),
}));

export const showtimesRelations = relations(showtimes, ({ one, many }) => ({
  movie: one(movies, {
    fields: [showtimes.movieId],
    references: [movies.id],
  }),
  cinema: one(cinemas, {
    fields: [showtimes.cinemaId],
    references: [cinemas.id],
  }),
  bookings: many(bookings),
}));

export const usersRelations = relations(users, ({ many }) => ({
  bookings: many(bookings),
  sessions: many(sessions),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  showtime: one(showtimes, {
    fields: [bookings.showtimeId],
    references: [showtimes.id],
  }),
  user: one(users, {
    fields: [bookings.userId],
    references: [users.id],
  }),
  bookedSeats: many(bookedSeats),
}));

export const bookedSeatsRelations = relations(bookedSeats, ({ one }) => ({
  booking: one(bookings, {
    fields: [bookedSeats.bookingId],
    references: [bookings.id],
  }),
  seat: one(seats, {
    fields: [bookedSeats.seatId],
    references: [seats.id],
  }),
}));
