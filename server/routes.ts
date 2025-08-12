import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import rateLimit from "express-rate-limit";
import { storage } from "./storage";
import { 
  insertContactMessageSchema,
  insertApiKeySchema,
  insertConfigurationSchema
} from "@shared/schema";

// Rate limiting middleware
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { error: "Too many requests, please try again later" },
});

// IP whitelist middleware
const checkIPWhitelist = async (req: any, res: any, next: any) => {
  const apiKey = req.headers['x-api-key'];
  const clientIP = req.ip || req.connection.remoteAddress;
  
  if (!apiKey) {
    return res.status(401).json({ error: "API key required" });
  }
  
  const keyData = await storage.getApiKey(apiKey as string);
  if (!keyData || !keyData.isActive) {
    return res.status(401).json({ error: "Invalid or inactive API key" });
  }
  
  if (keyData.ipWhitelist && keyData.ipWhitelist.length > 0) {
    if (!keyData.ipWhitelist.includes(clientIP)) {
      return res.status(403).json({ error: "IP address not whitelisted" });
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

  // Demo endpoints for O365 integration (placeholders)
  app.get("/api/users", apiLimiter, checkIPWhitelist, async (req, res) => {
    res.json({
      users: [
        { id: "1", name: "John Doe", email: "john@company.com", department: "IT" },
        { id: "2", name: "Jane Smith", email: "jane@company.com", department: "HR" }
      ],
      total: 1247,
      active: 892
    });
  });

  app.get("/api/sharepoint/sites", apiLimiter, checkIPWhitelist, async (req, res) => {
    res.json({
      sites: [
        { id: "1", name: "Team Site", url: "https://company.sharepoint.com/sites/team", active: true },
        { id: "2", name: "Project Alpha", url: "https://company.sharepoint.com/sites/alpha", active: true }
      ],
      total: 156,
      active: 134,
      storageUsed: "847 GB"
    });
  });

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
