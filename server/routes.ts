import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import rateLimit from "express-rate-limit";
import { storage } from "./storage";
import { notificationService } from "./notificationService";
import { objectStorageService } from "./objectStorage";
import { 
  insertContactMessageSchema,
  insertApiKeySchema,
  insertConfigurationSchema,
  insertDevMachineSchema,
  insertSharedResourceSchema,
  insertWebhookEndpointSchema,
  insertSystemEventSchema,
  type ApiRequest
} from "@shared/schema";
import { randomBytes } from "crypto";
import azureRoutes from "./routes/azure";

// Rate limiting middleware
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { error: "Too many requests, please try again later" },
});

// Normalize IP address to handle IPv6-mapped IPv4 addresses
const normalizeIP = (ip: string): string => {
  if (!ip) return '';
  
  // Convert IPv6-mapped IPv4 addresses (::ffff:192.168.1.1) to IPv4 (192.168.1.1)
  if (ip.startsWith('::ffff:')) {
    return ip.substring(7);
  }
  
  // Handle IPv4-compatible IPv6 addresses (::192.168.1.1)
  if (ip.startsWith('::') && !ip.startsWith('::1') && ip.includes('.')) {
    return ip.substring(2);
  }
  
  return ip;
};

// IP whitelist middleware
const checkIPWhitelist = async (req: any, res: any, next: any) => {
  const apiKey = req.headers['x-api-key'];
  const rawClientIP = req.ip || req.connection.remoteAddress || '';
  const clientIP = normalizeIP(rawClientIP);
  
  if (!apiKey) {
    return res.status(401).json({ error: "API key required" });
  }
  
  const keyData = await storage.getApiKey(apiKey as string);
  if (!keyData || !keyData.isActive) {
    return res.status(401).json({ error: "Invalid or inactive API key" });
  }
  
  if (keyData.ipWhitelist && keyData.ipWhitelist.length > 0) {
    // Normalize all whitelist IPs for comparison
    const normalizedWhitelist = keyData.ipWhitelist.map(normalizeIP);
    
    if (!normalizedWhitelist.includes(clientIP)) {
      return res.status(403).json({ 
        error: "IP address not whitelisted"
      });
    }
  }
  
  req.apiKey = keyData;
  next();
};

// API request logging middleware
const logRequest = async (req: any, res: any, next: any) => {
  const start = Date.now();
  
  res.on('finish', async () => {
    const duration = Date.now() - start;
    
    await storage.logApiRequest({
      endpoint: req.path,
      method: req.method,
      ipAddress: req.ip || req.connection.remoteAddress || 'unknown',
      userAgent: req.headers['user-agent'] || '',
      responseStatus: res.statusCode.toString(),
      responseTime: duration.toString(),
    });
  });
  
  next();
};

export async function registerRoutes(app: Express): Promise<Server> {
  app.use(logRequest);

  // Contact form submission
  app.post("/api/contact", async (req, res) => {
    try {
      const validatedData = insertContactMessageSchema.parse(req.body);
      const message = await storage.createContactMessage(validatedData);
      
      // Broadcast to WebSocket clients
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'new_contact_message',
            data: message
          }));
        }
      });
      
      res.status(201).json({ success: true, id: message.id });
    } catch (error) {
      res.status(400).json({ error: "Invalid contact form data" });
    }
  });

  // Bootstrap endpoint - only works when no API keys exist
  app.post("/api/bootstrap/initial-key", async (req, res) => {
    try {
      const existingKeys = await storage.getApiKeys();
      
      // Only allow bootstrap if no keys exist
      if (existingKeys.length > 0) {
        return res.status(403).json({ 
          error: "Bootstrap not allowed - API keys already exist. Use /api/keys with valid API key." 
        });
      }
      
      // Generate a secure random API key
      const key = randomBytes(32).toString('hex');
      
      const bootstrapKey = await storage.createApiKey({
        name: "Bootstrap API Key",
        key,
        ipWhitelist: [], // No IP restrictions for bootstrap key
        isActive: true,
      });
      
      res.status(201).json({ 
        message: "Bootstrap API key created successfully. Save this key securely - it won't be shown again.",
        apiKey: bootstrapKey 
      });
    } catch (error) {
      console.error("Bootstrap error:", error);
      res.status(500).json({ error: "Failed to create bootstrap API key" });
    }
  });

  // API key management
  app.post("/api/keys", checkIPWhitelist, async (req, res) => {
    try {
      const validatedData = insertApiKeySchema.parse(req.body);
      const apiKey = await storage.createApiKey(validatedData);
      res.status(201).json(apiKey);
    } catch (error) {
      res.status(400).json({ error: "Invalid API key data" });
    }
  });

  app.get("/api/keys", checkIPWhitelist, async (req, res) => {
    const keys = await storage.getApiKeys();
    res.json(keys);
  });

  app.put("/api/keys/:id", checkIPWhitelist, async (req, res) => {
    const { id } = req.params;
    const updatedKey = await storage.updateApiKey(id, req.body);
    
    if (!updatedKey) {
      return res.status(404).json({ error: "API key not found" });
    }
    
    res.json(updatedKey);
  });

  app.delete("/api/keys/:id", checkIPWhitelist, async (req, res) => {
    const { id } = req.params;
    const deleted = await storage.deleteApiKey(id);
    
    if (!deleted) {
      return res.status(404).json({ error: "API key not found" });
    }
    
    res.status(204).send();
  });

  // Configuration management
  app.post("/api/configs", checkIPWhitelist, async (req, res) => {
    try {
      const validatedData = insertConfigurationSchema.parse(req.body);
      
      // Deactivate other configs if this one is active
      if (validatedData.isActive) {
        const configs = await storage.getConfigurations();
        for (const config of configs) {
          if (config.isActive) {
            await storage.updateConfiguration(config.id, { isActive: false });
          }
        }
      }
      
      const config = await storage.createConfiguration(validatedData);
      
      // Broadcast config change
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'config_updated',
            data: config
          }));
        }
      });
      
      res.status(201).json(config);
    } catch (error) {
      res.status(400).json({ error: "Invalid configuration data" });
    }
  });

  app.get("/api/configs", checkIPWhitelist, async (req, res) => {
    const configs = await storage.getConfigurations();
    res.json(configs);
  });

  app.get("/api/configs/active", async (req, res) => {
    const config = await storage.getActiveConfiguration();
    if (!config) {
      return res.status(404).json({ error: "No active configuration found" });
    }
    res.json(config);
  });

  app.put("/api/configs/:id", checkIPWhitelist, async (req, res) => {
    const { id } = req.params;
    
    // If setting as active, deactivate others
    if (req.body.isActive) {
      const configs = await storage.getConfigurations();
      for (const config of configs) {
        if (config.isActive && config.id !== id) {
          await storage.updateConfiguration(config.id, { isActive: false });
        }
      }
    }
    
    const updatedConfig = await storage.updateConfiguration(id, req.body);
    
    if (!updatedConfig) {
      return res.status(404).json({ error: "Configuration not found" });
    }
    
    // Broadcast config change
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({
          type: 'config_updated',
          data: updatedConfig
        }));
      }
    });
    
    res.json(updatedConfig);
  });

  // API statistics
  app.get("/api/stats", checkIPWhitelist, async (req, res) => {
    const stats = await storage.getApiStats();
    res.json(stats);
  });

  // Test endpoint for API documentation
  app.get("/api/test", apiLimiter, checkIPWhitelist, async (req, res) => {
    res.json({ 
      message: "API test successful", 
      timestamp: new Date().toISOString(),
      ip: req.ip || req.connection.remoteAddress
    });
  });

  // Developer Machine Management
  app.post("/api/machines", checkIPWhitelist, async (req, res) => {
    try {
      const validatedData = insertDevMachineSchema.parse(req.body);
      const machine = await storage.createDevMachine(validatedData);
      
      // Create system event
      await storage.createSystemEvent({
        type: 'machine_registered',
        source: 'api',
        data: { machineId: machine.id, name: machine.name, ipAddress: machine.ipAddress },
        severity: 'info'
      });

      // Broadcast to WebSocket clients
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'machine_registered',
            data: machine
          }));
        }
      });

      res.status(201).json(machine);
    } catch (error) {
      res.status(400).json({ error: "Invalid machine data" });
    }
  });

  app.get("/api/machines", checkIPWhitelist, async (req, res) => {
    const machines = await storage.getDevMachines();
    res.json(machines);
  });

  app.get("/api/machines/:id", checkIPWhitelist, async (req, res) => {
    const machine = await storage.getDevMachine(req.params.id);
    if (!machine) {
      return res.status(404).json({ error: "Machine not found" });
    }
    res.json(machine);
  });

  app.put("/api/machines/:id/approve", checkIPWhitelist, async (req, res) => {
    const machine = await storage.approveDevMachine(req.params.id);
    if (!machine) {
      return res.status(404).json({ error: "Machine not found" });
    }

    // Create system event
    await storage.createSystemEvent({
      type: 'machine_approved',
      source: 'api',
      data: { machineId: machine.id, name: machine.name },
      severity: 'info'
    });

    // Trigger webhooks
    await notificationService.triggerWebhooks('machine_approved', machine);

    res.json(machine);
  });

  app.post("/api/machines/:id/heartbeat", checkIPWhitelist, async (req, res) => {
    await storage.updateMachineLastSeen(req.params.id);
    res.status(200).json({ status: "heartbeat received" });
  });

  // Shared Resource Management
  app.post("/api/resources", checkIPWhitelist, async (req, res) => {
    try {
      const validatedData = insertSharedResourceSchema.parse(req.body);
      const resource = await storage.createSharedResource(validatedData);

      // Create system event
      await storage.createSystemEvent({
        type: 'resource_created',
        source: 'api',
        data: { resourceId: resource.id, name: resource.name, type: resource.type },
        severity: 'info'
      });

      // Trigger webhooks
      await notificationService.triggerWebhooks('resource_created', resource);

      res.status(201).json(resource);
    } catch (error) {
      res.status(400).json({ error: "Invalid resource data" });
    }
  });

  app.get("/api/resources", checkIPWhitelist, async (req, res) => {
    const type = req.query.type as string;
    const resources = await storage.getSharedResources(type);
    res.json(resources);
  });

  app.get("/api/resources/:id", checkIPWhitelist, async (req, res) => {
    const resource = await storage.getSharedResource(req.params.id);
    if (!resource) {
      return res.status(404).json({ error: "Resource not found" });
    }
    res.json(resource);
  });

  app.put("/api/resources/:id", checkIPWhitelist, async (req, res) => {
    const resource = await storage.updateSharedResource(req.params.id, req.body);
    if (!resource) {
      return res.status(404).json({ error: "Resource not found" });
    }

    // Create version history
    await storage.createResourceVersion({
      resourceId: resource.id,
      version: resource.version,
      content: resource.content,
      metadata: resource.metadata,
      changeDescription: req.body.changeDescription || 'Updated via API',
      createdBy: req.body.lastModifiedBy
    });

    // Create system event
    await storage.createSystemEvent({
      type: 'resource_updated',
      source: 'api',
      data: { resourceId: resource.id, name: resource.name, version: resource.version },
      severity: 'info'
    });

    // Trigger webhooks
    await notificationService.triggerWebhooks('resource_updated', resource);

    res.json(resource);
  });

  app.delete("/api/resources/:id", checkIPWhitelist, async (req, res) => {
    const deleted = await storage.deleteSharedResource(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Resource not found" });
    }

    // Create system event
    await storage.createSystemEvent({
      type: 'resource_deleted',
      source: 'api',
      data: { resourceId: req.params.id },
      severity: 'warning'
    });

    res.status(204).send();
  });

  // Webhook Management
  app.post("/api/webhooks", checkIPWhitelist, async (req, res) => {
    try {
      const validatedData = insertWebhookEndpointSchema.parse(req.body);
      // Generate a random secret if not provided
      if (!validatedData.secret) {
        validatedData.secret = randomBytes(32).toString('hex');
      }
      
      const webhook = await storage.createWebhookEndpoint(validatedData);
      res.status(201).json(webhook);
    } catch (error) {
      res.status(400).json({ error: "Invalid webhook data" });
    }
  });

  app.get("/api/webhooks", checkIPWhitelist, async (req, res) => {
    const webhooks = await storage.getWebhookEndpoints();
    res.json(webhooks);
  });

  // System Events and Dashboard
  app.get("/api/events", checkIPWhitelist, async (req, res) => {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
    const events = await storage.getSystemEvents(limit);
    res.json(events);
  });

  app.get("/api/events/unacknowledged", checkIPWhitelist, async (req, res) => {
    const events = await storage.getUnacknowledgedEvents();
    res.json(events);
  });

  app.put("/api/events/:id/acknowledge", checkIPWhitelist, async (req, res) => {
    const { acknowledgedBy } = req.body;
    await storage.acknowledgeEvent(req.params.id, acknowledgedBy || 'api-user');
    res.status(200).json({ status: "acknowledged" });
  });

  // Object Storage endpoints
  app.get("/public-objects/:filePath(*)", async (req, res) => {
    const filePath = req.params.filePath;
    try {
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        return res.status(404).json({ error: "File not found" });
      }
      objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error("Error searching for public object:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/objects/upload", checkIPWhitelist, async (req, res) => {
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      if (!uploadURL) {
        return res.status(503).json({ error: "Object storage not configured" });
      }
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      if (!objectFile) {
        return res.status(404).json({ error: "Object not found" });
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error accessing object:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // Azure/Office 365 integration routes
  app.use("/api/azure", azureRoutes);
  
  // Workflow and API key management routes (protected with IP whitelist)
  const { default: workflowRoutes } = await import('./routes/workflow.js');
  app.use("/api/workflow", checkIPWhitelist, workflowRoutes);
  
  // SSO and access management routes (protected with IP whitelist)
  const { default: ssoRoutes } = await import('./routes/sso.js');
  app.use("/api/sso", checkIPWhitelist, ssoRoutes);

  const httpServer = createServer(app);

  // WebSocket server setup
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws' 
  });

  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');
    
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        console.log('Received:', data);
        
        // Echo back for testing
        ws.send(JSON.stringify({
          type: 'echo',
          data: data
        }));
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'Connected to DevHub real-time updates'
    }));
  });

  return httpServer;
}
