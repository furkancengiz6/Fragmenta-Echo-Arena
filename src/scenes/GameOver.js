import Phaser from 'phaser';

export default class GameOver extends Phaser.Scene {
    constructor() {
        super('GameOver');
    }

    init(data) {
        this.result = data.result;
        this.fragments = data.fragments;
    }

    create() {
        const { width, height } = this.cameras.main;

        this.add.image(width / 2, height / 2, 'background').setDisplaySize(width, height).setAlpha(0.3);

        const titleText = this.result === 'WIN' ? 'ECHO STABILIZED' : 'CONNECTION LOST';
        const color = this.result === 'WIN' ? '#00ccff' : '#ff4444';

        this.add.text(width / 2, height * 0.3, titleText, {
            font: 'bold 40px Outfit',
            fill: color
        }).setOrigin(0.5);

        if (this.result === 'WIN') {
            this.add.text(width / 2, height * 0.4, `+${this.fragments} FRAGMENTS`, {
                font: '24px Outfit',
                fill: '#ffffff'
            }).setOrigin(0.5);
        }

        this.createButton(width / 2, height * 0.6, 'RETURN TO SYSTEM', () => {
            this.scene.start('MainMenu');
        });
    }

    createButton(x, y, label, callback) {
        const btn = this.add.container(x, y);
        const bg = this.add.graphics();
        bg.lineStyle(2, 0xffffff, 1);
        bg.strokeRoundedRect(-120, -25, 240, 50, 10);
        bg.fillStyle(0xffffff, 0.1);
        bg.fillRoundedRect(-120, -25, 240, 50, 10);

        const text = this.add.text(0, 0, label, { font: '20px Outfit', fill: '#ffffff' }).setOrigin(0.5);
        btn.add([bg, text]);
        btn.setSize(240, 50);
        btn.setInteractive({ useHandCursor: true }).on('pointerdown', callback);
        
        btn.on('pointerover', () => this.tweens.add({ targets: btn, scale: 1.1, duration: 100 }));
        btn.on('pointerout', () => this.tweens.add({ targets: btn, scale: 1, duration: 100 }));
        
        return btn;
    }
}
