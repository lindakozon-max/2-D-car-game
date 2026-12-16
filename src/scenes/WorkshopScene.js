import Phaser from 'phaser';
import { config } from '../config.js';
import { starterDesign } from '../vehicle/parts.js';
import { parkCar, nextCarName } from '../vehicle/garage.js';

// Workshop designs stay as plain data until DriveScene turns them into physics bodies.
export class WorkshopScene extends Phaser.Scene {
  constructor() { super('Workshop'); }

  createPartTextures() {
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    graphics.fillStyle(0x73c8d6).fillRoundedRect(2, 8, 36, 24, 5).lineStyle(3, 0x31535a).strokeRoundedRect(2, 8, 36, 24, 5);
    graphics.generateTexture('window', 40, 40);
    graphics.clear().fillStyle(0x9b4935).fillRoundedRect(5, 5, 30, 30, 5).fillStyle(0xd67a4c).fillRect(8, 8, 24, 9);
    graphics.generateTexture('seat', 40, 40);
    graphics.clear().fillStyle(0xfff0a3).fillCircle(20, 20, 15).lineStyle(3, 0x785b27).strokeCircle(20, 20, 15);
    graphics.generateTexture('light', 40, 40);
    graphics.destroy();
  }

  preload() {
    if (!this.textures.exists('frame')) this.load.image('frame', 'assets/frame.png');
    if (!this.textures.exists('wheel')) this.load.image('wheel', 'assets/wheel.png');
    if (!this.textures.exists('booster')) this.load.image('booster', 'assets/rocket-booster.png');
  }

  create() {
    this.cameras.main.setBackgroundColor('#eee8da');
    this.createPartTextures();
    this.design = (this.registry.get('design') ?? starterDesign).map(part => ({ ...part }));
    this.history = [this.cloneDesign(this.design)];
    this.historyIndex = 0;
    this.registry.set('design', this.design);
    this.selectedType = 'frame';
    this.partSprites = [];
    this.origin = { x: config.width / 2, y: config.height / 2 };

    const grid = this.add.graphics();
    const resize = ({ width, height }) => {
      const snapToGrid = value => Math.round(value / config.gridSize) * config.gridSize;
      this.origin = {
        x: snapToGrid(width / 2),
        y: snapToGrid(Math.min(config.height / 2, Math.max(config.gridSize * 2, height - 160))),
      };
      grid.clear().lineStyle(1, 0xd8d1c0);
      for (let x = 0; x < width; x += config.gridSize) grid.lineBetween(x, 0, x, height);
      for (let y = 0; y < height; y += config.gridSize) grid.lineBetween(0, y, width, y);
      this.renderDesign();
    };
    resize(this.scale.gameSize);
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => this.scale.off('resize', resize));

    this.add.text(24, 72, 'Choose a part, click the grid to place it, or click a part to delete it.', {
      fontFamily: 'system-ui, sans-serif', fontSize: '16px', color: '#263f36',
    });
    this.createPartButton('frame', 80, 104, 'Frame');
    this.createPartButton('wheel', 206, 104, 'Wheel');
    this.createPartButton('window', 332, 104, 'Window');
    this.createPartButton('seat', 458, 104, 'Seat');
    this.createPartButton('light', 584, 104, 'Light');
    this.createPartButton('booster', 710, 104, 'Rocket');
    this.createActionButton(836, 104, 'Undo', () => this.undo());
    this.createActionButton(962, 104, 'Redo', () => this.redo());
    this.createActionButton(1088, 104, 'Clear', () => this.clearDesign());
    this.createActionButton(80, 208, 'Park in Garage', () => this.parkCurrentDesign());
    this.statusText = this.add.text(24, 145, '', {
      fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: '#76553d',
    });
    this.errorText = this.add.text(24, 166, '', {
      fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: '#a43f32',
    });
    this.updateStatus();

    this.input.on('pointerdown', pointer => {
      if (pointer.y < 254) return;
      this.placePart(pointer);
    });
  }

  createPartButton(type, x, y, label) {
    const button = this.add.container(x, y);
    const background = this.add.rectangle(0, 0, 112, 42, 0xfff9e9).setStrokeStyle(1, 0x9b8b70);
    const icon = this.add.image(-35, 0, type).setDisplaySize(type === 'wheel' ? 30 : 34, type === 'wheel' ? 30 : 34);
    const text = this.add.text(-12, -9, label, { fontSize: '15px', color: '#263f36' });
    button.add([background, icon, text]);
    button.setSize(112, 42).setInteractive({ useHandCursor: true });
    button.on('pointerdown', (_pointer, _localX, _localY, event) => {
      event.stopPropagation();
      this.selectedType = type;
      this.updateStatus();
    });
  }

  createActionButton(x, y, label, action) {
    const button = this.add.container(x, y);
    const background = this.add.rectangle(0, 0, 112, 42, 0xfff9e9).setStrokeStyle(1, 0x9b8b70);
    const text = this.add.text(-28, -9, label, { fontSize: '15px', color: '#263f36' });
    button.add([background, text]);
    button.setSize(112, 42).setInteractive({ useHandCursor: true });
    button.on('pointerdown', (_pointer, _localX, _localY, event) => {
      event.stopPropagation();
      action();
    });
  }

  clearDesign() {
    if (this.design.length) this.updateDesign([]);
  }

  deletePart(index) {
    this.updateDesign(this.design.filter((_part, partIndex) => partIndex !== index));
  }

  cloneDesign(design) {
    return design.map(part => ({ ...part }));
  }

  updateDesign(design) {
    this.design = this.cloneDesign(design);
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(this.cloneDesign(this.design));
    if (this.history.length > 50) this.history.shift();
    this.historyIndex = this.history.length - 1;
    this.registry.set('design', this.cloneDesign(this.design));
    this.renderDesign();
    this.showValidationError('');
    this.updateStatus();
  }

  restoreHistory(index) {
    this.historyIndex = index;
    this.design = this.cloneDesign(this.history[index]);
    this.registry.set('design', this.cloneDesign(this.design));
    this.renderDesign();
    this.showValidationError('');
    this.updateStatus();
  }

  undo() {
    if (this.historyIndex > 0) this.restoreHistory(this.historyIndex - 1);
  }

  redo() {
    if (this.historyIndex < this.history.length - 1) this.restoreHistory(this.historyIndex + 1);
  }

  placePart(pointer) {
    const x = Math.floor((pointer.worldX - this.origin.x) / config.gridSize);
    const y = Math.floor((pointer.worldY - this.origin.y) / config.gridSize);
    if (Math.abs(x) > 12 || Math.abs(y) > 8) {
      this.statusText.setText('Click within the workshop grid.');
      return;
    }
    if (this.design.some(part => part.x === x && part.y === y)) {
      this.statusText.setText('That grid cell is already occupied.');
      return;
    }
    if (this.design.length >= 120) {
      this.showValidationError('The design already has 120 parts, the maximum.');
      return;
    }
    this.updateDesign([...this.design, { type: this.selectedType, x, y, rotation: 0 }]);
  }

  renderDesign() {
    if (!this.partSprites) return;
    this.partSprites.forEach(sprite => sprite.destroy());
    this.partSprites = this.design.map((part, index) => {
      const sprite = this.add.image(
        this.origin.x + (part.x + 0.5) * config.gridSize,
        this.origin.y + (part.y + 0.5) * config.gridSize,
        part.type,
      ).setDisplaySize(
        part.type === 'wheel' ? config.wheelRadius * 2.04 : config.gridSize,
        part.type === 'wheel' ? config.wheelRadius * 2.04 : config.gridSize,
      );
      sprite.setInteractive({ useHandCursor: true });
      sprite.on('pointerdown', (_pointer, _localX, _localY, event) => {
        event.stopPropagation();
        this.deletePart(index);
      });
      return sprite;
    });
  }

  updateStatus() {
    if (this.statusText) this.statusText.setText(`Selected: ${this.selectedType}. Parts: ${this.design.length}`);
  }

  showValidationError(message) {
    if (this.errorText) this.errorText.setText(message ? `Cannot open Drive: ${message}` : '');
  }

  parkCurrentDesign() {
    const name = window.prompt('Name this car:', nextCarName());
    if (name === null) return;
    const cleanName = name.trim() || `Car ${Date.now()}`;
    try {
      parkCar(cleanName, this.design);
      this.statusText.setText(`Parked "${cleanName}" in your garage.`);
    } catch {
      this.statusText.setText('Could not save this car. Browser storage may be full.');
    }
  }
}
