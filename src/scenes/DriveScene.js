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
      this.fuelText = this.add.text(config.width - 290, 24, '', {
        fontFamily: 'monospace', fontSize: '18px', color: '#fff9e9',
        backgroundColor: '#263f36cc', padding: { x: 12, y: 8 },
      }).setScrollFactor(0);
      this.updateFuelText();
    }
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
  }
}
