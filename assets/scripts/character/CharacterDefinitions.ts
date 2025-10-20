/**
 * Character Species Definitions
 */
export enum CharacterSpecies {
    HUMAN = 'human',
    ELF = 'elf',
    DEMON = 'demon',
    BEASTMAN = 'beastman',
    AUTOMATON = 'automaton',
    CELESTIAL = 'celestial'
}

/**
 * Character Class Definitions
 */
export enum CharacterClass {
    WARRIOR = 'warrior',
    ARCHER = 'archer',
    MAGE = 'mage',
    ASSASSIN = 'assassin',
    GUARDIAN = 'guardian',
    HEALER = 'healer'
}

/**
 * Character Gender Options
 */
export enum CharacterGender {
    MALE = 'male',
    FEMALE = 'female',
    OTHER = 'other'
}

/**
 * Character Stats Structure
 */
export interface CharacterStats {
    // Primary attributes
    strength: number;     // Physical damage, carrying capacity
    dexterity: number;    // Accuracy, dodge, attack speed
    intelligence: number; // Magic damage, mana pool
    vitality: number;     // Health points, stamina
    wisdom: number;       // Mana regeneration, spell effectiveness
    charisma: number;     // NPC interactions, prices
    luck: number;         // Critical hit chance, item drop rates
    
    // Derived stats
    healthMax: number;
    manaMax: number;
    staminaMax: number;
    attackPower: number;
    magicPower: number;
    criticalChance: number;
    criticalDamage: number;
    attackSpeed: number;
    moveSpeed: number;
    
    // Defenses
    physicalDefense: number;
    magicalDefense: number;
    elementalResistances: {
        fire: number;
        water: number;
        earth: number;
        air: number;
        light: number;
        dark: number;
    };
}

/**
 * Character Appearance Options
 */
export interface CharacterAppearance {
    gender: CharacterGender;
    skinTone: string;     // Color hex code
    hairStyle: number;    // Hair style index
    hairColor: string;    // Color hex code
    faceShape: number;    // Face shape index
    eyeColor: string;     // Color hex code
    height: number;       // Height scalar (0.8-1.2)
    build: number;        // Body type index
    
    // Species-specific features
    speciesFeatures: {
        // For example: horn size for demons, ear shape for elves
        [key: string]: number | string;
    };
    
    // Customization options
    markings: number[];   // Tattoos, scars, etc.
    accessories: number[]; // Earrings, piercings, etc.
}

/**
 * Character Creation Data
 */
export interface CharacterCreationData {
    name: string;
    species: CharacterSpecies;
    characterClass: CharacterClass;
    appearance: CharacterAppearance;
    backstory: string;    // Player-provided character background
    homeRealm: string;    // Starting region
}

/**
 * Species Trait Definitions
 */
export const SpeciesTraits = {
    [CharacterSpecies.HUMAN]: {
        description: 'Versatile and adaptive, humans excel at learning new skills quickly.',
        passive: 'Adaptability - Gain experience 10% faster',
        statModifiers: {
            strength: 0,
            dexterity: 0,
            intelligence: 0,
            vitality: 0,
            wisdom: 0,
            charisma: 1,
            luck: 1
        },
        startingSkills: ['Resourcefulness', 'Determination'],
        homeRealm: 'Forest of Dawn',
    },
    
    [CharacterSpecies.ELF]: {
        description: 'Ancient and graceful, elves have natural affinity with magic and archery.',
        passive: 'Keen Senses - 15% increased critical hit chance',
        statModifiers: {
            strength: -1,
            dexterity: 2,
            intelligence: 1,
            vitality: -1,
            wisdom: 2,
            charisma: 0,
            luck: 0
        },
        startingSkills: ['Nature Affinity', 'Eagle Eye'],
        homeRealm: 'Forest of Dawn',
    },
    
    [CharacterSpecies.DEMON]: {
        description: 'Powerful beings from the dark realms with natural affinity for fire and shadow.',
        passive: 'Hellfire - Attacks have 10% chance to inflict Burn status',
        statModifiers: {
            strength: 2,
            dexterity: 0,
            intelligence: 1,
            vitality: 0,
            wisdom: -1,
            charisma: -1,
            luck: 0
        },
        startingSkills: ['Dark Pact', 'Infernal Rage'],
        homeRealm: 'Abyssal Rift',
    },
    
    [CharacterSpecies.BEASTMAN]: {
        description: 'Powerful and agile hybrid beings with enhanced physical capabilities.',
        passive: 'Primal Instinct - 15% increased damage when below 30% health',
        statModifiers: {
            strength: 2,
            dexterity: 1,
            intelligence: -1,
            vitality: 2,
            wisdom: -1,
            charisma: -1,
            luck: 0
        },
        startingSkills: ['Wild Charge', 'Thick Hide'],
        homeRealm: 'Forest of Dawn',
    },
    
    [CharacterSpecies.AUTOMATON]: {
        description: 'Mechanical beings powered by ancient technology with high durability.',
        passive: 'Reinforced Chassis - 20% reduced damage from critical hits',
        statModifiers: {
            strength: 1,
            dexterity: -1,
            intelligence: 0,
            vitality: 3,
            wisdom: -2,
            charisma: -2,
            luck: 0
        },
        startingSkills: ['Self Repair', 'Power Surge'],
        homeRealm: 'Desert of Echoes',
    },
    
    [CharacterSpecies.CELESTIAL]: {
        description: 'Divine beings of light with powerful magical abilities.',
        passive: 'Divine Blessing - Regenerate 1% mana every 5 seconds',
        statModifiers: {
            strength: -1,
            dexterity: 0,
            intelligence: 2,
            vitality: -1,
            wisdom: 3,
            charisma: 2,
            luck: 0
        },
        startingSkills: ['Light Barrier', 'Celestial Guidance'],
        homeRealm: 'Interdimensional Hub',
    }
};

/**
 * Class Trait Definitions
 */
export const ClassTraits = {
    [CharacterClass.WARRIOR]: {
        description: 'Masters of melee combat specializing in weapons and armor.',
        passive: 'Battle Hardened - 15% increased physical defense',
        statModifiers: {
            strength: 3,
            dexterity: 1,
            intelligence: -1,
            vitality: 2,
            wisdom: -1,
            charisma: 0,
            luck: 0
        },
        startingSkills: ['Whirlwind', 'Shield Block'],
        weapons: ['sword', 'axe', 'hammer'],
        armor: 'heavy'
    },
    
    [CharacterClass.ARCHER]: {
        description: 'Ranged specialists with high precision and mobility.',
        passive: 'Sharp Shooter - 10% chance to deal double damage on ranged attacks',
        statModifiers: {
            strength: 0,
            dexterity: 3,
            intelligence: 0,
            vitality: 0,
            wisdom: 0,
            charisma: 1,
            luck: 1
        },
        startingSkills: ['Rapid Fire', 'Piercing Shot'],
        weapons: ['bow', 'crossbow', 'dagger'],
        armor: 'medium'
    },
    
    [CharacterClass.MAGE]: {
        description: 'Masters of arcane who wield powerful elemental magic.',
        passive: 'Arcane Mind - 20% reduced mana cost for spells',
        statModifiers: {
            strength: -2,
            dexterity: 0,
            intelligence: 4,
            vitality: -1,
            wisdom: 3,
            charisma: 0,
            luck: 0
        },
        startingSkills: ['Fireball', 'Frost Nova'],
        weapons: ['staff', 'wand', 'orb'],
        armor: 'light'
    },
    
    [CharacterClass.ASSASSIN]: {
        description: 'Stealthy killers specialized in critical strikes and poisons.',
        passive: 'Silent Strike - Attacks from stealth deal 50% more damage',
        statModifiers: {
            strength: 0,
            dexterity: 4,
            intelligence: 1,
            vitality: -1,
            wisdom: -1,
            charisma: 0,
            luck: 2
        },
        startingSkills: ['Backstab', 'Smoke Bomb'],
        weapons: ['dagger', 'dual blades', 'shortbow'],
        armor: 'light'
    },
    
    [CharacterClass.GUARDIAN]: {
        description: 'Defensive specialists focused on protecting allies and controlling enemies.',
        passive: 'Bulwark - 10% of damage taken is reflected back to attackers',
        statModifiers: {
            strength: 2,
            dexterity: -1,
            intelligence: 0,
            vitality: 3,
            wisdom: 1,
            charisma: 0,
            luck: -1
        },
        startingSkills: ['Taunt', 'Defensive Stance'],
        weapons: ['shield', 'mace', 'spear'],
        armor: 'heavy'
    },
    
    [CharacterClass.HEALER]: {
        description: 'Support specialists focused on healing and buffing allies.',
        passive: 'Healing Touch - Healing spells are 20% more effective',
        statModifiers: {
            strength: -1,
            dexterity: 0,
            intelligence: 2,
            vitality: 0,
            wisdom: 3,
            charisma: 2,
            luck: 0
        },
        startingSkills: ['Rejuvenation', 'Blessing'],
        weapons: ['staff', 'mace', 'wand'],
        armor: 'medium'
    }
};

/**
 * Base Stats for all characters
 */
export const BaseStats: CharacterStats = {
    strength: 10,
    dexterity: 10,
    intelligence: 10,
    vitality: 10,
    wisdom: 10,
    charisma: 10,
    luck: 10,
    
    healthMax: 100,
    manaMax: 50,
    staminaMax: 100,
    attackPower: 10,
    magicPower: 10,
    criticalChance: 5,
    criticalDamage: 150,
    attackSpeed: 1.0,
    moveSpeed: 5.0,
    
    physicalDefense: 10,
    magicalDefense: 10,
    elementalResistances: {
        fire: 0,
        water: 0,
        earth: 0,
        air: 0,
        light: 0,
        dark: 0
    }
};

/**
 * Calculate character stats based on species, class, and level
 */
export function calculateCharacterStats(species: CharacterSpecies, characterClass: CharacterClass, level: number): CharacterStats {
    // Start with base stats
    const stats = { ...BaseStats };
    
    // Apply species modifiers
    const speciesModifiers = SpeciesTraits[species].statModifiers;
    Object.keys(speciesModifiers).forEach(stat => {
        stats[stat] += speciesModifiers[stat];
    });
    
    // Apply class modifiers
    const classModifiers = ClassTraits[characterClass].statModifiers;
    Object.keys(classModifiers).forEach(stat => {
        stats[stat] += classModifiers[stat];
    });
    
    // Apply level-based scaling
    stats.strength += Math.floor((level - 1) * (classModifiers.strength > 0 ? 0.8 : 0.3));
    stats.dexterity += Math.floor((level - 1) * (classModifiers.dexterity > 0 ? 0.8 : 0.3));
    stats.intelligence += Math.floor((level - 1) * (classModifiers.intelligence > 0 ? 0.8 : 0.3));
    stats.vitality += Math.floor((level - 1) * (classModifiers.vitality > 0 ? 0.8 : 0.3));
    stats.wisdom += Math.floor((level - 1) * (classModifiers.wisdom > 0 ? 0.8 : 0.3));
    
    // Calculate derived stats
    stats.healthMax = 100 + (stats.vitality * 10) + ((level - 1) * 20);
    stats.manaMax = 50 + (stats.intelligence * 5) + (stats.wisdom * 5) + ((level - 1) * 10);
    stats.staminaMax = 100 + (stats.vitality * 5) + (stats.dexterity * 5) + ((level - 1) * 10);
    
    stats.attackPower = 10 + (stats.strength * 2) + ((level - 1) * 3);
    stats.magicPower = 10 + (stats.intelligence * 2) + (stats.wisdom * 1) + ((level - 1) * 3);
    
    stats.criticalChance = 5 + (stats.dexterity * 0.2) + (stats.luck * 0.5);
    stats.criticalDamage = 150 + (stats.strength * 1) + (stats.dexterity * 1);
    
    stats.attackSpeed = 1.0 + (stats.dexterity * 0.01);
    stats.moveSpeed = 5.0 + (stats.dexterity * 0.05);
    
    stats.physicalDefense = 10 + (stats.vitality * 1) + (stats.strength * 0.5) + ((level - 1) * 2);
    stats.magicalDefense = 10 + (stats.wisdom * 1) + (stats.intelligence * 0.5) + ((level - 1) * 2);
    
    return stats;
}