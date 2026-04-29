import Phaser from 'phaser';
import { PersistenceSystem } from '../systems/Persistence';
import { GlobalSound } from '../systems/Sound';

export default class Shop extends Phaser.Scene {
    constructor() {
        super('Shop');
    }

    create() {
        const { width, height } = this.cameras.main;
        this.cameras.main.setPostPipeline('Glow');

        // Background
        this.add.image(width / 2, height / 2, 'background').setDisplaySize(width, height).setAlpha(0.2);

        this.add.text(width / 2, 80, 'FRAGMENT SHOP', {
            font: 'bold 40px Outfit',
            fill: '#ffffff',
            letterSpacing: 8
        }).setOrigin(0.5);

        this.fragmentText = this.add.text(width / 2, 140, `FRAGMENTS: ${this.registry.get('fragments')}`, {
            font: '20px Outfit',
            fill: '#00ccff'
        }).setOrigin(0.5);

        const items = [
            { id: 'echo_potion', name: 'ECHO POTION', price: 100, color: '#00ff66', desc: 'HEALS 50 HP TO TEAM' },
            { id: 'energy_shard', name: 'ENERGY SHARD', price: 150, color: '#00ccff', desc: 'RESTORES 40 ENERGY' },
            { id: 'void_bomb', name: 'VOID BOMB', price: 200, color: '#ff0000', desc: 'DEALS 30 DMG TO ENEMIES' }
        ];

        items.forEach((item, index) => {
            this.createShopItem(width / 2, 250 + index * 140, item);
        });

        const backBtn = this.add.text(width / 2, height - 50, 'BACK TO HUB', {
            font: 'bold 18px Outfit',
            fill: '#aaaaaa'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        
        backBtn.on('pointerdown', () => {
            GlobalSound.playClick();
            this.scene.start('MainMenu');
        });
    }

    createShopItem(x, y, item) {
        const container = this.add.container(x, y);
        
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.6);
        bg.fillRoundedRect(-180, -50, 360, 100, 15);
        bg.lineStyle(2, Phaser.Display.Color.HexStringToColor(item.color).color, 0.4);
        bg.strokeRoundedRect(-180, -50, 360, 100, 15);

        const name = this.add.text(-160, -25, item.name, {
            font: 'bold 18px Outfit',
            fill: '#ffffff'
        });

        const desc = this.add.text(-160, 5, item.desc, {
            font: '12px Outfit',
            fill: '#aaaaaa'
        });

        const priceTag = this.add.container(100, 0);
        const priceBg = this.add.graphics().fillStyle(0xffffff, 0.1).fillRoundedRect(-50, -20, 100, 40, 10);
        const priceText = this.add.text(0, 0, `${item.price} F`, {
            font: 'bold 16px Outfit',
            fill: '#00ccff'
        }).setOrigin(0.5);
        priceTag.add([priceBg, priceText]);

        container.add([bg, name, desc, priceTag]);
        container.setSize(360, 100).setInteractive({ useHandCursor: true });

        container.on('pointerdown', () => {
            const currentFragments = this.registry.get('fragments');
            if (currentFragments >= item.price) {
                PersistenceSystem.addFragments(this.game, -item.price);
                PersistenceSystem.addItem(this.game, item.id, 1);
                this.fragmentText.setText(`FRAGMENTS: ${this.registry.get('fragments')}`);
                GlobalSound.playClick();
                this.cameras.main.flash(200, 0, 204, 255, true);
                
                // Purchase Animation
                this.tweens.add({
                    targets: container,
                    scale: 0.95,
                    duration: 100,
                    yoyo: true
                });
            } else {
                // Not enough fragments
                this.cameras.main.shake(200, 0.01);
                this.tweens.add({
                    targets: this.fragmentText,
                    x: x + 10,
                    duration: 50,
                    yoyo: true,
                    repeat: 2
                });
            }
        });
    }
}
