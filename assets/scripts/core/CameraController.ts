import { _decorator, Component, Node, Vec3, Camera, director, macro, MeshRenderer, geometry, PhysicsSystem } from 'cc';
const { ccclass, property } = _decorator;

/**
 * Third-Person Camera Controller for Legends Reforged
 * Features:
 * - Smooth follow mechanics
 * - Camera collision detection
 * - Dynamic angle control
 * - Zoom functionality
 * - Target locking
 */
@ccclass('CameraController')
export class CameraController extends Component {
    @property(Node)
    public target: Node = null;
    
    @property
    public distance: number = 5;
    
    @property
    public minDistance: number = 2;
    
    @property
    public maxDistance: number = 10;
    
    @property
    public smoothFactor: number = 5;
    
    @property
    public rotationSensitivity: number = 2;
    
    @property
    public verticalAngle: number = 20;
    
    @property
    public minVerticalAngle: number = -30;
    
    @property
    public maxVerticalAngle: number = 80;
    
    @property
    public horizontalAngle: number = 0;
    
    @property
    public collisionLayers: number = 1; // Default to layer 0
    
    @property
    public wallDetectionRadius: number = 0.2;
    
    @property(Camera)
    public camera: Camera = null;
    
    // Internal state
    private _currentDistance: number;
    private _targetPosition: Vec3 = new Vec3();
    private _cameraPosition: Vec3 = new Vec3();
    private _isOrbiting: boolean = false;
    private _isColliding: boolean = false;
    private _ray: geometry.Ray = new geometry.Ray();
    
    // For mouse/touch control
    private _lastTouchX: number = 0;
    private _lastTouchY: number = 0;
    private _isDragging: boolean = false;
    
    onLoad() {
        // Initialize camera properties
        if (!this.camera) {
            this.camera = this.getComponent(Camera);
        }
        
        this._currentDistance = this.distance;
        
        // Set up input events
        this.setupInputEvents();
    }
    
    private setupInputEvents() {
        // Mouse events for camera rotation
        const canvas = director.getScene().getComponentInChildren(cc.Canvas).node;
        
        canvas.on(Node.EventType.MOUSE_DOWN, this.onMouseDown, this);
        canvas.on(Node.EventType.MOUSE_MOVE, this.onMouseMove, this);
        canvas.on(Node.EventType.MOUSE_UP, this.onMouseUp, this);
        canvas.on(Node.EventType.MOUSE_WHEEL, this.onMouseWheel, this);
        
        // Touch events for mobile
        canvas.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        canvas.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        canvas.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
    }
    
    update(dt: number) {
        if (!this.target) return;
        
        this.updateCameraPosition(dt);
    }
    
    private updateCameraPosition(dt: number) {
        // Get the target's position
        this.target.getWorldPosition(this._targetPosition);
        
        // Apply a vertical offset to focus on character's upper body rather than feet
        this._targetPosition.y += 1.5; // Adjust based on character height
        
        // Calculate the desired camera position based on angles and distance
        const vertRad = macro.DEGREES_TO_RADIANS * this.verticalAngle;
        const horzRad = macro.DEGREES_TO_RADIANS * this.horizontalAngle;
        
        // Calculate position using spherical coordinates
        const camX = this._targetPosition.x + this._currentDistance * Math.sin(horzRad) * Math.cos(vertRad);
        const camY = this._targetPosition.y + this._currentDistance * Math.sin(vertRad);
        const camZ = this._targetPosition.z + this._currentDistance * Math.cos(horzRad) * Math.cos(vertRad);
        
        this._cameraPosition.set(camX, camY, camZ);
        
        // Perform collision detection with the environment
        this.handleCameraCollision();
        
        // Smoothly move camera to the calculated position
        const currentPos = this.node.getWorldPosition(new Vec3());
        const smoothPos = new Vec3(
            currentPos.x + (this._cameraPosition.x - currentPos.x) * dt * this.smoothFactor,
            currentPos.y + (this._cameraPosition.y - currentPos.y) * dt * this.smoothFactor,
            currentPos.z + (this._cameraPosition.z - currentPos.z) * dt * this.smoothFactor
        );
        
        this.node.setWorldPosition(smoothPos);
        
        // Make camera look at the target
        this.node.lookAt(this._targetPosition);
    }
    
    private handleCameraCollision() {
        // Create a ray from target to camera
        this._ray.o = this._targetPosition.clone();
        
        const dir = new Vec3();
        Vec3.subtract(dir, this._cameraPosition, this._targetPosition);
        dir.normalize();
        this._ray.d = dir;
        
        // Check for obstacles between target and camera
        const result = PhysicsSystem.instance.raycastClosest(
            this._ray,
            this.collisionLayers,
            this._currentDistance,
            true
        );
        
        if (result) {
            // An obstacle was hit, adjust the camera position
            this._isColliding = true;
            
            // Set camera position to hit point minus a small offset to avoid clipping
            const hitPoint = result.hitPoint;
            const offset = 0.2; // Small offset to avoid clipping
            
            // Calculate the new position slightly in front of the hit point
            const newDist = Vec3.distance(this._targetPosition, hitPoint) - offset;
            if (newDist > this.minDistance) {
                this._currentDistance = newDist;
            } else {
                this._currentDistance = this.minDistance;
            }
        } else {
            // No obstacle, gradually return to desired distance
            this._isColliding = false;
            this._currentDistance += (this.distance - this._currentDistance) * 0.1;
        }
    }
    
    // Input event handlers
    private onMouseDown(event) {
        if (event.getButton() === 2) { // Right mouse button
            this._isDragging = true;
            this._lastTouchX = event.getLocationX();
            this._lastTouchY = event.getLocationY();
        }
    }
    
    private onMouseMove(event) {
        if (this._isDragging) {
            const deltaX = event.getLocationX() - this._lastTouchX;
            const deltaY = event.getLocationY() - this._lastTouchY;
            
            this.horizontalAngle -= deltaX * this.rotationSensitivity * 0.1;
            this.verticalAngle += deltaY * this.rotationSensitivity * 0.1;
            
            // Clamp vertical angle to avoid camera flipping
            this.verticalAngle = Math.min(this.maxVerticalAngle, Math.max(this.minVerticalAngle, this.verticalAngle));
            
            this._lastTouchX = event.getLocationX();
            this._lastTouchY = event.getLocationY();
        }
    }
    
    private onMouseUp(event) {
        if (event.getButton() === 2) { // Right mouse button
            this._isDragging = false;
        }
    }
    
    private onMouseWheel(event) {
        const scrollY = event.getScrollY();
        this.distance -= scrollY * 0.1;
        this.distance = Math.min(this.maxDistance, Math.max(this.minDistance, this.distance));
    }
    
    private onTouchStart(event) {
        // Only handle camera rotation with two finger touch
        if (event.getTouches().length >= 2) {
            this._isDragging = true;
            const touch = event.getTouches()[0];
            this._lastTouchX = touch.getLocationX();
            this._lastTouchY = touch.getLocationY();
        }
    }
    
    private onTouchMove(event) {
        // For camera rotation with two fingers
        if (this._isDragging && event.getTouches().length >= 2) {
            const touch = event.getTouches()[0];
            const deltaX = touch.getLocationX() - this._lastTouchX;
            const deltaY = touch.getLocationY() - this._lastTouchY;
            
            this.horizontalAngle -= deltaX * this.rotationSensitivity * 0.1;
            this.verticalAngle += deltaY * this.rotationSensitivity * 0.1;
            
            // Clamp vertical angle to avoid camera flipping
            this.verticalAngle = Math.min(this.maxVerticalAngle, Math.max(this.minVerticalAngle, this.verticalAngle));
            
            this._lastTouchX = touch.getLocationX();
            this._lastTouchY = touch.getLocationY();
        }
        
        // For pinch-to-zoom
        if (event.getTouches().length >= 2) {
            const touch1 = event.getTouches()[0];
            const touch2 = event.getTouches()[1];
            
            const dist = Vec3.distance(
                new Vec3(touch1.getLocationX(), touch1.getLocationY(), 0),
                new Vec3(touch2.getLocationX(), touch2.getLocationY(), 0)
            );
            
            const prevTouch1 = touch1.getPreviousLocation();
            const prevTouch2 = touch2.getPreviousLocation();
            
            const prevDist = Vec3.distance(
                new Vec3(prevTouch1.x, prevTouch1.y, 0),
                new Vec3(prevTouch2.x, prevTouch2.y, 0)
            );
            
            const factor = (prevDist - dist) * 0.01;
            this.distance += factor;
            this.distance = Math.min(this.maxDistance, Math.max(this.minDistance, this.distance));
        }
    }
    
    private onTouchEnd(event) {
        // If less than two fingers, stop dragging
        if (event.getTouches().length < 2) {
            this._isDragging = false;
        }
    }
    
    // Public methods for external control
    public setTarget(target: Node): void {
        this.target = target;
    }
    
    public setDistance(distance: number): void {
        this.distance = Math.min(this.maxDistance, Math.max(this.minDistance, distance));
    }
    
    public setAngles(horizontal: number, vertical: number): void {
        this.horizontalAngle = horizontal;
        this.verticalAngle = Math.min(this.maxVerticalAngle, Math.max(this.minVerticalAngle, vertical));
    }
    
    public focusOnTarget(duration: number = 1.0): void {
        // Animate camera to focus on target
        const startPos = this.node.getWorldPosition(new Vec3());
        const startRot = this.node.getWorldRotation();
        
        // TODO: Implement smooth transition to target focus
    }
}