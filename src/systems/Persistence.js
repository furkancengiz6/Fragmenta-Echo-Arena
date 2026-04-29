export class PersistenceSystem {
    static SAVE_KEY = 'fragmenta_save_data';

    static getInitialData() {
        return {
            fragments: 0,
            unlockedCreatures: ['aether_wing', 'void_crawler', 'solar_spark'],
            creatureXP: {},
            inventory: {
                'echo_potion': 3,
                'energy_shard': 2,
                'void_bomb': 1
            }
        };
    }

    static load(game) {
        const saved = localStorage.getItem(this.SAVE_KEY);
        const data = saved ? JSON.parse(saved) : this.getInitialData();
        
        game.registry.set('fragments', data.fragments);
        game.registry.set('unlockedCreatures', data.unlockedCreatures);
        game.registry.set('creatureXP', data.creatureXP || {});
        game.registry.set('inventory', data.inventory || this.getInitialData().inventory);
        return data;
    }

    static save(game) {
        const data = {
            fragments: game.registry.get('fragments'),
            unlockedCreatures: game.registry.get('unlockedCreatures'),
            creatureXP: game.registry.get('creatureXP'),
            inventory: game.registry.get('inventory')
        };
        localStorage.setItem(this.SAVE_KEY, JSON.stringify(data));
    }

    static addFragments(game, amount) {
        const current = game.registry.get('fragments');
        game.registry.set('fragments', current + amount);
        this.save(game);
    }

    static unlockCreature(game, creatureId) {
        const unlocked = game.registry.get('unlockedCreatures');
        if (!unlocked.includes(creatureId)) {
            unlocked.push(creatureId);
            game.registry.set('unlockedCreatures', unlocked);
            this.save(game);
            return true;
        }
        return false;
    }

    static addXP(game, creatureId, amount) {
        const xpMap = game.registry.get('creatureXP');
        const currentXP = xpMap[creatureId] || 0;
        xpMap[creatureId] = currentXP + amount;
        game.registry.set('creatureXP', xpMap);
        this.save(game);
    }

    static getLevelInfo(xp) {
        const level = Math.floor(Math.sqrt(xp / 100)) + 1;
        const nextLevelXP = Math.pow(level, 2) * 100;
        return { level, nextLevelXP, progress: xp / nextLevelXP };
    }

    static useItem(game, itemId) {
        const inv = game.registry.get('inventory');
        if (inv[itemId] > 0) {
            inv[itemId]--;
            game.registry.set('inventory', inv);
            this.save(game);
            return true;
        }
        return false;
    }

    static addItem(game, itemId, amount = 1) {
        const inv = game.registry.get('inventory');
        inv[itemId] = (inv[itemId] || 0) + amount;
        game.registry.set('inventory', inv);
        this.save(game);
    }
}
