import { _decorator, Component, Node, Button, Label, ScrollView, Prefab, instantiate, UITransform, Vec3, Color, Sprite, Layout, tween } from 'cc';
import { GameManager } from '../core/GameManager';
import { EventBus } from '../core/EventBus';
import { Item, ItemType, ItemRarity } from '../crafting/ItemSystem';
const { ccclass, property } = _decorator;

/**
 * InventoryUI - Manages the player's inventory interface
 */
@ccclass('InventoryUI')
export class InventoryUI extends Component {
    // Main panels
    @property(Node)
    public inventoryPanel: Node = null;
    
    @property(Node)
    public equipmentPanel: Node = null;
    
    @property(Node)
    public itemDetailPanel: Node = null;
    
    // Tab buttons
    @property(Button)
    public allItemsButton: Button = null;
    
    @property(Button)
    public weaponsButton: Button = null;
    
    @property(Button)
    public armorButton: Button = null;
    
    @property(Button)
    public consumablesButton: Button = null;
    
    @property(Button)
    public materialsButton: Button = null;
    
    @property(Button)
    public questItemsButton: Button = null;
    
    // Inventory grid
    @property(ScrollView)
    public itemScrollView: ScrollView = null;
    
    @property(Node)
    public itemContainer: Node = null;
    
    @property(Prefab)
    public itemSlotPrefab: Prefab = null;
    
    // Equipment slots
    @property(Node)
    public headSlot: Node = null;
    
    @property(Node)
    public chestSlot: Node = null;
    
    @property(Node)
    public handsSlot: Node = null;
    
    @property(Node)
    public legsSlot: Node = null;
    
    @property(Node)
    public feetSlot: Node = null;
    
    @property(Node)
    public mainHandSlot: Node = null;
    
    @property(Node)
    public offHandSlot: Node = null;
    
    @property(Node)
    public accessory1Slot: Node = null;
    
    @property(Node)
    public accessory2Slot: Node = null;
    
    // Item details
    @property(Label)
    public itemNameLabel: Label = null;
    
    @property(Label)
    public itemTypeLabel: Label = null;
    
    @property(Label)
    public itemRarityLabel: Label = null;
    
    @property(Label)
    public itemStatsLabel: Label = null;
    
    @property(Label)
    public itemDescriptionLabel: Label = null;
    
    @property(Button)
    public useButton: Button = null;
    
    @property(Button)
    public equipButton: Button = null;
    
    @property(Button)
    public dropButton: Button = null;
    
    // Other UI elements
    @property(Label)
    public goldLabel: Label = null;
    
    @property(Label)
    public weightLabel: Label = null;
    
    @property(Label)
    public capacityLabel: Label = null;
    
    @property(Button)
    public sortButton: Button = null;
    
    @property(Button)
    public closeButton: Button = null;
    
    // Internal state
    private _currentFilter: ItemType = null;
    private _itemSlots: Node[] = [];
    private _selectedItem: Item = null;
    private _selectedItemSlot: Node = null;
    private _equipmentSlots: Map<string, Node> = new Map();
    private _draggedItem: Node = null;
    private _isDragging: boolean = false;
    
    onLoad() {
        this.setupEquipmentSlots();
        this.setupEventListeners();
    }
    
    start() {
        // Hide item details initially
        if (this.itemDetailPanel) {
            this.itemDetailPanel.active = false;
        }
        
        // Set initial filter to show all items
        this._currentFilter = null;
        this.updateFilterButtonHighlight();
        
        // Update inventory display
        this.refreshInventory();
        
        // Update equipment display
        this.refreshEquipment();
    }
    
    /**
     * Map equipment slot names to their nodes
     */
    private setupEquipmentSlots() {
        this._equipmentSlots.set('head', this.headSlot);
        this._equipmentSlots.set('chest', this.chestSlot);
        this._equipmentSlots.set('hands', this.handsSlot);
        this._equipmentSlots.set('legs', this.legsSlot);
        this._equipmentSlots.set('feet', this.feetSlot);
        this._equipmentSlots.set('mainHand', this.mainHandSlot);
        this._equipmentSlots.set('offHand', this.offHandSlot);
        this._equipmentSlots.set('accessory1', this.accessory1Slot);
        this._equipmentSlots.set('accessory2', this.accessory2Slot);
    }
    
    /**
     * Set up UI event listeners
     */
    private setupEventListeners() {
        // Tab buttons
        if (this.allItemsButton) {
            this.allItemsButton.node.on(Button.EventType.CLICK, () => {
                this.setFilter(null);
            }, this);
        }
        
        if (this.weaponsButton) {
            this.weaponsButton.node.on(Button.EventType.CLICK, () => {
                this.setFilter(ItemType.WEAPON);
            }, this);
        }
        
        if (this.armorButton) {
            this.armorButton.node.on(Button.EventType.CLICK, () => {
                this.setFilter(ItemType.ARMOR);
            }, this);
        }
        
        if (this.consumablesButton) {
            this.consumablesButton.node.on(Button.EventType.CLICK, () => {
                this.setFilter(ItemType.CONSUMABLE);
            }, this);
        }
        
        if (this.materialsButton) {
            this.materialsButton.node.on(Button.EventType.CLICK, () => {
                this.setFilter(ItemType.MATERIAL);
            }, this);
        }
        
        if (this.questItemsButton) {
            this.questItemsButton.node.on(Button.EventType.CLICK, () => {
                this.setFilter(ItemType.QUEST);
            }, this);
        }
        
        // Item action buttons
        if (this.useButton) {
            this.useButton.node.on(Button.EventType.CLICK, this.onUseButtonClicked, this);
        }
        
        if (this.equipButton) {
            this.equipButton.node.on(Button.EventType.CLICK, this.onEquipButtonClicked, this);
        }
        
        if (this.dropButton) {
            this.dropButton.node.on(Button.EventType.CLICK, this.onDropButtonClicked, this);
        }
        
        // Sort button
        if (this.sortButton) {
            this.sortButton.node.on(Button.EventType.CLICK, this.sortInventory, this);
        }
        
        // Close button
        if (this.closeButton) {
            this.closeButton.node.on(Button.EventType.CLICK, this.close, this);
        }
        
        // Listen for inventory changes
        EventBus.instance.on('inventory:updated', this.refreshInventory, this);
        EventBus.instance.on('equipment:updated', this.refreshEquipment, this);
        EventBus.instance.on('inventory:itemAdded', this.onItemAdded, this);
        EventBus.instance.on('inventory:itemRemoved', this.onItemRemoved, this);
        EventBus.instance.on('gold:updated', this.updateGold, this);
    }
    
    /**
     * Set the current item filter
     */
    private setFilter(itemType: ItemType) {
        this._currentFilter = itemType;
        this.updateFilterButtonHighlight();
        this.refreshInventory();
    }
    
    /**
     * Update the filter button highlights
     */
    private updateFilterButtonHighlight() {
        // Define all filter buttons and their corresponding types
        const filterButtons = [
            { button: this.allItemsButton, type: null },
            { button: this.weaponsButton, type: ItemType.WEAPON },
            { button: this.armorButton, type: ItemType.ARMOR },
            { button: this.consumablesButton, type: ItemType.CONSUMABLE },
            { button: this.materialsButton, type: ItemType.MATERIAL },
            { button: this.questItemsButton, type: ItemType.QUEST }
        ];
        
        // Highlight the active filter button
        for (const { button, type } of filterButtons) {
            if (button) {
                const isSelected = (type === this._currentFilter);
                
                // Update button appearance
                const sprite = button.getComponent(Sprite);
                if (sprite) {
                    sprite.color = isSelected ? new Color(255, 255, 255, 255) : new Color(200, 200, 200, 200);
                }
                
                // Add indicator for selected tab
                const indicator = button.node.getChildByName('Indicator');
                if (indicator) {
                    indicator.active = isSelected;
                }
            }
        }
    }
    
    /**
     * Refresh the inventory display
     */
    private refreshInventory() {
        // Clear existing item slots
        this.clearItemSlots();
        
        // Get player inventory data
        const inventoryData = GameManager.instance.getInventory();
        if (!inventoryData || !this.itemContainer || !this.itemSlotPrefab) {
            return;
        }
        
        // Filter items based on current filter
        const items = this._currentFilter !== null
            ? inventoryData.items.filter(item => item.type === this._currentFilter)
            : inventoryData.items;
        
        // Create item slots
        for (const item of items) {
            this.createItemSlot(item);
        }
        
        // Update capacity label
        this.updateCapacityLabel(inventoryData.weight, inventoryData.capacity);
    }
    
    /**
     * Clear all item slots
     */
    private clearItemSlots() {
        for (const slot of this._itemSlots) {
            slot.destroy();
        }
        this._itemSlots = [];
    }
    
    /**
     * Create an item slot with the given item
     */
    private createItemSlot(item: Item) {
        if (!this.itemContainer || !this.itemSlotPrefab) return;
        
        // Instantiate the item slot prefab
        const itemSlot = instantiate(this.itemSlotPrefab);
        this.itemContainer.addChild(itemSlot);
        
        // Store the item reference
        itemSlot['itemData'] = item;
        
        // Set up the item slot display
        const iconSprite = itemSlot.getChildByName('Icon')?.getComponent(Sprite);
        const nameLabel = itemSlot.getChildByName('NameLabel')?.getComponent(Label);
        const countLabel = itemSlot.getChildByName('CountLabel')?.getComponent(Label);
        const frame = itemSlot.getChildByName('Frame')?.getComponent(Sprite);
        
        if (iconSprite) {
            // TODO: Set item icon based on item.iconId
            // For now, use a default color based on item type
            switch (item.type) {
                case ItemType.WEAPON:
                    iconSprite.color = new Color(255, 0, 0, 255);
                    break;
                case ItemType.ARMOR:
                    iconSprite.color = new Color(0, 0, 255, 255);
                    break;
                case ItemType.CONSUMABLE:
                    iconSprite.color = new Color(0, 255, 0, 255);
                    break;
                case ItemType.MATERIAL:
                    iconSprite.color = new Color(255, 255, 0, 255);
                    break;
                case ItemType.QUEST:
                    iconSprite.color = new Color(255, 0, 255, 255);
                    break;
                default:
                    iconSprite.color = new Color(200, 200, 200, 255);
                    break;
            }
        }
        
        if (nameLabel) {
            nameLabel.string = item.name;
        }
        
        if (countLabel) {
            countLabel.string = item.stackable && item.count > 1 ? item.count.toString() : '';
        }
        
        if (frame) {
            // Color the frame based on item rarity
            switch (item.rarity) {
                case ItemRarity.COMMON:
                    frame.color = new Color(200, 200, 200, 255); // Gray
                    break;
                case ItemRarity.UNCOMMON:
                    frame.color = new Color(30, 255, 30, 255); // Green
                    break;
                case ItemRarity.RARE:
                    frame.color = new Color(30, 144, 255, 255); // Blue
                    break;
                case ItemRarity.EPIC:
                    frame.color = new Color(147, 112, 219, 255); // Purple
                    break;
                case ItemRarity.LEGENDARY:
                    frame.color = new Color(255, 165, 0, 255); // Orange
                    break;
            }
        }
        
        // Set up click event
        itemSlot.on(Node.EventType.TOUCH_END, () => {
            this.selectItem(itemSlot);
        });
        
        // Set up drag and drop
        this.setupDragAndDrop(itemSlot);
        
        // Add to tracked slots
        this._itemSlots.push(itemSlot);
    }
    
    /**
     * Set up drag and drop for an item slot
     */
    private setupDragAndDrop(itemSlot: Node) {
        // Touch start - begin drag
        itemSlot.on(Node.EventType.TOUCH_START, (event) => {
            // Don't start drag immediately to allow for regular taps
            this._draggedItem = itemSlot;
            
            // Use a small delay before starting drag
            this.scheduleOnce(() => {
                if (this._draggedItem === itemSlot) {
                    this._isDragging = true;
                    this.selectItem(itemSlot); // Select the item being dragged
                    
                    // Visual feedback for dragging
                    itemSlot.opacity = 180;
                    // Move to front layer
                    const originalZIndex = itemSlot.position.z;
                    itemSlot.position = new Vec3(itemSlot.position.x, itemSlot.position.y, 999);
                    itemSlot['originalZIndex'] = originalZIndex;
                    
                    // Show "Drop to equip" indicators on valid equipment slots
                    this.showEquipmentHighlights(itemSlot['itemData']);
                }
            }, 0.1);
        });
        
        // Touch move - update position
        itemSlot.on(Node.EventType.TOUCH_MOVE, (event) => {
            if (this._isDragging && this._draggedItem === itemSlot) {
                const location = event.getLocation();
                const ui = this.node.getComponent(UITransform);
                
                if (ui) {
                    const localPos = ui.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0));
                    itemSlot.position = new Vec3(localPos.x, localPos.y, itemSlot.position.z);
                }
            }
        });
        
        // Touch end - complete drag
        itemSlot.on(Node.EventType.TOUCH_END, (event) => {
            if (this._isDragging && this._draggedItem === itemSlot) {
                this._isDragging = false;
                
                // Check if dropped on equipment slot
                const dropResult = this.checkEquipmentSlotDrop(event, itemSlot['itemData']);
                
                // Reset position and appearance if not equipped
                if (!dropResult) {
                    this.resetDraggedItemPosition(itemSlot);
                }
                
                // Hide equipment highlights
                this.hideEquipmentHighlights();
            }
            
            // Clear drag state
            this._draggedItem = null;
        });
        
        // Touch cancel - abort drag
        itemSlot.on(Node.EventType.TOUCH_CANCEL, () => {
            if (this._isDragging && this._draggedItem === itemSlot) {
                this._isDragging = false;
                this.resetDraggedItemPosition(itemSlot);
                this.hideEquipmentHighlights();
            }
            
            // Clear drag state
            this._draggedItem = null;
        });
    }
    
    /**
     * Reset the position and appearance of a dragged item
     */
    private resetDraggedItemPosition(itemSlot: Node) {
        // Animate back to original position
        tween(itemSlot)
            .to(0.2, { 
                position: new Vec3(itemSlot.position.x, itemSlot.position.y, itemSlot['originalZIndex'] || 0),
                opacity: 255
            }, { easing: 'backOut' })
            .start();
    }
    
    /**
     * Show highlights on equipment slots that can accept the dragged item
     */
    private showEquipmentHighlights(item: Item) {
        if (!item || item.type !== ItemType.WEAPON && item.type !== ItemType.ARMOR) {
            return;
        }
        
        // Determine which slots can accept this item
        let validSlots: string[] = [];
        
        if (item.type === ItemType.WEAPON) {
            if (item.subType === 'oneHanded') {
                validSlots = ['mainHand', 'offHand'];
            } else if (item.subType === 'twoHanded') {
                validSlots = ['mainHand'];
            } else if (item.subType === 'shield') {
                validSlots = ['offHand'];
            }
        } else if (item.type === ItemType.ARMOR) {
            switch (item.subType) {
                case 'head': validSlots = ['head']; break;
                case 'chest': validSlots = ['chest']; break;
                case 'hands': validSlots = ['hands']; break;
                case 'legs': validSlots = ['legs']; break;
                case 'feet': validSlots = ['feet']; break;
                case 'accessory': validSlots = ['accessory1', 'accessory2']; break;
            }
        }
        
        // Highlight valid slots
        for (const slotName of validSlots) {
            const slot = this._equipmentSlots.get(slotName);
            if (slot) {
                const highlight = slot.getChildByName('Highlight');
                if (highlight) {
                    highlight.active = true;
                    
                    // Pulse animation for the highlight
                    tween(highlight)
                        .to(0.5, { opacity: 128 })
                        .to(0.5, { opacity: 255 })
                        .union()
                        .repeatForever()
                        .start();
                }
            }
        }
    }
    
    /**
     * Hide all equipment slot highlights
     */
    private hideEquipmentHighlights() {
        for (const slot of this._equipmentSlots.values()) {
            if (slot) {
                const highlight = slot.getChildByName('Highlight');
                if (highlight) {
                    highlight.active = false;
                    // Stop any running animations
                    tween(highlight).stop();
                }
            }
        }
    }
    
    /**
     * Check if an item was dropped on a compatible equipment slot
     */
    private checkEquipmentSlotDrop(event: any, item: Item): boolean {
        if (!item || (item.type !== ItemType.WEAPON && item.type !== ItemType.ARMOR)) {
            return false;
        }
        
        const location = event.getLocation();
        
        // Determine which slots can accept this item
        let validSlots: string[] = [];
        
        if (item.type === ItemType.WEAPON) {
            if (item.subType === 'oneHanded') {
                validSlots = ['mainHand', 'offHand'];
            } else if (item.subType === 'twoHanded') {
                validSlots = ['mainHand'];
            } else if (item.subType === 'shield') {
                validSlots = ['offHand'];
            }
        } else if (item.type === ItemType.ARMOR) {
            switch (item.subType) {
                case 'head': validSlots = ['head']; break;
                case 'chest': validSlots = ['chest']; break;
                case 'hands': validSlots = ['hands']; break;
                case 'legs': validSlots = ['legs']; break;
                case 'feet': validSlots = ['feet']; break;
                case 'accessory': validSlots = ['accessory1', 'accessory2']; break;
            }
        }
        
        // Check if dropped on a valid slot
        for (const slotName of validSlots) {
            const slot = this._equipmentSlots.get(slotName);
            if (slot) {
                const slotUITransform = slot.getComponent(UITransform);
                if (slotUITransform) {
                    // Convert touch location to local position relative to the slot
                    const localPos = slotUITransform.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0));
                    const slotSize = slotUITransform.contentSize;
                    
                    // Check if the touch is within the slot boundaries
                    if (
                        localPos.x >= -slotSize.width / 2 && 
                        localPos.x <= slotSize.width / 2 &&
                        localPos.y >= -slotSize.height / 2 && 
                        localPos.y <= slotSize.height / 2
                    ) {
                        // Equip the item to this slot
                        GameManager.instance.equipItem(item.id, slotName);
                        return true;
                    }
                }
            }
        }
        
        return false;
    }
    
    /**
     * Refresh the equipment display
     */
    private refreshEquipment() {
        const equipment = GameManager.instance.getEquipment();
        if (!equipment) return;
        
        // Update each equipment slot
        for (const [slotName, item] of Object.entries(equipment)) {
            const slotNode = this._equipmentSlots.get(slotName);
            if (slotNode) {
                const iconSprite = slotNode.getChildByName('Icon')?.getComponent(Sprite);
                const emptyIcon = slotNode.getChildByName('EmptyIcon');
                
                if (item) {
                    // Show equipped item
                    if (iconSprite) {
                        iconSprite.node.active = true;
                        
                        // TODO: Set item icon based on item.iconId
                        // For now, use a default color based on item type
                        if (item.type === ItemType.WEAPON) {
                            iconSprite.color = new Color(255, 0, 0, 255);
                        } else if (item.type === ItemType.ARMOR) {
                            iconSprite.color = new Color(0, 0, 255, 255);
                        }
                    }
                    
                    if (emptyIcon) {
                        emptyIcon.active = false;
                    }
                    
                    // Store the item reference
                    slotNode['itemData'] = item;
                    
                    // Set up click event
                    slotNode.off(Node.EventType.TOUCH_END);
                    slotNode.on(Node.EventType.TOUCH_END, () => {
                        this.selectEquippedItem(slotNode);
                    });
                } else {
                    // Show empty slot
                    if (iconSprite) {
                        iconSprite.node.active = false;
                    }
                    
                    if (emptyIcon) {
                        emptyIcon.active = true;
                    }
                    
                    // Clear item reference
                    slotNode['itemData'] = null;
                    
                    // Clear click event
                    slotNode.off(Node.EventType.TOUCH_END);
                }
            }
        }
        
        // Update player stats display if necessary
    }
    
    /**
     * Select an item from inventory
     */
    private selectItem(itemSlot: Node) {
        // Clear previous selection
        if (this._selectedItemSlot) {
            const prevFrame = this._selectedItemSlot.getChildByName('SelectionFrame');
            if (prevFrame) {
                prevFrame.active = false;
            }
        }
        
        // Set new selection
        this._selectedItem = itemSlot['itemData'];
        this._selectedItemSlot = itemSlot;
        
        // Show selection frame
        const frame = itemSlot.getChildByName('SelectionFrame');
        if (frame) {
            frame.active = true;
        }
        
        // Update item details
        this.updateItemDetails(this._selectedItem);
    }
    
    /**
     * Select an equipped item
     */
    private selectEquippedItem(slotNode: Node) {
        // Clear previous inventory selection
        if (this._selectedItemSlot) {
            const prevFrame = this._selectedItemSlot.getChildByName('SelectionFrame');
            if (prevFrame) {
                prevFrame.active = false;
            }
        }
        
        // Set new selection (equipment)
        this._selectedItem = slotNode['itemData'];
        this._selectedItemSlot = slotNode;
        
        // Show selection frame
        const frame = slotNode.getChildByName('SelectionFrame');
        if (frame) {
            frame.active = true;
        }
        
        // Update item details
        this.updateItemDetails(this._selectedItem, true);
    }
    
    /**
     * Update item details panel
     */
    private updateItemDetails(item: Item, isEquipped: boolean = false) {
        if (!item) {
            // Hide details panel if no item selected
            if (this.itemDetailPanel) {
                this.itemDetailPanel.active = false;
            }
            return;
        }
        
        // Show details panel
        if (this.itemDetailPanel) {
            this.itemDetailPanel.active = true;
        }
        
        // Set item details
        if (this.itemNameLabel) {
            this.itemNameLabel.string = item.name;
            
            // Color name by rarity
            switch (item.rarity) {
                case ItemRarity.COMMON:
                    this.itemNameLabel.color = new Color(200, 200, 200, 255); // Gray
                    break;
                case ItemRarity.UNCOMMON:
                    this.itemNameLabel.color = new Color(30, 255, 30, 255); // Green
                    break;
                case ItemRarity.RARE:
                    this.itemNameLabel.color = new Color(30, 144, 255, 255); // Blue
                    break;
                case ItemRarity.EPIC:
                    this.itemNameLabel.color = new Color(147, 112, 219, 255); // Purple
                    break;
                case ItemRarity.LEGENDARY:
                    this.itemNameLabel.color = new Color(255, 165, 0, 255); // Orange
                    break;
            }
        }
        
        if (this.itemTypeLabel) {
            let typeText = '';
            switch (item.type) {
                case ItemType.WEAPON:
                    typeText = `Weapon (${item.subType || 'Unknown'})`;
                    break;
                case ItemType.ARMOR:
                    typeText = `Armor (${item.subType || 'Unknown'})`;
                    break;
                case ItemType.CONSUMABLE:
                    typeText = 'Consumable';
                    break;
                case ItemType.MATERIAL:
                    typeText = 'Crafting Material';
                    break;
                case ItemType.QUEST:
                    typeText = 'Quest Item';
                    break;
                default:
                    typeText = 'Unknown Type';
                    break;
            }
            this.itemTypeLabel.string = typeText;
        }
        
        if (this.itemRarityLabel) {
            let rarityText = '';
            switch (item.rarity) {
                case ItemRarity.COMMON:
                    rarityText = 'Common';
                    break;
                case ItemRarity.UNCOMMON:
                    rarityText = 'Uncommon';
                    break;
                case ItemRarity.RARE:
                    rarityText = 'Rare';
                    break;
                case ItemRarity.EPIC:
                    rarityText = 'Epic';
                    break;
                case ItemRarity.LEGENDARY:
                    rarityText = 'Legendary';
                    break;
                default:
                    rarityText = 'Unknown';
                    break;
            }
            this.itemRarityLabel.string = rarityText;
        }
        
        if (this.itemStatsLabel) {
            let statsText = '';
            if (item.stats) {
                for (const [stat, value] of Object.entries(item.stats)) {
                    let statName = stat.charAt(0).toUpperCase() + stat.slice(1);
                    statsText += `${statName}: ${value > 0 ? '+' : ''}${value}\n`;
                }
            }
            this.itemStatsLabel.string = statsText;
        }
        
        if (this.itemDescriptionLabel) {
            this.itemDescriptionLabel.string = item.description || 'No description available.';
        }
        
        // Update action buttons
        if (this.useButton) {
            // Only consumables can be used
            this.useButton.node.active = (item.type === ItemType.CONSUMABLE);
        }
        
        if (this.equipButton) {
            if (isEquipped) {
                this.equipButton.node.getComponentInChildren(Label).string = 'Unequip';
                this.equipButton.node.active = true;
            } else {
                this.equipButton.node.getComponentInChildren(Label).string = 'Equip';
                // Only weapons and armor can be equipped
                this.equipButton.node.active = (item.type === ItemType.WEAPON || item.type === ItemType.ARMOR);
            }
        }
        
        if (this.dropButton) {
            // Quest items can't be dropped
            this.dropButton.node.active = (item.type !== ItemType.QUEST);
        }
    }
    
    /**
     * Update inventory capacity display
     */
    private updateCapacityLabel(weight: number, capacity: number) {
        if (this.weightLabel) {
            this.weightLabel.string = `Weight: ${weight.toFixed(1)}`;
        }
        
        if (this.capacityLabel) {
            this.capacityLabel.string = `Capacity: ${weight.toFixed(1)} / ${capacity.toFixed(1)}`;
            
            // Change color if near capacity
            const ratio = weight / capacity;
            if (ratio >= 0.9) {
                this.capacityLabel.color = new Color(255, 0, 0, 255); // Red
            } else if (ratio >= 0.75) {
                this.capacityLabel.color = new Color(255, 255, 0, 255); // Yellow
            } else {
                this.capacityLabel.color = new Color(255, 255, 255, 255); // White
            }
        }
    }
    
    /**
     * Update gold amount display
     */
    private updateGold(amount: number) {
        if (this.goldLabel) {
            this.goldLabel.string = `Gold: ${amount}`;
        }
    }
    
    /**
     * Handle "Use" button click
     */
    private onUseButtonClicked() {
        if (!this._selectedItem || this._selectedItem.type !== ItemType.CONSUMABLE) {
            return;
        }
        
        GameManager.instance.useItem(this._selectedItem.id);
    }
    
    /**
     * Handle "Equip/Unequip" button click
     */
    private onEquipButtonClicked() {
        if (!this._selectedItem) {
            return;
        }
        
        // Check if the item is already equipped
        const equipment = GameManager.instance.getEquipment();
        for (const [slot, equippedItem] of Object.entries(equipment)) {
            if (equippedItem && equippedItem.id === this._selectedItem.id) {
                // Item is equipped, unequip it
                GameManager.instance.unequipItem(slot);
                return;
            }
        }
        
        // Item is not equipped, equip it to the appropriate slot
        if (this._selectedItem.type === ItemType.WEAPON) {
            const slot = this._selectedItem.subType === 'shield' ? 'offHand' : 'mainHand';
            GameManager.instance.equipItem(this._selectedItem.id, slot);
        } else if (this._selectedItem.type === ItemType.ARMOR && this._selectedItem.subType) {
            let slot = this._selectedItem.subType;
            if (slot === 'accessory') {
                // Check which accessory slot is empty
                const accessory1 = equipment['accessory1'];
                slot = accessory1 ? 'accessory2' : 'accessory1';
            }
            GameManager.instance.equipItem(this._selectedItem.id, slot);
        }
    }
    
    /**
     * Handle "Drop" button click
     */
    private onDropButtonClicked() {
        if (!this._selectedItem || this._selectedItem.type === ItemType.QUEST) {
            return;
        }
        
        GameManager.instance.dropItem(this._selectedItem.id);
    }
    
    /**
     * Sort inventory by various criteria
     */
    private sortInventory() {
        GameManager.instance.sortInventory();
    }
    
    /**
     * Handle new item added to inventory
     */
    private onItemAdded(item: Item) {
        // Show a brief animation for the new item
        this.refreshInventory();
        
        // Find the newly added item slot
        for (const slot of this._itemSlots) {
            if (slot['itemData'] && slot['itemData'].id === item.id) {
                // Highlight effect
                tween(slot)
                    .to(0.2, { scale: new Vec3(1.2, 1.2, 1.2) })
                    .to(0.2, { scale: new Vec3(1.0, 1.0, 1.0) })
                    .start();
                
                // Add a brief glow effect
                const glow = slot.getChildByName('Glow');
                if (glow) {
                    glow.active = true;
                    tween(glow)
                        .to(0.5, { opacity: 255 })
                        .to(0.5, { opacity: 0 })
                        .call(() => {
                            glow.active = false;
                        })
                        .start();
                }
                
                break;
            }
        }
    }
    
    /**
     * Handle item removed from inventory
     */
    private onItemRemoved(itemId: string) {
        // If the removed item was selected, clear selection
        if (this._selectedItem && this._selectedItem.id === itemId) {
            this._selectedItem = null;
            this._selectedItemSlot = null;
            
            // Hide details panel
            if (this.itemDetailPanel) {
                this.itemDetailPanel.active = false;
            }
        }
        
        // Refresh inventory
        this.refreshInventory();
    }
    
    /**
     * Close the inventory UI
     */
    public close() {
        // Clean up selections
        this._selectedItem = null;
        this._selectedItemSlot = null;
        
        // Hide the panel with animation
        tween(this.node)
            .to(0.3, { opacity: 0 })
            .call(() => {
                // Hide node
                this.node.active = false;
                // Reset opacity for next time
                this.node.opacity = 255;
                // Notify that inventory was closed
                EventBus.instance.emit('ui:inventoryClosed');
            })
            .start();
    }
    
    onDestroy() {
        // Clean up event listeners
        EventBus.instance.off('inventory:updated', this.refreshInventory, this);
        EventBus.instance.off('equipment:updated', this.refreshEquipment, this);
        EventBus.instance.off('inventory:itemAdded', this.onItemAdded, this);
        EventBus.instance.off('inventory:itemRemoved', this.onItemRemoved, this);
        EventBus.instance.off('gold:updated', this.updateGold, this);
    }
}