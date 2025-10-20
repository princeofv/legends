import { _decorator, Component, Node } from 'cc';
import { CraftingRecipe, Item, ItemRarity, ItemDatabase } from './ItemSystem';
import { EventBus, GameEventType } from '../core/EventBus';
const { ccclass, property } = _decorator;

/**
 * Crafting result types
 */
export enum CraftingResult {
    SUCCESS = 'success',
    CRITICAL_SUCCESS = 'critical_success',
    FAILURE = 'failure'
}

/**
 * Player crafting skills
 */
export interface CraftingSkills {
    blacksmithing: number;
    alchemy: number;
    enchanting: number;
    leatherworking: number;
    tailoring: number;
    cooking: number;
}

/**
 * CraftingSystem - Handles crafting functionality
 */
@ccclass('CraftingSystem')
export class CraftingSystem extends Component {
    private static _instance: CraftingSystem = null;
    
    // Currently active crafting station
    private _currentStation: string = null;
    
    // Current crafting process
    private _isCrafting: boolean = false;
    private _currentRecipe: CraftingRecipe = null;
    private _craftingProgress: number = 0;
    private _craftingStartTime: number = 0;
    
    // Player skills
    private _playerSkills: CraftingSkills = {
        blacksmithing: 1,
        alchemy: 1,
        enchanting: 1,
        leatherworking: 1,
        tailoring: 1,
        cooking: 1
    };
    
    onLoad() {
        // Ensure this is a singleton
        if (CraftingSystem._instance) {
            this.node.destroy();
            return;
        }
        
        CraftingSystem._instance = this;
    }
    
    // Getters for the singleton instance
    public static get instance(): CraftingSystem {
        return CraftingSystem._instance;
    }
    
    update(dt: number) {
        // Update crafting progress
        if (this._isCrafting) {
            const currentTime = Date.now();
            const elapsedTime = (currentTime - this._craftingStartTime) / 1000; // Convert to seconds
            
            this._craftingProgress = Math.min(1, elapsedTime / this._currentRecipe.craftingTime);
            
            if (this._craftingProgress >= 1) {
                this.completeCrafting();
            }
        }
    }
    
    /**
     * Start crafting an item
     */
    public startCrafting(recipeId: string, inventory: any): boolean {
        if (this._isCrafting) {
            console.log('Already crafting an item');
            return false;
        }
        
        // Get the recipe
        const recipe = ItemDatabase.getRecipeById(recipeId);
        if (!recipe) {
            console.log(`Recipe not found: ${recipeId}`);
            return false;
        }
        
        // Check if player has required skill level
        const skillLevel = this._playerSkills[recipe.requiredSkill];
        if (!skillLevel || skillLevel < recipe.requiredSkillLevel) {
            console.log(`Required ${recipe.requiredSkill} level: ${recipe.requiredSkillLevel}, Player level: ${skillLevel || 0}`);
            return false;
        }
        
        // Check if at required station
        if (recipe.stationRequired && recipe.stationRequired !== this._currentStation) {
            console.log(`Required crafting station: ${recipe.stationRequired}, Current station: ${this._currentStation}`);
            return false;
        }
        
        // Check if has required tools
        if (recipe.toolsRequired && recipe.toolsRequired.length > 0) {
            for (const tool of recipe.toolsRequired) {
                if (!inventory.hasItem(tool)) {
                    console.log(`Missing required tool: ${tool}`);
                    return false;
                }
            }
        }
        
        // Check if has all required materials
        for (const material of recipe.materials) {
            const count = inventory.getItemCount(material.itemId);
            if (count < material.quantity) {
                console.log(`Missing materials: ${material.itemId}, Required: ${material.quantity}, Have: ${count}`);
                return false;
            }
        }
        
        // Begin crafting
        this._isCrafting = true;
        this._currentRecipe = recipe;
        this._craftingProgress = 0;
        this._craftingStartTime = Date.now();
        
        // Consume materials
        for (const material of recipe.materials) {
            inventory.removeItem(material.itemId, material.quantity);
        }
        
        // Notify UI
        EventBus.instance.emit('crafting:started', {
            recipeName: recipe.name,
            craftingTime: recipe.craftingTime,
            resultItem: ItemDatabase.getItemById(recipe.resultItemId)
        });
        
        return true;
    }
    
    /**
     * Cancel current crafting operation
     */
    public cancelCrafting(inventory: any): boolean {
        if (!this._isCrafting) {
            return false;
        }
        
        // Return materials to inventory
        for (const material of this._currentRecipe.materials) {
            inventory.addItem(material.itemId, material.quantity);
        }
        
        this._isCrafting = false;
        this._currentRecipe = null;
        this._craftingProgress = 0;
        
        // Notify UI
        EventBus.instance.emit('crafting:cancelled');
        
        return true;
    }
    
    /**
     * Complete crafting process and determine result
     */
    private completeCrafting(): void {
        if (!this._isCrafting || !this._currentRecipe) {
            return;
        }
        
        // Determine success or failure
        const recipe = this._currentRecipe;
        const baseSuccessChance = recipe.successChance;
        const criticalChance = recipe.criticalSuccessChance;
        
        // Add skill bonus to success chance
        const skillLevel = this._playerSkills[recipe.requiredSkill];
        const skillBonus = Math.min(15, skillLevel - recipe.requiredSkillLevel); // Max 15% bonus
        
        const finalSuccessChance = Math.min(100, baseSuccessChance + skillBonus);
        const finalCriticalChance = Math.min(20, criticalChance + (skillBonus / 2));
        
        // Roll for outcome
        const roll = Math.random() * 100;
        let result: CraftingResult;
        
        if (roll <= finalCriticalChance) {
            result = CraftingResult.CRITICAL_SUCCESS;
        } else if (roll <= finalSuccessChance) {
            result = CraftingResult.SUCCESS;
        } else {
            result = CraftingResult.FAILURE;
        }
        
        // Handle result
        const itemId = recipe.resultItemId;
        const quantity = recipe.resultQuantity;
        const resultItem = ItemDatabase.getItemById(itemId);
        
        // Notify about crafting completion
        EventBus.instance.emit('crafting:completed', {
            result: result,
            itemId: itemId,
            quantity: quantity,
            item: resultItem
        });
        
        // Gain skill experience
        this.gainSkillExperience(recipe.requiredSkill, result);
        
        // Reset crafting state
        this._isCrafting = false;
        this._currentRecipe = null;
        this._craftingProgress = 0;
    }
    
    /**
     * Gain experience in a crafting skill
     */
    private gainSkillExperience(skillName: string, result: CraftingResult): void {
        const baseXP = 10;
        let xpMultiplier = 1;
        
        // Adjust XP based on crafting result
        switch (result) {
            case CraftingResult.CRITICAL_SUCCESS:
                xpMultiplier = 2;
                break;
            case CraftingResult.SUCCESS:
                xpMultiplier = 1;
                break;
            case CraftingResult.FAILURE:
                xpMultiplier = 0.5;
                break;
        }
        
        const earnedXP = baseXP * xpMultiplier;
        
        // TODO: Implement proper skill progression system
        console.log(`Gained ${earnedXP} XP in ${skillName}`);
        
        // For now, just increment the skill level if enough XP (simplified)
        if (Math.random() < 0.1 && this._playerSkills[skillName] < 100) {
            this._playerSkills[skillName]++;
            console.log(`${skillName} level increased to ${this._playerSkills[skillName]}!`);
            
            // Notify about skill level up
            EventBus.instance.emit('skill:levelup', {
                skill: skillName,
                level: this._playerSkills[skillName]
            });
        }
    }
    
    /**
     * Set the current crafting station
     */
    public setCurrentStation(station: string): void {
        this._currentStation = station;
    }
    
    /**
     * Get the available recipes at the current station
     */
    public getAvailableRecipes(): CraftingRecipe[] {
        if (!this._currentStation) {
            return [];
        }
        
        return Object.values(ItemDatabase.RECIPES).filter(recipe => 
            (!recipe.stationRequired || recipe.stationRequired === this._currentStation) &&
            this._playerSkills[recipe.requiredSkill] >= recipe.requiredSkillLevel
        );
    }
    
    /**
     * Get the crafting progress (0-1)
     */
    public getCraftingProgress(): number {
        return this._craftingProgress;
    }
    
    /**
     * Check if currently crafting
     */
    public get isCrafting(): boolean {
        return this._isCrafting;
    }
    
    /**
     * Get the current recipe
     */
    public get currentRecipe(): CraftingRecipe {
        return this._currentRecipe;
    }
    
    /**
     * Get player's crafting skills
     */
    public get playerSkills(): CraftingSkills {
        return this._playerSkills;
    }
    
    /**
     * Set player's crafting skills (e.g., when loading game)
     */
    public setPlayerSkills(skills: CraftingSkills): void {
        this._playerSkills = skills;
    }
}