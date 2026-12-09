import Phaser from 'phaser';
import { config } from '../config.js';
import { starterDesign } from '../vehicle/parts.js';
import { createVehicle } from '../vehicle/createVehicle.js';
import { createTestTrack, trackWidth } from '../tracks/testTrack.js';
import { loadVehicleArt, createVehicleArt, updateVehicleArt } from '../vehicle/vehicleArt.js';

export class DriveScene extends Phaser.Scene {
  constructor() { super('Drive'); }

  preload() { loadVehicleArt(this); }

  create() {
    const background = this.add.image(0, 0, 'desert-background').setScrollFactor(0);
    // Keep the same visible world height on any window size, without stretching physics.
    const resize = ({ width, height }) => {
      const zoom = height / config.height;
      this.cameras.main.setZoom(zoom);
      background.setPosition(width / 2, height / 2).setDisplaySize(width / zoom, height / zoom);
    };
    resize(this.scale.gameSize);
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => this.scale.off('resize', resize));
    createTestTrack(this);
    this.vehicle = createVehicle(this, this.registry.get('design') ?? starterDesign);
    this.art = createVehicleArt(this, this.vehicle);
    this.fuelCapacity = Math.min(this.vehicle.boosterCount, 100) * 10;
    this.fuel = this.fuelCapacity;
    if (this.fuelCapacity) {
      this.fuelGauge = this.add.graphics().setScrollFactor(0);
      this.fuelGauge.setDepth(10);
      this.fuelText = this.add.text(config.width - 218, 27, '', {
        fontFamily: 'monospace', fontSize: '17px', color: '#fff9e9',
        backgroundColor: '#263f36cc', padding: { x: 10, y: 8 },
      }).setScrollFactor(0).setDepth(10);
      this.updateFuelText();
    }
    this.roadGraphics = this.add.graphics().setDepth(1);
    this.roadSegments = [];
    this.roadHint = this.add.text(18, 72, 'Drag on the ground to draw a road', {
      fontFamily: 'monospace', fontSize: '14px', color: '#fff9e9',
      backgroundColor: '#263f36cc', padding: { x: 9, y: 6 },
    }).setScrollFactor(0).setDepth(10);
    this.input.on('pointerdown', this.startRoadDrawing, this);
    this.input.on('pointermove', this.continueRoadDrawing, this);
    this.input.on('pointerup', this.finishRoadDrawing, this);
    this.events.once('shutdown', () => {
      this.input.off('pointerdown', this.startRoadDrawing, this);
      this.input.off('pointermove', this.continueRoadDrawing, this);
      this.input.off('pointerup', this.finishRoadDrawing, this);
    });
    this.keys = this.input.keyboard.addKeys({ left: 'A', right: 'D', arrowLeft: 'LEFT', arrowRight: 'RIGHT', brake: 'SPACE', reset: 'R' }, false);
    this.cameras.main.setBounds(0, -240, trackWidth, 840);
    updateVehicleArt(this.art, this.vehicle);
  }

  update(_time, delta) {
    const { Body } = Phaser.Physics.Matter.Matter;
    if (Phaser.Input.Keyboard.JustDown(this.keys.reset)) { this.scene.restart(); return; }
    const { chassis, wheels } = this.vehicle;
    const direction = Number(this.keys.right.isDown || this.keys.arrowRight.isDown)
      - Number(this.keys.left.isDown || this.keys.arrowLeft.isDown);
    const elapsed = Math.min(delta, 50) / 1000;
    const usingBoost = Boolean(direction && this.fuel > 0 && !this.keys.brake.isDown && this.fuelCapacity);
    if (usingBoost) this.fuel = Math.max(0, this.fuel - elapsed);
    else if (this.fuelCapacity) this.fuel = Math.min(this.fuelCapacity, this.fuel + elapsed * 0.1);
    const boostMultiplier = usingBoost ? Math.min(100, 1 + this.vehicle.boosterCount * 0.99) : 1;
    for (const wheel of wheels) {
      if (this.keys.brake.isDown) Body.setAngularVelocity(wheel, wheel.angularVelocity * config.brakeStrength);
      else if (direction) Body.setAngularVelocity(wheel, Phaser.Math.Clamp(
        wheel.angularVelocity + direction * config.motorAcceleration * boostMultiplier * Math.min(delta, 33) / 16.67,
        -config.maxWheelSpeed * boostMultiplier, config.maxWheelSpeed * boostMultiplier,
      ));
    }
    if (this.fuelText) this.updateFuelText(usingBoost);
    this.cameras.main.centerOn(chassis.position.x + 180, Math.min(350, chassis.position.y - 100));
    updateVehicleArt(this.art, this.vehicle);
  }

  updateFuelText(usingBoost = false) {
    const speed = Math.min(100, 1 + this.vehicle.boosterCount * 0.99);
    this.fuelText.setText(`ROCKET FUEL ${this.fuel.toFixed(1)} / ${this.fuelCapacity}s\n${usingBoost ? `${speed.toFixed(0)}x BOOST` : 'Release throttle to refuel'}`);
    const fillWidth = 48 * this.fuel / this.fuelCapacity;
    this.fuelGauge.clear();
    this.fuelGauge.fillStyle(0x263f36, 0.9).fillRoundedRect(config.width - 282, 24, 58, 42, 7);
    if (fillWidth > 0) this.fuelGauge.fillStyle(this.fuel / this.fuelCapacity < 0.2 ? 0xe45b3e : 0xe9bd50).fillRoundedRect(config.width - 277, 29, fillWidth, 32, 4);
    this.fuelGauge.lineStyle(3, 0xfff9e9).strokeRoundedRect(config.width - 282, 24, 58, 42, 7);
    this.fuelGauge.fillStyle(0xfff9e9).fillRect(config.width - 268, 18, 20, 6);
  }

  startRoadDrawing(pointer) {
    if (!pointer.leftButtonDown()) return;
    this.isDrawingRoad = true;
    this.roadPoints = [{ x: pointer.worldX, y: pointer.worldY }];
    this.drawRoadPreview();
  }

  continueRoadDrawing(pointer) {
    if (!this.isDrawingRoad || !pointer.isDown) return;
    const point = { x: pointer.worldX, y: pointer.worldY };
    const last = this.roadPoints[this.roadPoints.length - 1];
    if (Phaser.Math.Distance.Between(point.x, point.y, last.x, last.y) >= 16) {
      this.roadPoints.push(point);
      this.drawRoadPreview();
    }
  }

  finishRoadDrawing(pointer) {
    if (!this.isDrawingRoad) return;
    this.isDrawingRoad = false;
    const last = this.roadPoints[this.roadPoints.length - 1];
    const end = { x: pointer.worldX, y: pointer.worldY };
    if (Phaser.Math.Distance.Between(end.x, end.y, last.x, last.y) >= 8) this.roadPoints.push(end);
    for (let index = 1; index < this.roadPoints.length; index++) {
      const start = this.roadPoints[index - 1], finish = this.roadPoints[index];
      const length = Phaser.Math.Distance.Between(start.x, start.y, finish.x, finish.y);
      if (length < 8) continue;
      const angle = Phaser.Math.Angle.Between(start.x, start.y, finish.x, finish.y);
      this.matter.add.rectangle((start.x + finish.x) / 2, (start.y + finish.y) / 2, length + 18, 28, {
        isStatic: true, angle, friction: 0.9,
      });
      this.roadSegments.push({ start, finish });
    }
    this.roadPoints = [];
    this.drawRoadPreview();
  }

  drawRoadPreview() {
    this.roadGraphics.clear();
    this.roadGraphics.lineStyle(28, 0x987251, 1);
    for (const { start, finish } of this.roadSegments) this.roadGraphics.lineBetween(start.x, start.y, finish.x, finish.y);
    if (this.isDrawingRoad && this.roadPoints.length > 1) {
      this.roadGraphics.lineStyle(28, 0xe9bd50, 0.75);
      for (let index = 1; index < this.roadPoints.length; index++) {
        const start = this.roadPoints[index - 1], finish = this.roadPoints[index];
        this.roadGraphics.lineBetween(start.x, start.y, finish.x, finish.y);
      }
    }
  }
}
