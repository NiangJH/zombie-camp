var Renderer = require('./js/core/renderer');
var Input = require('./js/core/input');
var Audio = require('./js/core/audio');
var Storage = require('./js/core/storage');
var GameLoop = require('./js/core/game-loop');
var GameTitle = require('./js/game-title');

Renderer.init();
Input.init();

GameLoop.init();
GameLoop.pushScene(GameTitle.createTitleScene());
