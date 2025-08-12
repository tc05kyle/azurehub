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
  type InsertApiRequest
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getApiKey(key: string): Promise<ApiKey | undefined>;
  createApiKey(apiKey: InsertApiKey): Promise<ApiKey>;
  getApiKeys(): Promise<ApiKey[]>;
  updateApiKey(id: string, updates: Partial<ApiKey>): Promise<ApiKey | undefined>;
  deleteApiKey(id: string): Promise<boolean>;
  
  getConfiguration(name: string): Promise<Configuration | undefined>;
  getActiveConfiguration(): Promise<Configuration | undefined>;
  createConfiguration(config: InsertConfiguration): Promise<Configuration>;
  getConfigurations(): Promise<Configuration[]>;
  updateConfiguration(id: string, updates: Partial<Configuration>): Promise<Configuration | undefined>;
  deleteConfiguration(id: string): Promise<boolean>;
  
  createContactMessage(message: InsertContactMessage): Promise<ContactMessage>;
  getContactMessages(): Promise<ContactMessage[]>;
  
  logApiRequest(request: InsertApiRequest): Promise<ApiRequest>;
  getApiStats(): Promise<{
    totalRequests: number;
    successRequests: number;
    avgResponseTime: number;
    requestsToday: number;
  }>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private apiKeys: Map<string, ApiKey>;
  private configurations: Map<string, Configuration>;
  private contactMessages: Map<string, ContactMessage>;
  private apiRequests: Map<string, ApiRequest>;

  constructor() {
    this.users = new Map();
    this.apiKeys = new Map();
    this.configurations = new Map();
    this.contactMessages = new Map();
    this.apiRequests = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getApiKey(key: string): Promise<ApiKey | undefined> {
    return Array.from(this.apiKeys.values()).find(
      (apiKey) => apiKey.key === key
    );
  }

  async createApiKey(insertApiKey: InsertApiKey): Promise<ApiKey> {
    const id = randomUUID();
    const apiKey: ApiKey = {
      ...insertApiKey,
      id,
      createdAt: new Date(),
      ipWhitelist: insertApiKey.ipWhitelist || null,
      isActive: insertApiKey.isActive ?? true,
    };
    this.apiKeys.set(id, apiKey);
    return apiKey;
  }

  async getApiKeys(): Promise<ApiKey[]> {
    return Array.from(this.apiKeys.values());
  }

  async updateApiKey(id: string, updates: Partial<ApiKey>): Promise<ApiKey | undefined> {
    const apiKey = this.apiKeys.get(id);
    if (!apiKey) return undefined;
    
    const updatedApiKey = { ...apiKey, ...updates };
    this.apiKeys.set(id, updatedApiKey);
    return updatedApiKey;
  }

  async deleteApiKey(id: string): Promise<boolean> {
    return this.apiKeys.delete(id);
  }

  async getConfiguration(name: string): Promise<Configuration | undefined> {
    return Array.from(this.configurations.values()).find(
      (config) => config.name === name
    );
  }

  async getActiveConfiguration(): Promise<Configuration | undefined> {
    return Array.from(this.configurations.values()).find(
      (config) => config.isActive
    );
  }

  async createConfiguration(insertConfig: InsertConfiguration): Promise<Configuration> {
    const id = randomUUID();
    const config: Configuration = {
      ...insertConfig,
      id,
      createdAt: new Date(),
      isActive: insertConfig.isActive ?? false,
    };
    this.configurations.set(id, config);
    return config;
  }

  async getConfigurations(): Promise<Configuration[]> {
    return Array.from(this.configurations.values());
  }

  async updateConfiguration(id: string, updates: Partial<Configuration>): Promise<Configuration | undefined> {
    const config = this.configurations.get(id);
    if (!config) return undefined;
    
    const updatedConfig = { ...config, ...updates };
    this.configurations.set(id, updatedConfig);
    return updatedConfig;
  }

  async deleteConfiguration(id: string): Promise<boolean> {
    return this.configurations.delete(id);
  }

  async createContactMessage(insertMessage: InsertContactMessage): Promise<ContactMessage> {
    const id = randomUUID();
    const message: ContactMessage = {
      ...insertMessage,
      id,
      createdAt: new Date(),
    };
    this.contactMessages.set(id, message);
    return message;
  }

  async getContactMessages(): Promise<ContactMessage[]> {
    return Array.from(this.contactMessages.values());
  }

  async logApiRequest(insertRequest: InsertApiRequest): Promise<ApiRequest> {
    const id = randomUUID();
    const request: ApiRequest = {
      ...insertRequest,
      id,
      timestamp: new Date(),
      userAgent: insertRequest.userAgent || null,
    };
    this.apiRequests.set(id, request);
    return request;
  }

  async getApiStats(): Promise<{
    totalRequests: number;
    successRequests: number;
    avgResponseTime: number;
    requestsToday: number;
  }> {
    const requests = Array.from(this.apiRequests.values());
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const requestsToday = requests.filter(r => r.timestamp && r.timestamp >= today).length;
    const successRequests = requests.filter(r => r.responseStatus.startsWith('2')).length;
    const avgResponseTime = requests.length > 0 
      ? requests.reduce((sum, r) => sum + parseInt(r.responseTime), 0) / requests.length 
      : 0;

    return {
      totalRequests: requests.length,
      successRequests,
      avgResponseTime,
      requestsToday,
    };
  }
}

export const storage = new MemStorage();
