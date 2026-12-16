import Phaser from 'phaser';
import { loadGarage, removeParkedCar } from '../vehicle/garage.js';

export class GarageScene extends Phaser.Scene {
  constructor() { super('Garage'); }

  create() {
    this.cameras.main.setBackgroundColor('#263440');
    const wall = this.add.graphics();
    wall.fillGradientStyle(0x536572, 0x536572, 0x273440, 0x273440, 1);
    wall.fillRect(0, 0, this.scale.width, this.scale.height);
    wall.fillStyle(0x18232d).fillRect(0, this.scale.height - 70, this.scale.width, 70);
    wall.lineStyle(4, 0xe9bd50).lineBetween(0, this.scale.height - 70, this.scale.width, this.scale.height - 70);
    for (let x = 20; x < this.scale.width; x += 90) wall.lineStyle(1, 0xffffff, 0.08).lineBetween(x, 0, x, this.scale.height - 70);

    this.add.text(28, 24, 'MY GARAGE', { fontFamily: 'system-ui, sans-serif', fontSize: '30px', fontStyle: 'bold', color: '#fff2c7' }).setScrollFactor(0).setDepth(10);
    this.add.text(30, 65, 'Your parked cars stay saved in this browser. Scroll to see them all.', {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#e5edf1',
    }).setScrollFactor(0).setDepth(10);
    this.renderCars();
    this.scale.on('resize', this.renderCars, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.renderCars, this));
  }

  renderCars() {
    this.cardObjects?.forEach(object => object.destroy());
    this.cardObjects = [];
    const cars = loadGarage();
    const width = Math.min(900, this.scale.width - 48);
    const left = (this.scale.width - width) / 2;
    const cardHeight = 142;
    const top = 112;
    this.cameras.main.setBounds(0, 0, this.scale.width, Math.max(this.scale.height, top + cars.length * (cardHeight + 12)));
    this.cameras.main.scrollY = 0;
    if (!cars.length) {
      this.cardObjects.push(this.add.text(left + 24, top + 24, 'Your garage is empty. Go to Workshop and choose “Park in Garage”.', {
        fontFamily: 'system-ui, sans-serif', fontSize: '19px', color: '#fff2c7',
      }));
      return;
    }
    cars.forEach((car, index) => {
      const y = top + index * (cardHeight + 12);
      const card = this.add.rectangle(this.scale.width / 2, y + cardHeight / 2, width, cardHeight, 0xe8e5da, 0.97).setStrokeStyle(2, 0xe9bd50);
      this.cardObjects.push(card);
      this.drawCarPreview(car.design, left + 24, y + 32);
      this.cardObjects.push(this.add.text(left + 250, y + 30, car.name, {
        fontFamily: 'system-ui, sans-serif', fontSize: '23px', fontStyle: 'bold', color: '#263f36',
      }));
      this.cardObjects.push(this.add.text(left + 250, y + 64, `${car.design.length} saved parts`, {
        fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#76553d',
      }));
      this.makeButton(left + width - 190, y + 40, 'Take to Workshop', 150, () => {
        this.registry.set('design', car.design.map(part => ({ ...part })));
        this.game.events.emit('open-workshop');
      });
      this.makeButton(left + width - 190, y + 88, 'Remove', 150, () => {
        removeParkedCar(car.id);
        this.renderCars();
      }, 0xa94435);
    });
  }

  drawCarPreview(design, x, y) {
    const frames = design.filter(part => part.type === 'frame');
    const minX = Math.min(...frames.map(part => part.x), 0);
    const maxX = Math.max(...frames.map(part => part.x), 0);
    const minY = Math.min(...frames.map(part => part.y), 0);
    const scale = Math.min(18, 170 / Math.max(1, maxX - minX + 1));
    const centerY = y + 42;
    for (const part of design) {
      const px = x + 80 + (part.x - (minX + maxX) / 2) * scale;
      const py = centerY + (part.y - minY) * scale;
      if (part.type === 'wheel') {
        const wheel = this.add.circle(px, py, scale * 0.48, 0x20252c).setStrokeStyle(2, 0xc3c7c9);
        this.cardObjects.push(wheel);
      } else if (part.type === 'frame') {
        this.cardObjects.push(this.add.rectangle(px, py, scale * 0.9, scale * 0.9, 0xe9bd50).setStrokeStyle(1, 0x76553d));
      } else if (part.type === 'booster') {
        this.cardObjects.push(this.add.triangle(px, py, 0, scale, scale / 2, 0, scale, scale, 0xd94b32));
      }
    }
  }

  makeButton(x, y, label, width, action, color = 0x31584d) {
    const background = this.add.rectangle(x + width / 2, y + 15, width, 34, color).setStrokeStyle(1, 0x18232d);
    const text = this.add.text(x + width / 2, y + 15, label, { fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#ffffff' }).setOrigin(0.5);
    background.setInteractive({ useHandCursor: true });
    background.on('pointerdown', action);
    this.cardObjects.push(background, text);
  }
}
