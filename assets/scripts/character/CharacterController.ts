import { _decorator, Component, Node, Vec3, Animation, SkeletalAnimation, RigidBody, BoxCollider } from 'cc';
import { CharacterClass, CharacterSpecies, CharacterStats, calculateCharacterStats } from './CharacterDefinitions';
import { EventBus, GameEventType } from '../core/EventBus';
import { InputManager } from '../core/InputManager';
const { ccclass, property } = _decorator;

/**
 * Character states for animation and behavior control
 */
export enum CharacterState {
    IDLE = 'idle',
    WALK = 'walk',
    RUN = 'run',
    JUMP = 'jump',
    ATTACK1 = 'attack1',
    ATTACK2 = 'attack2',
    ATTACK3 = 'attack3',
    SKILL1 = 'skill1',
    SKILL2 = 'skill2',
    BLOCK = 'block',
    DODGE = 'dodge',
    DAMAGED = 'damaged',
    DEATH = 'death',
    REVIVE = 'revive',
    STUNNED = 'stunned',
    CASTING = 'casting'
}

/**
 * Character Controller - Handles player character movement, actions, and state
 */
@ccclass('CharacterController')
export class CharacterController extends Component {
    // Character identity
    @property
    public characterName: string = '';
    
    @property({ type: cc.Enum(CharacterSpecies) })
    public species: CharacterSpecies = CharacterSpecies.HUMAN;
    
    @property({ type: cc.Enum(CharacterClass) })
    public characterClass: CharacterClass = CharacterClass.WARRIOR;
    
    // Movement properties
    @property
    public walkSpeed: number = 3.0;
    
    @property
    public runSpeed: number = 6.0;
    
    @property
    public rotationSpeed: number = 10.0;
    
    @property
    public jumpForce: number = 8.0;
    
    @property
    public gravity: number = -20.0;
    
    // Animation components
    @property(SkeletalAnimation)
    public animator: SkeletalAnimation = null;
    
    // Physics components
    @property(RigidBody)
    public rigidBody: RigidBody = null;
    
    @property(BoxCollider)
    public collider: BoxCollider = null;
    
    // Status and state
    private _currentState: CharacterState = CharacterState.IDLE;
    private _previousState: CharacterState = CharacterState.IDLE;
    private _isGrounded: boolean = true;
    private _isAttacking: boolean = false;
    private _isBlocking: boolean = false;
    private _isDodging: boolean = false;
    private _isLocalPlayer: boolean = false;
    
    // Movement
    private _moveDirection: Vec3 = new Vec3();
    private _rotateDirection: Vec3 = new Vec3();
    private _velocity: Vec3 = new Vec3();
    private _horizontalVelocity: Vec3 = new Vec3();
    
    // Stats and data
    private _level: number = 1;
    private _experience: number = 0;
    private _stats: CharacterStats = null;
    private _currentHealth: number = 100;
    private _currentMana: number = 50;
    private _currentStamina: number = 100;
    
    // Combat and skills
    private _attackCombo: number = 0;
    private _attackComboTimer: number = 0;
    private _attackCooldown: number = 0;
    private _skillCooldowns: Map<string, number> = new Map();
    private _statusEffects: Map<string, any> = new Map();
    
    // Network and multiplayer
    private _networkId: string = '';
    private _isControlledRemotely: boolean = false;
    private _lastNetUpdateTime: number = 0;
    private _syncPositionThreshold: number = 0.1;
    private _syncInterval: number = 0.1;
    private _timeUntilNextSync: number = 0;
    
    onLoad() {
        // Initialize character
        this.initializeStats();
        this.setupCollisionEvents();
        
        if (!this.animator) {
            this.animator = this.getComponentInChildren(SkeletalAnimation);
        }
        
        if (!this.rigidBody) {
            this.rigidBody = this.getComponent(RigidBody);
        }
        
        if (!this.collider) {
            this.collider = this.getComponent(BoxCollider);
        }
    }
    
    start() {
        this.changeState(CharacterState.IDLE);
        
        // Register for input events if this is the local player
        if (this._isLocalPlayer) {
            this.registerInputEvents();
        }
    }
    
    update(dt: number) {
        this.updateTimers(dt);
        
        // Handle movement and physics
        if (this._isLocalPlayer) {
            this.handleMovement(dt);
        }
        
        // Animation and state transitions
        this.updateAnimationState();
        
        // Network updates
        if (this._isLocalPlayer) {
            this.handleNetworkSync(dt);
        }
        
        // Regeneration and passive effects
        this.handleRegeneration(dt);
    }
    
    private updateTimers(dt: number) {
        // Update combo timer
        if (this._attackComboTimer > 0) {
            this._attackComboTimer -= dt;
            if (this._attackComboTimer <= 0) {
                this._attackCombo = 0;
            }
        }
        
        // Update attack cooldown
        if (this._attackCooldown > 0) {
            this._attackCooldown -= dt;
        }
        
        // Update skill cooldowns
        this._skillCooldowns.forEach((value, key) => {
            if (value > 0) {
                this._skillCooldowns.set(key, value - dt);
            }
        });
        
        // Update status effect durations
        this._statusEffects.forEach((effect, key) => {
            if (effect.duration > 0) {
                effect.duration -= dt;
                if (effect.duration <= 0) {
                    this.removeStatusEffect(key);
                }
            }
        });
    }
    
    /**
     * Initialize character stats based on species, class, and level
     */
    private initializeStats() {
        this._stats = calculateCharacterStats(this.species, this.characterClass, this._level);
        this._currentHealth = this._stats.healthMax;
        this._currentMana = this._stats.manaMax;
        this._currentStamina = this._stats.staminaMax;
    }
    
    /**
     * Set up collision events for the character
     */
    private setupCollisionEvents() {
        // Setup collision events with the physics system
    }
    
    /**
     * Register for input events for player-controlled character
     */
    private registerInputEvents() {
        InputManager.instance.onMoveInput.addListener(this.handleMoveInput, this);
        InputManager.instance.onJumpInput.addListener(this.handleJumpInput, this);
        InputManager.instance.onAttackInput.addListener(this.handleAttackInput, this);
        InputManager.instance.onSkillInput.addListener(this.handleSkillInput, this);
        InputManager.instance.onBlockInput.addListener(this.handleBlockInput, this);
        InputManager.instance.onDodgeInput.addListener(this.handleDodgeInput, this);
    }
    
    /**
     * Handle character movement based on input
     */
    private handleMovement(dt: number) {
        // Don't move if attacking, stunned or dead
        if (this._isAttacking || 
            this._currentState === CharacterState.STUNNED || 
            this._currentState === CharacterState.DEATH) {
            return;
        }
        
        // Apply gravity
        if (!this._isGrounded) {
            this._velocity.y += this.gravity * dt;
        }
        
        // Calculate horizontal movement
        const speed = InputManager.instance.isRunning ? this.runSpeed : this.walkSpeed;
        
        this._horizontalVelocity.x = this._moveDirection.x * speed;
        this._horizontalVelocity.z = this._moveDirection.z * speed;
        
        // Combine horizontal and vertical velocity
        this._velocity.x = this._horizontalVelocity.x;
        this._velocity.z = this._horizontalVelocity.z;
        
        // Apply velocity to rigidbody
        this.rigidBody.setLinearVelocity(this._velocity);
        
        // Handle rotation to face movement direction
        if (this._moveDirection.length() > 0.1) {
            // Calculate target rotation
            this._rotateDirection.x = this._moveDirection.x;
            this._rotateDirection.y = 0;
            this._rotateDirection.z = this._moveDirection.z;
            
            if (this._rotateDirection.length() > 0.1) {
                const targetRotation = Vec3.angle(Vec3.FORWARD, this._rotateDirection);
                const sign = Vec3.cross(new Vec3(), Vec3.FORWARD, this._rotateDirection).y > 0 ? 1 : -1;
                
                // Smoothly rotate towards target
                const currentRotation = this.node.eulerAngles.y;
                let targetAngle = targetRotation * sign * (180 / Math.PI);
                
                // Ensure we're using the shortest rotation path
                while (targetAngle - currentRotation > 180) targetAngle -= 360;
                while (targetAngle - currentRotation < -180) targetAngle += 360;
                
                // Smooth interpolation
                const newY = currentRotation + (targetAngle - currentRotation) * dt * this.rotationSpeed;
                this.node.eulerAngles = new Vec3(0, newY, 0);
            }
        }
    }
    
    /**
     * Update character animation based on state
     */
    private updateAnimationState() {
        // Only update animation if state changed
        if (this._currentState !== this._previousState) {
            this._previousState = this._currentState;
            
            // Play appropriate animation based on state
            switch (this._currentState) {
                case CharacterState.IDLE:
                    this.animator.play('idle');
                    break;
                case CharacterState.WALK:
                    this.animator.play('walk');
                    break;
                case CharacterState.RUN:
                    this.animator.play('run');
                    break;
                case CharacterState.JUMP:
                    this.animator.play('jump');
                    break;
                case CharacterState.ATTACK1:
                    this.animator.play('attack1');
                    break;
                case CharacterState.ATTACK2:
                    this.animator.play('attack2');
                    break;
                case CharacterState.ATTACK3:
                    this.animator.play('attack3');
                    break;
                case CharacterState.SKILL1:
                    this.animator.play('skill1');
                    break;
                case CharacterState.SKILL2:
                    this.animator.play('skill2');
                    break;
                case CharacterState.BLOCK:
                    this.animator.play('block');
                    break;
                case CharacterState.DODGE:
                    this.animator.play('dodge');
                    break;
                case CharacterState.DAMAGED:
                    this.animator.play('hit');
                    break;
                case CharacterState.DEATH:
                    this.animator.play('death');
                    break;
                case CharacterState.STUNNED:
                    this.animator.play('stunned');
                    break;
                case CharacterState.CASTING:
                    this.animator.play('cast');
                    break;
                default:
                    this.animator.play('idle');
            }
        }
        
        // Automatically transition back to idle/move after certain animations complete
        if (this.animator.isCompleted) {
            switch (this._currentState) {
                case CharacterState.ATTACK1:
                case CharacterState.ATTACK2:
                case CharacterState.ATTACK3:
                case CharacterState.SKILL1:
                case CharacterState.SKILL2:
                case CharacterState.DAMAGED:
                case CharacterState.DODGE:
                    this._isAttacking = false;
                    this._isDodging = false;
                    
                    // Determine whether to go to idle or movement state
                    if (this._moveDirection.length() > 0.1) {
                        if (InputManager.instance.isRunning) {
                            this.changeState(CharacterState.RUN);
                        } else {
                            this.changeState(CharacterState.WALK);
                        }
                    } else {
                        this.changeState(CharacterState.IDLE);
                    }
                    break;
                    
                case CharacterState.DEATH:
                    // Stay dead until revived
                    break;
                    
                case CharacterState.REVIVE:
                    this.changeState(CharacterState.IDLE);
                    break;
            }
        }
    }
    
    /**
     * Handle health, mana, and stamina regeneration
     */
    private handleRegeneration(dt: number) {
        // Health regeneration
        if (this._currentHealth < this._stats.healthMax) {
            // Health regen rate = 1% max health per second
            const healthRegen = this._stats.healthMax * 0.01 * dt;
            this._currentHealth = Math.min(this._stats.healthMax, this._currentHealth + healthRegen);
        }
        
        // Mana regeneration
        if (this._currentMana < this._stats.manaMax) {
            // Base mana regen rate = 2% max mana per second
            let manaRegen = this._stats.manaMax * 0.02 * dt;
            
            // Apply wisdom bonuses to mana regen
            manaRegen *= (1 + (this._stats.wisdom * 0.01));
            
            this._currentMana = Math.min(this._stats.manaMax, this._currentMana + manaRegen);
        }
        
        // Stamina regeneration
        if (this._currentStamina < this._stats.staminaMax) {
            // Base stamina regen = 5% max stamina per second when idle
            // 2% when walking, 0% when running
            let staminaRegen = this._stats.staminaMax * 0.05 * dt;
            
            if (this._currentState === CharacterState.WALK) {
                staminaRegen = this._stats.staminaMax * 0.02 * dt;
            } else if (this._currentState === CharacterState.RUN) {
                staminaRegen = 0;
            }
            
            this._currentStamina = Math.min(this._stats.staminaMax, this._currentStamina + staminaRegen);
        }
    }
    
    /**
     * Handle periodic network synchronization
     */
    private handleNetworkSync(dt: number) {
        if (!this._isLocalPlayer) return;
        
        this._timeUntilNextSync -= dt;
        if (this._timeUntilNextSync <= 0) {
            this._timeUntilNextSync = this._syncInterval;
            
            // Send position update to network
            this.syncPositionWithNetwork();
        }
    }
    
    /**
     * Send position update to other players via network
     */
    private syncPositionWithNetwork() {
        const position = this.node.getWorldPosition();
        const rotation = this.node.getWorldRotation();
        
        // Trigger event for network manager to handle
        EventBus.instance.emit('player:positionUpdate', {
            id: this._networkId,
            position: position,
            rotation: rotation,
            state: this._currentState
        });
    }
    
    /**
     * Apply network position update for remote players
     */
    public applyNetworkUpdate(data: any) {
        if (this._isLocalPlayer) return;
        
        // Update position and rotation
        this.node.setWorldPosition(data.position);
        this.node.setWorldRotation(data.rotation);
        
        // Update state
        if (data.state !== this._currentState) {
            this.changeState(data.state);
        }
    }
    
    /**
     * Handle movement input from player
     */
    private handleMoveInput(inputDir: Vec3) {
        this._moveDirection = inputDir;
        
        if (this._isAttacking || this._isBlocking) return;
        
        // Change state based on input
        if (inputDir.length() > 0.1) {
            if (InputManager.instance.isRunning) {
                // Check if we have enough stamina to run
                if (this._currentStamina > 0) {
                    this.changeState(CharacterState.RUN);
                    // Consume stamina
                    this._currentStamina = Math.max(0, this._currentStamina - 0.2); // Per frame
                } else {
                    this.changeState(CharacterState.WALK);
                }
            } else {
                this.changeState(CharacterState.WALK);
            }
        } else if (this._currentState !== CharacterState.IDLE && 
                  !this._isAttacking && 
                  this._currentState !== CharacterState.DEATH) {
            this.changeState(CharacterState.IDLE);
        }
    }
    
    /**
     * Handle jump input from player
     */
    private handleJumpInput() {
        if (this._isGrounded && 
            !this._isAttacking && 
            this._currentState !== CharacterState.DEATH &&
            this._currentState !== CharacterState.STUNNED) {
            
            // Check if we have enough stamina to jump
            if (this._currentStamina >= 10) {
                this._currentStamina -= 10; // Jumping costs 10 stamina
                
                // Apply jump force
                this._velocity.y = this.jumpForce;
                this._isGrounded = false;
                
                this.changeState(CharacterState.JUMP);
                
                // Play jump sound
                // AudioManager.instance.playSFX('jump');
            }
        }
    }
    
    /**
     * Handle attack input from player
     */
    private handleAttackInput() {
        if (this._isAttacking || 
            this._currentState === CharacterState.DEATH ||
            this._currentState === CharacterState.STUNNED ||
            this._attackCooldown > 0) {
            return;
        }
        
        // Check if we have enough stamina to attack
        if (this._currentStamina < 5) {
            // Not enough stamina
            return;
        }
        
        this._currentStamina -= 5; // Attacking costs 5 stamina
        
        this._isAttacking = true;
        
        // Choose attack animation based on combo
        if (this._attackComboTimer > 0) {
            this._attackCombo++;
            if (this._attackCombo > 2) {
                this._attackCombo = 0;
            }
        } else {
            this._attackCombo = 0;
        }
        
        // Reset combo timer
        this._attackComboTimer = 1.0;
        
        // Set attack cooldown
        this._attackCooldown = 0.2;
        
        // Change attack state based on combo
        switch (this._attackCombo) {
            case 0:
                this.changeState(CharacterState.ATTACK1);
                break;
            case 1:
                this.changeState(CharacterState.ATTACK2);
                break;
            case 2:
                this.changeState(CharacterState.ATTACK3);
                break;
        }
        
        // Send attack action to network
        EventBus.instance.emit('player:action', {
            id: this._networkId,
            action: 'attack',
            combo: this._attackCombo
        });
    }
    
    /**
     * Handle skill input from player
     */
    private handleSkillInput(skillIndex: number) {
        if (this._isAttacking || 
            this._currentState === CharacterState.DEATH ||
            this._currentState === CharacterState.STUNNED) {
            return;
        }
        
        const skillKey = `skill${skillIndex}`;
        
        // Check if skill is on cooldown
        if (this._skillCooldowns.has(skillKey) && this._skillCooldowns.get(skillKey) > 0) {
            return;
        }
        
        // Define skill costs and cooldowns
        const skillCosts = {
            skill1: 15, // Mana cost
            skill2: 25  // Mana cost
        };
        
        const skillCooldowns = {
            skill1: 5,  // 5 seconds
            skill2: 10  // 10 seconds
        };
        
        // Check if we have enough mana
        if (this._currentMana < skillCosts[skillKey]) {
            // Not enough mana
            return;
        }
        
        // Consume mana
        this._currentMana -= skillCosts[skillKey];
        
        // Set cooldown
        this._skillCooldowns.set(skillKey, skillCooldowns[skillKey]);
        
        // Change state based on skill
        if (skillIndex === 1) {
            this.changeState(CharacterState.SKILL1);
        } else {
            this.changeState(CharacterState.SKILL2);
        }
        
        this._isAttacking = true;
        
        // Send skill action to network
        EventBus.instance.emit('player:action', {
            id: this._networkId,
            action: 'skill',
            skillIndex: skillIndex
        });
    }
    
    /**
     * Handle block input from player
     */
    private handleBlockInput(isBlocking: boolean) {
        if (this._isAttacking || 
            this._currentState === CharacterState.DEATH ||
            this._currentState === CharacterState.STUNNED) {
            return;
        }
        
        this._isBlocking = isBlocking;
        
        if (isBlocking) {
            this.changeState(CharacterState.BLOCK);
        } else {
            if (this._moveDirection.length() > 0.1) {
                if (InputManager.instance.isRunning) {
                    this.changeState(CharacterState.RUN);
                } else {
                    this.changeState(CharacterState.WALK);
                }
            } else {
                this.changeState(CharacterState.IDLE);
            }
        }
        
        // Send block action to network
        EventBus.instance.emit('player:action', {
            id: this._networkId,
            action: 'block',
            isBlocking: isBlocking
        });
    }
    
    /**
     * Handle dodge input from player
     */
    private handleDodgeInput() {
        if (this._isAttacking || 
            this._isDodging || 
            this._currentState === CharacterState.DEATH ||
            this._currentState === CharacterState.STUNNED) {
            return;
        }
        
        // Check if we have enough stamina to dodge
        if (this._currentStamina < 15) {
            // Not enough stamina
            return;
        }
        
        this._currentStamina -= 15; // Dodging costs 15 stamina
        
        this._isDodging = true;
        this.changeState(CharacterState.DODGE);
        
        // Apply dodge impulse in the movement direction or forward if not moving
        const dodgeDirection = this._moveDirection.length() > 0.1 ? 
                              this._moveDirection : 
                              this.getForwardDirection();
        
        const dodgeImpulse = new Vec3(
            dodgeDirection.x * 10,
            0,
            dodgeDirection.z * 10
        );
        
        this.rigidBody.applyImpulse(dodgeImpulse);
        
        // Send dodge action to network
        EventBus.instance.emit('player:action', {
            id: this._networkId,
            action: 'dodge',
            direction: dodgeDirection
        });
    }
    
    /**
     * Get character forward direction vector
     */
    private getForwardDirection(): Vec3 {
        const rotation = this.node.getWorldRotation();
        const forward = new Vec3(0, 0, 1);
        Vec3.transformQuat(forward, forward, rotation);
        forward.y = 0; // Ensure we only consider horizontal direction
        forward.normalize();
        return forward;
    }
    
    /**
     * Change character state with proper transitions
     */
    private changeState(newState: CharacterState) {
        this._previousState = this._currentState;
        this._currentState = newState;
    }
    
    /**
     * Take damage from an attack
     */
    public takeDamage(amount: number, attacker: string, damageType: string = 'physical'): number {
        if (this._currentState === CharacterState.DEATH) return 0;
        
        let actualDamage = amount;
        
        // Reduce damage if blocking
        if (this._isBlocking && damageType === 'physical') {
            actualDamage *= 0.3; // 70% damage reduction when blocking
        }
        
        // Apply defense based on damage type
        if (damageType === 'physical') {
            const defenseReduction = this._stats.physicalDefense / (this._stats.physicalDefense + 100);
            actualDamage *= (1 - defenseReduction);
        } else if (damageType === 'magical') {
            const defenseReduction = this._stats.magicalDefense / (this._stats.magicalDefense + 100);
            actualDamage *= (1 - defenseReduction);
        } else if (damageType in this._stats.elementalResistances) {
            // Apply elemental resistance
            const resistance = this._stats.elementalResistances[damageType] / 100;
            actualDamage *= (1 - resistance);
        }
        
        // Ensure minimum damage
        actualDamage = Math.max(1, Math.floor(actualDamage));
        
        // Apply damage
        this._currentHealth = Math.max(0, this._currentHealth - actualDamage);
        
        // Trigger damage events
        EventBus.instance.emit(GameEventType.DAMAGE_RECEIVED, {
            target: this.characterName,
            attacker: attacker,
            damage: actualDamage,
            damageType: damageType
        });
        
        // Change state based on damage
        if (this._currentHealth <= 0) {
            this.die();
        } else {
            // Only interrupt with hit animation if not blocking
            if (!this._isBlocking) {
                this.changeState(CharacterState.DAMAGED);
            }
        }
        
        return actualDamage;
    }
    
    /**
     * Handle character death
     */
    private die() {
        this.changeState(CharacterState.DEATH);
        
        // Trigger death event
        EventBus.instance.emit(GameEventType.PLAYER_DIED, {
            player: this.characterName
        });
        
        // Disable collision and physics
        if (this.collider) {
            this.collider.enabled = false;
        }
        
        // Stop all movement
        this._moveDirection = new Vec3();
        if (this.rigidBody) {
            this.rigidBody.setLinearVelocity(Vec3.ZERO);
        }
        
        // If this is local player, show death UI
        if (this._isLocalPlayer) {
            // Show respawn UI after a delay
            setTimeout(() => {
                EventBus.instance.emit('ui:showRespawnPrompt');
            }, 3000);
        }
    }
    
    /**
     * Respawn character after death
     */
    public respawn() {
        // Reset health, mana and stamina
        this._currentHealth = this._stats.healthMax;
        this._currentMana = this._stats.manaMax;
        this._currentStamina = this._stats.staminaMax;
        
        // Reset state
        this.changeState(CharacterState.REVIVE);
        
        // Re-enable collision and physics
        if (this.collider) {
            this.collider.enabled = true;
        }
        
        // Trigger respawn event
        EventBus.instance.emit(GameEventType.PLAYER_RESPAWNED, {
            player: this.characterName
        });
    }
    
    /**
     * Apply a status effect to the character
     */
    public applyStatusEffect(effectType: string, duration: number, strength: number) {
        this._statusEffects.set(effectType, {
            duration: duration,
            strength: strength
        });
        
        // Apply effect based on type
        switch (effectType) {
            case 'stun':
                if (this._currentState !== CharacterState.DEATH) {
                    this.changeState(CharacterState.STUNNED);
                }
                break;
            
            case 'burn':
            case 'poison':
            case 'bleed':
                // Start a damage over time effect
                this.schedule(() => {
                    if (this._statusEffects.has(effectType)) {
                        this.takeDamage(strength, 'status_effect', effectType);
                    }
                }, 1, duration);
                break;
            
            case 'slow':
                // Slow movement speed
                this.walkSpeed *= (1 - strength);
                this.runSpeed *= (1 - strength);
                break;
            
            case 'speed':
                // Increase movement speed
                this.walkSpeed *= (1 + strength);
                this.runSpeed *= (1 + strength);
                break;
        }
    }
    
    /**
     * Remove a status effect
     */
    private removeStatusEffect(effectType: string) {
        if (!this._statusEffects.has(effectType)) return;
        
        const effect = this._statusEffects.get(effectType);
        
        // Remove effect based on type
        switch (effectType) {
            case 'stun':
                if (this._currentState === CharacterState.STUNNED) {
                    this.changeState(CharacterState.IDLE);
                }
                break;
            
            case 'slow':
                // Reset movement speed
                this.walkSpeed = this._stats.moveSpeed * 0.6;
                this.runSpeed = this._stats.moveSpeed;
                break;
            
            case 'speed':
                // Reset movement speed
                this.walkSpeed = this._stats.moveSpeed * 0.6;
                this.runSpeed = this._stats.moveSpeed;
                break;
        }
        
        this._statusEffects.delete(effectType);
    }
    
    // Public getters and setters
    public get isLocalPlayer(): boolean {
        return this._isLocalPlayer;
    }
    
    public set isLocalPlayer(value: boolean) {
        this._isLocalPlayer = value;
    }
    
    public get networkId(): string {
        return this._networkId;
    }
    
    public set networkId(value: string) {
        this._networkId = value;
    }
    
    public get currentState(): CharacterState {
        return this._currentState;
    }
    
    public get currentHealth(): number {
        return this._currentHealth;
    }
    
    public get currentMana(): number {
        return this._currentMana;
    }
    
    public get currentStamina(): number {
        return this._currentStamina;
    }
    
    public get healthPercentage(): number {
        return this._currentHealth / this._stats.healthMax;
    }
    
    public get manaPercentage(): number {
        return this._currentMana / this._stats.manaMax;
    }
    
    public get staminaPercentage(): number {
        return this._currentStamina / this._stats.staminaMax;
    }
    
    public get level(): number {
        return this._level;
    }
    
    public set level(value: number) {
        this._level = value;
        this.initializeStats(); // Recalculate stats when level changes
    }
    
    public get experience(): number {
        return this._experience;
    }
    
    public set experience(value: number) {
        this._experience = value;
    }
    
    public get stats(): CharacterStats {
        return this._stats;
    }
}