import Phaser from 'phaser';
import { CreaturesData } from '../creatures';
import { GlobalSound } from '../systems/Sound';

export default class Library extends Phaser.Scene {
    constructor() {
        super('Library');
        this.currentIndex = 0;
    }

    create() {
        const { width, height } = this.cameras.main;
        this.cameras.main.setPostPipeline('Glow');

        // Background
        this.add.image(width / 2, height / 2, 'background').setDisplaySize(width, height).setAlpha(0.2);

        this.add.text(width / 2, 60, 'ECHO ARCHIVES', {
            font: 'bold 36px Outfit',
            fill: '#ffffff',
            letterSpacing: 10
        }).setOrigin(0.5);

        this.displayCreature(this.currentIndex);

        // Navigation
        const nextBtn = this.add.text(width - 50, height / 2, '>', { font: 'bold 40px Outfit', fill: '#ffffff' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        const prevBtn = this.add.text(50, height / 2, '<', { font: 'bold 40px Outfit', fill: '#ffffff' }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        nextBtn.on('pointerdown', () => {
            this.currentIndex = (this.currentIndex + 1) % CreaturesData.length;
            this.displayCreature(this.currentIndex);
            GlobalSound.playClick();
        });

        prevBtn.on('pointerdown', () => {
            this.currentIndex = (this.currentIndex - 1 + CreaturesData.length) % CreaturesData.length;
            this.displayCreature(this.currentIndex);
            GlobalSound.playClick();
        });

        const backBtn = this.add.text(width / 2, height - 60, 'EXIT ARCHIVES', {
            font: 'bold 18px Outfit',
            fill: '#aaaaaa'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        
        backBtn.on('pointerdown', () => {
            GlobalSound.playClick();
            this.scene.start('MainMenu');
        });
    }

    displayCreature(index) {
        if (this.contentContainer) this.contentContainer.destroy();
        
        const { width, height } = this.cameras.main;
        const creature = CreaturesData[index];
        this.contentContainer = this.add.container(width / 2, height / 2);

        // Holographic Ring
        const ring = this.add.graphics();
        ring.lineStyle(2, creature.color, 0.3);
        ring.strokeCircle(0, -50, 150);
        
        const sprite = this.add.sprite(0, -50, creature.atlas, creature.frame).setScale(0.35).setTint(creature.color);
        
        const name = this.add.text(0, 120, creature.name.toUpperCase(), {
            font: 'bold 32px Outfit',
            fill: '#ffffff',
            letterSpacing: 4
        }).setOrigin(0.5);

        const element = this.add.text(0, 160, `ELEMENT: ${creature.element}`, {
            font: '14px Outfit',
            fill: creature.color
        }).setOrigin(0.5);

        const lore = this.add.text(0, 210, creature.lore, {
            font: 'italic 16px Outfit',
            fill: '#cccccc',
            align: 'center',
            wordWrap: { width: 400 }
        }).setOrigin(0.5);

        const stats = this.add.text(0, 280, `HP: ${creature.health} | ATK: ${creature.attack} | HOME: ${creature.homeMap.replace('arena_', '').toUpperCase()}`, {
            font: 'bold 14px Outfit',
            fill: '#888888'
        }).setOrigin(0.5);

        this.contentContainer.add([ring, sprite, name, element, lore, stats]);
        this.contentContainer.setAlpha(0);
        this.tweens.add({ targets: this.contentContainer, alpha: 1, duration: 500 });
        
        // Floating animation
        this.tweens.add({
            targets: sprite,
            y: -60,
            duration: 2000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }
}
