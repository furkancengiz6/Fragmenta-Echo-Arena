import { CreaturesData } from '../creatures';
import { PersistenceSystem } from '../systems/Persistence';

export default class TeamSelect extends Phaser.Scene {
    constructor() {
        super('TeamSelect');
        this.selectedIndices = [];
    }

    create() {
        const { width, height } = this.cameras.main;
        this.selectedIndices = [];

        this.add.image(width / 2, height / 2, 'background').setDisplaySize(width, height).setAlpha(0.3);

        this.add.text(width / 2, 50, 'SELECT 3 ECHOES', {
            font: '32px Outfit',
            fill: '#ffffff'
        }).setOrigin(0.5);

        const grid = this.add.container(0, 150);
        const colWidth = 140;
        const rowHeight = 180;

        const xpMap = this.registry.get('creatureXP');

        CreaturesData.forEach((creature, index) => {
            const xp = xpMap[creature.id] || 0;
            const levelInfo = PersistenceSystem.getLevelInfo(xp);
            
            // Adjust stats based on level
            const leveledCreature = {
                ...creature,
                level: levelInfo.level,
                name: levelInfo.level >= 5 ? creature.evolvedName : creature.name,
                isEvolved: levelInfo.level >= 5,
                health: Math.floor(creature.health * (1 + (levelInfo.level - 1) * 0.1)),
                attack: Math.floor(creature.attack * (1 + (levelInfo.level - 1) * 0.1))
            };

            const x = (index % 3) * colWidth + 85;
            const y = Math.floor(index / 3) * rowHeight;

            const card = this.createCreatureCard(x, y, leveledCreature, index);
            grid.add(card);
        });

        this.readyBtn = this.createButton(width / 2, height - 80, 'BIND ECHOES', () => {
            if (this.selectedIndices.length === 3) {
                const team = this.selectedIndices.map(idx => {
                    const creature = CreaturesData[idx];
                    const xp = xpMap[creature.id] || 0;
                    const levelInfo = PersistenceSystem.getLevelInfo(xp);
                    return {
                        ...creature,
                        level: levelInfo.level,
                        name: levelInfo.level >= 5 ? creature.evolvedName : creature.name,
                        health: Math.floor(creature.health * (1 + (levelInfo.level - 1) * 0.1)),
                        attack: Math.floor(creature.attack * (1 + (levelInfo.level - 1) * 0.1))
                    };
                });
                this.registry.set('selectedTeam', team);
                
                // Random Arena Selection for Strategic Challenge
                const arenas = ['background', 'arena_neon', 'arena_solar'];
                const randomArena = arenas[Phaser.Math.Between(0, arenas.length - 1)];
                const mode = this.registry.get('gameMode');
                if (mode === 'RUSH') {
                    this.scene.start('EchoRush');
                } else {
                    this.scene.start('Battle');
                }
            }
        });
        this.readyBtn.setAlpha(0.5);
    }

    createCreatureCard(x, y, creature, index) {
        const card = this.add.container(x, y);
        
        const bg = this.add.graphics();
        bg.fillStyle(0x050505, 0.9);
        bg.lineStyle(3, creature.color, 0.6);
        bg.fillRoundedRect(-60, -80, 120, 160, 12);
        bg.strokeRoundedRect(-60, -80, 120, 160, 12);

        // Creature Image (AAA Render)
        const sprite = this.add.sprite(0, -20, creature.atlas, creature.frame);
        sprite.setScale(0.18); // Larger scale for HD assets
        sprite.setTint(creature.color);

        if (creature.isEvolved) {
            sprite.setScale(0.2);
            const glow = this.add.sprite(0, -20, creature.atlas, creature.frame);
            glow.setScale(0.22).setTint(creature.color).setAlpha(0.2).setBlendMode('ADD');
            this.tweens.add({ targets: glow, alpha: 0.1, scale: 0.25, duration: 1500, yoyo: true, repeat: -1 });
            card.add(glow);
        }

        const name = this.add.text(0, 45, creature.name.toUpperCase(), {
            font: 'bold 12px Outfit',
            fill: '#ffffff',
            letterSpacing: 1
        }).setOrigin(0.5);

        const levelText = this.add.text(0, -65, `LVL ${creature.level}`, {
            font: 'bold 12px Outfit',
            fill: creature.color
        }).setOrigin(0.5);

        const stats = this.add.text(0, 65, `HP ${creature.health} | ATK ${creature.attack}`, {
            font: '10px Outfit',
            fill: '#aaaaaa'
        }).setOrigin(0.5);

        card.add([bg, sprite, name, levelText, stats]);
        card.setSize(120, 160);
        card.setInteractive({ useHandCursor: true });

        card.on('pointerdown', () => {
            const isSelected = this.selectedIndices.includes(index);
            if (isSelected) {
                this.selectedIndices = this.selectedIndices.filter(i => i !== index);
                bg.clear();
                bg.fillStyle(0x111111, 0.8);
                bg.lineStyle(2, creature.color, 0.5);
                bg.fillRoundedRect(-60, -80, 120, 160, 10);
                bg.strokeRoundedRect(-60, -80, 120, 160, 10);
            } else if (this.selectedIndices.length < 3) {
                this.selectedIndices.push(index);
                bg.clear();
                bg.fillStyle(creature.color, 0.2);
                bg.lineStyle(4, 0xffffff, 1);
                bg.fillRoundedRect(-60, -80, 120, 160, 10);
                bg.strokeRoundedRect(-60, -80, 120, 160, 10);
            }

            this.readyBtn.setAlpha(this.selectedIndices.length === 3 ? 1 : 0.5);
        });

        // Tooltip or Description on hover (simulated)
        card.on('pointerover', () => {
            this.tweens.add({ targets: card, scale: 1.05, duration: 100 });
        });

        card.on('pointerout', () => {
            this.tweens.add({ targets: card, scale: 1, duration: 100 });
        });

        return card;
    }

    createButton(x, y, label, callback) {
        const btn = this.add.container(x, y);
        const bg = this.add.graphics();
        bg.lineStyle(2, 0xffffff, 1);
        bg.strokeRoundedRect(-100, -25, 200, 50, 10);
        bg.fillStyle(0xffffff, 0.1);
        bg.fillRoundedRect(-100, -25, 200, 50, 10);

        const text = this.add.text(0, 0, label, { font: '20px Outfit', fill: '#ffffff' }).setOrigin(0.5);
        btn.add([bg, text]);
        btn.setSize(200, 50);
        btn.setInteractive({ useHandCursor: true }).on('pointerdown', callback);
        return btn;
    }
}
