import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  dashboard: router({
    stats: publicProcedure.query(async () => {
      return await db.getDashboardStats();
    }),
  }),

  patients: router({
    list: publicProcedure.query(async () => {
      return await db.getAllPatients();
    }),
    
    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getPatientById(input.id);
      }),

    create: publicProcedure
      .input(z.object({
        name: z.string(),
        age: z.number().optional(),
        gender: z.enum(["male", "female", "other"]).optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        medicalHistory: z.string().optional(),
        status: z.enum(["active", "inactive", "critical"]).optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createPatient(input);
        return { id, success: true };
      }),

    update: publicProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        age: z.number().optional(),
        gender: z.enum(["male", "female", "other"]).optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        medicalHistory: z.string().optional(),
        status: z.enum(["active", "inactive", "critical"]).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updatePatient(id, data);
        return { success: true };
      }),

    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deletePatient(input.id);
        return { success: true };
      }),
  }),

  devices: router({
    list: publicProcedure.query(async () => {
      return await db.getAllDevices();
    }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getDeviceById(input.id);
      }),

    getByDeviceId: publicProcedure
      .input(z.object({ deviceId: z.string() }))
      .query(async ({ input }) => {
        return await db.getDeviceByDeviceId(input.deviceId);
      }),

    getByPatientId: publicProcedure
      .input(z.object({ patientId: z.number() }))
      .query(async ({ input }) => {
        return await db.getDevicesByPatientId(input.patientId);
      }),

    create: publicProcedure
      .input(z.object({
        deviceId: z.string(),
        deviceName: z.string(),
        deviceType: z.string().optional(),
        firmwareVersion: z.string().optional(),
        batteryLevel: z.number().optional(),
        connectionStatus: z.enum(["connected", "disconnected", "pairing"]).optional(),
        patientId: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createDevice(input);
        return { id, success: true };
      }),

    update: publicProcedure
      .input(z.object({
        id: z.number(),
        deviceName: z.string().optional(),
        firmwareVersion: z.string().optional(),
        batteryLevel: z.number().optional(),
        connectionStatus: z.enum(["connected", "disconnected", "pairing"]).optional(),
        lastConnected: z.date().optional(),
        patientId: z.number().optional().nullable(),
        isActive: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateDevice(id, data);
        return { success: true };
      }),

    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteDevice(input.id);
        return { success: true };
      }),

    assignToPatient: publicProcedure
      .input(z.object({
        deviceId: z.number(),
        patientId: z.number().nullable(),
      }))
      .mutation(async ({ input }) => {
        await db.assignDeviceToPatient(input.deviceId, input.patientId);
        return { success: true };
      }),
  }),

  vitals: router({
    list: publicProcedure
      .query(async () => {
        return await db.getAllVitals();
      }),

    create: publicProcedure
      .input(z.object({
        deviceId: z.number(),
        patientId: z.number().optional(),
        vitalType: z.enum(["heartRate", "bloodPressure", "temperature", "spO2", "steps", "calories"]),
        value: z.string(),
        unit: z.string().optional(),
        timestamp: z.date().optional(),
        deviceBattery: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createVital(input);
        return { id, success: true };
      }),

    getByPatientId: publicProcedure
      .input(z.object({
        patientId: z.number(),
        limit: z.number().optional(),
      }))
      .query(async ({ input }) => {
        return await db.getVitalsByPatientId(input.patientId, input.limit);
      }),

    getByDeviceId: publicProcedure
      .input(z.object({
        deviceId: z.number(),
        limit: z.number().optional(),
      }))
      .query(async ({ input }) => {
        return await db.getVitalsByDeviceId(input.deviceId, input.limit);
      }),

    getLatestByPatientId: publicProcedure
      .input(z.object({ patientId: z.number() }))
      .query(async ({ input }) => {
        return await db.getLatestVitalsByPatientId(input.patientId);
      }),

    getInTimeRange: publicProcedure
      .input(z.object({
        patientId: z.number(),
        startDate: z.date(),
        endDate: z.date(),
      }))
      .query(async ({ input }) => {
        return await db.getVitalsInTimeRange(input.patientId, input.startDate, input.endDate);
      }),
  }),

  alerts: router({
    list: publicProcedure.query(async () => {
      return await db.getAllAlerts();
    }),

    getUnresolved: publicProcedure.query(async () => {
      return await db.getUnresolvedAlerts();
    }),

    getByPatientId: publicProcedure
      .input(z.object({ patientId: z.number() }))
      .query(async ({ input }) => {
        return await db.getAlertsByPatientId(input.patientId);
      }),

    create: publicProcedure
      .input(z.object({
        patientId: z.number(),
        deviceId: z.number(),
        vitalType: z.enum(["heartRate", "bloodPressure", "temperature", "spO2"]),
        alertType: z.enum(["high", "low", "critical"]),
        value: z.string(),
        message: z.string(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createAlert(input);
        return { id, success: true };
      }),

    resolve: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.resolveAlert(input.id);
        return { success: true };
      }),
  }),

  ecgReports: router({
    list: publicProcedure.query(async () => {
      return await db.getAllEcgReports();
    }),

    getByPatientId: publicProcedure
      .input(z.object({ patientId: z.number() }))
      .query(async ({ input }) => {
        return await db.getEcgReportsByPatientId(input.patientId);
      }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getEcgReportById(input.id);
      }),

    create: publicProcedure
      .input(z.object({
        patientId: z.number(),
        deviceId: z.number(),
        ecgData: z.string(), // JSON string
        heartRate: z.number().optional(),
        duration: z.number().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createEcgReport(input);
        return { id, success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
