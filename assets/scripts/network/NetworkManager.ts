import { _decorator, Component, sys } from 'cc';
import { EventBus, GameEventType } from '../core/EventBus';
import { GameManager } from '../core/GameManager';
const { ccclass, property } = _decorator;

/**
 * NetworkManager - Handles all networking and multiplayer functionality
 */
@ccclass('NetworkManager')
export class NetworkManager extends Component {
    private static _instance: NetworkManager = null;
    
    @property
    public serverURL: string = 'ws://localhost:3000'; // Default local dev server
    
    @property
    public reconnectAttempts: number = 3;
    
    @property
    public reconnectDelay: number = 2000; // 2 seconds
    
    // WebSocket connection
    private _socket: WebSocket = null;
    private _isConnected: boolean = false;
    private _isConnecting: boolean = false;
    private _reconnectCount: number = 0;
    
    // Player data
    private _playerId: string = null;
    private _playerName: string = null;
    private _roomId: string = null;
    
    // Message queue for offline operations
    private _messageQueue: any[] = [];
    
    onLoad() {
        // Ensure this is a singleton
        if (NetworkManager._instance) {
            this.node.destroy();
            return;
        }
        
        NetworkManager._instance = this;
        this.initialize();
    }
    
    private initialize(): void {
        console.log('NetworkManager initialized');
        
        // For development, allow configuration of server URL
        if (GameManager.instance && GameManager.instance.debugMode) {
            // Load custom server URL from local storage if available
            const savedURL = sys.localStorage.getItem('debug_server_url');
            if (savedURL) {
                this.serverURL = savedURL;
            }
        }
    }
    
    // Getters for the singleton instance
    public static get instance(): NetworkManager {
        return NetworkManager._instance;
    }
    
    /**
     * Connect to the multiplayer server
     */
    public connect(playerData?: any): void {
        if (this._isConnected || this._isConnecting) return;
        
        this._isConnecting = true;
        console.log(`Connecting to server: ${this.serverURL}`);
        
        try {
            this._socket = new WebSocket(this.serverURL);
            
            this._socket.onopen = () => this.onConnectionOpen(playerData);
            this._socket.onmessage = (event) => this.onMessageReceived(event);
            this._socket.onerror = (error) => this.onConnectionError(error);
            this._socket.onclose = () => this.onConnectionClosed();
            
        } catch (error) {
            console.error('Failed to connect to server:', error);
            this._isConnecting = false;
            this.attemptReconnect();
        }
    }
    
    /**
     * Disconnect from the server
     */
    public disconnect(): void {
        if (!this._socket) return;
        
        try {
            this._socket.close();
        } catch (error) {
            console.error('Error while disconnecting:', error);
        }
        
        this._socket = null;
        this._isConnected = false;
        this._isConnecting = false;
    }
    
    /**
     * Send a message to the server
     */
    public sendMessage(type: string, data: any = {}): void {
        if (!this._isConnected) {
            // Queue message for later if not connected
            this._messageQueue.push({ type, data });
            return;
        }
        
        const message = {
            type: type,
            data: data,
            playerId: this._playerId,
            timestamp: Date.now()
        };
        
        try {
            this._socket.send(JSON.stringify(message));
        } catch (error) {
            console.error('Failed to send message:', error);
            this._messageQueue.push({ type, data });
        }
    }
    
    /**
     * Send player position update
     */
    public sendPositionUpdate(position: any, rotation: any): void {
        this.sendMessage('player:move', {
            position: position,
            rotation: rotation
        });
    }
    
    /**
     * Send player action (attack, skill use, etc.)
     */
    public sendPlayerAction(action: string, targetId: string, parameters: any = {}): void {
        this.sendMessage('player:action', {
            action: action,
            target: targetId,
            parameters: parameters
        });
    }
    
    /**
     * Create a new party
     */
    public createParty(): void {
        this.sendMessage('party:create');
    }
    
    /**
     * Invite player to party
     */
    public inviteToParty(playerId: string): void {
        this.sendMessage('party:invite', { targetId: playerId });
    }
    
    /**
     * Join an existing party
     */
    public joinParty(partyId: string): void {
        this.sendMessage('party:join', { partyId: partyId });
    }
    
    /**
     * Send chat message
     */
    public sendChatMessage(content: string, type: string = 'global', recipient?: string): void {
        this.sendMessage('chat:message', {
            content: content,
            type: type,
            recipient: recipient
        });
    }
    
    // WebSocket event handlers
    private onConnectionOpen(playerData?: any): void {
        console.log('Connected to server');
        this._isConnected = true;
        this._isConnecting = false;
        this._reconnectCount = 0;
        
        // Emit connection event
        EventBus.instance.emit('network:connected');
        
        // Process any queued messages
        this.processMessageQueue();
        
        // Join the game with player data if provided
        if (playerData) {
            this.sendMessage('player:join', playerData);
        }
    }
    
    private onMessageReceived(event: any): void {
        try {
            const message = JSON.parse(event.data);
            
            // Process different message types
            switch (message.type) {
                case 'player:joined':
                    this._playerId = message.data.id;
                    EventBus.instance.emit('player:joined', message.data);
                    break;
                
                case 'world:players':
                    EventBus.instance.emit('world:players', message.data);
                    break;
                
                case 'player:new':
                    EventBus.instance.emit('player:new', message.data);
                    break;
                
                case 'player:left':
                    EventBus.instance.emit('player:left', message.data);
                    break;
                
                case 'player:moved':
                    EventBus.instance.emit('player:moved', message.data);
                    break;
                
                case 'player:action':
                    EventBus.instance.emit('player:action', message.data);
                    break;
                
                case 'action:result':
                    EventBus.instance.emit('action:result', message.data);
                    break;
                
                case 'party:created':
                    this._roomId = message.data.id;
                    EventBus.instance.emit('party:created', message.data);
                    break;
                
                case 'party:invited':
                    EventBus.instance.emit('party:invited', message.data);
                    break;
                
                case 'party:memberJoined':
                    EventBus.instance.emit('party:memberJoined', message.data);
                    break;
                
                case 'party:memberLeft':
                    EventBus.instance.emit('party:memberLeft', message.data);
                    break;
                
                case 'party:newLeader':
                    EventBus.instance.emit('party:newLeader', message.data);
                    break;
                
                case 'chat:message':
                    EventBus.instance.emit('chat:message', message.data);
                    break;
                
                case 'world:event':
                    EventBus.instance.emit('world:event', message.data);
                    break;
                
                case 'world:eventEnded':
                    EventBus.instance.emit('world:eventEnded', message.data);
                    break;
                
                default:
                    console.log('Unknown message type:', message.type);
                    EventBus.instance.emit('network:message', message);
            }
            
        } catch (error) {
            console.error('Failed to process message:', error, event.data);
        }
    }
    
    private onConnectionError(error: any): void {
        console.error('WebSocket error:', error);
        EventBus.instance.emit('network:error', error);
        
        this._isConnected = false;
        this._isConnecting = false;
    }
    
    private onConnectionClosed(): void {
        console.log('Disconnected from server');
        this._isConnected = false;
        this._isConnecting = false;
        
        EventBus.instance.emit('network:disconnected');
        
        // Attempt to reconnect
        this.attemptReconnect();
    }
    
    private attemptReconnect(): void {
        if (this._reconnectCount >= this.reconnectAttempts) {
            console.log('Max reconnect attempts reached');
            EventBus.instance.emit('network:reconnectFailed');
            return;
        }
        
        this._reconnectCount++;
        const delay = this.reconnectDelay * this._reconnectCount;
        
        console.log(`Attempting to reconnect (${this._reconnectCount}/${this.reconnectAttempts}) in ${delay}ms`);
        EventBus.instance.emit('network:reconnecting', {
            attempt: this._reconnectCount,
            maxAttempts: this.reconnectAttempts,
            delay: delay
        });
        
        setTimeout(() => {
            if (!this._isConnected && !this._isConnecting) {
                this.connect();
            }
        }, delay);
    }
    
    private processMessageQueue(): void {
        if (this._messageQueue.length > 0) {
            console.log(`Processing ${this._messageQueue.length} queued messages`);
            
            const queue = [...this._messageQueue];
            this._messageQueue = [];
            
            queue.forEach(message => {
                this.sendMessage(message.type, message.data);
            });
        }
    }
    
    // Getters
    public get isConnected(): boolean {
        return this._isConnected;
    }
    
    public get isConnecting(): boolean {
        return this._isConnecting;
    }
    
    public get playerId(): string {
        return this._playerId;
    }
    
    public get roomId(): string {
        return this._roomId;
    }
}