import Phaser from 'phaser';
import { buildPropTextures } from '@/game/art/propBuilder';
import { buildWorldTileTextures } from '@/game/art/tilesetBuilder';
import { preloadAssetPacks } from '@/systems/assets';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    buildWorldTileTextures(this);
    buildPropTextures(this);

    let disposed = false;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      disposed = true;
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      disposed = true;
    });

    // Wait for pack-scoped PNG sprite sheets & JSON manifests before starting WorldScene
    void preloadAssetPacks().finally(() => {
      if (!disposed && this.sys?.isActive()) {
        this.scene.start('WorldScene');
      }
    });
  }
}
