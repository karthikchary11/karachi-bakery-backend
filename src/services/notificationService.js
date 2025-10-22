const WebSocket = require('ws');
const config = require('../../config/config');

class NotificationService {
  constructor() {
    this.clients = new Map(); // factory_id -> Set of WebSocket connections
    this.server = null;
    this.isEnabled = config.SOUND_ALERTS.ENABLED;
  }

  // Initialize WebSocket server
  initialize(server) {
    if (!this.isEnabled) {
      console.log('🔇 Sound alerts are disabled');
      return;
    }

    this.server = new WebSocket.Server({ 
      server,
      path: '/ws'
    });

    this.server.on('connection', (ws, req) => {
      console.log('🔌 New WebSocket connection established');

      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          this.handleMessage(ws, data);
        } catch (error) {
          console.error('❌ Invalid WebSocket message:', error);
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Invalid message format'
          }));
        }
      });

      ws.on('close', () => {
        console.log('🔌 WebSocket connection closed');
        this.removeClient(ws);
      });

      ws.on('error', (error) => {
        console.error('❌ WebSocket error:', error);
        this.removeClient(ws);
      });

      // Send welcome message
      ws.send(JSON.stringify({
        type: 'connected',
        message: 'Connected to Karachi Bakery notification service',
        timestamp: new Date().toISOString()
      }));
    });

    console.log('🔊 WebSocket notification service initialized');
  }

  // Handle incoming WebSocket messages
  handleMessage(ws, data) {
    const { type, factory_id } = data;

    switch (type) {
      case 'register':
        if (factory_id) {
          this.registerFactoryClient(factory_id, ws);
          ws.send(JSON.stringify({
            type: 'registered',
            factory_id,
            message: `Registered for factory ${factory_id} notifications`,
            timestamp: new Date().toISOString()
          }));
        } else {
          ws.send(JSON.stringify({
            type: 'error',
            message: 'factory_id is required for registration'
          }));
        }
        break;

      case 'ping':
        ws.send(JSON.stringify({
          type: 'pong',
          timestamp: new Date().toISOString()
        }));
        break;

      default:
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Unknown message type'
        }));
    }
  }

  // Register factory client
  registerFactoryClient(factoryId, ws) {
    if (!this.clients.has(factoryId)) {
      this.clients.set(factoryId, new Set());
    }
    
    this.clients.get(factoryId).add(ws);
    ws.factoryId = factoryId;
    
    console.log(`📱 Factory ${factoryId} client registered. Total clients: ${this.clients.get(factoryId).size}`);
  }

  // Remove client from all factories
  removeClient(ws) {
    if (ws.factoryId) {
      const factoryClients = this.clients.get(ws.factoryId);
      if (factoryClients) {
        factoryClients.delete(ws);
        if (factoryClients.size === 0) {
          this.clients.delete(ws.factoryId);
        } else {
          console.log(`📱 Factory ${ws.factoryId} client removed. Remaining clients: ${factoryClients.size}`);
        }
      }
    }
  }

  // Send sound alert to specific factory
  sendSoundAlert(factoryId, soundType, data = {}) {
    if (!this.isEnabled) {
      console.log(`🔇 Sound alert disabled: ${soundType} for factory ${factoryId}`);
      return;
    }

    const factoryClients = this.clients.get(factoryId);
    if (!factoryClients || factoryClients.size === 0) {
      console.log(`📱 No clients connected for factory ${factoryId}`);
      return;
    }

    const alertMessage = {
      type: 'sound_alert',
      sound: soundType,
      data: {
        ...data,
        factoryId,
        timestamp: new Date().toISOString()
      },
      timestamp: new Date().toISOString()
    };

    let sentCount = 0;
    const deadClients = [];

    factoryClients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(JSON.stringify(alertMessage));
          sentCount++;
        } catch (error) {
          console.error('❌ Error sending alert to client:', error);
          deadClients.push(client);
        }
      } else {
        deadClients.push(client);
      }
    });

    // Remove dead clients
    deadClients.forEach(client => {
      factoryClients.delete(client);
    });

    if (factoryClients.size === 0) {
      this.clients.delete(factoryId);
    }

    console.log(`🔊 Sound alert sent: ${soundType} to factory ${factoryId} (${sentCount} clients)`);
  }

  // Send sound alert to all factories
  sendBroadcastAlert(soundType, data = {}) {
    if (!this.isEnabled) {
      console.log(`🔇 Broadcast sound alert disabled: ${soundType}`);
      return;
    }

    const alertMessage = {
      type: 'sound_alert',
      sound: soundType,
      data: {
        ...data,
        timestamp: new Date().toISOString()
      },
      timestamp: new Date().toISOString()
    };

    let totalSent = 0;
    const deadClients = [];

    this.clients.forEach((factoryClients, factoryId) => {
      factoryClients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          try {
            client.send(JSON.stringify(alertMessage));
            totalSent++;
          } catch (error) {
            console.error('❌ Error sending broadcast alert to client:', error);
            deadClients.push(client);
          }
        } else {
          deadClients.push(client);
        }
      });
    });

    // Remove dead clients
    deadClients.forEach(client => {
      if (client.factoryId) {
        const factoryClients = this.clients.get(client.factoryId);
        if (factoryClients) {
          factoryClients.delete(client);
          if (factoryClients.size === 0) {
            this.clients.delete(client.factoryId);
          }
        }
      }
    });

    console.log(`🔊 Broadcast sound alert sent: ${soundType} (${totalSent} clients)`);
  }

  // Get connection statistics
  getStats() {
    const stats = {
      totalFactories: this.clients.size,
      totalClients: 0,
      factoryDetails: []
    };

    this.clients.forEach((factoryClients, factoryId) => {
      const clientCount = factoryClients.size;
      stats.totalClients += clientCount;
      stats.factoryDetails.push({
        factoryId,
        clientCount
      });
    });

    return stats;
  }

  // Test sound alert
  testSoundAlert(factoryId, soundType = 'system-alert') {
    this.sendSoundAlert(factoryId, soundType, {
      message: 'Test sound alert',
      test: true
    });
  }

  // Close all connections
  close() {
    if (this.server) {
      this.server.close();
      console.log('🔌 WebSocket server closed');
    }
  }
}

// Create singleton instance
const notificationService = new NotificationService();

module.exports = notificationService;
