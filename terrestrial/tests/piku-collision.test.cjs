// Run with: node terrestrial/tests/piku-collision.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../piku-game.js"), "utf8");
const marker = "    window.PikuTerrestrialRun = {";
assert.ok(source.includes(marker));
const context = { window: { matchMedia: () => ({ matches: false }) } };
vm.runInNewContext(source.replace(marker,
    "    window.testGame = PikuTerrestrialRun; window.testRock = makeRockVertices;\n" + marker), context);

function contact({ dx, width = 470, kind = "rock", jump = 0, worldX = 0 }) {
    const game = Object.create(context.window.testGame.prototype);
    game.width = width;
    game.height = 500;
    game.state = "playing";
    const radius = 24;
    game.game = {
        elapsed: 0, invulnerable: 0, mood: "normal", vy: 0,
        jumpAge: null, jumpStartOffset: 0, leadOffset: 0,
        y: game.restingY() - jump, worldX, distance: worldX, nextSpawn: 1e9,
        lastDistanceHud: 0,
        objects: [{ kind, x: worldX + dx, y: game.groundY() - radius * .65,
            radius, vertices: context.window.testRock(radius, 12345) }]
    };
    let hit = false;
    game.hitObstacle = () => { hit = true; };
    game.refreshHud = () => {};
    game.update(0);
    return hit;
}

test("a visible gap never damages the rover", () => {
    for (const width of [320, 470, 900]) {
        const scale = Math.max(.72, Math.min(width / 470, 1.04));
        for (const kind of ["rock", "debris"])
            assert.equal(contact({ dx: 91 * scale + 35, width, kind }), false);
    }
});
test("contact with the front wheel damages the rover", () => {
    for (const width of [320, 470, 900]) {
        const scale = Math.max(.72, Math.min(width / 470, 1.04));
        for (const kind of ["rock", "debris"])
            assert.equal(contact({ dx: 56 * scale + 5, width, kind }), true);
    }
});
test("jumping clear avoids damage and world position does not change contact", () => {
    assert.equal(contact({ dx: 56, jump: 120 }), false);
    assert.equal(contact({ dx: 56, worldX: 10000 }), contact({ dx: 56 }));
});

test("jump moves forward, rises higher and clears the rear of a stone", () => {
    const game = Object.create(context.window.testGame.prototype);
    game.width = 470;
    game.height = 500;
    game.state = "playing";
    const radius = 24;
    game.game = {
        elapsed: 0, invulnerable: 0, mood: "normal", vy: 0,
        jumpAge: null, jumpStartOffset: 0, leadOffset: 0,
        y: game.restingY(), worldX: 0, distance: 0, nextSpawn: 1e9,
        lastDistanceHud: 0,
        objects: [{ kind: "rock", x: 200, y: game.groundY() - radius * .65,
            radius, vertices: context.window.testRock(radius, 12345) }]
    };
    let hit = false, minY = game.game.y, maxLead = 0, previousX = 0;
    game.hitObstacle = () => { hit = true; };
    game.refreshHud = () => {};
    game.jump();
    for (let i = 0; i < 180; i++) {
        game.update(1 / 120);
        minY = Math.min(minY, game.game.y);
        maxLead = Math.max(maxLead, game.game.leadOffset);
        assert.ok(game.game.worldX >= previousX);
        previousX = game.game.worldX;
    }
    assert.equal(hit, false);
    assert.ok(game.restingY() - minY > 160);
    assert.ok(maxLead >= 43);
    assert.ok(game.game.worldX > 225 * 1.5);
    assert.equal(game.game.jumpAge, null);
});
