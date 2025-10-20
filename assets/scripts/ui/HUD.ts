import { _decorator, Component, Node, Label, Sprite, ProgressBar, Widget, UITransform, Color, Button } from 'cc';
import { EventBus, GameEventType } from '../core/EventBus';
import { GameManager } from '../core/GameManager';
const { ccclass, property } = _decorator;

/**
 * HUD - Main in-game user interface that displays player information, minimap, etc.
 */
@ccclass('HUD')
export class HUD extends Component {
    // Player stats display
    @property(ProgressBar)
    public healthBar: ProgressBar = null;
    
    @property(ProgressBar)
    public manaBar: ProgressBar = null;
    
    @property(ProgressBar)
    public staminaBar: ProgressBar = null;
    
    @property(Label)
    public healthText: Label = null;
    
    @property(Label)
    public manaText: Label = null;
    
    @property(Label)
    public staminaText: Label = null;
    
    @property(Label)
    public levelText: Label = null;
    
    @property(ProgressBar)
    public experienceBar: ProgressBar = null;
    
    // Minimap
    @property(Node)
    public minimapContainer: Node = null;
    
    @property(Sprite)
    public minimapSprite: Sprite = null;
    
    @property(Node)
    public playerMarker: Node = null;
    
    // Action bar
    @property([Button])
    public skillButtons: Button[] = [];
    
    @property([Sprite])
    public skillIcons: Sprite[] = [];
    
    @property([ProgressBar])
    public cooldownOverlays: ProgressBar[] = [];
    
    // Compass and location
    @property(Label)
    public locationNameText: Label = null;
    
    @property(Sprite)
    public compassSprite: Sprite = null;
    
    // Notification area
    @property(Node)
    public notificationContainer: Node = null;
    
    @property(Node)
    public notificationTemplate: Node = null;
    
    // Combat feedback
    @property(Node)
    public damageTextContainer: Node = null;
    
    @property(Node)
    public damageTextTemplate: Node = null;
    
    // Interaction prompt
    @property(Node)
    public interactionPrompt: Node = null;
    
    @property(Label)
    public interactionText: Label = null;
    
    // Other elements
    @property(Node)
    public questTracker: Node = null;
    
    @property(Button)
    public menuButton: Button = null;
    
    @property(Button)
    public inventoryButton: Button = null;
    
    @property(Button)
    public mapButton: Button = null;
    
    // Internal tracking
    private _activeNotifications: Node[] = [];
    private _cooldowns: Map<number, number> = new Map();
    private _isMinimapVisible: boolean = true;
    
    onLoad() {
        this.setupEventListeners();
        this.initializeUI();
    }
    
    start() {
        // Hide notification template
        if (this.notificationTemplate) {
            this.notificationTemplate.active = false;
        }
        
        // Hide damage text template
        if (this.damageTextTemplate) {
            this.damageTextTemplate.active = false;
        }
        
        // Hide interaction prompt by default
        if (this.interactionPrompt) {
            this.interactionPrompt.active = false;
        }
    }
    
    update(dt: number) {
        // Update cooldowns
        this._cooldowns.forEach((remaining, index) => {
            if (remaining > 0) {
                remaining -= dt;
                this._cooldowns.set(index, remaining);
                
                // Update cooldown display
                if (this.cooldownOverlays[index]) {
                    const skillData = GameManager.instance.getPlayerData()?.skills[index];
                    if (skillData) {
                        const progress = 1 - (remaining / skillData.cooldown);
                        this.cooldownOverlays[index].progress = progress;
                        this.cooldownOverlays[index].node.active = (progress < 1);
                    }
                }
            }
        });
    }
    
    /**
     * Set up event listeners for UI updates
     */
    private setupEventListeners() {
        // Player events
        EventBus.instance.on(GameEventType.PLAYER_LEVEL_UP, this.onPlayerLevelUp, this);
        EventBus.instance.on(GameEventType.PLAYER_DIED, this.onPlayerDied, this);
        EventBus.instance.on(GameEventType.PLAYER_RESPAWNED, this.onPlayerRespawned, this);
        
        // Stat events
        EventBus.instance.on('player:healthChanged', this.updateHealthBar, this);
        EventBus.instance.on('player:manaChanged', this.updateManaBar, this);
        EventBus.instance.on('player:staminaChanged', this.updateStaminaBar, this);
        EventBus.instance.on('player:experienceChanged', this.updateExperienceBar, this);
        
        // Combat events
        EventBus.instance.on(GameEventType.DAMAGE_DEALT, this.onDamageDealt, this);
        EventBus.instance.on(GameEventType.DAMAGE_RECEIVED, this.onDamageReceived, this);
        
        // Skill events
        EventBus.instance.on('skill:used', this.onSkillUsed, this);
        EventBus.instance.on('skill:cooldownComplete', this.onSkillCooldownComplete, this);
        
        // Quest events
        EventBus.instance.on(GameEventType.QUEST_UPDATED, this.onQuestUpdated, this);
        
        // World events
        EventBus.instance.on('location:changed', this.updateLocationName, this);
        EventBus.instance.on(GameEventType.WORLD_EVENT_STARTED, this.onWorldEventStarted, this);
        
        // Interaction events
        EventBus.instance.on('interaction:available', this.showInteractionPrompt, this);
        EventBus.instance.on('interaction:unavailable', this.hideInteractionPrompt, this);
        
        // Button events
        if (this.menuButton) {
            this.menuButton.node.on(Button.EventType.CLICK, this.onMenuButtonClicked, this);
        }
        
        if (this.inventoryButton) {
            this.inventoryButton.node.on(Button.EventType.CLICK, this.onInventoryButtonClicked, this);
        }
        
        if (this.mapButton) {
            this.mapButton.node.on(Button.EventType.CLICK, this.onMapButtonClicked, this);
        }
        
        // Set up skill button clicks
        for (let i = 0; i < this.skillButtons.length; i++) {
            const button = this.skillButtons[i];
            if (button) {
                const index = i; // Capture current index for closure
                button.node.on(Button.EventType.CLICK, () => {
                    this.onSkillButtonClicked(index);
                }, this);
            }
        }
    }
    
    /**
     * Initialize UI components
     */
    private initializeUI() {
        // Set initial values
        if (this.healthBar) this.healthBar.progress = 1.0;
        if (this.manaBar) this.manaBar.progress = 1.0;
        if (this.staminaBar) this.staminaBar.progress = 1.0;
        if (this.experienceBar) this.experienceBar.progress = 0.0;
        
        if (this.healthText) this.healthText.string = '100/100';
        if (this.manaText) this.manaText.string = '50/50';
        if (this.staminaText) this.staminaText.string = '100/100';
        if (this.levelText) this.levelText.string = 'Level 1';
        
        if (this.locationNameText) this.locationNameText.string = 'Forest of Dawn';
        
        // Initialize cooldown overlays
        for (let i = 0; i < this.cooldownOverlays.length; i++) {
            const overlay = this.cooldownOverlays[i];
            if (overlay) {
                overlay.progress = 1.0;
                overlay.node.active = false;
            }
        }
    }
    
    /**
     * Update the health bar display
     */
    private updateHealthBar(data: any) {
        const current = data.current;
        const max = data.max;
        const ratio = Math.max(0, Math.min(1, current / max));
        
        if (this.healthBar) {
            this.healthBar.progress = ratio;
        }
        
        if (this.healthText) {
            this.healthText.string = `${Math.ceil(current)}/${max}`;
        }
    }
    
    /**
     * Update the mana bar display
     */
    private updateManaBar(data: any) {
        const current = data.current;
        const max = data.max;
        const ratio = Math.max(0, Math.min(1, current / max));
        
        if (this.manaBar) {
            this.manaBar.progress = ratio;
        }
        
        if (this.manaText) {
            this.manaText.string = `${Math.ceil(current)}/${max}`;
        }
    }
    
    /**
     * Update the stamina bar display
     */
    private updateStaminaBar(data: any) {
        const current = data.current;
        const max = data.max;
        const ratio = Math.max(0, Math.min(1, current / max));
        
        if (this.staminaBar) {
            this.staminaBar.progress = ratio;
        }
        
        if (this.staminaText) {
            this.staminaText.string = `${Math.ceil(current)}/${max}`;
        }
    }
    
    /**
     * Update the experience bar display
     */
    private updateExperienceBar(data: any) {
        const current = data.current;
        const needed = data.needed;
        const level = data.level;
        const ratio = Math.max(0, Math.min(1, current / needed));
        
        if (this.experienceBar) {
            this.experienceBar.progress = ratio;
        }
        
        if (this.levelText) {
            this.levelText.string = `Level ${level}`;
        }
    }
    
    /**
     * Update the location name display
     */
    private updateLocationName(data: any) {
        if (this.locationNameText) {
            this.locationNameText.string = data.name;
        }
    }
    
    /**
     * Handle player level up
     */
    private onPlayerLevelUp(data: any) {
        // Show level up notification
        this.showNotification(`Level Up! You are now level ${data.level}`, 'level-up', 5);
        
        // Update level display
        if (this.levelText) {
            this.levelText.string = `Level ${data.level}`;
        }
    }
    
    /**
     * Handle player death
     */
    private onPlayerDied() {
        // Change UI appearance to indicate death state
        if (this.healthBar) {
            this.healthBar.progress = 0;
        }
        
        if (this.healthText) {
            this.healthText.string = '0/100';
        }
        
        // Show death notification
        this.showNotification('You have died!', 'death', 5);
    }
    
    /**
     * Handle player respawn
     */
    private onPlayerRespawned() {
        // Reset UI appearance
        this.updateHealthBar({
            current: 100,
            max: 100
        });
        
        // Show respawn notification
        this.showNotification('You have been revived!', 'respawn', 3);
    }
    
    /**
     * Handle damage dealt to enemies
     */
    private onDamageDealt(data: any) {
        // Skip if this is damage to the player
        if (data.target === GameManager.instance.getPlayerData()?.name) {
            return;
        }
        
        // Show damage text
        this.showDamageText(data.damage, data.isCritical, false);
    }
    
    /**
     * Handle damage received by player
     */
    private onDamageReceived(data: any) {
        // Skip if this is not damage to the player
        if (data.target !== GameManager.instance.getPlayerData()?.name) {
            return;
        }
        
        // Show damage text
        this.showDamageText(data.damage, false, true);
    }
    
    /**
     * Show damage text animation
     */
    private showDamageText(amount: number, isCritical: boolean, isReceived: boolean) {
        if (!this.damageTextContainer || !this.damageTextTemplate) {
            return;
        }
        
        // Clone template
        const damageText = cc.instantiate(this.damageTextTemplate);
        damageText.active = true;
        this.damageTextContainer.addChild(damageText);
        
        // Set text and style
        const label = damageText.getComponent(Label);
        if (label) {
            label.string = amount.toString();
            
            if (isCritical) {
                label.color = new Color(255, 255, 0, 255); // Yellow for critical
                damageText.scale = new Vec3(1.5, 1.5, 1.5);
            } else if (isReceived) {
                label.color = new Color(255, 0, 0, 255); // Red for damage received
            } else {
                label.color = new Color(255, 255, 255, 255); // White for damage dealt
            }
        }
        
        // Random position within container
        const containerSize = this.damageTextContainer.getComponent(UITransform).contentSize;
        damageText.position = new Vec3(
            (Math.random() * 0.8 - 0.4) * containerSize.width,
            (Math.random() * 0.5) * containerSize.height,
            0
        );
        
        // Animate and destroy
        const duration = 1.5;
        const moveUp = 100;
        
        // Use cc.tween for animation
        cc.tween(damageText)
            .by(duration, { position: new Vec3(0, moveUp, 0) })
            .start();
        
        cc.tween(damageText)
            .to(duration * 0.7, { opacity: 255 })
            .to(duration * 0.3, { opacity: 0 })
            .call(() => {
                damageText.destroy();
            })
            .start();
    }
    
    /**
     * Handle skill usage
     */
    private onSkillUsed(data: any) {
        const skillIndex = data.index;
        const cooldown = data.cooldown;
        
        // Start cooldown tracking
        this._cooldowns.set(skillIndex, cooldown);
        
        // Update UI
        if (skillIndex >= 0 && skillIndex < this.cooldownOverlays.length) {
            const overlay = this.cooldownOverlays[skillIndex];
            if (overlay) {
                overlay.progress = 0;
                overlay.node.active = true;
            }
        }
    }
    
    /**
     * Handle skill cooldown completion
     */
    private onSkillCooldownComplete(data: any) {
        const skillIndex = data.index;
        
        // Update cooldown tracking
        this._cooldowns.set(skillIndex, 0);
        
        // Update UI
        if (skillIndex >= 0 && skillIndex < this.cooldownOverlays.length) {
            const overlay = this.cooldownOverlays[skillIndex];
            if (overlay) {
                overlay.progress = 1;
                overlay.node.active = false;
            }
        }
    }
    
    /**
     * Handle quest updates
     */
    private onQuestUpdated(data: any) {
        // Update quest tracker display
        if (!this.questTracker) return;
        
        // Show notification for quest progress
        if (data.status === 'progressed') {
            this.showNotification(`Quest updated: ${data.name}`, 'quest', 3);
        } else if (data.status === 'completed') {
            this.showNotification(`Quest completed: ${data.name}`, 'quest-complete', 5);
        }
    }
    
    /**
     * Handle world event notification
     */
    private onWorldEventStarted(data: any) {
        // Show notification for world event
        let eventName = 'Unknown Event';
        
        switch (data.type) {
            case 'invasion':
                eventName = 'Enemy Invasion';
                break;
            case 'storm':
                eventName = 'Magical Storm';
                break;
            case 'rift':
                eventName = 'Dimensional Rift';
                break;
        }
        
        this.showNotification(`World Event: ${eventName} has begun!`, 'world-event', 8);
    }
    
    /**
     * Show interaction prompt
     */
    private showInteractionPrompt(data: any) {
        if (!this.interactionPrompt || !this.interactionText) return;
        
        this.interactionText.string = data.text || 'Press E to interact';
        this.interactionPrompt.active = true;
    }
    
    /**
     * Hide interaction prompt
     */
    private hideInteractionPrompt() {
        if (this.interactionPrompt) {
            this.interactionPrompt.active = false;
        }
    }
    
    /**
     * Show notification message
     */
    private showNotification(message: string, type: string = 'info', duration: number = 3) {
        if (!this.notificationContainer || !this.notificationTemplate) {
            return;
        }
        
        // Clone template
        const notification = cc.instantiate(this.notificationTemplate);
        notification.active = true;
        this.notificationContainer.addChild(notification);
        
        // Set notification text
        const label = notification.getComponentInChildren(Label);
        if (label) {
            label.string = message;
        }
        
        // Style based on type
        switch (type) {
            case 'info':
                // Default style
                break;
            case 'warning':
                // Yellow style
                if (label) label.color = new Color(255, 255, 0, 255);
                break;
            case 'error':
                // Red style
                if (label) label.color = new Color(255, 0, 0, 255);
                break;
            case 'success':
                // Green style
                if (label) label.color = new Color(0, 255, 0, 255);
                break;
            case 'level-up':
                // Gold style
                if (label) label.color = new Color(255, 215, 0, 255);
                break;
            case 'quest':
            case 'quest-complete':
                // Purple style
                if (label) label.color = new Color(148, 0, 211, 255);
                break;
        }
        
        // Track active notification
        this._activeNotifications.push(notification);
        
        // Adjust positions of all active notifications
        this.arrangeNotifications();
        
        // Schedule removal after duration
        setTimeout(() => {
            this.removeNotification(notification);
        }, duration * 1000);
    }
    
    /**
     * Remove a notification
     */
    private removeNotification(notification: Node) {
        // Fade out animation
        cc.tween(notification)
            .to(0.5, { opacity: 0 })
            .call(() => {
                // Remove from tracking
                const index = this._activeNotifications.indexOf(notification);
                if (index !== -1) {
                    this._activeNotifications.splice(index, 1);
                }
                
                notification.destroy();
                
                // Rearrange remaining notifications
                this.arrangeNotifications();
            })
            .start();
    }
    
    /**
     * Arrange all active notifications
     */
    private arrangeNotifications() {
        const spacing = 10;
        let currentY = 0;
        
        for (let i = 0; i < this._activeNotifications.length; i++) {
            const notification = this._activeNotifications[i];
            const height = notification.getComponent(UITransform).height;
            
            notification.position = new Vec3(0, currentY, 0);
            currentY += height + spacing;
        }
    }
    
    /**
     * Toggle minimap visibility
     */
    public toggleMinimap() {
        this._isMinimapVisible = !this._isMinimapVisible;
        
        if (this.minimapContainer) {
            this.minimapContainer.active = this._isMinimapVisible;
        }
    }
    
    /**
     * Handle menu button click
     */
    private onMenuButtonClicked() {
        EventBus.instance.emit('ui:menuOpened');
    }
    
    /**
     * Handle inventory button click
     */
    private onInventoryButtonClicked() {
        EventBus.instance.emit('ui:inventoryOpened');
    }
    
    /**
     * Handle map button click
     */
    private onMapButtonClicked() {
        EventBus.instance.emit('ui:mapOpened');
    }
    
    /**
     * Handle skill button click
     */
    private onSkillButtonClicked(index: number) {
        // Trigger skill use event
        EventBus.instance.emit('input:skillActivated', { skillIndex: index });
    }
}