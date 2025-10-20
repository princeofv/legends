import { _decorator, Component, sys } from 'cc';
import { EventBus, GameEventType } from './EventBus';
const { ccclass, property } = _decorator;

/**
 * Handles data persistence for the game, including saving and loading game state
 */
@ccclass('DataManager')
export class DataManager extends Component {
    private static _instance: DataManager = null;
    
    @property
    public autosaveInterval: number = 300; // Autosave every 5 minutes
    
    private _storageKey: string = 'legends_reforged_save';
    private _lastSaveTime: number = 0;
    private _isMultiplayer: boolean = false;
    
    onLoad() {
        // Ensure this is a singleton
        if (DataManager._instance) {
            this.node.destroy();
            return;
        }
        
        DataManager._instance = this;
        this.initialize();
    }
    
    private initialize(): void {
        console.log('DataManager initialized');
        this.scheduleAutosave();
    }
    
    private scheduleAutosave(): void {
        this.schedule(this.autosave, this.autosaveInterval);
    }
    
    private autosave(): void {
        if (!this._isMultiplayer) {
            this.saveGameData();
        }
    }
    
    // Getters for the singleton instance
    public static get instance(): DataManager {
        return DataManager._instance;
    }
    
    /**
     * Save the current game state to local storage
     */
    public saveGameData(): boolean {
        try {
            const gameData = this.collectGameData();
            const serialized = JSON.stringify(gameData);
            
            // Use IndexedDB for larger data if available, fallback to localStorage
            if (sys.isBrowser && window.indexedDB) {
                this.saveToIndexedDB(serialized);
            } else {
                sys.localStorage.setItem(this._storageKey, serialized);
            }
            
            this._lastSaveTime = Date.now();
            console.log('Game saved successfully');
            
            EventBus.instance.emit(GameEventType.PLAYER_DATA_SAVED);
            return true;
        } catch (error) {
            console.error('Failed to save game:', error);
            return false;
        }
    }
    
    /**
     * Load the game state from storage
     */
    public loadGameData(): any {
        try {
            let savedData: string = null;
            
            // Try to load from IndexedDB first, fall back to localStorage
            if (sys.isBrowser && window.indexedDB) {
                this.loadFromIndexedDB((data) => {
                    if (data) {
                        this.applyLoadedData(JSON.parse(data));
                    } else {
                        // Fall back to localStorage
                        savedData = sys.localStorage.getItem(this._storageKey);
                        if (savedData) {
                            this.applyLoadedData(JSON.parse(savedData));
                        }
                    }
                });
            } else {
                savedData = sys.localStorage.getItem(this._storageKey);
                if (savedData) {
                    return this.applyLoadedData(JSON.parse(savedData));
                }
            }
            
            return null;
        } catch (error) {
            console.error('Failed to load game:', error);
            return null;
        }
    }
    
    /**
     * Apply the loaded data to the game state
     */
    private applyLoadedData(data: any): any {
        if (!data) return null;
        
        console.log('Game loaded successfully');
        EventBus.instance.emit(GameEventType.PLAYER_DATA_LOADED, data);
        return data;
    }
    
    /**
     * Collect all relevant game data for saving
     */
    private collectGameData(): any {
        // Gather all data that needs to be saved
        const data = {
            version: '1.0.0', // Save data version for compatibility checks
            timestamp: Date.now(),
            player: {
                // Collect player data
            },
            inventory: {
                // Collect inventory data
            },
            quests: {
                // Collect quest data
            },
            world: {
                // Collect world state data
            },
            settings: {
                // Collect game settings
            }
        };
        
        return data;
    }
    
    /**
     * Save data to IndexedDB
     */
    private saveToIndexedDB(data: string): void {
        // Implementation of IndexedDB saving
        const request = indexedDB.open('LegendsReforgedDB', 1);
        
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains('gameData')) {
                db.createObjectStore('gameData', { keyPath: 'id' });
            }
        };
        
        request.onsuccess = (event) => {
            const db = event.target.result;
            const transaction = db.transaction(['gameData'], 'readwrite');
            const store = transaction.objectStore('gameData');
            
            store.put({ id: 'savedGame', data: data });
        };
        
        request.onerror = (event) => {
            console.error('IndexedDB error:', event);
        };
    }
    
    /**
     * Load data from IndexedDB
     */
    private loadFromIndexedDB(callback: (data: string) => void): void {
        const request = indexedDB.open('LegendsReforgedDB', 1);
        
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains('gameData')) {
                db.createObjectStore('gameData', { keyPath: 'id' });
            }
        };
        
        request.onsuccess = (event) => {
            const db = event.target.result;
            const transaction = db.transaction(['gameData'], 'readonly');
            const store = transaction.objectStore('gameData');
            const getRequest = store.get('savedGame');
            
            getRequest.onsuccess = () => {
                const result = getRequest.result;
                if (result) {
                    callback(result.data);
                } else {
                    callback(null);
                }
            };
            
            getRequest.onerror = () => {
                console.error('Error reading from IndexedDB');
                callback(null);
            };
        };
        
        request.onerror = (event) => {
            console.error('IndexedDB error:', event);
            callback(null);
        };
    }
    
    /**
     * Set whether the game is in multiplayer mode
     */
    public setMultiplayerMode(isMultiplayer: boolean): void {
        this._isMultiplayer = isMultiplayer;
    }
    
    /**
     * Get the last save time
     */
    public getLastSaveTime(): number {
        return this._lastSaveTime;
    }
    
    /**
     * Delete all saved data
     */
    public deleteSaveData(): boolean {
        try {
            if (sys.isBrowser && window.indexedDB) {
                const request = indexedDB.deleteDatabase('LegendsReforgedDB');
                request.onsuccess = () => {
                    console.log('Save data deleted from IndexedDB');
                };
            }
            
            sys.localStorage.removeItem(this._storageKey);
            this._lastSaveTime = 0;
            
            console.log('Save data deleted');
            return true;
        } catch (error) {
            console.error('Failed to delete save data:', error);
            return false;
        }
    }
}