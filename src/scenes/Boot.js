import Phaser from 'phaser';

export default class Boot extends Phaser.Scene {
    constructor() {
        super('Boot');
    }

    preload() {
        // Load any assets needed for the preloader itself (like a logo)
    }

    create() {
        this.scene.start('Preloader');
    }
}
