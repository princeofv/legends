import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';

// Game server configuration
const PORT = process.env.PORT || 3000;
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*', // In production, limit this to your game client URL
    methods: ['GET', 'POST']
  }
});

// In-memory game state storage
const players = new Map();
const rooms = new Map();
const worldState = {
  monsters: new Map(),
  npcs: new Map(),
  worldEvents: []
};

// Socket.IO connection handler
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);
  
  // Handle player join
  socket.on('player:join', (playerData) => {
    const playerId = socket.id;
    const player = {
      id: playerId,
      name: playerData.name,
      species: playerData.species,
      position: playerData.position || { x: 0, y: 0, z: 0 },
      rotation: playerData.rotation || { x: 0, y: 0, z: 0, w: 1 },
      stats: playerData.stats || {
        health: 100,
        mana: 50,
        stamina: 100
      },
      equipment: playerData.equipment || {},
      inventory: playerData.inventory || [],
      currentRoom: null
    };
    
    players.set(playerId, player);
    socket.emit('player:joined', { id: playerId, player });
    
    // Notify the player about other players in the same region
    const nearbyPlayers = Array.from(players.entries())
      .filter(([id]) => id !== playerId)
      .map(([_, player]) => player);
    
    socket.emit('world:players', nearbyPlayers);
    
    // Notify other players about the new player
    socket.broadcast.emit('player:new', player);
  });
  
  // Handle player movement
  socket.on('player:move', (movementData) => {
    const player = players.get(socket.id);
    if (!player) return;
    
    // Update player position and rotation
    player.position = movementData.position;
    player.rotation = movementData.rotation;
    
    // Broadcast movement to other players
    socket.broadcast.emit('player:moved', {
      id: socket.id,
      position: player.position,
      rotation: player.rotation
    });
  });
  
  // Handle player actions (attacks, skills, etc.)
  socket.on('player:action', (actionData) => {
    const player = players.get(socket.id);
    if (!player) return;
    
    // Process the action and broadcast to nearby players
    socket.broadcast.emit('player:action', {
      id: socket.id,
      action: actionData.action,
      target: actionData.target,
      position: player.position,
      parameters: actionData.parameters
    });
    
    // Handle damage calculations and effects server-side
    if (actionData.action === 'attack') {
      // Calculate damage, apply effects, etc.
      // Update target state
      socket.emit('action:result', {
        success: true,
        damage: 10, // Example damage calculation
        effects: [] // Status effects, etc.
      });
    }
  });
  
  // Handle party formation
  socket.on('party:create', () => {
    const player = players.get(socket.id);
    if (!player) return;
    
    const partyId = uuidv4();
    const party = {
      id: partyId,
      leader: socket.id,
      members: [socket.id],
      lootSharing: 'free-for-all' // Default loot sharing option
    };
    
    rooms.set(partyId, party);
    player.partyId = partyId;
    socket.join(partyId);
    
    socket.emit('party:created', party);
  });
  
  socket.on('party:invite', (targetPlayerId) => {
    const player = players.get(socket.id);
    if (!player || !player.partyId) return;
    
    const targetPlayer = players.get(targetPlayerId);
    if (!targetPlayer) return;
    
    const party = rooms.get(player.partyId);
    if (!party) return;
    
    // Send invitation to target player
    io.to(targetPlayerId).emit('party:invited', {
      partyId: party.id,
      inviterId: socket.id,
      inviterName: player.name
    });
  });
  
  socket.on('party:join', (partyId) => {
    const player = players.get(socket.id);
    if (!player) return;
    
    const party = rooms.get(partyId);
    if (!party) return;
    
    // Add player to party
    party.members.push(socket.id);
    player.partyId = partyId;
    socket.join(partyId);
    
    // Notify all party members
    io.to(partyId).emit('party:memberJoined', {
      playerId: socket.id,
      playerName: player.name
    });
  });
  
  // Handle chat messages
  socket.on('chat:message', (messageData) => {
    const player = players.get(socket.id);
    if (!player) return;
    
    const message = {
      id: uuidv4(),
      sender: socket.id,
      senderName: player.name,
      content: messageData.content,
      timestamp: Date.now(),
      type: messageData.type || 'global'
    };
    
    // Handle different chat channels
    switch (message.type) {
      case 'global':
        io.emit('chat:message', message);
        break;
      case 'party':
        if (player.partyId) {
          io.to(player.partyId).emit('chat:message', message);
        }
        break;
      case 'whisper':
        if (messageData.recipient) {
          io.to(messageData.recipient).emit('chat:message', message);
          socket.emit('chat:message', message); // Echo to sender
        }
        break;
      default:
        socket.emit('chat:message', message);
    }
  });
  
  // Handle disconnection
  socket.on('disconnect', () => {
    const player = players.get(socket.id);
    if (player) {
      console.log(`Player disconnected: ${socket.id}`);
      
      // Handle party cleanup if player was in a party
      if (player.partyId) {
        const party = rooms.get(player.partyId);
        if (party) {
          party.members = party.members.filter(id => id !== socket.id);
          
          // If player was party leader, assign a new leader or disband
          if (party.leader === socket.id) {
            if (party.members.length > 0) {
              party.leader = party.members[0];
              io.to(player.partyId).emit('party:newLeader', {
                leaderId: party.leader
              });
            } else {
              rooms.delete(player.partyId);
            }
          }
          
          // Notify remaining party members
          io.to(player.partyId).emit('party:memberLeft', {
            playerId: socket.id,
            playerName: player.name
          });
        }
      }
      
      // Remove player from game state
      players.delete(socket.id);
      
      // Notify other players
      socket.broadcast.emit('player:left', socket.id);
    }
  });
});

// World simulation timer (updates every 5 seconds)
setInterval(() => {
  // Update NPC movements and behaviors
  worldState.npcs.forEach((npc) => {
    // Simulate NPC behavior
    // Update positions, state, etc.
  });
  
  // Update monster behaviors
  worldState.monsters.forEach((monster) => {
    // Simulate monster AI
    // Handle aggro, pathing, etc.
  });
  
  // Randomly trigger world events
  if (Math.random() < 0.05) { // 5% chance per update
    const eventType = ['invasion', 'storm', 'rift'][Math.floor(Math.random() * 3)];
    const eventId = uuidv4();
    const worldEvent = {
      id: eventId,
      type: eventType,
      position: {
        x: Math.random() * 1000 - 500,
        y: 0,
        z: Math.random() * 1000 - 500
      },
      duration: 300000, // 5 minutes in ms
      startTime: Date.now()
    };
    
    worldState.worldEvents.push(worldEvent);
    io.emit('world:event', worldEvent);
    
    // Schedule event cleanup
    setTimeout(() => {
      worldState.worldEvents = worldState.worldEvents.filter(e => e.id !== eventId);
      io.emit('world:eventEnded', { id: eventId });
    }, worldEvent.duration);
  }
}, 5000);

// Start the server
httpServer.listen(PORT, () => {
  console.log(`Legends Reforged game server running on port ${PORT}`);
});