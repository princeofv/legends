import { _decorator, Component, Node, Button, Label, Animation, Sprite, UIOpacity, tween, Vec3 } from 'cc';
import { GameManager } from '../core/GameManager';
import { EventBus, GameEventType } from '../core/EventBus';
const { ccclass, property } = _decorator;

/**
 * MainMenu - Handles the game's main menu interface
 */
@ccclass('MainMenu')
export class MainMenu extends Component {
    @property(Node)
    public titleScreen: Node = null;
    
    @property(Label)
    public gameTitle: Label = null;
    
    @property(Button)
    public newGameButton: Button = null;
    
    @property(Button)
    public continueButton: Button = null;
    
    @property(Button)
    public multiplayerButton: Button = null;
    
    @property(Button)
    public optionsButton: Button = null;
    
    @property(Button)
    public creditsButton: Button = null;
    
    @property(Button)
    public exitButton: Button = null;
    
    @property(Node)
    public optionsPanel: Node = null;
    
    @property(Node)
    public creditsPanel: Node = null;
    
    @property(Node)
    public characterCreationPanel: Node = null;
    
    @property(Node)
    public loadingScreen: Node = null;
    
    @property(Label)
    public loadingText: Label = null;
    
    @property(Sprite)
    public loadingBar: Sprite = null;
    
    @property(Node)
    public backgroundScene: Node = null;
    
    @property(Animation)
    public backgroundAnimation: Animation = null;
    
    // Internal state
    private _currentPanel: Node = null;
    private _hasExistingSave: boolean = false;
    private _isTransitioning: boolean = false;
    
    onLoad() {
        this.setupEventListeners();
        this.checkForSaveData();
    }
    
    start() {
        // Set initial visibility
        if (this.optionsPanel) this.optionsPanel.active = false;
        if (this.creditsPanel) this.creditsPanel.active = false;
        if (this.characterCreationPanel) this.characterCreationPanel.active = false;
        if (this.loadingScreen) this.loadingScreen.active = false;
        
        // Start background animation
        if (this.backgroundAnimation) {
            this.backgroundAnimation.play();
        }
        
        // Play intro animation for main menu
        this.playTitleAnimation();
        
        // Enable/disable continue button based on save data
        if (this.continueButton) {
            this.continueButton.interactable = this._hasExistingSave;
        }
    }
    
    /**
     * Set up UI event listeners
     */
    private setupEventListeners() {
        if (this.newGameButton) {
            this.newGameButton.node.on(Button.EventType.CLICK, this.onNewGameClicked, this);
        }
        
        if (this.continueButton) {
            this.continueButton.node.on(Button.EventType.CLICK, this.onContinueClicked, this);
        }
        
        if (this.multiplayerButton) {
            this.multiplayerButton.node.on(Button.EventType.CLICK, this.onMultiplayerClicked, this);
        }
        
        if (this.optionsButton) {
            this.optionsButton.node.on(Button.EventType.CLICK, this.onOptionsClicked, this);
        }
        
        if (this.creditsButton) {
            this.creditsButton.node.on(Button.EventType.CLICK, this.onCreditsClicked, this);
        }
        
        if (this.exitButton) {
            this.exitButton.node.on(Button.EventType.CLICK, this.onExitClicked, this);
        }
        
        // Listen for game events
        EventBus.instance.on(GameEventType.GAME_LOADED, this.onGameLoaded, this);
        EventBus.instance.on(GameEventType.LOADING_PROGRESS, this.updateLoadingProgress, this);
    }
    
    /**
     * Check if there is existing save data
     */
    private checkForSaveData() {
        this._hasExistingSave = GameManager.instance.hasSaveData();
        
        // Update continue button based on save data
        if (this.continueButton) {
            this.continueButton.interactable = this._hasExistingSave;
        }
    }
    
    /**
     * Play intro animation for title screen
     */
    private playTitleAnimation() {
        if (!this.titleScreen) return;
        
        // Reset initial positions
        if (this.gameTitle) {
            this.gameTitle.node.position = new Vec3(0, 200, 0);
            this.gameTitle.node.opacity = 0;
        }
        
        const buttons = [
            this.newGameButton,
            this.continueButton,
            this.multiplayerButton,
            this.optionsButton,
            this.creditsButton,
            this.exitButton
        ];
        
        // Hide all buttons initially
        buttons.forEach(button => {
            if (button && button.node) {
                button.node.opacity = 0;
                const xPos = button.node.position.x;
                button.node.position = new Vec3(xPos - 100, button.node.position.y, 0);
            }
        });
        
        // Animate title in
        if (this.gameTitle) {
            tween(this.gameTitle.node)
                .delay(0.5)
                .to(1.0, { position: new Vec3(0, 120, 0), opacity: 255 }, { easing: 'backOut' })
                .start();
        }
        
        // Animate buttons in sequence
        buttons.forEach((button, index) => {
            if (button && button.node) {
                tween(button.node)
                    .delay(1.0 + index * 0.15)
                    .to(0.5, { 
                        position: new Vec3(button.node.position.x + 100, button.node.position.y, 0),
                        opacity: 255
                    }, { easing: 'backOut' })
                    .start();
            }
        });
    }
    
    /**
     * Show a specific panel and hide the current one
     */
    private showPanel(panel: Node) {
        if (this._isTransitioning || !panel) return;
        
        this._isTransitioning = true;
        
        // Hide current panel with fade out
        if (this._currentPanel) {
            tween(this._currentPanel)
                .to(0.3, { opacity: 0 })
                .call(() => {
                    this._currentPanel.active = false;
                    
                    // Show new panel with fade in
                    panel.opacity = 0;
                    panel.active = true;
                    
                    tween(panel)
                        .to(0.3, { opacity: 255 })
                        .call(() => {
                            this._currentPanel = panel;
                            this._isTransitioning = false;
                        })
                        .start();
                })
                .start();
        } else {
            // No current panel, just show the new one
            panel.opacity = 0;
            panel.active = true;
            
            tween(panel)
                .to(0.3, { opacity: 255 })
                .call(() => {
                    this._currentPanel = panel;
                    this._isTransitioning = false;
                })
                .start();
        }
    }
    
    /**
     * Return to the main menu from a submenu
     */
    public returnToMainMenu() {
        if (this._isTransitioning) return;
        
        this._isTransitioning = true;
        
        // Hide current panel
        if (this._currentPanel) {
            tween(this._currentPanel)
                .to(0.3, { opacity: 0 })
                .call(() => {
                    this._currentPanel.active = false;
                    this._currentPanel = null;
                    this._isTransitioning = false;
                })
                .start();
        }
    }
    
    /**
     * Handle New Game button click
     */
    private onNewGameClicked() {
        // If there's a character creation panel, show it
        if (this.characterCreationPanel) {
            this.showPanel(this.characterCreationPanel);
        } else {
            // Otherwise start a new game directly
            this.startNewGame();
        }
    }
    
    /**
     * Start a new game
     */
    private startNewGame() {
        // Show loading screen
        if (this.loadingScreen) {
            this.loadingScreen.active = true;
            
            if (this.loadingText) {
                this.loadingText.string = 'Creating New World...';
            }
            
            if (this.loadingBar) {
                this.loadingBar.fillRange = 0;
            }
        }
        
        // Request game manager to start new game
        GameManager.instance.startNewGame();
    }
    
    /**
     * Handle Continue button click
     */
    private onContinueClicked() {
        if (!this._hasExistingSave) return;
        
        // Show loading screen
        if (this.loadingScreen) {
            this.loadingScreen.active = true;
            
            if (this.loadingText) {
                this.loadingText.string = 'Loading Saved Game...';
            }
            
            if (this.loadingBar) {
                this.loadingBar.fillRange = 0;
            }
        }
        
        // Request game manager to load saved game
        GameManager.instance.loadSavedGame();
    }
    
    /**
     * Handle Multiplayer button click
     */
    private onMultiplayerClicked() {
        // Request game manager to enter multiplayer mode
        GameManager.instance.connectToMultiplayer();
    }
    
    /**
     * Handle Options button click
     */
    private onOptionsClicked() {
        if (this.optionsPanel) {
            this.showPanel(this.optionsPanel);
        }
    }
    
    /**
     * Handle Credits button click
     */
    private onCreditsClicked() {
        if (this.creditsPanel) {
            this.showPanel(this.creditsPanel);
        }
    }
    
    /**
     * Handle Exit button click
     */
    private onExitClicked() {
        // Exit the game
        GameManager.instance.exitGame();
    }
    
    /**
     * Handle game loaded event
     */
    private onGameLoaded() {
        // Hide loading screen
        if (this.loadingScreen) {
            tween(this.loadingScreen.getComponent(UIOpacity))
                .to(1.0, { opacity: 0 })
                .call(() => {
                    this.loadingScreen.active = false;
                })
                .start();
        }
    }
    
    /**
     * Update loading progress
     */
    private updateLoadingProgress(progress: number) {
        if (this.loadingBar) {
            tween(this.loadingBar)
                .to(0.2, { fillRange: progress })
                .start();
        }
    }
    
    onDestroy() {
        // Clean up event listeners
        EventBus.instance.off(GameEventType.GAME_LOADED, this.onGameLoaded, this);
        EventBus.instance.off(GameEventType.LOADING_PROGRESS, this.updateLoadingProgress, this);
    }
}