import { _decorator, Component, EventTarget, Input, input, KeyCode, Vec3, EventKeyboard, EventMouse, EventTouch, macro } from 'cc';
const { ccclass, property } = _decorator;

/**
 * InputManager - Handles all player input and abstracts control scheme
 */
@ccclass('InputManager')
export class InputManager extends Component {
    private static _instance: InputManager = null;
    
    // Input event targets
    public onMoveInput: EventTarget = new EventTarget();
    public onJumpInput: EventTarget = new EventTarget();
    public onAttackInput: EventTarget = new EventTarget();
    public onSkillInput: EventTarget = new EventTarget();
    public onBlockInput: EventTarget = new EventTarget();
    public onDodgeInput: EventTarget = new EventTarget();
    public onInteractInput: EventTarget = new EventTarget();
    public onMenuInput: EventTarget = new EventTarget();
    
    // Input state
    private _moveInput: Vec3 = new Vec3(0, 0, 0);
    private _isRunning: boolean = false;
    private _isBlocking: boolean = false;
    private _keysPressed: Set<number> = new Set();
    
    // Touch controls state
    private _touchStartPos: Vec3 = new Vec3();
    private _virtualJoystickActive: boolean = false;
    private _virtualJoystickCenter: Vec3 = new Vec3();
    private _virtualJoystickCurrent: Vec3 = new Vec3();
    private _joystickRadius: number = 50;
    
    // Camera forward direction for movement
    private _cameraForward: Vec3 = new Vec3(0, 0, 1);
    private _cameraRight: Vec3 = new Vec3(1, 0, 0);
    
    // Input configuration
    @property
    public keyboardEnabled: boolean = true;
    
    @property
    public touchEnabled: boolean = true;
    
    @property
    public mouseLookEnabled: boolean = true;
    
    @property
    public joystickSensitivity: number = 1.0;
    
    onLoad() {
        // Ensure this is a singleton
        if (InputManager._instance) {
            this.node.destroy();
            return;
        }
        
        InputManager._instance = this;
        this.setupInputEvents();
    }
    
    // Getters for the singleton instance
    public static get instance(): InputManager {
        return InputManager._instance;
    }
    
    private setupInputEvents() {
        // Keyboard input events
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
        
        // Mouse input events
        input.on(Input.EventType.MOUSE_DOWN, this.onMouseDown, this);
        input.on(Input.EventType.MOUSE_UP, this.onMouseUp, this);
        input.on(Input.EventType.MOUSE_MOVE, this.onMouseMove, this);
        
        // Touch input events
        input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.on(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
    }
    
    update() {
        this.processKeyboardMovement();
    }
    
    /**
     * Process keyboard input for movement
     */
    private processKeyboardMovement() {
        if (!this.keyboardEnabled) return;
        
        const moveInput = new Vec3(0, 0, 0);
        
        // Forward/Backward
        if (this._keysPressed.has(KeyCode.KEY_W) || this._keysPressed.has(KeyCode.ARROW_UP)) {
            moveInput.z = 1; // Forward
        } else if (this._keysPressed.has(KeyCode.KEY_S) || this._keysPressed.has(KeyCode.ARROW_DOWN)) {
            moveInput.z = -1; // Backward
        }
        
        // Left/Right
        if (this._keysPressed.has(KeyCode.KEY_A) || this._keysPressed.has(KeyCode.ARROW_LEFT)) {
            moveInput.x = -1; // Left
        } else if (this._keysPressed.has(KeyCode.KEY_D) || this._keysPressed.has(KeyCode.ARROW_RIGHT)) {
            moveInput.x = 1; // Right
        }
        
        // Sprint
        this._isRunning = this._keysPressed.has(KeyCode.SHIFT_LEFT);
        
        // If movement changed, normalize and apply camera rotation
        if (!Vec3.strictEquals(moveInput, this._moveInput)) {
            // Normalize if we have diagonal movement
            if (moveInput.length() > 1) {
                moveInput.normalize();
            }
            
            // Transform movement direction based on camera orientation
            const transformedMove = new Vec3();
            Vec3.scaleAndAdd(transformedMove, transformedMove, this._cameraForward, moveInput.z);
            Vec3.scaleAndAdd(transformedMove, transformedMove, this._cameraRight, moveInput.x);
            transformedMove.y = 0; // Ensure we're only moving horizontally
            
            if (transformedMove.length() > 0) {
                transformedMove.normalize();
            }
            
            this._moveInput = transformedMove;
            this.onMoveInput.emit(['move', this._moveInput]);
        }
    }
    
    /**
     * Keyboard key down handler
     */
    private onKeyDown(event: EventKeyboard) {
        if (!this.keyboardEnabled) return;
        
        const keyCode = event.keyCode;
        this._keysPressed.add(keyCode);
        
        // Handle special key presses
        switch (keyCode) {
            case KeyCode.SPACE:
                this.onJumpInput.emit(['jump']);
                break;
                
            case KeyCode.KEY_E:
                this.onInteractInput.emit(['interact']);
                break;
                
            case KeyCode.KEY_Q:
                this.onSkillInput.emit(['skill', 1]);
                break;
                
            case KeyCode.KEY_R:
                this.onSkillInput.emit(['skill', 2]);
                break;
                
            case KeyCode.KEY_F:
                this.onDodgeInput.emit(['dodge']);
                break;
                
            case KeyCode.ESCAPE:
                this.onMenuInput.emit(['menu']);
                break;
                
            case KeyCode.KEY_B:
                if (!this._isBlocking) {
                    this._isBlocking = true;
                    this.onBlockInput.emit(['block', true]);
                }
                break;
        }
    }
    
    /**
     * Keyboard key up handler
     */
    private onKeyUp(event: EventKeyboard) {
        if (!this.keyboardEnabled) return;
        
        const keyCode = event.keyCode;
        this._keysPressed.delete(keyCode);
        
        // Handle special key releases
        switch (keyCode) {
            case KeyCode.KEY_B:
                if (this._isBlocking) {
                    this._isBlocking = false;
                    this.onBlockInput.emit(['block', false]);
                }
                break;
        }
    }
    
    /**
     * Mouse button down handler
     */
    private onMouseDown(event: EventMouse) {
        if (!this.keyboardEnabled) return; // Use keyboard flag for mouse as well
        
        const button = event.getButton();
        
        // Left mouse button for attack
        if (button === EventMouse.BUTTON_LEFT) {
            this.onAttackInput.emit(['attack']);
        }
        
        // Right mouse button for block
        if (button === EventMouse.BUTTON_RIGHT) {
            this._isBlocking = true;
            this.onBlockInput.emit(['block', true]);
        }
    }
    
    /**
     * Mouse button up handler
     */
    private onMouseUp(event: EventMouse) {
        if (!this.keyboardEnabled) return;
        
        const button = event.getButton();
        
        // Right mouse button for block
        if (button === EventMouse.BUTTON_RIGHT) {
            this._isBlocking = false;
            this.onBlockInput.emit(['block', false]);
        }
    }
    
    /**
     * Mouse move handler
     */
    private onMouseMove(event: EventMouse) {
        // Used for camera rotation in CameraController
    }
    
    /**
     * Touch start handler
     */
    private onTouchStart(event: EventTouch) {
        if (!this.touchEnabled) return;
        
        const touchLocation = event.getLocation();
        const screenWidth = macro.DEVICE_WIDTH;
        
        // Virtual joystick on left side of screen
        if (touchLocation.x < screenWidth * 0.5) {
            this._virtualJoystickActive = true;
            this._virtualJoystickCenter.x = touchLocation.x;
            this._virtualJoystickCenter.y = touchLocation.y;
            this._virtualJoystickCurrent = this._virtualJoystickCenter.clone();
        } else {
            // Right side of screen for actions
            this.onAttackInput.emit(['attack']);
        }
    }
    
    /**
     * Touch move handler
     */
    private onTouchMove(event: EventTouch) {
        if (!this.touchEnabled || !this._virtualJoystickActive) return;
        
        const touchLocation = event.getLocation();
        
        // Update virtual joystick position
        this._virtualJoystickCurrent.x = touchLocation.x;
        this._virtualJoystickCurrent.y = touchLocation.y;
        
        // Calculate direction and distance
        const deltaX = this._virtualJoystickCurrent.x - this._virtualJoystickCenter.x;
        const deltaY = this._virtualJoystickCurrent.y - this._virtualJoystickCenter.y;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        
        if (distance > 0) {
            // Normalize and apply to movement
            let normalizedX = deltaX / distance;
            let normalizedY = deltaY / distance;
            
            // Clamp to circle
            const clamped = Math.min(distance, this._joystickRadius) / this._joystickRadius;
            normalizedX *= clamped;
            normalizedY *= clamped;
            
            // Convert to 3D movement vector
            const moveInput = new Vec3(-normalizedX, 0, -normalizedY);
            
            // Transform based on camera
            const transformedMove = new Vec3();
            Vec3.scaleAndAdd(transformedMove, transformedMove, this._cameraForward, moveInput.z);
            Vec3.scaleAndAdd(transformedMove, transformedMove, this._cameraRight, moveInput.x);
            transformedMove.y = 0;
            
            if (transformedMove.length() > 0) {
                transformedMove.normalize();
            }
            
            // Running if distance is close to max
            this._isRunning = (clamped > 0.8);
            
            this._moveInput = transformedMove;
            this.onMoveInput.emit(['move', this._moveInput]);
        }
    }
    
    /**
     * Touch end/cancel handler
     */
    private onTouchEnd(event: EventTouch) {
        if (!this.touchEnabled) return;
        
        // Check if this was the joystick touch
        const touchID = event.getID();
        const touchLocation = event.getLocation();
        const screenWidth = macro.DEVICE_WIDTH;
        
        // If left side of screen
        if (touchLocation.x < screenWidth * 0.5 && this._virtualJoystickActive) {
            this._virtualJoystickActive = false;
            this._moveInput = new Vec3(0, 0, 0);
            this.onMoveInput.emit(['move', this._moveInput]);
        }
    }
    
    /**
     * Set camera orientation vectors for movement transformation
     */
    public setCameraOrientation(forward: Vec3, right: Vec3) {
        // Only use the horizontal components
        this._cameraForward.x = forward.x;
        this._cameraForward.y = 0;
        this._cameraForward.z = forward.z;
        this._cameraForward.normalize();
        
        this._cameraRight.x = right.x;
        this._cameraRight.y = 0;
        this._cameraRight.z = right.z;
        this._cameraRight.normalize();
    }
    
    /**
     * Get running state
     */
    public get isRunning(): boolean {
        return this._isRunning;
    }
    
    /**
     * Get blocking state
     */
    public get isBlocking(): boolean {
        return this._isBlocking;
    }
    
    /**
     * Get current movement direction
     */
    public get moveDirection(): Vec3 {
        return this._moveInput;
    }
    
    onDestroy() {
        // Clean up event listeners
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
        input.off(Input.EventType.MOUSE_DOWN, this.onMouseDown, this);
        input.off(Input.EventType.MOUSE_UP, this.onMouseUp, this);
        input.off(Input.EventType.MOUSE_MOVE, this.onMouseMove, this);
        input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.off(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
    }
}