// Run with: node --test dynamics/tests/piku-collision.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "../piku-game.js"), "utf8");
const marker = "    window.PikuDeepDive = {";
assert.ok(source.includes(marker));
const context = { window: { matchMedia: () => ({ matches: false }) } };
vm.runInNewContext(source.replace(marker, "    window.TestGame = PikuDeepDive;\n" + marker), context);

function runContact({ x, y, width = 470, kind = "rock", radius = 2, elapsed = 0 }) {
    const game = Object.create(context.window.TestGame.prototype);
    const vertices = [[-radius,-radius],[radius,-radius],[radius,radius],[-radius,radius]];
    game.width = width;
    game.state = "playing";
    game.input = { keys: new Set(), pointers: new Map(), dragY: null };
    game.game = {
        elapsed, invulnerable: 0, sonarCooldown: 0, sonarAge: -1, mood: "normal",
        y: 250, vy: 0, worldX: 0, distance: 0, nextSpawn: 1e9, lastDistanceHud: 0,
        objects: [{ kind, x, y: 250 + y, radius, vertices }]
    };
    let hit = false;
    game.safeBounds = () => ({ top: 58, bottom: 450 });
    game.hitObstacle = () => { hit = true; };
    game.refreshSonarHud = () => {};
    game.update(0);
    return hit;
}

test("rock contacts follow the hull and cockpit", () => {
    assert.equal(runContact({ x: 116, y: 0 }), true);
    assert.equal(runContact({ x: -7, y: -49 }), true);
    assert.equal(runContact({ x: -85, y: -51 }), true);
});

test("empty corners around the nose and cockpit do not hit", () => {
    assert.equal(runContact({ x: 115, y: 39 }), false);
    assert.equal(runContact({ x: 70, y: -49 }), false);
    assert.equal(runContact({ x: 130, y: 0 }), false);
});

test("collision scales with the rendered submarine", () => {
    assert.equal(runContact({ x: 83, y: 0, width: 320 }), true);
    assert.equal(runContact({ x: 105, y: 0, width: 320 }), false);
});

test("coral only collides along its visible branches", () => {
    assert.equal(runContact({ x: 0, y: 0, kind: "coral", radius: 30 }), true);
    assert.equal(runContact({ x: 0, y: 100, kind: "coral", radius: 30 }), false);
});
