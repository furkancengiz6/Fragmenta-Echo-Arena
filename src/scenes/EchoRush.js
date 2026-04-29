import Phaser from 'phaser';
import Battle from './Battle';
import { CreaturesData } from '../creatures';
import { PersistenceSystem } from '../systems/Persistence';
import { GlobalSound } from '../systems/Sound';

export default class EchoRush extends Battle {
    constructor() {
        super('EchoRush');
    }

    init() {
        this.playerTeam = this.registry.get('selectedTeam').map(c => ({ ...c, currentHP: c.health, isPlayer: true }));
        this.wave = 1;
        this.enemyTeam = this.generateWaveTeam(this.wave);
        this.turn = 'player';
        this.currentUnitIndex = 0;
        this.isAnimating = false;
        this.playerEnergy = 100;
        this.ultimateMeter = 0;
        this.cameras.main.setPostPipeline('Glow');
        GlobalSound.startMusic();
    }

    generateWaveTeam(wave) {
        const team = [];
        const difficultyScale = 1 + (wave * 0.15);
        for (let i = 0; i < 3; i++) {
            const rand = Phaser.Math.Between(0, CreaturesData.length - 1);
            const base = CreaturesData[rand];
            team.push({ 
                ...base, 
                health: Math.floor(base.health * difficultyScale),
                currentHP: Math.floor(base.health * difficultyScale),
                attack: Math.floor(base.attack * difficultyScale),
                isPlayer: false 
            });
        }
        return team;
    }

    create() {
        const { width, height } = this.cameras.main;
        const selectedArena = 'arena_neon'; // Fixed for Rush
        
        this.createEnvironmentEffects(width, height, selectedArena);
        this.statusText = this.add.text(width / 2, 40, `ECHO RUSH: WAVE ${this.wave}`, { font: 'bold 24px Outfit', fill: '#00ccff', letterSpacing: 6 }).setOrigin(0.5);
        
        this.playerSprites = this.createTeamSprites(this.playerTeam, height * 0.65);
        this.enemySprites = this.createTeamSprites(this.enemyTeam, height * 0.3);

        this.ultButton = this.createButton(width / 2, height - 140, 'TRIGGER ULTIMATE', () => this.triggerUltimate());
        this.ultButton.setVisible(false);

        this.createBattleUI(width, height);
        this.createActionMenu(width, height);
        this.createItemsUI(width, height);

        this.cameras.main.flash(1000, 0, 204, 255);
        this.nextTurn();
    }

    victory() {
        this.wave++;
        this.statusText.setText(`WAVE ${this.wave-1} CLEARED`);
        GlobalSound.playVictory();
        
        // Bonus Fragments per wave
        PersistenceSystem.addFragments(this.game, 20);
        
        this.time.delayedCall(1500, () => {
            this.showUpgradeChoice();
        });
    }

    showUpgradeChoice() {
        const { width, height } = this.cameras.main;
        const overlay = this.add.rectangle(width/2, height/2, width, height, 0x000000, 0.9).setInteractive();
        const title = this.add.text(width/2, 100, 'CHOOSE STABILIZATION', { font: 'bold 24px Outfit', fill: '#ffffff' }).setOrigin(0.5);
        
        const upgrades = [
            { name: 'REPAIR', desc: 'Heal 50% HP', action: () => { 
                this.playerTeam.forEach((c, i) => {
                    c.currentHP = Math.min(c.health, c.currentHP + Math.floor(c.health * 0.5));
                });
            }},
            { name: 'OVERCLOCK', desc: '+10% Attack Power', action: () => {
                this.playerTeam.forEach(c => c.attack = Math.floor(c.attack * 1.1));
            }},
            { name: 'BATTERY', desc: '+50 Energy', action: () => {
                this.playerEnergy = Math.min(100, this.playerEnergy + 50);
            }}
        ];

        upgrades.forEach((u, i) => {
            const btn = this.createButton(width/2, 250 + i * 100, `${u.name}\n${u.desc}`, () => {
                u.action();
                overlay.destroy();
                title.destroy();
                container.destroy();
                this.startNextWave();
            });
            btn.setScale(0.8);
        });

        const container = this.add.container(0, 0); // Holder for cleanup
    }

    startNextWave() {
        const { width, height } = this.cameras.main;
        this.enemyTeam = this.generateWaveTeam(this.wave);
        this.enemySprites.forEach(s => s.container.destroy());
        this.enemySprites = this.createTeamSprites(this.enemyTeam, height * 0.3);
        
        this.statusText.setText(`ECHO RUSH: WAVE ${this.wave}`);
        this.currentUnitIndex = 0;
        this.turn = 'player';
        this.nextTurn();
    }

    defeat() {
        this.statusText.setText('RUSH TERMINATED');
        this.time.delayedCall(2000, () => this.scene.start('GameOver', { 
            result: 'LOSS', 
            fragments: (this.wave - 1) * 20,
            customMessage: `SURVIVED ${this.wave - 1} WAVES`
        }));
    }
}
