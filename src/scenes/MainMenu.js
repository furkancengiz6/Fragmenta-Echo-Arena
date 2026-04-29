import { CreaturesData } from '../creatures';
import { PersistenceSystem } from '../systems/Persistence';
import { GlobalSound } from '../systems/Sound';

export default class MainMenu extends Phaser.Scene {
    constructor() {
        super('MainMenu');
    }

    create() {
        const { width, height } = this.cameras.main;
        
        // Post-processing
        this.cameras.main.setPostPipeline('Glow');

        // Background
        const bg = this.add.image(width / 2, height / 2, 'background');
        bg.setDisplaySize(width, height);
        bg.setAlpha(0.6);

        // Atmosphere: Particles
        const particles = this.add.particles(0, 0, 'flare', {
            speed: { min: 10, max: 50 },
            scale: { start: 0.1, end: 0 },
            alpha: { start: 0.5, end: 0 },
            lifespan: 2000,
            blendMode: 'ADD',
            frequency: 100,
            gravityY: -20,
            emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(0, 0, width, height) }
        });

        // Title
        const title = this.add.text(width / 2, height * 0.3, 'FRAGMENTA', {
            font: 'bold 72px Outfit',
            fill: '#ffffff',
            stroke: '#00ccff',
            strokeThickness: 2,
            shadow: { offsetX: 0, offsetY: 0, color: '#00ccff', blur: 20, fill: true }
        }).setOrigin(0.5).setAlpha(0);

        const subtitle = this.add.text(width / 2, height * 0.38, 'E C H O   A R E N A', {
            font: '300 20px Outfit',
            fill: '#00ccff',
            letterSpacing: 12
        }).setOrigin(0.5).setAlpha(0);

        // UI: Fragments
        const fragments = this.registry.get('fragments');
        this.add.text(20, 20, `✨ FRAGMENTS: ${fragments}`, {
            font: '18px Outfit',
            fill: '#ffffff'
        });

        const startBtn = this.createButton(width / 2, height * 0.48, 'ENTER ARENA', () => {
            this.registry.set('gameMode', 'NORMAL');
            GlobalSound.playClick();
            this.scene.start('TeamSelect');
        });

        const rushBtn = this.createButton(width / 2, height * 0.55, 'ECHO RUSH (SURVIVAL)', () => {
            this.registry.set('gameMode', 'RUSH');
            GlobalSound.playClick();
            this.scene.start('TeamSelect');
        });

        const shopBtn = this.createButton(width / 2, height * 0.62, 'FRAGMENT SHOP', () => {
            GlobalSound.playClick();
            this.scene.start('Shop');
        });

        const libraryBtn = this.createButton(width / 2, height * 0.70, 'ECHO ARCHIVES', () => {
            GlobalSound.playClick();
            this.scene.start('Library');
        });

        const summonBtn = this.createButton(width / 2, height * 0.80, 'SUMMON ECHO (50F)', () => {
            this.handleSummon();
        });
        this.summonBtn = summonBtn;

        // Animations
        this.tweens.add({
            targets: title,
            alpha: 1,
            y: height * 0.28,
            duration: 2000,
            ease: 'Power2',
            onComplete: () => {
                this.tweens.add({
                    targets: title,
                    y: height * 0.28 + 10,
                    duration: 2000,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut'
                });
            }
        });

        this.tweens.add({
            targets: subtitle,
            alpha: 1,
            duration: 3000,
            delay: 500,
            ease: 'Power2'
        });
    }

    createButton(x, y, label, callback) {
        const btn = this.add.container(x, y);
        
        const bg = this.add.graphics();
        bg.lineStyle(2, 0x00ccff, 1);
        bg.strokeRoundedRect(-120, -25, 240, 50, 10);
        bg.fillStyle(0x00ccff, 0.1);
        bg.fillRoundedRect(-120, -25, 240, 50, 10);

        const text = this.add.text(0, 0, label, {
            font: '20px Outfit',
            fill: '#ffffff'
        }).setOrigin(0.5);

        btn.add([bg, text]);
        btn.setSize(240, 50);
        btn.setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => {
            this.tweens.add({
                targets: btn,
                scale: 1.1,
                duration: 100
            });
            bg.clear();
            bg.lineStyle(3, 0xffffff, 1);
            bg.strokeRoundedRect(-120, -25, 240, 50, 10);
            bg.fillStyle(0x00ccff, 0.3);
            bg.fillRoundedRect(-120, -25, 240, 50, 10);
        });

        btn.on('pointerout', () => {
            this.tweens.add({
                targets: btn,
                scale: 1,
                duration: 100
            });
            bg.clear();
            bg.lineStyle(2, 0x00ccff, 1);
            bg.strokeRoundedRect(-120, -25, 240, 50, 10);
            bg.fillStyle(0x00ccff, 0.1);
            bg.fillRoundedRect(-120, -25, 240, 50, 10);
        });

        btn.on('pointerdown', () => {
            this.tweens.add({
                targets: btn,
                scale: 0.95,
                duration: 50,
                yoyo: true
            });
            GlobalSound.playClick();
            callback();
        });

        return btn;
    }

    handleSummon() {
        const fragments = this.registry.get('fragments');
        if (fragments >= 50) {
            const unlocked = this.registry.get('unlockedCreatures');
            const locked = CreaturesData.filter(c => !unlocked.includes(c.id));

            if (locked.length > 0) {
                const random = locked[Math.floor(Math.random() * locked.length)];
                PersistenceSystem.addFragments(this.game, -50);
                PersistenceSystem.unlockCreature(this.game, random.id);
                GlobalSound.playVictory();
                this.showSummonAnimation(random);
            } else {
                this.showNotification('ALL ECHOES BOUND');
            }
        } else {
            this.showNotification('NOT ENOUGH FRAGMENTS');
        }
    }

    showSummonAnimation(creature) {
        const { width, height } = this.cameras.main;
        const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8).setInteractive();
        
        const title = this.add.text(width / 2, height * 0.3, 'NEW ECHO STABILIZED', {
            font: 'bold 32px Outfit',
            fill: '#ffffff'
        }).setOrigin(0.5);

        const sprite = this.add.sprite(width / 2, height * 0.5, creature.atlas, creature.frame);
        sprite.setScale(0).setTint(creature.color);

        const name = this.add.text(width / 2, height * 0.7, creature.name, {
            font: 'bold 24px Outfit',
            fill: creature.color
        }).setOrigin(0.5).setAlpha(0);

        this.tweens.add({
            targets: sprite,
            scale: 0.3,
            rotation: Math.PI * 2,
            duration: 1000,
            ease: 'Back.easeOut',
            onComplete: () => {
                this.tweens.add({ targets: name, alpha: 1, y: height * 0.65, duration: 500 });
                this.cameras.main.flash(500, 255, 255, 255);
            }
        });

        overlay.on('pointerdown', () => {
            overlay.destroy();
            title.destroy();
            sprite.destroy();
            name.destroy();
            this.scene.restart(); // Update UI
        });
    }

    showNotification(msg) {
        const { width, height } = this.cameras.main;
        const txt = this.add.text(width / 2, height * 0.85, msg, {
            font: '16px Outfit',
            fill: '#ff4444'
        }).setOrigin(0.5);

        this.tweens.add({
            targets: txt,
            y: txt.y - 20,
            alpha: 0,
            duration: 2000,
            onComplete: () => txt.destroy()
        });
    }
}
