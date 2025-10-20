import { _decorator, Component, Node, director } from 'cc';
const { ccclass, property } = _decorator;

/**
 * GameManager - Core singleton class that manages the overall game state
 */
@ccclass('GameManager')
export class GameManager extends Component {
    private static _instance: GameManager = null;
    
    // Game state flags
    private _isLoading: boolean = false;
    private _isPaused: boolean = false;
    private _isInCombat: boolean = false;
    private _currentScene: string = 'MainMenu';
    
    // Player information
    private _playerData = null;
    
    // Public properties for game configuration
    @property
    public gameVersion: string = '1.0.0';
    
    @property
    public debugMode: boolean = false;
    
    onLoad() {
        // Ensure this is a singleton
        if (GameManager._instance) {
            this.node.destroy();
            return;
        }
        
        GameManager._instance = this;
        director.addPersistRootNode(this.node);
        
        this.initialize();
    }
    
    private initialize(): void {
        console.log('GameManager initialized - Legends Reforged v' + this.gameVersion);
        
        // Initialize game systems here
        this.registerEventListeners();
    }
    
    private registerEventListeners(): void {
        // Register global event listeners
    }
    
    // Getters for the singleton instance
    public static get instance(): GameManager {
        return GameManager._instance;
    }
    
    // Game state management methods
    public loadScene(sceneName: string, onComplete?: Function): void {
        if (this._isLoading) return;
        
        this._isLoading = true;
        director.preloadScene(sceneName, (err) => {
            if (err) {
                console.error(`Error preloading scene ${sceneName}:`, err);
                this._isLoading = false;
                return;
            }
            
            director.loadScene(sceneName, () => {
                this._currentScene = sceneName;
                this._isLoading = false;
                
                if (onComplete) {
                    onComplete();
                }
            });
        });
    }
    
    public pauseGame(): void {
        this._isPaused = true;
        // Implement pause logic - freeze time, show pause menu, etc.
    }
    
    public resumeGame(): void {
        this._isPaused = false;
        // Implement resume logic
    }
    
    // Player data management
    public setPlayerData(data: any): void {
        this._playerData = data;
    }
    
    public getPlayerData(): any {
        return this._playerData;
    }
    
    // Game state getters
    public get isLoading(): boolean {
        return this._isLoading;
    }
    
    public get isPaused(): boolean {
        return this._isPaused;
    }
    
    public get isInCombat(): boolean {
        return this._isInCombat;
    }
    
    public get currentScene(): string {
        return this._currentScene;
    }
    
    // Debug utilities
    public logDebug(message: string, data?: any): void {
        if (this.debugMode) {
            if (data) {
                console.log(`[DEBUG] ${message}`, data);
            } else {
                console.log(`[DEBUG] ${message}`);
            }
        }
    }
}