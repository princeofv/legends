import { _decorator, Component, Node, Label, Button, ScrollView, Sprite, Color, tween, UIOpacity } from 'cc';
import { EventBus } from '../core/EventBus';
import { GameManager } from '../core/GameManager';
const { ccclass, property } = _decorator;

/**
 * Interface for dialog options
 */
interface DialogOption {
    text: string;
    nextId?: string;
    condition?: () => boolean;
    action?: () => void;
    isExit?: boolean;
}

/**
 * Interface for dialog entries
 */
interface DialogEntry {
    id: string;
    text: string;
    speaker?: string;
    portrait?: string; // Image path for the character portrait
    options: DialogOption[];
    onEnter?: () => void;
    onExit?: () => void;
}

/**
 * DialogSystem - Manages NPC conversations and quest dialogs
 */
@ccclass('DialogSystem')
export class DialogSystem extends Component {
    @property(Node)
    public dialogPanel: Node = null;
    
    @property(Node)
    public speakerNameContainer: Node = null;
    
    @property(Label)
    public speakerNameLabel: Label = null;
    
    @property(Node)
    public portraitContainer: Node = null;
    
    @property(Sprite)
    public portraitSprite: Sprite = null;
    
    @property(Node)
    public dialogTextContainer: Node = null;
    
    @property(Label)
    public dialogTextLabel: Label = null;
    
    @property(ScrollView)
    public optionsScrollView: ScrollView = null;
    
    @property(Node)
    public optionsContainer: Node = null;
    
    @property(Node)
    public optionTemplate: Node = null;
    
    @property(Button)
    public continueButton: Button = null;
    
    @property(Button)
    public closeButton: Button = null;
    
    // Optional animation components
    @property(Node)
    public textTypingCursor: Node = null;
    
    @property(Node)
    public dialogBubbleTail: Node = null;
    
    // Dialog data and state
    private _dialogData: Map<string, DialogEntry> = new Map();
    private _currentDialogId: string = null;
    private _isDialogOpen: boolean = false;
    private _isTextAnimating: boolean = false;
    private _optionNodes: Node[] = [];
    private _dialogHistory: string[] = [];
    private _currentNpc: string = '';
    
    onLoad() {
        this.setupEventListeners();
    }
    
    start() {
        // Hide dialog panel initially
        if (this.dialogPanel) {
            this.dialogPanel.active = false;
        }
        
        // Hide option template
        if (this.optionTemplate) {
            this.optionTemplate.active = false;
        }
        
        // Hide typing cursor initially
        if (this.textTypingCursor) {
            this.textTypingCursor.active = false;
        }
    }
    
    /**
     * Set up UI event listeners
     */
    private setupEventListeners() {
        // Continue button
        if (this.continueButton) {
            this.continueButton.node.on(Button.EventType.CLICK, this.onContinueButtonClicked, this);
        }
        
        // Close button
        if (this.closeButton) {
            this.closeButton.node.on(Button.EventType.CLICK, this.closeDialog, this);
        }
        
        // Listen for dialog events
        EventBus.instance.on('dialog:start', this.startDialog, this);
        EventBus.instance.on('dialog:load', this.loadDialogData, this);
    }
    
    /**
     * Load dialog data for an NPC
     */
    public loadDialogData(data: { npcId: string, dialogs: DialogEntry[] }) {
        const { npcId, dialogs } = data;
        
        // Clear existing dialog data if this is a different NPC
        if (this._currentNpc !== npcId) {
            this._dialogData.clear();
            this._currentNpc = npcId;
        }
        
        // Add dialog entries to the map
        for (const dialog of dialogs) {
            this._dialogData.set(dialog.id, dialog);
        }
    }
    
    /**
     * Start a dialog with an NPC
     */
    public startDialog(data: { npcId: string, dialogId: string }) {
        const { npcId, dialogId } = data;
        
        // Check if we have dialog data for this NPC
        if (this._currentNpc !== npcId) {
            console.error(`No dialog data loaded for NPC: ${npcId}`);
            return;
        }
        
        // Check if the dialog entry exists
        if (!this._dialogData.has(dialogId)) {
            console.error(`Dialog entry not found: ${dialogId}`);
            return;
        }
        
        // Reset dialog state
        this._dialogHistory = [];
        
        // Show dialog panel with animation
        this.dialogPanel.active = true;
        this.dialogPanel.opacity = 0;
        
        tween(this.dialogPanel)
            .to(0.3, { opacity: 255 })
            .call(() => {
                this._isDialogOpen = true;
                // Show dialog entry
                this.showDialogEntry(dialogId);
            })
            .start();
        
        // Notify that dialog started
        EventBus.instance.emit('dialog:opened');
    }
    
    /**
     * Show a specific dialog entry
     */
    public showDialogEntry(dialogId: string) {
        // Get dialog entry
        const entry = this._dialogData.get(dialogId);
        if (!entry) {
            console.error(`Dialog entry not found: ${dialogId}`);
            return;
        }
        
        // Set current dialog ID
        this._currentDialogId = dialogId;
        this._dialogHistory.push(dialogId);
        
        // Call onEnter callback if it exists
        if (entry.onEnter) {
            entry.onEnter();
        }
        
        // Set speaker name
        if (this.speakerNameLabel) {
            this.speakerNameLabel.string = entry.speaker || '';
            this.speakerNameContainer.active = !!entry.speaker;
        }
        
        // Set portrait
        if (this.portraitSprite && entry.portrait) {
            // TODO: Load portrait image
            this.portraitContainer.active = true;
        } else {
            this.portraitContainer.active = false;
        }
        
        // Clear previous options
        this.clearOptions();
        
        // Animate text display
        this.animateText(entry.text);
        
        // If there are no options, show continue button
        if (entry.options.length === 0) {
            if (this.continueButton) {
                this.continueButton.node.active = true;
            }
            if (this.optionsScrollView) {
                this.optionsScrollView.node.active = false;
            }
        } else {
            if (this.continueButton) {
                this.continueButton.node.active = false;
            }
            if (this.optionsScrollView) {
                this.optionsScrollView.node.active = true;
            }
            
            // Show dialog options after text animation completes
            this.scheduleOnce(() => {
                this.showDialogOptions(entry.options);
            }, entry.text.length * 0.02 + 0.2);
        }
    }
    
    /**
     * Animate text typing effect
     */
    private animateText(text: string) {
        if (!this.dialogTextLabel) return;
        
        // Reset text
        this.dialogTextLabel.string = '';
        
        // Show typing cursor
        if (this.textTypingCursor) {
            this.textTypingCursor.active = true;
        }
        
        // Set flag for animation in progress
        this._isTextAnimating = true;
        
        // Get display characters per second
        const charsPerSecond = 30;
        const totalTime = text.length / charsPerSecond;
        const timePerChar = 1 / charsPerSecond;
        
        let displayedChars = 0;
        const updateText = () => {
            displayedChars++;
            this.dialogTextLabel.string = text.substring(0, displayedChars);
            
            // Update cursor position
            if (this.textTypingCursor) {
                const textRenderer = this.dialogTextLabel.getComponent('cc.LabelRenderer');
                if (textRenderer) {
                    // Position cursor at end of text
                    const textWidth = textRenderer.getContentSize().width;
                    this.textTypingCursor.position.x = textWidth + 10;
                }
            }
            
            // Check if animation is complete
            if (displayedChars >= text.length) {
                this._isTextAnimating = false;
                
                // Hide typing cursor
                if (this.textTypingCursor) {
                    this.textTypingCursor.active = false;
                }
            }
        };
        
        // Schedule text updates
        for (let i = 0; i < text.length; i++) {
            this.scheduleOnce(updateText, i * timePerChar);
        }
    }
    
    /**
     * Skip text animation and show full text immediately
     */
    private skipTextAnimation() {
        if (!this._isTextAnimating || !this.dialogTextLabel) return;
        
        // Cancel all scheduled callbacks
        this.unscheduleAllCallbacks();
        
        // Show full text
        const entry = this._dialogData.get(this._currentDialogId);
        if (entry) {
            this.dialogTextLabel.string = entry.text;
        }
        
        // Hide typing cursor
        if (this.textTypingCursor) {
            this.textTypingCursor.active = false;
        }
        
        // Clear animation flag
        this._isTextAnimating = false;
        
        // Show options immediately
        const entry = this._dialogData.get(this._currentDialogId);
        if (entry && entry.options.length > 0) {
            this.showDialogOptions(entry.options);
        }
    }
    
    /**
     * Show dialog options
     */
    private showDialogOptions(options: DialogOption[]) {
        if (!this.optionsContainer || !this.optionTemplate) return;
        
        // Clear previous options
        this.clearOptions();
        
        // Create option buttons
        for (const option of options) {
            // Check if option should be shown based on condition
            if (option.condition && !option.condition()) {
                continue;
            }
            
            // Clone option template
            const optionNode = cc.instantiate(this.optionTemplate);
            optionNode.active = true;
            this.optionsContainer.addChild(optionNode);
            
            // Set option text
            const optionLabel = optionNode.getComponentInChildren(Label);
            if (optionLabel) {
                optionLabel.string = option.text;
            }
            
            // Set up button click
            const button = optionNode.getComponent(Button);
            if (button) {
                button.node.on(Button.EventType.CLICK, () => {
                    this.onOptionSelected(option);
                });
            }
            
            // Store option node for cleanup
            this._optionNodes.push(optionNode);
        }
        
        // Start with opacity 0 and fade in
        for (const node of this._optionNodes) {
            node.opacity = 0;
            
            // Staggered fade in
            const index = this._optionNodes.indexOf(node);
            tween(node)
                .delay(index * 0.1)
                .to(0.3, { opacity: 255 })
                .start();
        }
    }
    
    /**
     * Clear dialog options
     */
    private clearOptions() {
        for (const node of this._optionNodes) {
            node.destroy();
        }
        this._optionNodes = [];
    }
    
    /**
     * Handle option selection
     */
    private onOptionSelected(option: DialogOption) {
        // Execute action if defined
        if (option.action) {
            option.action();
        }
        
        // Call onExit for current dialog
        const currentEntry = this._dialogData.get(this._currentDialogId);
        if (currentEntry && currentEntry.onExit) {
            currentEntry.onExit();
        }
        
        // Check if this is an exit option
        if (option.isExit) {
            this.closeDialog();
            return;
        }
        
        // Go to next dialog if specified
        if (option.nextId) {
            this.showDialogEntry(option.nextId);
        }
    }
    
    /**
     * Handle continue button click
     */
    private onContinueButtonClicked() {
        // If text is still animating, skip animation
        if (this._isTextAnimating) {
            this.skipTextAnimation();
            return;
        }
        
        // Close dialog if no more entries
        this.closeDialog();
    }
    
    /**
     * Close the dialog UI
     */
    public closeDialog() {
        if (!this._isDialogOpen) return;
        
        // Call onExit for current dialog
        const currentEntry = this._dialogData.get(this._currentDialogId);
        if (currentEntry && currentEntry.onExit) {
            currentEntry.onExit();
        }
        
        // Hide dialog panel with animation
        tween(this.dialogPanel)
            .to(0.3, { opacity: 0 })
            .call(() => {
                this.dialogPanel.active = false;
                this._isDialogOpen = false;
                
                // Reset state
                this._currentDialogId = null;
                this.clearOptions();
                
                // Notify that dialog closed
                EventBus.instance.emit('dialog:closed');
            })
            .start();
    }
    
    /**
     * Go back to the previous dialog entry
     */
    public goToPreviousDialog() {
        if (this._dialogHistory.length <= 1) {
            return false;
        }
        
        // Remove current dialog from history
        this._dialogHistory.pop();
        
        // Get previous dialog
        const previousId = this._dialogHistory.pop();
        if (previousId) {
            this.showDialogEntry(previousId);
            return true;
        }
        
        return false;
    }
    
    onDestroy() {
        // Clean up event listeners
        EventBus.instance.off('dialog:start', this.startDialog, this);
        EventBus.instance.off('dialog:load', this.loadDialogData, this);
    }
}