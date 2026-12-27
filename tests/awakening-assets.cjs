const assert = require("node:assert/strict");
const {createGame} = require("./harness.cjs");
const {run}=createGame();
assert.equal(run('weaponArtSpec("eclipse-fang", 0)'),null);
run(`
var WEAPON_ART = {"eclipse-fang": {sealed:{src:"test.png",pivotX:.2,pivotY:.5,length:50},slash:{src:"slash.png",frames:4}}};
Image = class { constructor(){this.naturalWidth=100;this.naturalHeight=20;} set src(v){this.onload();} };
var calls=[];
var context={save(){},restore(){},rotate(){},drawImage(...args){calls.push(args);},setTransform(...args){calls.push(args);}};
`);
assert.equal(run('drawWeaponArt(context,"eclipse-fang",0)'),true);
assert.equal(run('drawWeaponSlash(context,"eclipse-fang",.9,40)'),true);
assert.equal(run('calls[1][1]'),75);
run('var testCanvas={width:960,height:540}; configureCanvasResolution(testCanvas,context,3)');
assert.equal(run('testCanvas.width'),1920);
assert.equal(run('testCanvas.height'),1080);
assert.equal(run('GAME_WIDTH'),960);
console.log("Artwork fallback, pivot, slash frames and capped high-DPI resolution passed.");
