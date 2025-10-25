import { 
  type User, 
  type InsertUser,
  type ApiKey,
  type InsertApiKey,
  type Configuration,
  type InsertConfiguration,
  type ContactMessage,
  type InsertContactMessage,
  type ApiRequest,
  type InsertApiRequest,
  type DevMachine,
  type InsertDevMachine,
  type SharedResource,
  type InsertSharedResource,
  type ResourceVersion,
  type InsertResourceVersion,
  type WebhookEndpoint,
  type InsertWebhookEndpoint,
  type SystemEvent,
  type InsertSystemEvent,
  type Notification,
  type InsertNotification,
  type AppRegistration,
  type InsertAppRegistration,
  type UserAppAccess,
  type InsertUserAppAccess,
  type SsoSession,
  type InsertSsoSession
} from "@shared/schema";
import { db } from "./db";
import { 
  users, 
  apiKeys, 
  configurations, 
  contactMessages, 
  apiRequests,
  devMachines,
  sharedResources,
  resourceVersions,
  webhookEndpoints,
  systemEvents,
  notifications,
  appRegistrations,
  userAppAccess,
  ssoSessions
} from "@shared/schema";
import { eq, desc, and, sql, count } from "drizzle-orm";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // API key management
  getApiKey(key: string): Promise<ApiKey | undefined>;
  createApiKey(apiKey: InsertApiKey): Promise<ApiKey>;
  getApiKeys(): Promise<ApiKey[]>;
  updateApiKey(id: string, updates: Partial<ApiKey>): Promise<ApiKey | undefined>;
  deleteApiKey(id: string): Promise<boolean>;
  
  // Configuration management
  getConfiguration(name: string): Promise<Configuration | undefined>;
  getActiveConfiguration(): Promise<Configuration | undefined>;
  createConfiguration(config: InsertConfiguration): Promise<Configuration>;
  getConfigurations(): Promise<Configuration[]>;
  updateConfiguration(id: string, updates: Partial<Configuration>): Promise<Configuration | undefined>;
  deleteConfiguration(id: string): Promise<boolean>;
  
  // Contact messages
  createContactMessage(message: InsertContactMessage): Promise<ContactMessage>;
  getContactMessages(): Promise<ContactMessage[]>;
  
  // API request logging
  logApiRequest(request: InsertApiRequest): Promise<ApiRequest>;
  getApiStats(): Promise<{
    totalRequests: number;
    successRequests: number;
    avgResponseTime: number;
    requestsToday: number;
  }>;
  
  // Developer machine management
  createDevMachine(machine: InsertDevMachine): Promise<DevMachine>;
  getDevMachine(id: string): Promise<DevMachine | undefined>;
  getDevMachineByIP(ipAddress: string): Promise<DevMachine | undefined>;
  getDevMachines(): Promise<DevMachine[]>;
  updateDevMachine(id: string, updates: Partial<DevMachine>): Promise<DevMachine | undefined>;
  approveDevMachine(id: string): Promise<DevMachine | undefined>;
  updateMachineLastSeen(id: string): Promise<void>;
  
  // Shared resource management
  createSharedResource(resource: InsertSharedResource): Promise<SharedResource>;
  getSharedResource(id: string): Promise<SharedResource | undefined>;
  getSharedResourceByPath(path: string): Promise<SharedResource | undefined>;
  getSharedResources(type?: string): Promise<SharedResource[]>;
  updateSharedResource(id: string, updates: Partial<SharedResource>): Promise<SharedResource | undefined>;
  deleteSharedResource(id: string): Promise<boolean>;
  
  // Resource version management
  createResourceVersion(version: InsertResourceVersion): Promise<ResourceVersion>;
  getResourceVersions(resourceId: string): Promise<ResourceVersion[]>;
  getLatestResourceVersion(resourceId: string): Promise<ResourceVersion | undefined>;
  
  // Webhook management
  createWebhookEndpoint(webhook: InsertWebhookEndpoint): Promise<WebhookEndpoint>;
  getWebhookEndpoints(): Promise<WebhookEndpoint[]>;
  getActiveWebhooks(event: string): Promise<WebhookEndpoint[]>;
  updateWebhookStats(id: string, success: boolean): Promise<void>;
  
  // System events
  createSystemEvent(event: InsertSystemEvent): Promise<SystemEvent>;
  getSystemEvents(limit?: number): Promise<SystemEvent[]>;
  getUnacknowledgedEvents(): Promise<SystemEvent[]>;
  acknowledgeEvent(id: string, acknowledgedBy: string): Promise<void>;
  
  // Notifications
  createNotification(notification: InsertNotification): Promise<Notification>;
  getPendingNotifications(): Promise<Notification[]>;
  updateNotificationStatus(id: string, status: string, errorMessage?: string): Promise<void>;
  
  // SSO Management
  createAppRegistration(app: InsertAppRegistration): Promise<AppRegistration>;
  getAppRegistration(id: string): Promise<AppRegistration | undefined>;
  getAppRegistrations(): Promise<AppRegistration[]>;
  updateAppRegistration(id: string, updates: Partial<AppRegistration>): Promise<AppRegistration | undefined>;
  deleteAppRegistration(id: string): Promise<boolean>;
  
  createUserAppAccess(access: InsertUserAppAccess): Promise<UserAppAccess>;
  getUserAppAccess(userId: string, appId: string): Promise<UserAppAccess | undefined>;
  getUserAppAccessList(userId: string): Promise<UserAppAccess[]>;
  getAppUserAccessList(appId: string): Promise<UserAppAccess[]>;
  getAllUserAppAccess(): Promise<UserAppAccess[]>;
  updateUserAppAccess(userId: string, appId: string, updates: Partial<UserAppAccess>): Promise<UserAppAccess | undefined>;
  deleteUserAppAccess(userId: string, appId: string): Promise<boolean>;
  
  createSsoSession(session: InsertSsoSession): Promise<SsoSession>;
  getSsoSession(sessionId: string): Promise<SsoSession | undefined>;
  getUserSessions(userId: string): Promise<SsoSession[]>;
  updateSsoSession(sessionId: string, updates: Partial<SsoSession>): Promise<SsoSession | undefined>;
  deleteSsoSession(sessionId: string): Promise<boolean>;
  deleteExpiredSessions(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  constructor() {}

  // User management
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // API key management
  async getApiKey(key: string): Promise<ApiKey | undefined> {
    const [apiKey] = await db.select().from(apiKeys).where(eq(apiKeys.key, key));
    return apiKey || undefined;
  }

  async createApiKey(insertApiKey: InsertApiKey): Promise<ApiKey> {
    const [apiKey] = await db.insert(apiKeys).values(insertApiKey).returning();
    return apiKey;
  }

  async getApiKeys(): Promise<ApiKey[]> {
    return await db.select().from(apiKeys);
  }

  async updateApiKey(id: string, updates: Partial<ApiKey>): Promise<ApiKey | undefined> {
    const [apiKey] = await db.update(apiKeys).set(updates).where(eq(apiKeys.id, id)).returning();
    return apiKey || undefined;
  }

  async deleteApiKey(id: string): Promise<boolean> {
    const result = await db.delete(apiKeys).where(eq(apiKeys.id, id));
    return result.rowCount > 0;
  }

  // Configuration management
  async getConfiguration(name: string): Promise<Configuration | undefined> {
    const [config] = await db.select().from(configurations).where(eq(configurations.name, name));
    return config || undefined;
  }

  async getActiveConfiguration(): Promise<Configuration | undefined> {
    const [config] = await db.select().from(configurations).where(eq(configurations.isActive, true));
    return config || undefined;
  }

  async createConfiguration(insertConfig: InsertConfiguration): Promise<Configuration> {
    // Deactivate other configs if this one is active
    if (insertConfig.isActive) {
      await db.update(configurations).set({ isActive: false }).where(eq(configurations.isActive, true));
    }
    const [config] = await db.insert(configurations).values(insertConfig).returning();
    return config;
  }

  async getConfigurations(): Promise<Configuration[]> {
    return await db.select().from(configurations).orderBy(desc(configurations.createdAt));
  }

  async updateConfiguration(id: string, updates: Partial<Configuration>): Promise<Configuration | undefined> {
    // If setting as active, deactivate others
    if (updates.isActive) {
      await db.update(configurations).set({ isActive: false }).where(eq(configurations.isActive, true));
    }
    const [config] = await db.update(configurations).set(updates).where(eq(configurations.id, id)).returning();
    return config || undefined;
  }

  async deleteConfiguration(id: string): Promise<boolean> {
    const result = await db.delete(configurations).where(eq(configurations.id, id));
    return result.rowCount > 0;
  }

  // Contact messages
  async createContactMessage(insertMessage: InsertContactMessage): Promise<ContactMessage> {
    const [message] = await db.insert(contactMessages).values(insertMessage).returning();
    return message;
  }

  async getContactMessages(): Promise<ContactMessage[]> {
    return await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
  }

  // API request logging
  async logApiRequest(insertRequest: InsertApiRequest): Promise<ApiRequest> {
    const [request] = await db.insert(apiRequests).values(insertRequest).returning();
    return request;
  }

  async getApiStats(): Promise<{
    totalRequests: number;
    successRequests: number;
    avgResponseTime: number;
    requestsToday: number;
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalResult] = await db.select({ count: count() }).from(apiRequests);
    const [successResult] = await db.select({ count: count() }).from(apiRequests)
      .where(sql`${apiRequests.responseStatus} LIKE '2%'`);
    
    const [todayResult] = await db.select({ count: count() }).from(apiRequests)
      .where(sql`${apiRequests.timestamp} >= ${today}`);

    const avgResponse = await db.select({ 
      avg: sql<number>`AVG(CAST(${apiRequests.responseTime} AS INTEGER))` 
    }).from(apiRequests);

    return {
      totalRequests: totalResult.count,
      successRequests: successResult.count,
      avgResponseTime: Math.round(avgResponse[0]?.avg || 0),
      requestsToday: todayResult.count,
    };
  }

  // Developer machine management
  async createDevMachine(insertMachine: InsertDevMachine): Promise<DevMachine> {
    const [machine] = await db.insert(devMachines).values(insertMachine).returning();
    return machine;
  }

  async getDevMachine(id: string): Promise<DevMachine | undefined> {
    const [machine] = await db.select().from(devMachines).where(eq(devMachines.id, id));
    return machine || undefined;
  }

  async getDevMachineByIP(ipAddress: string): Promise<DevMachine | undefined> {
    const [machine] = await db.select().from(devMachines).where(eq(devMachines.ipAddress, ipAddress));
    return machine || undefined;
  }

  async getDevMachines(): Promise<DevMachine[]> {
    return await db.select().from(devMachines).orderBy(desc(devMachines.lastSeen));
  }

  async updateDevMachine(id: string, updates: Partial<DevMachine>): Promise<DevMachine | undefined> {
    const [machine] = await db.update(devMachines).set(updates).where(eq(devMachines.id, id)).returning();
    return machine || undefined;
  }

  async approveDevMachine(id: string): Promise<DevMachine | undefined> {
    const [machine] = await db.update(devMachines)
      .set({ isApproved: true })
      .where(eq(devMachines.id, id))
      .returning();
    return machine || undefined;
  }

  async updateMachineLastSeen(id: string): Promise<void> {
    await db.update(devMachines)
      .set({ lastSeen: new Date() })
      .where(eq(devMachines.id, id));
  }

  // Shared resource management
  async createSharedResource(insertResource: InsertSharedResource): Promise<SharedResource> {
    const [resource] = await db.insert(sharedResources).values({
      ...insertResource,
      updatedAt: new Date(),
    }).returning();
    return resource;
  }

  async getSharedResource(id: string): Promise<SharedResource | undefined> {
    const [resource] = await db.select().from(sharedResources).where(eq(sharedResources.id, id));
    return resource || undefined;
  }

  async getSharedResourceByPath(path: string): Promise<SharedResource | undefined> {
    const [resource] = await db.select().from(sharedResources).where(eq(sharedResources.path, path));
    return resource || undefined;
  }

  async getSharedResources(type?: string): Promise<SharedResource[]> {
    if (type) {
      return await db.select().from(sharedResources)
        .where(eq(sharedResources.type, type))
        .orderBy(desc(sharedResources.updatedAt));
    }
    return await db.select().from(sharedResources).orderBy(desc(sharedResources.updatedAt));
  }

  async updateSharedResource(id: string, updates: Partial<SharedResource>): Promise<SharedResource | undefined> {
    const [resource] = await db.update(sharedResources)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(sharedResources.id, id))
      .returning();
    return resource || undefined;
  }

  async deleteSharedResource(id: string): Promise<boolean> {
    const result = await db.delete(sharedResources).where(eq(sharedResources.id, id));
    return result.rowCount > 0;
  }

  // Resource version management
  async createResourceVersion(insertVersion: InsertResourceVersion): Promise<ResourceVersion> {
    const [version] = await db.insert(resourceVersions).values(insertVersion).returning();
    return version;
  }

  async getResourceVersions(resourceId: string): Promise<ResourceVersion[]> {
    return await db.select().from(resourceVersions)
      .where(eq(resourceVersions.resourceId, resourceId))
      .orderBy(desc(resourceVersions.version));
  }

  async getLatestResourceVersion(resourceId: string): Promise<ResourceVersion | undefined> {
    const [version] = await db.select().from(resourceVersions)
      .where(eq(resourceVersions.resourceId, resourceId))
      .orderBy(desc(resourceVersions.version))
      .limit(1);
    return version || undefined;
  }

  // Webhook management
  async createWebhookEndpoint(insertWebhook: InsertWebhookEndpoint): Promise<WebhookEndpoint> {
    const [webhook] = await db.insert(webhookEndpoints).values(insertWebhook).returning();
    return webhook;
  }

  async getWebhookEndpoints(): Promise<WebhookEndpoint[]> {
    return await db.select().from(webhookEndpoints).orderBy(desc(webhookEndpoints.createdAt));
  }

  async getActiveWebhooks(event: string): Promise<WebhookEndpoint[]> {
    return await db.select().from(webhookEndpoints)
      .where(and(
        eq(webhookEndpoints.isActive, true),
        sql`${event} = ANY(${webhookEndpoints.events})`
      ));
  }

  async updateWebhookStats(id: string, success: boolean): Promise<void> {
    await db.update(webhookEndpoints)
      .set({
        lastTriggered: new Date(),
        totalCalls: sql`${webhookEndpoints.totalCalls} + 1`,
        successfulCalls: success ? sql`${webhookEndpoints.successfulCalls} + 1` : sql`${webhookEndpoints.successfulCalls}`,
      })
      .where(eq(webhookEndpoints.id, id));
  }

  // System events
  async createSystemEvent(insertEvent: InsertSystemEvent): Promise<SystemEvent> {
    const [event] = await db.insert(systemEvents).values(insertEvent).returning();
    return event;
  }

  async getSystemEvents(limit = 100): Promise<SystemEvent[]> {
    return await db.select().from(systemEvents)
      .orderBy(desc(systemEvents.createdAt))
      .limit(limit);
  }

  async getUnacknowledgedEvents(): Promise<SystemEvent[]> {
    return await db.select().from(systemEvents)
      .where(eq(systemEvents.acknowledged, false))
      .orderBy(desc(systemEvents.createdAt));
  }

  async acknowledgeEvent(id: string, acknowledgedBy: string): Promise<void> {
    await db.update(systemEvents)
      .set({
        acknowledged: true,
        acknowledgedBy,
        acknowledgedAt: new Date(),
      })
      .where(eq(systemEvents.id, id));
  }

  // Notifications
  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const [notification] = await db.insert(notifications).values(insertNotification).returning();
    return notification;
  }

  async getPendingNotifications(): Promise<Notification[]> {
    return await db.select().from(notifications)
      .where(eq(notifications.status, 'pending'))
      .orderBy(desc(notifications.createdAt));
  }

  async updateNotificationStatus(id: string, status: string, errorMessage?: string): Promise<void> {
    await db.update(notifications)
      .set({
        status,
        errorMessage,
        lastAttempt: new Date(),
        attempts: sql`${notifications.attempts} + 1`,
      })
      .where(eq(notifications.id, id));
  }

  // SSO Management
  async createAppRegistration(insertApp: InsertAppRegistration): Promise<AppRegistration> {
    const [app] = await db.insert(appRegistrations).values(insertApp).returning();
    return app;
  }

  async getAppRegistration(id: string): Promise<AppRegistration | undefined> {
    const [app] = await db.select().from(appRegistrations).where(eq(appRegistrations.id, id));
    return app || undefined;
  }

  async getAppRegistrations(): Promise<AppRegistration[]> {
    return await db.select().from(appRegistrations).orderBy(desc(appRegistrations.createdAt));
  }

  async updateAppRegistration(id: string, updates: Partial<AppRegistration>): Promise<AppRegistration | undefined> {
    const [app] = await db.update(appRegistrations)
      .set(updates)
      .where(eq(appRegistrations.id, id))
      .returning();
    return app || undefined;
  }

  async deleteAppRegistration(id: string): Promise<boolean> {
    const result = await db.delete(appRegistrations).where(eq(appRegistrations.id, id));
    return result.rowCount > 0;
  }

  async createUserAppAccess(insertAccess: InsertUserAppAccess): Promise<UserAppAccess> {
    const [access] = await db.insert(userAppAccess).values(insertAccess).returning();
    return access;
  }

  async getUserAppAccess(userId: string, appId: string): Promise<UserAppAccess | undefined> {
    const [access] = await db.select().from(userAppAccess)
      .where(and(
        eq(userAppAccess.userId, userId),
        eq(userAppAccess.appId, appId)
      ));
    return access || undefined;
  }

  async getUserAppAccessList(userId: string): Promise<UserAppAccess[]> {
    return await db.select().from(userAppAccess)
      .where(eq(userAppAccess.userId, userId))
      .orderBy(desc(userAppAccess.grantedAt));
  }

  async getAppUserAccessList(appId: string): Promise<UserAppAccess[]> {
    return await db.select().from(userAppAccess)
      .where(eq(userAppAccess.appId, appId))
      .orderBy(desc(userAppAccess.grantedAt));
  }

  async getAllUserAppAccess(): Promise<UserAppAccess[]> {
    return await db.select().from(userAppAccess).orderBy(desc(userAppAccess.grantedAt));
  }

  async updateUserAppAccess(userId: string, appId: string, updates: Partial<UserAppAccess>): Promise<UserAppAccess | undefined> {
    const [access] = await db.update(userAppAccess)
      .set(updates)
      .where(and(
        eq(userAppAccess.userId, userId),
        eq(userAppAccess.appId, appId)
      ))
      .returning();
    return access || undefined;
  }

  async deleteUserAppAccess(userId: string, appId: string): Promise<boolean> {
    const result = await db.delete(userAppAccess)
      .where(and(
        eq(userAppAccess.userId, userId),
        eq(userAppAccess.appId, appId)
      ));
    return result.rowCount > 0;
  }

  async createSsoSession(insertSession: InsertSsoSession): Promise<SsoSession> {
    const [session] = await db.insert(ssoSessions).values(insertSession).returning();
    return session;
  }

  async getSsoSession(sessionId: string): Promise<SsoSession | undefined> {
    const [session] = await db.select().from(ssoSessions)
      .where(eq(ssoSessions.sessionId, sessionId));
    return session || undefined;
  }

  async getUserSessions(userId: string): Promise<SsoSession[]> {
    return await db.select().from(ssoSessions)
      .where(and(
        eq(ssoSessions.userId, userId),
        sql`${ssoSessions.expiresAt} > NOW()`
      ))
      .orderBy(desc(ssoSessions.lastActivity));
  }

  async updateSsoSession(sessionId: string, updates: Partial<SsoSession>): Promise<SsoSession | undefined> {
    const [session] = await db.update(ssoSessions)
      .set(updates)
      .where(eq(ssoSessions.sessionId, sessionId))
      .returning();
    return session || undefined;
  }

  async deleteSsoSession(sessionId: string): Promise<boolean> {
    const result = await db.delete(ssoSessions)
      .where(eq(ssoSessions.sessionId, sessionId));
    return result.rowCount > 0;
  }

  async deleteExpiredSessions(): Promise<void> {
    await db.delete(ssoSessions)
      .where(sql`${ssoSessions.expiresAt} <= NOW()`);
  }
}

export const storage = new DatabaseStorage();
