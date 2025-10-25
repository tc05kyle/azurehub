import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const apiKeys = pgTable("api_keys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  key: text("key").notNull().unique(),
  ipWhitelist: text("ip_whitelist").array(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const configurations = pgTable("configurations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  version: text("version").notNull(),
  config: jsonb("config").notNull(),
  isActive: boolean("is_active").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const apiRequests = pgTable("api_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  endpoint: text("endpoint").notNull(),
  method: text("method").notNull(),
  ipAddress: text("ip_address").notNull(),
  userAgent: text("user_agent"),
  responseStatus: text("response_status").notNull(),
  responseTime: text("response_time").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const contactMessages = pgTable("contact_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  company: text("company").notNull(),
  interest: text("interest").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// New tables for enhanced functionality
export const devMachines = pgTable("dev_machines", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  ipAddress: text("ip_address").notNull(),
  macAddress: text("mac_address"),
  hostname: text("hostname"),
  operatingSystem: text("operating_system"),
  isApproved: boolean("is_approved").default(false),
  lastSeen: timestamp("last_seen"),
  capabilities: text("capabilities").array(),
  apiKeyId: varchar("api_key_id").references(() => apiKeys.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const sharedResources = pgTable("shared_resources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'config', 'asset', 'document', 'data'
  path: text("path").notNull(),
  content: jsonb("content"),
  metadata: jsonb("metadata"),
  version: integer("version").default(1),
  isPublic: boolean("is_public").default(false),
  createdBy: varchar("created_by").references(() => devMachines.id),
  lastModifiedBy: varchar("last_modified_by").references(() => devMachines.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const resourceVersions = pgTable("resource_versions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  resourceId: varchar("resource_id").notNull().references(() => sharedResources.id),
  version: integer("version").notNull(),
  content: jsonb("content"),
  metadata: jsonb("metadata"),
  changeDescription: text("change_description"),
  createdBy: varchar("created_by").references(() => devMachines.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const webhookEndpoints = pgTable("webhook_endpoints", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  url: text("url").notNull(),
  secret: text("secret"),
  isActive: boolean("is_active").default(true),
  events: text("events").array(), // Array of event types to listen for
  lastTriggered: timestamp("last_triggered"),
  totalCalls: integer("total_calls").default(0),
  successfulCalls: integer("successful_calls").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const systemEvents = pgTable("system_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(), // 'resource_updated', 'machine_connected', 'webhook_triggered', etc.
  source: text("source").notNull(), // 'api', 'webhook', 'ui', 'system'
  data: jsonb("data"),
  severity: text("severity").default("info"), // 'info', 'warning', 'error', 'critical'
  acknowledged: boolean("acknowledged").default(false),
  acknowledgedBy: text("acknowledged_by"),
  acknowledgedAt: timestamp("acknowledged_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(), // 'email', 'sms', 'webhook', 'push'
  recipient: text("recipient").notNull(),
  subject: text("subject"),
  message: text("message").notNull(),
  status: text("status").default("pending"), // 'pending', 'sent', 'failed', 'delivered'
  attempts: integer("attempts").default(0),
  lastAttempt: timestamp("last_attempt"),
  errorMessage: text("error_message"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const appRegistrations = pgTable("app_registrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  domain: text("domain").notNull(),
  clientId: text("client_id"),
  redirectUri: text("redirect_uri"),
  isActive: boolean("is_active").default(true),
  description: text("description"),
  logoUrl: text("logo_url"),
  category: text("category").notNull(), // 'development', 'staging', 'production', 'internal', 'external'
  permissions: text("permissions").array(),
  createdAt: timestamp("created_at").defaultNow(),
  lastAccessed: timestamp("last_accessed"),
});

export const userAppAccess = pgTable("user_app_access", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull(),
  userEmail: text("user_email").notNull(),
  userName: text("user_name").notNull(),
  appId: varchar("app_id").notNull().references(() => appRegistrations.id),
  accessLevel: text("access_level").notNull(), // 'read', 'write', 'admin', 'owner'
  grantedBy: text("granted_by").notNull(),
  grantedAt: timestamp("granted_at").defaultNow(),
  lastUsed: timestamp("last_used"),
  expiresAt: timestamp("expires_at"),
});

export const ssoSessions = pgTable("sso_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: text("session_id").notNull().unique(),
  userId: text("user_id").notNull(),
  userEmail: text("user_email").notNull(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  activeApps: text("active_apps").array(),
  lastActivity: timestamp("last_activity").defaultNow(),
  ipAddress: text("ip_address").notNull(),
  userAgent: text("user_agent").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertApiKeySchema = createInsertSchema(apiKeys).omit({
  id: true,
  createdAt: true,
});

export const insertConfigurationSchema = createInsertSchema(configurations).omit({
  id: true,
  createdAt: true,
});

export const insertContactMessageSchema = createInsertSchema(contactMessages).omit({
  id: true,
  createdAt: true,
});

export const insertDevMachineSchema = createInsertSchema(devMachines).omit({
  id: true,
  createdAt: true,
  lastSeen: true,
});

export const insertSharedResourceSchema = createInsertSchema(sharedResources).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertResourceVersionSchema = createInsertSchema(resourceVersions).omit({
  id: true,
  createdAt: true,
});

export const insertWebhookEndpointSchema = createInsertSchema(webhookEndpoints).omit({
  id: true,
  createdAt: true,
  lastTriggered: true,
  totalCalls: true,
  successfulCalls: true,
});

export const insertSystemEventSchema = createInsertSchema(systemEvents).omit({
  id: true,
  createdAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
  lastAttempt: true,
});

export const insertAppRegistrationSchema = createInsertSchema(appRegistrations).omit({
  id: true,
  createdAt: true,
});

export const insertUserAppAccessSchema = createInsertSchema(userAppAccess).omit({
  id: true,
  grantedAt: true,
  lastUsed: true,
});

export const insertSsoSessionSchema = createInsertSchema(ssoSessions).omit({
  id: true,
  createdAt: true,
  lastActivity: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertApiKey = z.infer<typeof insertApiKeySchema>;
export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertConfiguration = z.infer<typeof insertConfigurationSchema>;
export type Configuration = typeof configurations.$inferSelect;
export type InsertContactMessage = z.infer<typeof insertContactMessageSchema>;
export type ContactMessage = typeof contactMessages.$inferSelect;
export type InsertApiRequest = typeof apiRequests.$inferInsert;
export type ApiRequest = typeof apiRequests.$inferSelect;

export type InsertDevMachine = z.infer<typeof insertDevMachineSchema>;
export type DevMachine = typeof devMachines.$inferSelect;
export type InsertSharedResource = z.infer<typeof insertSharedResourceSchema>;
export type SharedResource = typeof sharedResources.$inferSelect;
export type InsertResourceVersion = z.infer<typeof insertResourceVersionSchema>;
export type ResourceVersion = typeof resourceVersions.$inferSelect;
export type InsertWebhookEndpoint = z.infer<typeof insertWebhookEndpointSchema>;
export type WebhookEndpoint = typeof webhookEndpoints.$inferSelect;
export type InsertSystemEvent = z.infer<typeof insertSystemEventSchema>;
export type SystemEvent = typeof systemEvents.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

export type InsertAppRegistration = z.infer<typeof insertAppRegistrationSchema>;
export type AppRegistration = typeof appRegistrations.$inferSelect;
export type InsertUserAppAccess = z.infer<typeof insertUserAppAccessSchema>;
export type UserAppAccess = typeof userAppAccess.$inferSelect;
export type InsertSsoSession = z.infer<typeof insertSsoSessionSchema>;
export type SsoSession = typeof ssoSessions.$inferSelect;
