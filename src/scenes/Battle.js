import Phaser from 'phaser';
import { CreaturesData } from '../creatures';
import { PersistenceSystem } from '../systems/Persistence';
import { GlobalSound } from '../systems/Sound';

export default class Battle extends Phaser.Scene {
    constructor(key = 'Battle') {
        super(key);
    }

    init() {
        this.playerTeam = this.registry.get('selectedTeam').map(c => ({ ...c, currentHP: c.health, isPlayer: true }));
        this.enemyTeam = this.generateEnemyTeam();
        this.turn = 'player';
        this.currentUnitIndex = 0;
        this.isAnimating = false;
        this.playerEnergy = 50;
        this.ultimateMeter = 0;
        this.cameras.main.setPostPipeline('Glow');
        GlobalSound.startMusic();
    }

    generateEnemyTeam() {
        const team = [];
        for (let i = 0; i < 3; i++) {
            const rand = Phaser.Math.Between(0, CreaturesData.length - 1);
            team.push({ ...CreaturesData[rand], currentHP: CreaturesData[rand].health, isPlayer: false });
        }
        return team;
    }

    create() {
        const { width, height } = this.cameras.main;
        const selectedArena = this.registry.get('selectedArena') || 'background';
        
        this.createEnvironmentEffects(width, height, selectedArena);

        this.statusText = this.add.text(width / 2, 40, 'TACTICAL OVERVIEW', { font: 'bold 18px Outfit', fill: '#ffffff', letterSpacing: 6 }).setOrigin(0.5);
        this.playerSprites = this.createTeamSprites(this.playerTeam, height * 0.65);
        this.enemySprites = this.createTeamSprites(this.enemyTeam, height * 0.3);

        this.ultButton = this.createButton(width / 2, height - 140, 'TRIGGER ULTIMATE', () => this.triggerUltimate());
        this.ultButton.setVisible(false);

        this.createBattleUI(width, height);
        this.createActionMenu(width, height);
        this.createItemsUI(width, height);

        this.cameras.main.flash(1000, 0, 0, 0);
        this.cameras.main.zoomTo(1.1, 1000, 'Expo.easeOut');

        this.nextTurn();
    }

    createEnvironmentEffects(width, height, arena) {
        this.bgFar = this.add.image(width / 2, height / 2, 'far_layer').setDisplaySize(width * 1.5, height * 1.5).setAlpha(0.3);
        this.bg = this.add.image(width / 2, height / 2, arena).setDisplaySize(width * 1.1, height * 1.1).setAlpha(0.6);

        let particleConfig = {
            speed: { min: 10, max: 20 }, scale: { start: 0.05, end: 0 }, alpha: { start: 0.2, end: 0 },
            lifespan: 3000, blendMode: 'ADD', frequency: 500, // Reduced frequency for performance
            emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(0, 0, width, height) }
        };

        if (arena === 'arena_solar') {
            particleConfig.tint = 0xffcc00;
            particleConfig.speed = { min: 20, max: 50 };
            particleConfig.gravityY = -20; // Rising embers
        } else if (arena === 'arena_neon') {
            particleConfig.tint = 0x00ff66;
            particleConfig.gravityY = 100; // Falling data rain
        } else {
            particleConfig.tint = 0x9900ff; // Void orbs
        }

        this.envParticles = this.add.particles(0, 0, 'flare', particleConfig);
    }

    showTurnBanner(creature) {
        const { width } = this.cameras.main;
        const banner = this.add.container(-width, 150);
        
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.7).fillGradientStyle(0x000000, creature.color, 0x000000, creature.color, 0.2);
        bg.fillRect(0, -30, width, 60);
        
        const text = this.add.text(width / 2, 0, `${creature.name.toUpperCase()} READY`, {
            font: 'bold 20px Outfit',
            fill: '#ffffff',
            letterSpacing: 8
        }).setOrigin(0.5);

        banner.add([bg, text]);
        
        this.tweens.add({
            targets: banner,
            x: 0,
            duration: 400,
            ease: 'Expo.easeOut',
            onComplete: () => {
                this.tweens.add({
                    targets: banner,
                    x: width,
                    duration: 400,
                    delay: 800,
                    ease: 'Expo.easeIn',
                    onComplete: () => banner.destroy()
                });
            }
        });
    }
    createBattleUI(width, height) {
        this.uiContainer = this.add.container(0, 0);
        
        this.energyBarBg = this.add.graphics().fillStyle(0x000000, 0.5).fillRoundedRect(20, height - 90, 150, 8, 4);
        this.energyBar = this.add.graphics();
        this.ultBarBg = this.add.graphics().fillStyle(0x000000, 0.5).fillRoundedRect(width - 170, height - 90, 150, 8, 4);
        this.ultBar = this.add.graphics();
        
        const energyLabel = this.add.text(20, height - 105, 'ENERGY', { font: 'bold 10px Outfit', fill: '#00ccff' });
        const ultLabel = this.add.text(width - 170, height - 105, 'ULTIMATE', { font: 'bold 10px Outfit', fill: '#ff00ff' });

        this.uiContainer.add([this.energyBarBg, this.energyBar, this.ultBarBg, this.ultBar, energyLabel, ultLabel]);
        
        this.tweens.add({ targets: this.uiContainer, y: -5, duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.updateBars();
    }

    createActionMenu(width, height) {
        this.actionMenu = this.add.container(width / 2, height - 180);
        const attackBtn = this.createSmallButton(-80, 0, 'ATTACK', () => this.handlePlayerAction('ATTACK'));
        const spellBtn = this.createSmallButton(80, 0, 'SPELL', () => this.handlePlayerAction('SPELL'));
        this.actionMenu.add([attackBtn, spellBtn]);
        this.actionMenu.setVisible(false);
    }

    createSmallButton(x, y, label, callback) {
        const btn = this.add.container(x, y);
        const bg = this.add.graphics().lineStyle(1, 0xffffff, 0.3).strokeRoundedRect(-60, -20, 120, 40, 8).fillStyle(0x000000, 0.6).fillRoundedRect(-60, -20, 120, 40, 8);
        const text = this.add.text(0, 0, label, { font: 'bold 12px Outfit', fill: '#ffffff' }).setOrigin(0.5);
        btn.add([bg, text]);
        btn.setSize(120, 40).setInteractive({ useHandCursor: true }).on('pointerdown', () => { GlobalSound.playClick(); callback(); });
        return btn;
    }

    createItemsUI(width, height) {
        const items = [{ id: 'echo_potion', name: 'POTION', color: '#00ff66' }, { id: 'energy_shard', name: 'SHARD', color: '#00ccff' }, { id: 'void_bomb', name: 'BOMB', color: '#ff0000' }];
        const inv = this.registry.get('inventory');
        items.forEach((item, index) => {
            const x = 50 + index * 90;
            const y = height - 40;
            const container = this.add.container(x, y);
            const bg = this.add.graphics().fillStyle(0x000000, 0.5).lineStyle(1, 0xffffff, 0.2).fillRoundedRect(-35, -15, 70, 30, 6).strokeRoundedRect(-35, -15, 70, 30, 6);
            const count = this.add.text(30, -20, inv[item.id] || 0, { font: 'bold 10px Outfit', fill: item.color }).setOrigin(0.5);
            const label = this.add.text(0, 0, item.name, { font: 'bold 8px Outfit', fill: '#ffffff' }).setOrigin(0.5);
            container.add([bg, count, label]);
            container.setSize(70, 30).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.useBattleItem(item.id, count));
        });
    }

    useBattleItem(itemId, countText) {
        if (this.isAnimating || this.turn !== 'player') return;
        
        const success = PersistenceSystem.useItem(this.game, itemId);
        if (success) {
            countText.setText(this.registry.get('inventory')[itemId]);
            GlobalSound.playClick();
            
            if (itemId === 'echo_potion') {
                this.playerTeam.forEach((c, i) => {
                    c.currentHP = Math.min(c.health, c.currentHP + 50);
                    this.updateHPBar(this.playerSprites[i]);
                });
                this.showPopText(this.cameras.main.width / 2, this.cameras.main.height / 2, 'RECOVERY', '#00ff66');
            } else if (itemId === 'energy_shard') {
                this.playerEnergy = Math.min(100, this.playerEnergy + 40);
                this.updateBars();
                this.showPopText(this.cameras.main.width / 2, this.cameras.main.height / 2, 'ENERGY SURGE', '#00ccff');
            } else if (itemId === 'void_bomb') {
                this.enemySprites.forEach(t => {
                    if (t.creature.currentHP > 0) {
                        t.creature.currentHP = Math.max(0, t.creature.currentHP - 40);
                        this.updateHPBar(t);
                    }
                });
                this.cameras.main.shake(500, 0.03);
                this.showPopText(this.cameras.main.width / 2, this.cameras.main.height / 2, 'VOID BLAST', '#ff0000');
            }
        }
    }

    createTeamSprites(team, yPos) {
        const { width } = this.cameras.main;
        const sprites = [];
        const spacing = width / 4;
        team.forEach((creature, index) => {
            const x = (index + 1) * spacing;
            const container = this.add.container(x, yPos);
            const sprite = this.add.sprite(0, 0, creature.atlas, creature.frame).setScale(0.18).setTint(creature.color);
            if (!creature.isPlayer) sprite.setFlipX(true);
            
            const hpBg = this.add.graphics().fillStyle(0x000000, 0.5).fillRoundedRect(-40, 45, 80, 8, 4);
            const hpGhost = this.add.graphics(); // Ghost bar for damage feedback
            const hpFill = this.add.graphics().fillStyle(creature.color, 1).fillRoundedRect(-40, 45, 80, 8, 4);
            const name = this.add.text(0, 65, creature.name.toUpperCase(), { font: 'bold 10px Outfit', fill: '#ffffff', letterSpacing: 2 }).setOrigin(0.5);
            
            container.add([sprite, hpBg, hpGhost, hpFill, name]);
            sprites.push({ container, hpFill, hpGhost, creature, sprite });
            
            this.tweens.add({ targets: sprite, y: -5, duration: 1500 + index * 200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        });
        return sprites;
    }

    updateHPBar(target) {
        const ratio = target.creature.currentHP / target.creature.health;
        const targetWidth = Math.max(0, 80 * ratio);
        
        target.hpFill.clear().fillStyle(target.creature.color, 1).fillRoundedRect(-40, 45, targetWidth, 8, 4);
        target.hpFill.fillStyle(0xffffff, 0.3).fillRoundedRect(-40, 45, targetWidth, 3, 2);

        // Ghost bar animation
        this.tweens.add({
            targets: target.hpGhost,
            alpha: 0.8,
            duration: 100,
            onStart: () => {
                target.hpGhost.clear().fillStyle(0xffffff, 0.5).fillRoundedRect(-40, 45, 80 * (target.creature.prevHP / target.creature.health || 1), 8, 4);
            },
            onComplete: () => {
                this.tweens.add({
                    targets: target.hpGhost,
                    alpha: 0,
                    duration: 500,
                    delay: 200
                });
            }
        });
        target.creature.prevHP = target.creature.currentHP;
    }

    handlePlayerAction(type) {
        if (this.isAnimating) return;
        this.actionMenu.setVisible(false);
        const attacker = this.playerSprites[this.currentUnitIndex];
        const target = this.enemySprites.find(s => s.creature.currentHP > 0);
        
        if (attacker && target) {
            const isAbility = type === 'SPELL';
            this.performAttack(attacker, target, isAbility, () => {
                this.moveToNextUnit();
            });
        }
    }

    moveToNextUnit() {
        this.currentUnitIndex++;
        if (this.currentUnitIndex >= 3 || !this.playerSprites.slice(this.currentUnitIndex).some(s => s.creature.currentHP > 0)) {
            this.currentUnitIndex = 0;
            this.turn = 'enemy';
            this.playerEnergy = Math.min(100, this.playerEnergy + 20);
            this.updateBars();
        }
        this.nextTurn();
    }

    performAttack(attacker, target, isAbility, onComplete) {
        const { width, height } = this.cameras.main;
        const startX = attacker.container.x;
        const startY = attacker.container.y;
        const targetX = target.container.x;
        const targetY = target.container.y;

        if (isAbility && attacker.creature.isPlayer) {
            if (this.playerEnergy < attacker.creature.abilityCost) {
                this.showPopupText(attacker.container.x, attacker.container.y, 'NO ENERGY', '#ff0000');
                this.showActionMenu();
                return;
            }
            this.playerEnergy -= attacker.creature.abilityCost;
            this.updateBars();
        }

        this.isAnimating = true;
        const abilityText = isAbility ? attacker.creature.abilityName : 'STRIKE';
        this.showPopText(width / 2, height / 2, abilityText.toUpperCase(), attacker.creature.color);
        GlobalSound.playAttack();

        const trail = this.createUniqueTrail(attacker);
        this.cameras.main.zoomTo(1.15, 400, 'Cubic.easeIn');
        this.cameras.main.pan(targetX, targetY, 400, 'Cubic.easeIn');

        this.tweens.add({
            targets: attacker.container,
            x: isAbility && attacker.creature.abilityType === 'AOE' ? width / 2 : targetX,
            y: isAbility && attacker.creature.abilityType === 'AOE' ? height * 0.4 : targetY,
            duration: 400, ease: 'Back.easeIn',
            onComplete: () => {
                if (isAbility) this.executeAbility(attacker, target); else this.applyDamage(attacker, target);
                this.createUniqueImpact(target, attacker.creature.element);
                GlobalSound.playHit();
                this.triggerCinematicHit();
                this.cameras.main.shake(300, 0.02);
                
                this.cameras.main.zoomTo(1.1, 500, 'Expo.easeOut');
                this.cameras.main.pan(width/2, height/2, 500, 'Expo.easeOut');

                this.tweens.add({ targets: attacker.container, x: startX, y: startY, duration: 600, ease: 'Expo.easeOut', onComplete: () => { 
                    if (trail) trail.destroy(); 
                    this.isAnimating = false;
                    onComplete(); 
                } });
            }
        });
    }

    showPopText(x, y, text, color) {
        const txt = this.add.text(x, y, text, { font: 'bold 32px Outfit', fill: color, letterSpacing: 10 }).setOrigin(0.5).setAlpha(0).setScale(0.5);
        this.tweens.add({ targets: txt, alpha: 1, scale: 1, duration: 200, ease: 'Back.easeOut', onComplete: () => {
            this.tweens.add({ targets: txt, alpha: 0, y: y - 50, duration: 500, delay: 300, onComplete: () => txt.destroy() });
        }});
    }

    // Remaining methods updated with similar polish...
    updateBars() {
        const { width, height } = this.cameras.main;
        this.energyBar.clear().fillStyle(0x00ccff, 1).fillRoundedRect(20, height - 90, 1.5 * this.playerEnergy, 8, 4);
        this.ultBar.clear().fillStyle(0xff00ff, 1).fillRoundedRect(width - 170, height - 90, 1.5 * this.ultimateMeter, 8, 4);
        if (this.ultButton) {
            if (this.ultimateMeter >= 100 && this.turn === 'player') this.ultButton.setVisible(true); else this.ultButton.setVisible(false);
        }
    }

    showActionMenu() {
        if (this.currentUnitIndex >= 3) { this.moveToNextUnit(); return; }
        
        const attacker = this.playerSprites[this.currentUnitIndex];
        if (!attacker || attacker.creature.currentHP <= 0) {
            this.moveToNextUnit();
            return;
        }
        
        this.playerSprites.forEach(s => s.container.setAlpha(s.creature.currentHP > 0 ? 0.5 : 0.2));
        attacker.container.setAlpha(1);
        this.showTurnBanner(attacker.creature);
        
        this.time.delayedCall(400, () => {
            this.actionMenu.setVisible(true);
        });
    }

    nextTurn() {
        if (this.checkWinLoss()) return;
        if (this.turn === 'player') this.showActionMenu(); else { this.actionMenu.setVisible(false); this.time.delayedCall(1000, () => this.enemyAttack()); }
    }

    enemyAttack() {
        const attacker = this.enemySprites.find(s => s.creature.currentHP > 0);
        const target = this.playerSprites.find(s => s.creature.currentHP > 0);
        if (attacker && target) { this.performAttack(attacker, target, Phaser.Math.Between(1, 100) <= 30, () => { this.turn = 'player'; this.nextTurn(); }); }
    }

    triggerUltimate() {
        if (this.ultimateMeter < 100 || this.isAnimating) return;
        this.isAnimating = true; this.ultimateMeter = 0; this.updateBars();
        this.statusText.setText('ULTIMATE BURST');
        this.cameras.main.flash(1000, 255, 0, 255);
        this.enemySprites.forEach(t => { if (t.creature.currentHP > 0) { t.creature.currentHP -= 60; this.updateHPBar(t); } });
        this.time.delayedCall(1500, () => { this.isAnimating = false; this.turn = 'enemy'; this.nextTurn(); });
    }

    applyDamage(attacker, target) {
        let damage = attacker.creature.attack;
        this.ultimateMeter = Math.min(100, this.ultimateMeter + 8);
        this.updateBars();
        const selectedArena = this.registry.get('selectedArena') || 'background';
        if (attacker.creature.homeMap === selectedArena) damage = Math.floor(damage * 1.25);
        const advantage = this.getAdvantage(attacker.creature.id, target.creature.id);
        if (advantage > 1) damage = Math.floor(damage * advantage);
        target.creature.currentHP -= damage; if (target.creature.currentHP < 0) target.creature.currentHP = 0;
        this.showPopupText(target.container.x, target.container.y, `-${damage}`, '#ff0000');
        this.updateHPBar(target);
        if (target.creature.currentHP === 0) { this.triggerDeathSlowMo(); this.tweens.add({ targets: target.container, alpha: 0, scale: 0.5, duration: 500, ease: 'Power2' }); }
    }

    executeAbility(attacker, target) {
        const type = attacker.creature.abilityType;
        const val = attacker.creature.abilityValue;
        switch (type) {
            case 'HEAL':
                const ally = (attacker.creature.isPlayer ? this.playerSprites : this.enemySprites).filter(s => s.creature.currentHP > 0).sort((a, b) => a.creature.currentHP - b.creature.currentHP)[0];
                if (ally) { ally.creature.currentHP += val; if (ally.creature.currentHP > ally.creature.health) ally.creature.currentHP = ally.creature.health; this.updateHPBar(ally); this.showPopupText(ally.container.x, ally.container.y, `+${val} HEAL`, '#00ff00'); }
                break;
            case 'AOE':
                const targets = attacker.creature.isPlayer ? this.enemySprites : this.playerSprites;
                targets.forEach(t => { if (t.creature.currentHP > 0) { t.creature.currentHP -= val; this.updateHPBar(t); this.showPopupText(t.container.x, t.container.y, `-${val}`, '#ff8800'); } });
                break;
            case 'DRAIN':
                const dmg = attacker.creature.attack; target.creature.currentHP -= dmg; attacker.creature.currentHP += dmg * val;
                if (attacker.creature.currentHP > attacker.creature.health) attacker.creature.currentHP = attacker.creature.health;
                this.updateHPBar(target); this.updateHPBar(attacker); this.showPopupText(target.container.x, target.container.y, `-${dmg}`, '#ff0000'); this.showPopupText(attacker.container.x, attacker.container.y, `+${Math.floor(dmg * val)} DRAIN`, '#00ff00');
                break;
        }
    }

    showPopupText(x, y, text, color) {
        const txt = this.add.text(x, y - 50, text, { font: 'bold 16px Outfit', fill: color, stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5);
        this.tweens.add({ targets: txt, y: txt.y - 40, alpha: 0, duration: 800, onComplete: () => txt.destroy() });
    }

    triggerCinematicHit() {
        const pipeline = this.cameras.main.getPostPipeline('Glow');
        if (pipeline) { pipeline.intensity = 4.0; this.tweens.add({ targets: pipeline, intensity: 1.0, duration: 400, ease: 'Expo.easeOut' }); }
    }

    triggerDeathSlowMo() {
        this.time.timeScale = 0.2; this.cameras.main.flash(500, 255, 255, 255, true);
        this.time.delayedCall(1000, () => { this.tweens.add({ targets: this.time, timeScale: 1, duration: 500 }); });
    }

    checkWinLoss() {
        const playerAlive = this.playerTeam.some(c => c.currentHP > 0);
        const enemyAlive = this.enemyTeam.some(c => c.currentHP > 0);
        if (!enemyAlive) { this.victory(); return true; }
        if (!playerAlive) { this.defeat(); return true; }
        return false;
    }

    victory() {
        this.statusText.setText('MISSION COMPLETE'); GlobalSound.playVictory();
        PersistenceSystem.addFragments(this.game, 100);
        this.playerTeam.forEach(c => PersistenceSystem.addXP(this.game, c.id, 50));
        this.time.delayedCall(2000, () => this.scene.start('GameOver', { result: 'WIN', fragments: 100 }));
    }

    defeat() {
        this.statusText.setText('MISSION FAILED');
        this.time.delayedCall(2000, () => this.scene.start('GameOver', { result: 'LOSS', fragments: 0 }));
    }

    getAdvantage(atkId, defId) {
        const matrix = { 'aether_wing': 'cinder_golem', 'cinder_golem': 'iron_echo', 'iron_echo': 'neon_serpent', 'neon_serpent': 'void_crawler', 'void_crawler': 'solar_spark', 'solar_spark': 'aether_wing' };
        return matrix[atkId] === defId ? 1.5 : 1.0;
    }

    createUniqueTrail(attacker) {
        return this.add.particles(0, 0, 'flare', { speed: 0, scale: { start: 0.1, end: 0 }, alpha: { start: 0.6, end: 0 }, lifespan: 300, blendMode: 'ADD', tint: attacker.creature.color, follow: attacker.container });
    }

    createUniqueImpact(target, element) {
        const emitter = this.add.particles(target.container.x, target.container.y, 'flare', { speed: { min: 50, max: 200 }, scale: { start: 0.1, end: 0 }, alpha: { start: 1, end: 0 }, lifespan: 400, blendMode: 'ADD', tint: target.creature.color, quantity: 10 });
        this.time.delayedCall(400, () => emitter.destroy());
    }

    createButton(x, y, label, callback) {
        const btn = this.add.container(x, y);
        const bg = this.add.graphics().lineStyle(1, 0xff00ff, 0.5).strokeRoundedRect(-80, -20, 160, 40, 8).fillStyle(0xff00ff, 0.1).fillRoundedRect(-80, -20, 160, 40, 8);
        const text = this.add.text(0, 0, label, { font: 'bold 12px Outfit', fill: '#ffffff' }).setOrigin(0.5);
        btn.add([bg, text]);
        btn.setSize(160, 40).setInteractive({ useHandCursor: true }).on('pointerdown', () => { GlobalSound.playClick(); callback(); });
        return btn;
    }

    update() {
        // Optimized parallax update
        const mouseX = this.input.activePointer.x;
        const width = this.cameras.main.width;
        const drift = (mouseX - width / 2) * 0.02;
        this.bgFar.x = width / 2 + drift * 0.5;
        this.bg.x = width / 2 + drift;
    }
}
