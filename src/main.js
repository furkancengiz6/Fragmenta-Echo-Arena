import Phaser from 'phaser';
import './style.css';
import Boot from './scenes/Boot';
import Preloader from './scenes/Preloader';
import MainMenu from './scenes/MainMenu';
import TeamSelect from './scenes/TeamSelect';
import ArenaSelect from './scenes/ArenaSelect';
import Shop from './scenes/Shop';
import Library from './scenes/Library';
import Battle from './scenes/Battle';
import EchoRush from './scenes/EchoRush';
import GameOver from './scenes/GameOver';
import { PersistenceSystem } from './systems/Persistence';
import { GlowPipeline } from './systems/Pipelines';

const config = {
    type: Phaser.AUTO,
    width: 450,
    height: 800,
    parent: 'app',
    backgroundColor: '#05050a',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 450,
        height: 800,
        orientation: Phaser.Scale.Orientation.PORTRAIT
    },
    fps: {
        target: 60,
        forceSetTimeOut: true
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    pipeline: { 'Glow': GlowPipeline },
    scene: [Boot, Preloader, MainMenu, Shop, Library, TeamSelect, ArenaSelect, Battle, EchoRush, GameOver]
};

const game = new Phaser.Game(config);

// Load Global State from Persistence
PersistenceSystem.load(game);
game.registry.set('selectedTeam', []);
