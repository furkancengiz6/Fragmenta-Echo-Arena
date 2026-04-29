import Phaser from 'phaser';
import { GlobalSound } from '../systems/Sound';

export default class ArenaSelect extends Phaser.Scene {
    constructor() {
        super('ArenaSelect');
    }

    create() {
        const { width, height } = this.cameras.main;
        this.cameras.main.setPostPipeline('Glow');

        this.add.text(width / 2, 80, 'SELECT YOUR ARENA', {
            font: 'bold 32px Outfit',
            fill: '#ffffff',
            letterSpacing: 4
        }).setOrigin(0.5);

        const arenas = [
            { id: 'background', name: 'DEEP VOID', color: '#9900ff' },
            { id: 'arena_neon', name: 'NEON RUINS', color: '#00ff66' },
            { id: 'arena_solar', name: 'SOLAR CORE', color: '#ffcc00' }
        ];

        arenas.forEach((arena, index) => {
            this.createArenaCard(width / 2, 200 + index * 150, arena);
        });

        const backBtn = this.add.text(width / 2, height - 50, 'BACK TO TEAM', {
            font: '16px Outfit',
            fill: '#aaaaaa'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        backBtn.on('pointerdown', () => this.scene.start('TeamSelect'));
    }

    createArenaCard(x, y, arena) {
        const container = this.add.container(x, y);
        
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.4);
        bg.fillRoundedRect(-150, -60, 300, 120, 15);
        bg.lineStyle(2, Phaser.Display.Color.HexStringToColor(arena.color).color, 0.5);
        bg.strokeRoundedRect(-150, -60, 300, 120, 15);

        const img = this.add.image(-80, 0, arena.id).setDisplaySize(100, 80);
        
        const name = this.add.text(20, 0, arena.name, {
            font: 'bold 20px Outfit',
            fill: arena.color
        }).setOrigin(0, 0.5);

        container.add([bg, img, name]);
        container.setSize(300, 120).setInteractive({ useHandCursor: true });
        
        container.on('pointerdown', () => {
            GlobalSound.playClick();
            this.registry.set('selectedArena', arena.id);
            this.scene.start('Battle');
        });

        container.on('pointerover', () => {
            this.tweens.add({ targets: container, scale: 1.05, duration: 200 });
        });

        container.on('pointerout', () => {
            this.tweens.add({ targets: container, scale: 1, duration: 200 });
        });
    }
}
