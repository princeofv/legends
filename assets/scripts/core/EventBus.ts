import { _decorator, Component, Node, EventTarget } from 'cc';
const { ccclass, property } = _decorator;

/**
 * Events that can be triggered and listened to throughout the game
 */
export enum GameEventType {
    // Scene events
    SCENE_LOADED = 'scene-loaded',
    SCENE_UNLOADED = 'scene-unloaded',
    
    // Player events
    PLAYER_CREATED = 'player-created',
    PLAYER_LEVEL_UP = 'player-level-up',
    PLAYER_DIED = 'player-died',
    PLAYER_RESPAWNED = 'player-respawned',
    
    // Combat events
    COMBAT_STARTED = 'combat-started',
    COMBAT_ENDED = 'combat-ended',
    ATTACK_PERFORMED = 'attack-performed',
    DAMAGE_DEALT = 'damage-dealt',
    DAMAGE_RECEIVED = 'damage-received',
    
    // Multiplayer events
    PLAYER_JOINED = 'player-joined',
    PLAYER_LEFT = 'player-left',
    PARTY_FORMED = 'party-formed',
    PARTY_DISBANDED = 'party-disbanded',
    
    // Inventory/Item events
    ITEM_ACQUIRED = 'item-acquired',
    ITEM_USED = 'item-used',
    ITEM_CRAFTED = 'item-crafted',
    
    // World events
    WORLD_EVENT_STARTED = 'world-event-started',
    WORLD_EVENT_ENDED = 'world-event-ended',
    
    // UI events
    DIALOG_OPENED = 'dialog-opened',
    DIALOG_CLOSED = 'dialog-closed',
    MENU_OPENED = 'menu-opened',
    MENU_CLOSED = 'menu-closed',
    
    // Quest events
    QUEST_STARTED = 'quest-started',
    QUEST_UPDATED = 'quest-updated',
    QUEST_COMPLETED = 'quest-completed',
}

/**
 * EventBus - A centralized event system for game-wide communication
 */
@ccclass('EventBus')
export class EventBus extends Component {
    private static _instance: EventBus = null;
    private _eventTarget: EventTarget = null;
    
    onLoad() {
        // Ensure this is a singleton
        if (EventBus._instance) {
            this.node.destroy();
            return;
        }
        
        EventBus._instance = this;
        this._eventTarget = new EventTarget();
        
        // Don't destroy this node when loading a new scene
        this.node.parent.addChild(this.node);
    }
    
    // Getters for the singleton instance
    public static get instance(): EventBus {
        return EventBus._instance;
    }
    
    /**
     * Register an event listener
     * @param eventName The event to listen for
     * @param callback The function to call when the event is triggered
     * @param target The target object to bind the callback to
     * @returns The callback function for easy removal later
     */
    public on(eventName: string | GameEventType, callback: Function, target?: any): Function {
        this._eventTarget.on(eventName.toString(), callback, target);
        return callback;
    }
    
    /**
     * Register a one-time event listener
     * @param eventName The event to listen for
     * @param callback The function to call when the event is triggered
     * @param target The target object to bind the callback to
     * @returns The callback function for easy removal later
     */
    public once(eventName: string | GameEventType, callback: Function, target?: any): Function {
        this._eventTarget.once(eventName.toString(), callback, target);
        return callback;
    }
    
    /**
     * Remove an event listener
     * @param eventName The event to stop listening for
     * @param callback The function to remove
     * @param target The target object the callback was bound to
     */
    public off(eventName: string | GameEventType, callback: Function, target?: any): void {
        this._eventTarget.off(eventName.toString(), callback, target);
    }
    
    /**
     * Emit an event with optional data
     * @param eventName The event to emit
     * @param data Optional data to send with the event
     */
    public emit(eventName: string | GameEventType, data?: any): void {
        this._eventTarget.emit(eventName.toString(), data);
    }
}