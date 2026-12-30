import Phaser from 'phaser';
import { buildPropTextures } from '@/game/art/propBuilder';
import { buildWorldTileTextures } from '@/game/art/tilesetBuilder';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    buildWorldTileTextures(this);
    buildPropTextures(this);
    this.scene.start('WorldScene');
  }
}
