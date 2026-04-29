import Phaser from 'phaser';

export default class Preloader extends Phaser.Scene {
    constructor() {
        super('Preloader');
    }

    preload() {
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        // Loading UI
        const progressBar = this.add.graphics();
        const progressBox = this.add.graphics();
        progressBox.fillStyle(0x222222, 0.8);
        progressBox.fillRect(width / 4, height / 2 - 25, width / 2, 50);

        const loadingText = this.make.text({
            x: width / 2,
            y: height / 2 - 50,
            text: 'Synchronizing Echoes...',
            style: {
                font: '20px Outfit',
                fill: '#ffffff'
            }
        });
        loadingText.setOrigin(0.5, 0.5);

        this.load.on('progress', (value) => {
            progressBar.clear();
            progressBar.fillStyle(0x00ccff, 1);
            progressBar.fillRect(width / 4 + 10, height / 2 - 15, (width / 2 - 20) * value, 30);
        });

        this.load.on('complete', () => {
            progressBar.destroy();
            progressBox.destroy();
            loadingText.destroy();
        });

        // Assets
        this.load.image('background', 'assets/background.png');
        this.load.image('arena_neon', 'assets/arena_neon.png');
        this.load.image('arena_solar', 'assets/arena_solar.png');
        this.load.image('far_layer', 'assets/far_layer.png');
        
        // Load creatures as spritesheets (assuming 3 in a row for now, I'll adjust the logic in Battle)
        // Since they are likely 1024x1024 total, and 3 creatures, let's assume they are laid out horizontally.
        // Actually, AI usually generates them in a grid.
        this.load.spritesheet('creatures_1', 'assets/creatures_1.png', { frameWidth: 341, frameHeight: 1024 });
        this.load.spritesheet('creatures_2', 'assets/creatures_2.png', { frameWidth: 341, frameHeight: 1024 });
        
        // I'll also load a particle texture
        this.load.image('flare', 'https://labs.phaser.io/assets/particles/blue.png');
    }

    create() {
        this.scene.start('MainMenu');
    }
}
