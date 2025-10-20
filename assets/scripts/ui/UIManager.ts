import { _decorator, Component, Node, director, Canvas, UITransform, view, Vec3, Size } from 'cc';
import { EventBus } from '../core/EventBus';
import { GameManager } from '../core/GameManager';
import { HUD } from './HUD';
import { MainMenu } from './MainMenu';
import { InventoryUI } from './InventoryUI';
import { DialogSystem } from './DialogSystem';
const { ccclass, property } = _decorator;

/**
 * UIManager - Coordinates all UI components and handles screen management
 */
@ccclass('UIManager')
export class UIManager extends Component {
    @property(Node)
    public mainMenuNode: Node = null;
    
    @property(Node)
    public hudNode: Node = null;
    
    @property(Node)
    public inventoryNode: Node = null;
    
    @property(Node)
    public dialogNode: Node = null;
    
    @property(Node)
    public questLogNode: Node = null;
    
    @property(Node)
    public mapNode: Node = null;
    
    @property(Node)
    public craftingNode: Node = null;
    
    @property(Node)
    public skillTreeNode: Node = null;
    
    @property(Node)
    public optionsNode: Node = null;
    
    @property(Node)
    public loadingNode: Node = null;
    
    @property(Node)
    public pauseMenuNode: Node = null;
    
    @property(Node)
    public gameOverNode: Node = null;
    
    @property(Node)
    public notificationContainer: Node = null;
    
    // UI component references
    private _hud: HUD = null;
    private _mainMenu: MainMenu = null;
    private _inventoryUI: InventoryUI = null;
    private _dialogSystem: DialogSystem = null;
    
    // UI state tracking
    private _activeUIScreens: Set<string> = new Set();
    private _uiStack: string[] = [];
    private _isUIFocused: boolean = false;
    
    // Singleton instance
    private static _instance: UIManager = null;
    public static get instance(): UIManager {
        return UIManager._instance;
    }
    
    onLoad() {
        // Set up singleton
        if (UIManager._instance !== null) {
            this.node.destroy();
            return;
        }
        UIManager._instance = this;
        
        // Get component references
        if (this.hudNode) {
            this._hud = this.hudNode.getComponent(HUD);
        }
        
        if (this.mainMenuNode) {
            this._mainMenu = this.mainMenuNode.getComponent(MainMenu);
        }
        
        if (this.inventoryNode) {
            this._inventoryUI = this.inventoryNode.getComponent(InventoryUI);
        }
        
        if (this.dialogNode) {
            this._dialogSystem = this.dialogNode.getComponent(DialogSystem);
        }
        
        this.setupEventListeners();
        this.setupUIScaling();
    }
    
    start() {
        // Initialize UI visibility
        this.hideAllUI();
        
        // Start with main menu
        this.showMainMenu();
    }
    
    /**
     * Set up scaling for UI elements
     */
    private setupUIScaling() {
        // Get canvas component
        const canvas = this.node.getComponent(Canvas);
        if (!canvas) return;
        
        // Set up responsive scaling
        const uiTransform = this.node.getComponent(UITransform);
        if (uiTransform) {
            // Handle screen resizing
            view.on('canvas-resize', () => {
                const designSize = view.getDesignResolutionSize();
                const visibleSize = view.getVisibleSize();
                const visibleRatio = visibleSize.width / visibleSize.height;
                const designRatio = designSize.width / designSize.height;
                
                if (visibleRatio > designRatio) {
                    // Width is larger, adjust scale to match height
                    canvas.fitHeight = true;
                    canvas.fitWidth = false;
                } else {
                    // Height is larger, adjust scale to match width
                    canvas.fitHeight = false;
                    canvas.fitWidth = true;
                }
            });
        }
    }
    
    /**
     * Set up event listeners
     */
    private setupEventListeners() {
        // Game state events
        EventBus.instance.on('game:mainMenu', this.showMainMenu, this);
        EventBus.instance.on('game:start', this.onGameStart, this);
        EventBus.instance.on('game:pause', this.onGamePaused, this);
        EventBus.instance.on('game:resume', this.onGameResumed, this);
        EventBus.instance.on('game:over', this.showGameOver, this);
        
        // UI navigation events
        EventBus.instance.on('ui:inventoryOpened', this.showInventory, this);
        EventBus.instance.on('ui:inventoryClosed', this.hideInventory, this);
        EventBus.instance.on('ui:mapOpened', this.showMap, this);
        EventBus.instance.on('ui:mapClosed', this.hideMap, this);
        EventBus.instance.on('ui:questLogOpened', this.showQuestLog, this);
        EventBus.instance.on('ui:questLogClosed', this.hideQuestLog, this);
        EventBus.instance.on('ui:skillTreeOpened', this.showSkillTree, this);
        EventBus.instance.on('ui:skillTreeClosed', this.hideSkillTree, this);
        EventBus.instance.on('ui:craftingOpened', this.showCrafting, this);
        EventBus.instance.on('ui:craftingClosed', this.hideCrafting, this);
        EventBus.instance.on('ui:optionsOpened', this.showOptions, this);
        EventBus.instance.on('ui:optionsClosed', this.hideOptions, this);
        EventBus.instance.on('ui:menuOpened', this.showPauseMenu, this);
        EventBus.instance.on('ui:menuClosed', this.hidePauseMenu, this);
        
        // Dialog events
        EventBus.instance.on('dialog:opened', this.onDialogOpened, this);
        EventBus.instance.on('dialog:closed', this.onDialogClosed, this);
        
        // Loading events
        EventBus.instance.on('loading:start', this.showLoading, this);
        EventBus.instance.on('loading:complete', this.hideLoading, this);
        
        // Notification events
        EventBus.instance.on('notification:show', this.showNotification, this);
    }
    
    /**
     * Hide all UI screens
     */
    private hideAllUI() {
        if (this.mainMenuNode) this.mainMenuNode.active = false;
        if (this.hudNode) this.hudNode.active = false;
        if (this.inventoryNode) this.inventoryNode.active = false;
        if (this.dialogNode) this.dialogNode.active = false;
        if (this.questLogNode) this.questLogNode.active = false;
        if (this.mapNode) this.mapNode.active = false;
        if (this.craftingNode) this.craftingNode.active = false;
        if (this.skillTreeNode) this.skillTreeNode.active = false;
        if (this.optionsNode) this.optionsNode.active = false;
        if (this.loadingNode) this.loadingNode.active = false;
        if (this.pauseMenuNode) this.pauseMenuNode.active = false;
        if (this.gameOverNode) this.gameOverNode.active = false;
        
        // Clear active screens tracking
        this._activeUIScreens.clear();
        this._uiStack = [];
    }
    
    /**
     * Show the main menu
     */
    public showMainMenu() {
        this.hideAllUI();
        if (this.mainMenuNode) {
            this.mainMenuNode.active = true;
            this._activeUIScreens.add('mainMenu');
            this._uiStack.push('mainMenu');
        }
    }
    
    /**
     * Handle game start event
     */
    private onGameStart() {
        this.hideAllUI();
        if (this.hudNode) {
            this.hudNode.active = true;
            this._activeUIScreens.add('hud');
            this._uiStack.push('hud');
        }
    }
    
    /**
     * Handle game pause event
     */
    private onGamePaused() {
        this.showPauseMenu();
    }
    
    /**
     * Handle game resume event
     */
    private onGameResumed() {
        this.hidePauseMenu();
    }
    
    /**
     * Show the inventory UI
     */
    public showInventory() {
        if (!this.inventoryNode) return;
        
        this.inventoryNode.active = true;
        this._activeUIScreens.add('inventory');
        this._uiStack.push('inventory');
        this._isUIFocused = true;
        
        // Notify game manager that UI is focused
        GameManager.instance.setUIFocus(true);
    }
    
    /**
     * Hide the inventory UI
     */
    public hideInventory() {
        if (!this.inventoryNode) return;
        
        this.inventoryNode.active = false;
        this._activeUIScreens.delete('inventory');
        this.removeFromUIStack('inventory');
        this.updateUIFocus();
    }
    
    /**
     * Show the map UI
     */
    public showMap() {
        if (!this.mapNode) return;
        
        this.mapNode.active = true;
        this._activeUIScreens.add('map');
        this._uiStack.push('map');
        this._isUIFocused = true;
        
        // Notify game manager that UI is focused
        GameManager.instance.setUIFocus(true);
    }
    
    /**
     * Hide the map UI
     */
    public hideMap() {
        if (!this.mapNode) return;
        
        this.mapNode.active = false;
        this._activeUIScreens.delete('map');
        this.removeFromUIStack('map');
        this.updateUIFocus();
    }
    
    /**
     * Show the quest log UI
     */
    public showQuestLog() {
        if (!this.questLogNode) return;
        
        this.questLogNode.active = true;
        this._activeUIScreens.add('questLog');
        this._uiStack.push('questLog');
        this._isUIFocused = true;
        
        // Notify game manager that UI is focused
        GameManager.instance.setUIFocus(true);
    }
    
    /**
     * Hide the quest log UI
     */
    public hideQuestLog() {
        if (!this.questLogNode) return;
        
        this.questLogNode.active = false;
        this._activeUIScreens.delete('questLog');
        this.removeFromUIStack('questLog');
        this.updateUIFocus();
    }
    
    /**
     * Show the skill tree UI
     */
    public showSkillTree() {
        if (!this.skillTreeNode) return;
        
        this.skillTreeNode.active = true;
        this._activeUIScreens.add('skillTree');
        this._uiStack.push('skillTree');
        this._isUIFocused = true;
        
        // Notify game manager that UI is focused
        GameManager.instance.setUIFocus(true);
    }
    
    /**
     * Hide the skill tree UI
     */
    public hideSkillTree() {
        if (!this.skillTreeNode) return;
        
        this.skillTreeNode.active = false;
        this._activeUIScreens.delete('skillTree');
        this.removeFromUIStack('skillTree');
        this.updateUIFocus();
    }
    
    /**
     * Show the crafting UI
     */
    public showCrafting() {
        if (!this.craftingNode) return;
        
        this.craftingNode.active = true;
        this._activeUIScreens.add('crafting');
        this._uiStack.push('crafting');
        this._isUIFocused = true;
        
        // Notify game manager that UI is focused
        GameManager.instance.setUIFocus(true);
    }
    
    /**
     * Hide the crafting UI
     */
    public hideCrafting() {
        if (!this.craftingNode) return;
        
        this.craftingNode.active = false;
        this._activeUIScreens.delete('crafting');
        this.removeFromUIStack('crafting');
        this.updateUIFocus();
    }
    
    /**
     * Show the options UI
     */
    public showOptions() {
        if (!this.optionsNode) return;
        
        this.optionsNode.active = true;
        this._activeUIScreens.add('options');
        this._uiStack.push('options');
        this._isUIFocused = true;
        
        // Notify game manager that UI is focused
        GameManager.instance.setUIFocus(true);
    }
    
    /**
     * Hide the options UI
     */
    public hideOptions() {
        if (!this.optionsNode) return;
        
        this.optionsNode.active = false;
        this._activeUIScreens.delete('options');
        this.removeFromUIStack('options');
        this.updateUIFocus();
    }
    
    /**
     * Show the pause menu
     */
    public showPauseMenu() {
        if (!this.pauseMenuNode) return;
        
        this.pauseMenuNode.active = true;
        this._activeUIScreens.add('pauseMenu');
        this._uiStack.push('pauseMenu');
        this._isUIFocused = true;
        
        // Notify game manager that UI is focused
        GameManager.instance.setUIFocus(true);
    }
    
    /**
     * Hide the pause menu
     */
    public hidePauseMenu() {
        if (!this.pauseMenuNode) return;
        
        this.pauseMenuNode.active = false;
        this._activeUIScreens.delete('pauseMenu');
        this.removeFromUIStack('pauseMenu');
        this.updateUIFocus();
    }
    
    /**
     * Show loading screen
     */
    public showLoading() {
        if (!this.loadingNode) return;
        
        this.loadingNode.active = true;
        this._activeUIScreens.add('loading');
        this._uiStack.push('loading');
    }
    
    /**
     * Hide loading screen
     */
    public hideLoading() {
        if (!this.loadingNode) return;
        
        this.loadingNode.active = false;
        this._activeUIScreens.delete('loading');
        this.removeFromUIStack('loading');
    }
    
    /**
     * Show game over screen
     */
    public showGameOver() {
        if (!this.gameOverNode) return;
        
        this.gameOverNode.active = true;
        this._activeUIScreens.add('gameOver');
        this._uiStack.push('gameOver');
        this._isUIFocused = true;
        
        // Notify game manager that UI is focused
        GameManager.instance.setUIFocus(true);
    }
    
    /**
     * Handle dialog opened event
     */
    private onDialogOpened() {
        this._activeUIScreens.add('dialog');
        this._uiStack.push('dialog');
        this._isUIFocused = true;
        
        // Notify game manager that UI is focused
        GameManager.instance.setUIFocus(true);
    }
    
    /**
     * Handle dialog closed event
     */
    private onDialogClosed() {
        this._activeUIScreens.delete('dialog');
        this.removeFromUIStack('dialog');
        this.updateUIFocus();
    }
    
    /**
     * Show notification
     */
    public showNotification(data: { message: string, type?: string, duration?: number }) {
        if (!this._hud || !this.notificationContainer) return;
        
        const { message, type = 'info', duration = 3 } = data;
        
        // Forward to HUD
        this._hud.showNotification(message, type, duration);
    }
    
    /**
     * Remove a screen from the UI stack
     */
    private removeFromUIStack(screenName: string) {
        const index = this._uiStack.indexOf(screenName);
        if (index !== -1) {
            this._uiStack.splice(index, 1);
        }
    }
    
    /**
     * Update UI focus based on active screens
     */
    private updateUIFocus() {
        // Check if any focus-capturing UI is still active
        const focusScreens = [
            'inventory', 'map', 'questLog', 'skillTree', 
            'crafting', 'options', 'pauseMenu', 'dialog', 'gameOver'
        ];
        
        const hasFocusScreen = focusScreens.some(screen => this._activeUIScreens.has(screen));
        
        this._isUIFocused = hasFocusScreen;
        
        // Notify game manager of focus state
        GameManager.instance.setUIFocus(hasFocusScreen);
    }
    
    /**
     * Handle back button/ESC key press
     * Returns true if handled, false otherwise
     */
    public handleBackButton(): boolean {
        if (this._uiStack.length === 0) return false;
        
        // Get the top UI element
        const topUI = this._uiStack[this._uiStack.length - 1];
        
        // Handle based on which UI is on top
        switch (topUI) {
            case 'inventory':
                this.hideInventory();
                return true;
            case 'map':
                this.hideMap();
                return true;
            case 'questLog':
                this.hideQuestLog();
                return true;
            case 'skillTree':
                this.hideSkillTree();
                return true;
            case 'crafting':
                this.hideCrafting();
                return true;
            case 'options':
                this.hideOptions();
                return true;
            case 'pauseMenu':
                this.hidePauseMenu();
                return true;
            case 'dialog':
                // Let the dialog system handle it
                return this._dialogSystem && this._dialogSystem.goToPreviousDialog();
            case 'mainMenu':
                // In main menu, back button does nothing
                return false;
            case 'hud':
                // When only HUD is visible, back opens pause menu
                this.showPauseMenu();
                return true;
            default:
                return false;
        }
    }
    
    /**
     * Get the HUD component
     */
    public getHUD(): HUD {
        return this._hud;
    }
    
    /**
     * Get the dialog system component
     */
    public getDialogSystem(): DialogSystem {
        return this._dialogSystem;
    }
    
    /**
     * Check if UI currently has focus
     */
    public isUIFocused(): boolean {
        return this._isUIFocused;
    }
    
    update(dt: number) {
        // Handle ESC key for back functionality
        if (cc.input.wasKeyPressed(cc.KeyCode.ESCAPE)) {
            this.handleBackButton();
        }
    }
    
    onDestroy() {
        // Clean up event listeners
        EventBus.instance.off('game:mainMenu', this.showMainMenu, this);
        EventBus.instance.off('game:start', this.onGameStart, this);
        EventBus.instance.off('game:pause', this.onGamePaused, this);
        EventBus.instance.off('game:resume', this.onGameResumed, this);
        EventBus.instance.off('game:over', this.showGameOver, this);
        
        EventBus.instance.off('ui:inventoryOpened', this.showInventory, this);
        EventBus.instance.off('ui:inventoryClosed', this.hideInventory, this);
        EventBus.instance.off('ui:mapOpened', this.showMap, this);
        EventBus.instance.off('ui:mapClosed', this.hideMap, this);
        EventBus.instance.off('ui:questLogOpened', this.showQuestLog, this);
        EventBus.instance.off('ui:questLogClosed', this.hideQuestLog, this);
        EventBus.instance.off('ui:skillTreeOpened', this.showSkillTree, this);
        EventBus.instance.off('ui:skillTreeClosed', this.hideSkillTree, this);
        EventBus.instance.off('ui:craftingOpened', this.showCrafting, this);
        EventBus.instance.off('ui:craftingClosed', this.hideCrafting, this);
        EventBus.instance.off('ui:optionsOpened', this.showOptions, this);
        EventBus.instance.off('ui:optionsClosed', this.hideOptions, this);
        EventBus.instance.off('ui:menuOpened', this.showPauseMenu, this);
        EventBus.instance.off('ui:menuClosed', this.hidePauseMenu, this);
        
        EventBus.instance.off('dialog:opened', this.onDialogOpened, this);
        EventBus.instance.off('dialog:closed', this.onDialogClosed, this);
        
        EventBus.instance.off('loading:start', this.showLoading, this);
        EventBus.instance.off('loading:complete', this.hideLoading, this);
        
        EventBus.instance.off('notification:show', this.showNotification, this);
        
        // Clear singleton reference
        if (UIManager._instance === this) {
            UIManager._instance = null;
        }
    }
}