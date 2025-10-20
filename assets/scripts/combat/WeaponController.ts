import { _decorator, Component, Node, Vec3, Collider, ICollisionEvent, PhysicsSystem } from 'cc';
import { CharacterController } from '../character/CharacterController';
import { EventBus, GameEventType } from '../core/EventBus';
const { ccclass, property } = _decorator;

/**
 * Weapon types supported in the game
 */
export enum WeaponType {
    SWORD = 'sword',
    BOW = 'bow',
    STAFF = 'staff',
    AXE = 'axe',
    DUAL_BLADES = 'dual_blades',
    SHIELD = 'shield',
    MACE = 'mace',
    WAND = 'wand',
    DAGGER = 'dagger',
    SPEAR = 'spear'
}

/**
 * Damage types for combat calculations
 */
export enum DamageType {
    PHYSICAL = 'physical',
    MAGICAL = 'magical',
    FIRE = 'fire',
    ICE = 'ice',
    LIGHTNING = 'lightning',
    POISON = 'poison',
    DARK = 'dark',
    LIGHT = 'light'
}

/**
 * WeaponController - Handles weapon attacks, hit detection, and damage calculation
 */
@ccclass('WeaponController')
export class WeaponController extends Component {
    // Weapon properties
    @property({ type: cc.Enum(WeaponType) })
    public weaponType: WeaponType = WeaponType.SWORD;
    
    @property
    public baseDamage: number = 10;
    
    @property({ type: cc.Enum(DamageType) })
    public damageType: DamageType = DamageType.PHYSICAL;
    
    @property
    public attackSpeed: number = 1.0;
    
    @property
    public criticalChance: number = 5.0; // Percentage
    
    @property
    public criticalMultiplier: number = 2.0;
    
    @property
    public range: number = 2.0; // For melee weapons
    
    @property(Collider)
    public weaponCollider: Collider = null;
    
    // Effects
    @property
    public hasStatusEffect: boolean = false;
    
    @property
    public statusEffectType: string = ''; // e.g., "burn", "poison", "stun"
    
    @property
    public statusEffectChance: number = 0; // Percentage
    
    @property
    public statusEffectDuration: number = 0;
    
    @property
    public statusEffectStrength: number = 0;
    
    // Character reference
    private _characterController: CharacterController = null;
    
    // Attack state
    private _isAttacking: boolean = false;
    private _hitEntities: Set<string> = new Set();
    private _damageMultiplier: number = 1.0;
    
    // Visual effects
    @property(Node)
    public trailEffect: Node = null;
    
    onLoad() {
        this._characterController = this.node.parent.getComponent(CharacterController);
        
        if (!this.weaponCollider) {
            this.weaponCollider = this.getComponent(Collider);
        }
        
        // Disable weapon collider by default
        if (this.weaponCollider) {
            this.weaponCollider.enabled = false;
        }
        
        this.setupCollisionEvents();
    }
    
    /**
     * Set up collision detection for weapon
     */
    private setupCollisionEvents() {
        if (!this.weaponCollider) return;
        
        // Listen for collision events
        this.weaponCollider.on('onTriggerEnter', this.onWeaponCollision, this);
    }
    
    /**
     * Start weapon attack
     */
    public startAttack(comboIndex: number = 0) {
        if (this._isAttacking) return;
        
        this._isAttacking = true;
        this._hitEntities.clear();
        
        // Enable weapon collider
        if (this.weaponCollider) {
            this.weaponCollider.enabled = true;
        }
        
        // Set damage multiplier based on combo
        this._damageMultiplier = 1.0 + (comboIndex * 0.2); // Each combo step increases damage by 20%
        
        // Enable trail effect
        if (this.trailEffect) {
            this.trailEffect.active = true;
        }
        
        // Schedule end of attack
        // Duration based on animation timing
        this.scheduleOnce(this.endAttack, this.getAttackDuration(comboIndex));
    }
    
    /**
     * Get attack duration based on combo index and attack speed
     */
    private getAttackDuration(comboIndex: number): number {
        // Base duration adjusted by attack speed
        const baseDuration = 0.4; // seconds
        const duration = baseDuration / this.attackSpeed;
        
        // Different combos may have different timing
        switch (comboIndex) {
            case 0: return duration;
            case 1: return duration * 1.1;
            case 2: return duration * 1.2;
            default: return duration;
        }
    }
    
    /**
     * End weapon attack
     */
    private endAttack() {
        this._isAttacking = false;
        
        // Disable weapon collider
        if (this.weaponCollider) {
            this.weaponCollider.enabled = false;
        }
        
        // Disable trail effect
        if (this.trailEffect) {
            this.trailEffect.active = false;
        }
    }
    
    /**
     * Handle weapon collision with entities
     */
    private onWeaponCollision(event: ICollisionEvent) {
        if (!this._isAttacking) return;
        
        const otherCollider = event.otherCollider;
        const otherNode = otherCollider.node;
        
        // Skip if we've already hit this entity in this attack
        if (this._hitEntities.has(otherNode.uuid)) return;
        
        // Check if it's a valid target (enemy, destructible, etc.)
        const targetController = otherNode.getComponent(CharacterController);
        
        if (targetController) {
            // Don't hit ourselves or allies
            if (targetController === this._characterController) return;
            
            // Add to hit entities to prevent multiple hits
            this._hitEntities.add(otherNode.uuid);
            
            // Calculate damage
            const damage = this.calculateDamage();
            
            // Apply damage to target
            const actualDamage = targetController.takeDamage(
                damage.amount, 
                this._characterController ? this._characterController.characterName : 'unknown',
                damage.type
            );
            
            // Apply status effect if applicable
            if (this.hasStatusEffect && Math.random() * 100 <= this.statusEffectChance) {
                targetController.applyStatusEffect(
                    this.statusEffectType,
                    this.statusEffectDuration,
                    this.statusEffectStrength
                );
            }
            
            // Trigger hit event
            EventBus.instance.emit(GameEventType.DAMAGE_DEALT, {
                attacker: this._characterController ? this._characterController.characterName : 'unknown',
                target: targetController.characterName,
                damage: actualDamage,
                damageType: damage.type,
                isCritical: damage.isCritical,
                weaponType: this.weaponType
            });
            
            // Play hit effects
            this.playHitEffects(otherNode.worldPosition, damage.isCritical);
        }
        else {
            // Handle collision with non-character entities (destructibles, etc.)
            const destructible = otherNode.getComponent('Destructible');
            if (destructible) {
                // Handle destructible objects
                this._hitEntities.add(otherNode.uuid);
                destructible.takeDamage(this.calculateDamage().amount);
                
                // Play hit effects for destructible
                this.playHitEffects(otherNode.worldPosition, false);
            }
        }
    }
    
    /**
     * Calculate damage for an attack
     */
    private calculateDamage() {
        let damage = this.baseDamage;
        
        // Apply character stats if available
        if (this._characterController) {
            const stats = this._characterController.stats;
            
            if (this.damageType === DamageType.PHYSICAL) {
                damage += stats.attackPower;
            } else if (this.damageType === DamageType.MAGICAL || 
                     this.damageType === DamageType.FIRE || 
                     this.damageType === DamageType.ICE || 
                     this.damageType === DamageType.LIGHTNING || 
                     this.damageType === DamageType.DARK || 
                     this.damageType === DamageType.LIGHT) {
                damage += stats.magicPower;
            }
            
            // Combine character crit chance with weapon crit chance
            this.criticalChance += stats.criticalChance;
        }
        
        // Apply combo multiplier
        damage *= this._damageMultiplier;
        
        // Check for critical hit
        let isCritical = false;
        if (Math.random() * 100 <= this.criticalChance) {
            damage *= this.criticalMultiplier;
            isCritical = true;
        }
        
        return {
            amount: Math.floor(damage),
            type: this.damageType,
            isCritical: isCritical
        };
    }
    
    /**
     * Play hit effects at the target position
     */
    private playHitEffects(position: Vec3, isCritical: boolean) {
        // Play hit sound
        // if (AudioManager.instance) {
        //     if (isCritical) {
        //         AudioManager.instance.playSFX('critical_hit');
        //     } else {
        //         AudioManager.instance.playSFX('hit');
        //     }
        // }
        
        // Spawn hit VFX based on damage type
        // TODO: Implement proper VFX system
        switch (this.damageType) {
            case DamageType.PHYSICAL:
                // Spawn physical hit effect
                break;
            case DamageType.FIRE:
                // Spawn fire effect
                break;
            case DamageType.ICE:
                // Spawn ice effect
                break;
            case DamageType.LIGHTNING:
                // Spawn lightning effect
                break;
            // etc.
        }
    }
    
    /**
     * Execute a ranged attack (for bows, wands, etc.)
     */
    public executeRangedAttack(targetPosition: Vec3) {
        if (this.weaponType !== WeaponType.BOW && 
            this.weaponType !== WeaponType.STAFF && 
            this.weaponType !== WeaponType.WAND) {
            return;
        }
        
        // Get projectile starting position
        const startPos = this.node.worldPosition;
        
        // Calculate direction to target
        const direction = new Vec3();
        Vec3.subtract(direction, targetPosition, startPos);
        direction.normalize();
        
        // Spawn projectile
        this.spawnProjectile(startPos, direction);
    }
    
    /**
     * Spawn a projectile for ranged attacks
     */
    private spawnProjectile(position: Vec3, direction: Vec3) {
        // TODO: Implement projectile spawning and management
        // This would create a projectile prefab and set it up with damage info
        
        console.log(`Spawning projectile at ${position} with direction ${direction}`);
        
        // Example of projectile setup:
        // const projectile = instantiate(this.projectilePrefab);
        // projectile.position = position;
        
        // const projectileComp = projectile.getComponent('ProjectileController');
        // projectileComp.setup({
        //     damage: this.calculateDamage(),
        //     direction: direction,
        //     speed: 20,
        //     owner: this._characterController.networkId,
        //     statusEffect: this.hasStatusEffect ? {
        //         type: this.statusEffectType,
        //         chance: this.statusEffectChance,
        //         duration: this.statusEffectDuration,
        //         strength: this.statusEffectStrength
        //     } : null
        // });
    }
}