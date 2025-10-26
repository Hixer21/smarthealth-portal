import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Patients table - stores patient information
 */
export const patients = mysqlTable("patients", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  age: int("age"),
  gender: mysqlEnum("gender", ["male", "female", "other"]),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 50 }),
  address: text("address"),
  medicalHistory: text("medicalHistory"),
  status: mysqlEnum("status", ["active", "inactive", "critical"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Patient = typeof patients.$inferSelect;
export type InsertPatient = typeof patients.$inferInsert;

/**
 * Devices table - stores Vital Watch device information
 */
export const devices = mysqlTable("devices", {
  id: int("id").autoincrement().primaryKey(),
  deviceId: varchar("deviceId", { length: 255 }).notNull().unique(), // MAC address or unique identifier
  deviceName: varchar("deviceName", { length: 255 }).notNull(), // e.g., "HME XXXX"
  deviceType: varchar("deviceType", { length: 100 }).default("Vital Watch").notNull(),
  firmwareVersion: varchar("firmwareVersion", { length: 50 }),
  batteryLevel: int("batteryLevel").default(100), // 0-100
  connectionStatus: mysqlEnum("connectionStatus", ["connected", "disconnected", "pairing"]).default("disconnected").notNull(),
  lastConnected: timestamp("lastConnected"),
  patientId: int("patientId"), // Foreign key to patients table
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Device = typeof devices.$inferSelect;
export type InsertDevice = typeof devices.$inferInsert;

/**
 * Vitals table - stores vital sign readings from devices
 */
export const vitals = mysqlTable("vitals", {
  id: int("id").autoincrement().primaryKey(),
  deviceId: int("deviceId").notNull(), // Foreign key to devices table
  patientId: int("patientId"), // Foreign key to patients table (can be null if device not assigned)
  vitalType: mysqlEnum("vitalType", ["heartRate", "bloodPressure", "temperature", "spO2", "steps", "calories"]).notNull(),
  value: varchar("value", { length: 100 }).notNull(), // Stored as string to handle different formats (e.g., "120/80" for BP)
  unit: varchar("unit", { length: 50 }), // e.g., "bpm", "mmHg", "°F", "%"
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  deviceBattery: int("deviceBattery"), // Battery level at time of reading
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Vital = typeof vitals.$inferSelect;
export type InsertVital = typeof vitals.$inferInsert;

/**
 * Alerts table - stores alerts triggered by abnormal vital signs
 */
export const alerts = mysqlTable("alerts", {
  id: int("id").autoincrement().primaryKey(),
  patientId: int("patientId").notNull(), // Foreign key to patients table
  deviceId: int("deviceId").notNull(), // Foreign key to devices table
  vitalType: mysqlEnum("vitalType", ["heartRate", "bloodPressure", "temperature", "spO2"]).notNull(),
  alertType: mysqlEnum("alertType", ["high", "low", "critical"]).notNull(),
  value: varchar("value", { length: 100 }).notNull(),
  message: text("message").notNull(),
  isResolved: boolean("isResolved").default(false).notNull(),
  resolvedAt: timestamp("resolvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = typeof alerts.$inferInsert;

/**
 * ECG Reports table - stores ECG measurement data
 */
export const ecgReports = mysqlTable("ecgReports", {
  id: int("id").autoincrement().primaryKey(),
  patientId: int("patientId").notNull(),
  deviceId: int("deviceId").notNull(),
  ecgData: text("ecgData").notNull(), // JSON string of ECG waveform data
  heartRate: int("heartRate"),
  duration: int("duration"), // Duration in seconds
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type EcgReport = typeof ecgReports.$inferSelect;
export type InsertEcgReport = typeof ecgReports.$inferInsert;