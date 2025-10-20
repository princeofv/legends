import { _decorator, Component, Node, Button, EditBox, ScrollView, Label, Slider, Sprite, Color, Material, Vec3, tween } from 'cc';
import { GameManager } from '../core/GameManager';
import { EventBus } from '../core/EventBus';
import { CharacterSpecies, CharacterClass } from '../character/CharacterDefinitions';
const { ccclass, property } = _decorator;

/**
 * CharacterCreation - Handles the character creation UI
 */
@ccclass('CharacterCreation')
export class CharacterCreation extends Component {
    // Navigation controls
    @property(Button)
    public backButton: Button = null;
    
    @property(Button)
    public nextButton: Button = null;
    
    @property(Button)
    public createButton: Button = null;
    
    // Step indicators
    @property([Node])
    public stepIndicators: Node[] = [];
    
    // Step panels
    @property(Node)
    public speciesPanel: Node = null;
    
    @property(Node)
    public classPanel: Node = null;
    
    @property(Node)
    public appearancePanel: Node = null;
    
    @property(Node)
    public attributesPanel: Node = null;
    
    @property(Node)
    public namePanel: Node = null;
    
    // Character preview
    @property(Node)
    public characterPreview: Node = null;
    
    @property(Node)
    public previewRotator: Node = null;
    
    // Species selection
    @property([Button])
    public speciesButtons: Button[] = [];
    
    @property([Label])
    public speciesLabels: Label[] = [];
    
    @property([Label])
    public speciesDescriptions: Label[] = [];
    
    // Class selection
    @property([Button])
    public classButtons: Button[] = [];
    
    @property([Label])
    public classLabels: Label[] = [];
    
    @property([Label])
    public classDescriptions: Label[] = [];
    
    // Appearance controls
    @property([Slider])
    public colorSliders: Slider[] = [];
    
    @property([Slider])
    public bodySliders: Slider[] = [];
    
    @property([Button])
    public hairStyleButtons: Button[] = [];
    
    @property([Button])
    public faceStyleButtons: Button[] = [];
    
    // Attribute allocation
    @property([Slider])
    public attributeSliders: Slider[] = [];
    
    @property([Label])
    public attributeValues: Label[] = [];
    
    @property(Label)
    public pointsRemainingLabel: Label = null;
    
    // Name input
    @property(EditBox)
    public nameInput: EditBox = null;
    
    @property(Label)
    public nameError: Label = null;
    
    // Character data being created
    private _characterData: any = {
        species: CharacterSpecies.HUMAN,
        class: CharacterClass.WARRIOR,
        appearance: {
            skinColor: new Color(255, 200, 150, 255),
            hairColor: new Color(50, 50, 50, 255),
            hairStyle: 0,
            faceStyle: 0,
            height: 1.0,
            build: 0.5,
        },
        attributes: {
            strength: 10,
            agility: 10,
            intelligence: 10,
            vitality: 10,
            wisdom: 10,
            charisma: 10
        },
        name: ""
    };
    
    private _currentStep: number = 0;
    private _steps: Node[] = [];
    private _pointsRemaining: number = 30;
    private _basePoints: number = 10;
    private _isRotatingPreview: boolean = false;
    private _previewAngle: number = 0;
    private _characterPreviewMaterials: Material[] = [];
    
    onLoad() {
        this.setupEventListeners();
        this.initializeSteps();
    }
    
    start() {
        // Initialize character preview
        this.updateCharacterPreview();
        
        // Show first step
        this.showStep(0);
        
        // Update UI with initial values
        this.updateSpeciesUI();
        this.updateClassUI();
        this.updateAppearanceUI();
        this.updateAttributesUI();
        
        // Hide create button initially
        if (this.createButton) {
            this.createButton.node.active = false;
        }
    }
    
    update(dt: number) {
        // Handle character preview rotation
        if (this._isRotatingPreview && this.characterPreview) {
            this._previewAngle += dt * 30; // 30 degrees per second
            this.characterPreview.eulerAngles = new Vec3(0, this._previewAngle, 0);
        }
    }
    
    /**
     * Set up UI event listeners
     */
    private setupEventListeners() {
        // Navigation buttons
        if (this.backButton) {
            this.backButton.node.on(Button.EventType.CLICK, this.onBackButtonClicked, this);
        }
        
        if (this.nextButton) {
            this.nextButton.node.on(Button.EventType.CLICK, this.onNextButtonClicked, this);
        }
        
        if (this.createButton) {
            this.createButton.node.on(Button.EventType.CLICK, this.onCreateButtonClicked, this);
        }
        
        // Character preview rotation
        if (this.previewRotator) {
            this.previewRotator.on(Node.EventType.TOUCH_START, () => {
                this._isRotatingPreview = true;
            });
            
            this.previewRotator.on(Node.EventType.TOUCH_END, () => {
                this._isRotatingPreview = false;
            });
            
            this.previewRotator.on(Node.EventType.TOUCH_CANCEL, () => {
                this._isRotatingPreview = false;
            });
        }
        
        // Species buttons
        for (let i = 0; i < this.speciesButtons.length; i++) {
            const button = this.speciesButtons[i];
            const speciesIndex = i;
            
            if (button) {
                button.node.on(Button.EventType.CLICK, () => {
                    this.selectSpecies(speciesIndex);
                }, this);
            }
        }
        
        // Class buttons
        for (let i = 0; i < this.classButtons.length; i++) {
            const button = this.classButtons[i];
            const classIndex = i;
            
            if (button) {
                button.node.on(Button.EventType.CLICK, () => {
                    this.selectClass(classIndex);
                }, this);
            }
        }
        
        // Appearance sliders
        for (let i = 0; i < this.colorSliders.length; i++) {
            const slider = this.colorSliders[i];
            if (slider) {
                slider.node.on('slide', () => {
                    this.updateAppearanceFromUI();
                }, this);
            }
        }
        
        for (let i = 0; i < this.bodySliders.length; i++) {
            const slider = this.bodySliders[i];
            if (slider) {
                slider.node.on('slide', () => {
                    this.updateAppearanceFromUI();
                }, this);
            }
        }
        
        // Hair and face style buttons
        for (let i = 0; i < this.hairStyleButtons.length; i++) {
            const button = this.hairStyleButtons[i];
            const styleIndex = i;
            
            if (button) {
                button.node.on(Button.EventType.CLICK, () => {
                    this._characterData.appearance.hairStyle = styleIndex;
                    this.updateCharacterPreview();
                    this.updateAppearanceUI();
                }, this);
            }
        }
        
        for (let i = 0; i < this.faceStyleButtons.length; i++) {
            const button = this.faceStyleButtons[i];
            const styleIndex = i;
            
            if (button) {
                button.node.on(Button.EventType.CLICK, () => {
                    this._characterData.appearance.faceStyle = styleIndex;
                    this.updateCharacterPreview();
                    this.updateAppearanceUI();
                }, this);
            }
        }
        
        // Attribute sliders
        for (let i = 0; i < this.attributeSliders.length; i++) {
            const slider = this.attributeSliders[i];
            if (slider) {
                slider.node.on('slide', () => {
                    this.updateAttributesFromUI();
                }, this);
            }
        }
        
        // Name input
        if (this.nameInput) {
            this.nameInput.node.on('text-changed', this.validateName, this);
        }
    }
    
    /**
     * Initialize step panels
     */
    private initializeSteps() {
        this._steps = [
            this.speciesPanel,
            this.classPanel,
            this.appearancePanel,
            this.attributesPanel,
            this.namePanel
        ].filter(panel => panel !== null);
        
        // Hide all steps initially
        for (const step of this._steps) {
            step.active = false;
        }
    }
    
    /**
     * Show a specific step in the character creation process
     */
    private showStep(index: number) {
        if (index < 0 || index >= this._steps.length) {
            return;
        }
        
        // Update current step
        this._currentStep = index;
        
        // Hide all steps
        for (const step of this._steps) {
            step.active = false;
        }
        
        // Show the current step
        this._steps[index].active = true;
        
        // Update step indicators
        for (let i = 0; i < this.stepIndicators.length; i++) {
            const indicator = this.stepIndicators[i];
            if (indicator) {
                // Highlight current step, dim others
                indicator.getComponent(Sprite).opacity = (i === index) ? 255 : 128;
            }
        }
        
        // Update navigation buttons
        if (this.backButton) {
            this.backButton.node.active = (index > 0);
        }
        
        if (this.nextButton) {
            this.nextButton.node.active = (index < this._steps.length - 1);
        }
        
        if (this.createButton) {
            this.createButton.node.active = (index === this._steps.length - 1);
        }
    }
    
    /**
     * Update the character preview model
     */
    private updateCharacterPreview() {
        if (!this.characterPreview) return;
        
        // Get access to the model's materials
        if (this._characterPreviewMaterials.length === 0) {
            const modelRenderer = this.characterPreview.getComponent('cc.MeshRenderer');
            if (modelRenderer) {
                this._characterPreviewMaterials = modelRenderer.materials;
            }
        }
        
        // Update materials based on character appearance
        if (this._characterPreviewMaterials.length > 0) {
            // Apply skin color to body material
            if (this._characterPreviewMaterials[0]) {
                this._characterPreviewMaterials[0].setProperty('albedo', this._characterData.appearance.skinColor);
            }
            
            // Apply hair color to hair material
            if (this._characterPreviewMaterials.length > 1 && this._characterPreviewMaterials[1]) {
                this._characterPreviewMaterials[1].setProperty('albedo', this._characterData.appearance.hairColor);
            }
        }
        
        // Update model scale based on height
        const baseScale = 1.0;
        const heightScale = baseScale * this._characterData.appearance.height;
        const widthScale = baseScale * (0.8 + this._characterData.appearance.build * 0.4);
        
        this.characterPreview.scale = new Vec3(widthScale, heightScale, widthScale);
        
        // TODO: Change hair mesh based on hair style
        // TODO: Change face mesh based on face style
        
        // Apply species-specific model adjustments
        switch (this._characterData.species) {
            case CharacterSpecies.ELF:
                // Elves are more slender and have unique ears
                this.characterPreview.scale = new Vec3(widthScale * 0.9, heightScale * 1.05, widthScale * 0.9);
                break;
            case CharacterSpecies.DWARF:
                // Dwarves are shorter and stockier
                this.characterPreview.scale = new Vec3(widthScale * 1.2, heightScale * 0.8, widthScale * 1.2);
                break;
            case CharacterSpecies.ORC:
                // Orcs are larger and more muscular
                this.characterPreview.scale = new Vec3(widthScale * 1.3, heightScale * 1.1, widthScale * 1.3);
                break;
            case CharacterSpecies.FELINE:
                // Feline species have unique proportions
                this.characterPreview.scale = new Vec3(widthScale * 0.95, heightScale * 1.05, widthScale * 0.95);
                break;
        }
        
        // Apply class-specific equipment and posture
        switch (this._characterData.class) {
            case CharacterClass.WARRIOR:
                // TODO: Show warrior equipment
                break;
            case CharacterClass.MAGE:
                // TODO: Show mage equipment
                break;
            case CharacterClass.RANGER:
                // TODO: Show ranger equipment
                break;
            case CharacterClass.ROGUE:
                // TODO: Show rogue equipment
                break;
        }
    }
    
    /**
     * Update species selection UI
     */
    private updateSpeciesUI() {
        // Highlight selected species button
        for (let i = 0; i < this.speciesButtons.length; i++) {
            const button = this.speciesButtons[i];
            if (button) {
                const isSelected = (i === this._characterData.species);
                button.getComponent(Sprite).opacity = isSelected ? 255 : 180;
                
                // Add or remove highlight effect
                if (isSelected) {
                    button.node.scale = new Vec3(1.1, 1.1, 1.1);
                } else {
                    button.node.scale = new Vec3(1.0, 1.0, 1.0);
                }
            }
        }
    }
    
    /**
     * Update class selection UI
     */
    private updateClassUI() {
        // Highlight selected class button
        for (let i = 0; i < this.classButtons.length; i++) {
            const button = this.classButtons[i];
            if (button) {
                const isSelected = (i === this._characterData.class);
                button.getComponent(Sprite).opacity = isSelected ? 255 : 180;
                
                // Add or remove highlight effect
                if (isSelected) {
                    button.node.scale = new Vec3(1.1, 1.1, 1.1);
                } else {
                    button.node.scale = new Vec3(1.0, 1.0, 1.0);
                }
            }
        }
    }
    
    /**
     * Update appearance controls UI
     */
    private updateAppearanceUI() {
        // Update color sliders
        if (this.colorSliders.length >= 6) {
            // Skin color (RGB)
            this.colorSliders[0].progress = this._characterData.appearance.skinColor.r / 255;
            this.colorSliders[1].progress = this._characterData.appearance.skinColor.g / 255;
            this.colorSliders[2].progress = this._characterData.appearance.skinColor.b / 255;
            
            // Hair color (RGB)
            this.colorSliders[3].progress = this._characterData.appearance.hairColor.r / 255;
            this.colorSliders[4].progress = this._characterData.appearance.hairColor.g / 255;
            this.colorSliders[5].progress = this._characterData.appearance.hairColor.b / 255;
        }
        
        // Update body sliders
        if (this.bodySliders.length >= 2) {
            this.bodySliders[0].progress = this._characterData.appearance.height;
            this.bodySliders[1].progress = this._characterData.appearance.build;
        }
        
        // Highlight selected hair style button
        for (let i = 0; i < this.hairStyleButtons.length; i++) {
            const button = this.hairStyleButtons[i];
            if (button) {
                const isSelected = (i === this._characterData.appearance.hairStyle);
                button.getComponent(Sprite).opacity = isSelected ? 255 : 180;
            }
        }
        
        // Highlight selected face style button
        for (let i = 0; i < this.faceStyleButtons.length; i++) {
            const button = this.faceStyleButtons[i];
            if (button) {
                const isSelected = (i === this._characterData.appearance.faceStyle);
                button.getComponent(Sprite).opacity = isSelected ? 255 : 180;
            }
        }
    }
    
    /**
     * Update attributes panel UI
     */
    private updateAttributesUI() {
        // Update attribute sliders and value labels
        const attributes = ['strength', 'agility', 'intelligence', 'vitality', 'wisdom', 'charisma'];
        
        for (let i = 0; i < attributes.length && i < this.attributeSliders.length; i++) {
            const attributeName = attributes[i];
            const value = this._characterData.attributes[attributeName];
            const normalizedValue = (value - this._basePoints) / 10; // Scale to 0-1 range
            
            if (this.attributeSliders[i]) {
                this.attributeSliders[i].progress = normalizedValue;
            }
            
            if (i < this.attributeValues.length && this.attributeValues[i]) {
                this.attributeValues[i].string = value.toString();
            }
        }
        
        // Update points remaining
        if (this.pointsRemainingLabel) {
            this.pointsRemainingLabel.string = `Points Remaining: ${this._pointsRemaining}`;
        }
    }
    
    /**
     * Update appearance data from UI controls
     */
    private updateAppearanceFromUI() {
        // Get colors from sliders
        if (this.colorSliders.length >= 6) {
            // Skin color (RGB)
            this._characterData.appearance.skinColor.r = Math.floor(this.colorSliders[0].progress * 255);
            this._characterData.appearance.skinColor.g = Math.floor(this.colorSliders[1].progress * 255);
            this._characterData.appearance.skinColor.b = Math.floor(this.colorSliders[2].progress * 255);
            
            // Hair color (RGB)
            this._characterData.appearance.hairColor.r = Math.floor(this.colorSliders[3].progress * 255);
            this._characterData.appearance.hairColor.g = Math.floor(this.colorSliders[4].progress * 255);
            this._characterData.appearance.hairColor.b = Math.floor(this.colorSliders[5].progress * 255);
        }
        
        // Get body proportions from sliders
        if (this.bodySliders.length >= 2) {
            this._characterData.appearance.height = this.bodySliders[0].progress;
            this._characterData.appearance.build = this.bodySliders[1].progress;
        }
        
        // Update character preview
        this.updateCharacterPreview();
    }
    
    /**
     * Update attributes from UI controls
     */
    private updateAttributesFromUI() {
        const attributes = ['strength', 'agility', 'intelligence', 'vitality', 'wisdom', 'charisma'];
        let totalPointsUsed = 0;
        
        // Calculate new attribute values based on sliders
        const newAttributes: any = {};
        for (let i = 0; i < attributes.length && i < this.attributeSliders.length; i++) {
            const attributeName = attributes[i];
            const normalizedValue = this.attributeSliders[i].progress;
            const value = this._basePoints + Math.round(normalizedValue * 10);
            newAttributes[attributeName] = value;
            totalPointsUsed += value - this._basePoints;
        }
        
        // Check if we have enough points
        const totalPoints = 30;
        if (totalPointsUsed <= totalPoints) {
            // Update attributes and points remaining
            for (const attribute of attributes) {
                this._characterData.attributes[attribute] = newAttributes[attribute];
            }
            this._pointsRemaining = totalPoints - totalPointsUsed;
            
            // Update UI
            this.updateAttributesUI();
        } else {
            // Reset sliders to valid values
            this.updateAttributesUI();
        }
    }
    
    /**
     * Select a species
     */
    private selectSpecies(speciesIndex: number) {
        this._characterData.species = speciesIndex;
        this.updateSpeciesUI();
        this.updateCharacterPreview();
    }
    
    /**
     * Select a class
     */
    private selectClass(classIndex: number) {
        this._characterData.class = classIndex;
        this.updateClassUI();
        this.updateCharacterPreview();
    }
    
    /**
     * Validate the character name
     */
    private validateName() {
        if (!this.nameInput || !this.nameError) return;
        
        const name = this.nameInput.string.trim();
        this._characterData.name = name;
        
        // Check name validity
        if (name.length < 3) {
            this.nameError.string = "Name must be at least 3 characters";
            this.nameError.node.active = true;
            return false;
        } else if (name.length > 20) {
            this.nameError.string = "Name must be at most 20 characters";
            this.nameError.node.active = true;
            return false;
        } else if (!/^[a-zA-Z0-9_]+$/.test(name)) {
            this.nameError.string = "Name can only contain letters, numbers, and underscores";
            this.nameError.node.active = true;
            return false;
        }
        
        // Name is valid
        this.nameError.node.active = false;
        return true;
    }
    
    /**
     * Check if the character is valid and can be created
     */
    private isCharacterValid(): boolean {
        // Check name
        if (!this.validateName()) return false;
        
        // All checks passed
        return true;
    }
    
    /**
     * Handle back button click
     */
    private onBackButtonClicked() {
        if (this._currentStep > 0) {
            this.showStep(this._currentStep - 1);
        }
    }
    
    /**
     * Handle next button click
     */
    private onNextButtonClicked() {
        if (this._currentStep < this._steps.length - 1) {
            this.showStep(this._currentStep + 1);
        }
    }
    
    /**
     * Handle create button click
     */
    private onCreateButtonClicked() {
        if (!this.isCharacterValid()) {
            return;
        }
        
        // Create the character
        GameManager.instance.createCharacter(this._characterData);
        
        // Start new game with this character
        GameManager.instance.startNewGame();
        
        // Close the character creation panel
        EventBus.instance.emit('ui:characterCreationComplete');
    }
}