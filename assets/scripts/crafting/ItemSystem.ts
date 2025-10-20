/**
 * Item rarity levels
 */
export enum ItemRarity {
    COMMON = 'common',
    UNCOMMON = 'uncommon',
    RARE = 'rare',
    EPIC = 'epic',
    LEGENDARY = 'legendary'
}

/**
 * Item categories
 */
export enum ItemCategory {
    WEAPON = 'weapon',
    ARMOR = 'armor',
    ACCESSORY = 'accessory',
    CONSUMABLE = 'consumable',
    MATERIAL = 'material',
    QUEST = 'quest'
}

/**
 * Item Type definitions
 */
export enum ItemType {
    // Weapons
    SWORD = 'sword',
    BOW = 'bow',
    STAFF = 'staff',
    AXE = 'axe',
    DUAL_BLADES = 'dual_blades',
    SHIELD = 'shield',
    MACE = 'mace',
    WAND = 'wand',
    DAGGER = 'dagger',
    SPEAR = 'spear',
    
    // Armor
    HELMET = 'helmet',
    CHEST = 'chest',
    GLOVES = 'gloves',
    BOOTS = 'boots',
    PANTS = 'pants',
    
    // Accessories
    AMULET = 'amulet',
    RING = 'ring',
    BELT = 'belt',
    EARRING = 'earring',
    
    // Consumables
    HEALTH_POTION = 'health_potion',
    MANA_POTION = 'mana_potion',
    FOOD = 'food',
    ELIXIR = 'elixir',
    SCROLL = 'scroll',
    
    // Materials
    ORE = 'ore',
    INGOT = 'ingot',
    CLOTH = 'cloth',
    LEATHER = 'leather',
    WOOD = 'wood',
    HERB = 'herb',
    GEM = 'gem',
    CRYSTAL = 'crystal',
    ESSENCE = 'essence',
    RUNE = 'rune',
    
    // Quest Items
    KEY = 'key',
    ARTIFACT = 'artifact',
    DOCUMENT = 'document'
}

/**
 * Base Item Interface
 */
export interface ItemBase {
    id: string;
    name: string;
    description: string;
    category: ItemCategory;
    type: ItemType;
    rarity: ItemRarity;
    level: number;
    iconPath: string;
    modelPath?: string;
    value: number;
    weight: number;
    stackable: boolean;
    maxStack: number;
    requiredLevel?: number;
}

/**
 * Equipment stat bonuses
 */
export interface EquipmentStats {
    strength?: number;
    dexterity?: number;
    intelligence?: number;
    vitality?: number;
    wisdom?: number;
    charisma?: number;
    luck?: number;
    
    healthMax?: number;
    manaMax?: number;
    staminaMax?: number;
    attackPower?: number;
    magicPower?: number;
    criticalChance?: number;
    criticalDamage?: number;
    attackSpeed?: number;
    moveSpeed?: number;
    
    physicalDefense?: number;
    magicalDefense?: number;
    
    fireResistance?: number;
    waterResistance?: number;
    earthResistance?: number;
    airResistance?: number;
    lightResistance?: number;
    darkResistance?: number;
}

/**
 * Weapon item interface
 */
export interface WeaponItem extends ItemBase {
    category: ItemCategory.WEAPON;
    damage: number;
    damageType: string;
    attackSpeed: number;
    range: number;
    durability?: number;
    maxDurability?: number;
    stats: EquipmentStats;
    requiredStats?: {
        strength?: number;
        dexterity?: number;
        intelligence?: number;
    };
    elementalEffects?: {
        type: string;
        damage: number;
        chance: number;
    };
    sockets?: number;
    socketedItems?: string[];
    enchantment?: {
        type: string;
        level: number;
        effect: string;
    };
}

/**
 * Armor item interface
 */
export interface ArmorItem extends ItemBase {
    category: ItemCategory.ARMOR;
    armorClass: number;
    armorType: 'light' | 'medium' | 'heavy';
    durability?: number;
    maxDurability?: number;
    stats: EquipmentStats;
    requiredStats?: {
        strength?: number;
        vitality?: number;
    };
    resistances?: {
        physical?: number;
        fire?: number;
        ice?: number;
        lightning?: number;
        poison?: number;
        dark?: number;
        light?: number;
    };
    sockets?: number;
    socketedItems?: string[];
    set?: string;
}

/**
 * Accessory item interface
 */
export interface AccessoryItem extends ItemBase {
    category: ItemCategory.ACCESSORY;
    stats: EquipmentStats;
    specialEffect?: {
        description: string;
        trigger?: 'passive' | 'onHit' | 'onDamaged' | 'onSkillUse';
        chance?: number;
    };
}

/**
 * Consumable item interface
 */
export interface ConsumableItem extends ItemBase {
    category: ItemCategory.CONSUMABLE;
    useTime: number;
    cooldown: number;
    effects: {
        type: 'heal' | 'mana' | 'stamina' | 'buff' | 'cleanse' | 'revive';
        value: number;
        duration?: number;
    }[];
}

/**
 * Material item interface
 */
export interface MaterialItem extends ItemBase {
    category: ItemCategory.MATERIAL;
    quality: number; // 1-100
    source: string[]; // Where it can be obtained: "mining", "monster", "plant", etc.
}

/**
 * Quest item interface
 */
export interface QuestItem extends ItemBase {
    category: ItemCategory.QUEST;
    questId: string;
    uniqueInstance: boolean; // If true, only one instance can exist per player
}

/**
 * Generic item type combining all possible item types
 */
export type Item = WeaponItem | ArmorItem | AccessoryItem | ConsumableItem | MaterialItem | QuestItem;

/**
 * Recipe for crafting items
 */
export interface CraftingRecipe {
    id: string;
    name: string;
    resultItemId: string;
    resultQuantity: number;
    requiredSkill: 'blacksmithing' | 'alchemy' | 'enchanting' | 'leatherworking' | 'tailoring' | 'cooking';
    requiredSkillLevel: number;
    materials: {
        itemId: string;
        quantity: number;
    }[];
    craftingTime: number;
    toolsRequired?: string[];
    stationRequired?: string;
    unlockCondition?: string;
    successChance: number; // Base success chance (0-100)
    criticalSuccessChance: number; // Chance for higher quality result (0-100)
}

/**
 * Definition of item upgrade paths
 */
export interface ItemUpgrade {
    itemId: string;
    upgradePath: {
        level: number;
        materials: {
            itemId: string;
            quantity: number;
        }[];
        goldCost: number;
        successChance: number;
        statIncrease: {
            [key: string]: number;
        };
        failureEffect: 'none' | 'durabilityLoss' | 'levelDown' | 'destroy';
    }[];
}

/**
 * Collection of item database
 */
export class ItemDatabase {
    // Sample weapons
    static readonly WEAPONS: Record<string, WeaponItem> = {
        'sword_iron': {
            id: 'sword_iron',
            name: 'Iron Sword',
            description: 'A standard iron sword, reliable and sturdy.',
            category: ItemCategory.WEAPON,
            type: ItemType.SWORD,
            rarity: ItemRarity.COMMON,
            level: 1,
            iconPath: 'resources/svg/weapons/sword_iron.svg',
            modelPath: 'resources/models/weapons/sword_iron.glb',
            value: 50,
            weight: 3.5,
            stackable: false,
            maxStack: 1,
            damage: 12,
            damageType: 'physical',
            attackSpeed: 1.0,
            range: 2.0,
            durability: 100,
            maxDurability: 100,
            stats: {
                attackPower: 5
            },
            requiredLevel: 1
        },
        'bow_hunter': {
            id: 'bow_hunter',
            name: 'Hunter\'s Bow',
            description: 'A wooden bow used by hunters and scouts.',
            category: ItemCategory.WEAPON,
            type: ItemType.BOW,
            rarity: ItemRarity.COMMON,
            level: 1,
            iconPath: 'resources/svg/weapons/bow_hunter.svg',
            modelPath: 'resources/models/weapons/bow_hunter.glb',
            value: 45,
            weight: 2.0,
            stackable: false,
            maxStack: 1,
            damage: 8,
            damageType: 'physical',
            attackSpeed: 0.8,
            range: 20.0,
            durability: 80,
            maxDurability: 80,
            stats: {
                dexterity: 2,
                attackPower: 3
            },
            requiredLevel: 1,
            requiredStats: {
                dexterity: 5
            }
        },
        'staff_apprentice': {
            id: 'staff_apprentice',
            name: 'Apprentice Staff',
            description: 'A basic wooden staff infused with magical energy.',
            category: ItemCategory.WEAPON,
            type: ItemType.STAFF,
            rarity: ItemRarity.COMMON,
            level: 1,
            iconPath: 'resources/svg/weapons/staff_apprentice.svg',
            modelPath: 'resources/models/weapons/staff_apprentice.glb',
            value: 60,
            weight: 2.5,
            stackable: false,
            maxStack: 1,
            damage: 6,
            damageType: 'magical',
            attackSpeed: 1.2,
            range: 15.0,
            durability: 70,
            maxDurability: 70,
            stats: {
                intelligence: 3,
                magicPower: 5,
                manaMax: 10
            },
            requiredLevel: 1,
            requiredStats: {
                intelligence: 5
            }
        }
    };
    
    // Sample armors
    static readonly ARMORS: Record<string, ArmorItem> = {
        'leather_chest': {
            id: 'leather_chest',
            name: 'Leather Vest',
            description: 'A simple protective vest made of tanned leather.',
            category: ItemCategory.ARMOR,
            type: ItemType.CHEST,
            rarity: ItemRarity.COMMON,
            level: 1,
            iconPath: 'resources/svg/armor/leather_chest.svg',
            modelPath: 'resources/models/armor/leather_chest.glb',
            value: 40,
            weight: 4.0,
            stackable: false,
            maxStack: 1,
            armorClass: 5,
            armorType: 'light',
            durability: 80,
            maxDurability: 80,
            stats: {
                physicalDefense: 5,
                magicalDefense: 2,
                dexterity: 1
            },
            requiredLevel: 1
        },
        'iron_helmet': {
            id: 'iron_helmet',
            name: 'Iron Helmet',
            description: 'A sturdy helmet forged from iron.',
            category: ItemCategory.ARMOR,
            type: ItemType.HELMET,
            rarity: ItemRarity.COMMON,
            level: 1,
            iconPath: 'resources/svg/armor/iron_helmet.svg',
            modelPath: 'resources/models/armor/iron_helmet.glb',
            value: 35,
            weight: 3.0,
            stackable: false,
            maxStack: 1,
            armorClass: 8,
            armorType: 'medium',
            durability: 100,
            maxDurability: 100,
            stats: {
                physicalDefense: 8,
                magicalDefense: 1
            },
            requiredLevel: 1,
            requiredStats: {
                strength: 5
            }
        }
    };
    
    // Sample materials
    static readonly MATERIALS: Record<string, MaterialItem> = {
        'iron_ore': {
            id: 'iron_ore',
            name: 'Iron Ore',
            description: 'Raw iron ore that can be smelted into ingots.',
            category: ItemCategory.MATERIAL,
            type: ItemType.ORE,
            rarity: ItemRarity.COMMON,
            level: 1,
            iconPath: 'resources/svg/materials/iron_ore.svg',
            value: 5,
            weight: 2.0,
            stackable: true,
            maxStack: 50,
            quality: 1,
            source: ['mining', 'merchant']
        },
        'iron_ingot': {
            id: 'iron_ingot',
            name: 'Iron Ingot',
            description: 'Smelted iron used in crafting weapons and armor.',
            category: ItemCategory.MATERIAL,
            type: ItemType.INGOT,
            rarity: ItemRarity.COMMON,
            level: 1,
            iconPath: 'resources/svg/materials/iron_ingot.svg',
            value: 15,
            weight: 1.0,
            stackable: true,
            maxStack: 20,
            quality: 1,
            source: ['smelting']
        },
        'leather': {
            id: 'leather',
            name: 'Leather',
            description: 'Tanned animal hide used in crafting armor and accessories.',
            category: ItemCategory.MATERIAL,
            type: ItemType.LEATHER,
            rarity: ItemRarity.COMMON,
            level: 1,
            iconPath: 'resources/svg/materials/leather.svg',
            value: 8,
            weight: 0.5,
            stackable: true,
            maxStack: 30,
            quality: 1,
            source: ['hunting', 'merchant']
        }
    };
    
    // Sample crafting recipes
    static readonly RECIPES: Record<string, CraftingRecipe> = {
        'iron_sword_recipe': {
            id: 'iron_sword_recipe',
            name: 'Iron Sword',
            resultItemId: 'sword_iron',
            resultQuantity: 1,
            requiredSkill: 'blacksmithing',
            requiredSkillLevel: 1,
            materials: [
                { itemId: 'iron_ingot', quantity: 3 },
                { itemId: 'leather', quantity: 1 }
            ],
            craftingTime: 30, // seconds
            stationRequired: 'forge',
            successChance: 100,
            criticalSuccessChance: 5
        },
        'leather_vest_recipe': {
            id: 'leather_vest_recipe',
            name: 'Leather Vest',
            resultItemId: 'leather_chest',
            resultQuantity: 1,
            requiredSkill: 'leatherworking',
            requiredSkillLevel: 1,
            materials: [
                { itemId: 'leather', quantity: 5 }
            ],
            craftingTime: 25, // seconds
            toolsRequired: ['needle', 'scissors'],
            successChance: 100,
            criticalSuccessChance: 5
        }
    };
    
    // Get item by ID
    static getItemById(id: string): Item | null {
        return this.WEAPONS[id] || 
               this.ARMORS[id] || 
               this.MATERIALS[id] || 
               null;
    }
    
    // Get recipe by ID
    static getRecipeById(id: string): CraftingRecipe | null {
        return this.RECIPES[id] || null;
    }
    
    // Get all recipes that use a specific material
    static getRecipesByMaterial(materialId: string): CraftingRecipe[] {
        return Object.values(this.RECIPES).filter(recipe => 
            recipe.materials.some(mat => mat.itemId === materialId)
        );
    }
    
    // Get all recipes by skill type
    static getRecipesBySkill(skill: string): CraftingRecipe[] {
        return Object.values(this.RECIPES).filter(recipe => 
            recipe.requiredSkill === skill
        );
    }
}