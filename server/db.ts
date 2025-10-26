import { eq, desc, and, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, patients, InsertPatient, devices, InsertDevice, vitals, InsertVital, alerts, InsertAlert, ecgReports, InsertEcgReport } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ==================== PATIENTS ====================

export async function getAllPatients() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(patients).orderBy(desc(patients.createdAt));
}

export async function getPatientById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(patients).where(eq(patients.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createPatient(patient: InsertPatient) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(patients).values(patient);
  return Number(result[0].insertId);
}

export async function updatePatient(id: number, patient: Partial<InsertPatient>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(patients).set(patient).where(eq(patients.id, id));
}

export async function deletePatient(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(patients).where(eq(patients.id, id));
}

// ==================== DEVICES ====================

export async function getAllDevices() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(devices).orderBy(desc(devices.createdAt));
}

export async function getDeviceById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(devices).where(eq(devices.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getDeviceByDeviceId(deviceId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(devices).where(eq(devices.deviceId, deviceId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createDevice(device: InsertDevice) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(devices).values(device);
  return Number(result[0].insertId);
}

export async function updateDevice(id: number, device: Partial<InsertDevice>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(devices).set(device).where(eq(devices.id, id));
}

export async function deleteDevice(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(devices).where(eq(devices.id, id));
}

export async function getDevicesByPatientId(patientId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(devices).where(eq(devices.patientId, patientId));
}

export async function assignDeviceToPatient(deviceId: number, patientId: number | null) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(devices).set({ patientId }).where(eq(devices.id, deviceId));
}

// ==================== VITALS ====================

export async function createVital(vital: InsertVital) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(vitals).values(vital);
  return Number(result[0].insertId);
}

export async function getVitalsByPatientId(patientId: number, limit = 100) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(vitals).where(eq(vitals.patientId, patientId)).orderBy(desc(vitals.timestamp)).limit(limit);
}

export async function getVitalsByDeviceId(deviceId: number, limit = 100) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(vitals).where(eq(vitals.deviceId, deviceId)).orderBy(desc(vitals.timestamp)).limit(limit);
}

export async function getAllVitals() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(vitals).orderBy(desc(vitals.timestamp));
}

export async function getLatestVitalsByPatientId(patientId: number) {
  const db = await getDb();
  if (!db) return [];
  
  // Get the latest vital for each type
  const latestVitals = await db.execute(sql`
    SELECT v1.*
    FROM vitals v1
    INNER JOIN (
      SELECT vitalType, MAX(timestamp) as maxTimestamp
      FROM vitals
      WHERE patientId = ${patientId}
      GROUP BY vitalType
    ) v2 ON v1.vitalType = v2.vitalType AND v1.timestamp = v2.maxTimestamp
    WHERE v1.patientId = ${patientId}
  `);
  
  return (latestVitals[0] as any) || [];
}

export async function getVitalsInTimeRange(patientId: number, startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(vitals)
    .where(
      and(
        eq(vitals.patientId, patientId),
        gte(vitals.timestamp, startDate),
        lte(vitals.timestamp, endDate)
      )
    )
    .orderBy(desc(vitals.timestamp));
}

// ==================== ALERTS ====================

export async function createAlert(alert: InsertAlert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(alerts).values(alert);
  return Number(result[0].insertId);
}

export async function getAllAlerts() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(alerts).orderBy(desc(alerts.createdAt));
}

export async function getUnresolvedAlerts() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(alerts).where(eq(alerts.isResolved, false)).orderBy(desc(alerts.createdAt));
}

export async function getAlertsByPatientId(patientId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(alerts).where(eq(alerts.patientId, patientId)).orderBy(desc(alerts.createdAt));
}

export async function resolveAlert(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(alerts).set({ resolvedAt: new Date() }).where(eq(alerts.id, id));
}

// ==================== ECG REPORTS ====================

export async function createEcgReport(report: InsertEcgReport) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(ecgReports).values(report);
  return Number(result[0].insertId);
}

export async function getAllEcgReports() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(ecgReports).orderBy(desc(ecgReports.timestamp));
}

export async function getEcgReportsByPatientId(patientId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(ecgReports).where(eq(ecgReports.patientId, patientId)).orderBy(desc(ecgReports.timestamp));
}

export async function getEcgReportById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(ecgReports).where(eq(ecgReports.id, id)).limit(1);
  return result[0];
}

// ==================== DASHBOARD STATS ====================

export async function getDashboardStats() {
  const db = await getDb();
  if (!db) return {
    totalPatients: 0,
    activeMonitoring: 0,
    connectedDevices: 0,
    activeAlerts: 0,
    recentReadings: 0
  };

  const totalPatientsResult = await db.execute(sql`SELECT COUNT(*) as count FROM patients WHERE status = 'active'`);
  const connectedDevicesResult = await db.execute(sql`SELECT COUNT(*) as count FROM devices WHERE connectionStatus = 'connected'`);
  const activeAlertsResult = await db.execute(sql`SELECT COUNT(*) as count FROM alerts WHERE isResolved = false`);
  const activeMonitoringResult = await db.execute(sql`SELECT COUNT(DISTINCT patientId) as count FROM devices WHERE connectionStatus = 'connected' AND patientId IS NOT NULL`);
  
  // Count readings in last 24 hours
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentReadingsResult = await db.execute(sql`SELECT COUNT(*) as count FROM vitals WHERE timestamp >= ${twentyFourHoursAgo}`);

  return {
    totalPatients: (totalPatientsResult[0] as any)[0]?.count || 0,
    activeMonitoring: (activeMonitoringResult[0] as any)[0]?.count || 0,
    connectedDevices: (connectedDevicesResult[0] as any)[0]?.count || 0,
    activeAlerts: (activeAlertsResult[0] as any)[0]?.count || 0,
    recentReadings: (recentReadingsResult[0] as any)[0]?.count || 0,
  };
}
