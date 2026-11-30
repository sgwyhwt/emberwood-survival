// Emberwood — tuning constants. One place for every number the game balances on.
var EW = window.EW || (window.EW = {});

EW.CFG = {
  TILE: 48,                 // pixels per world tile
  WORLD_TILES: 64,          // world is 64 x 64 tiles
  SEED: 20261130,           // fixed seed: the same forest every load

  VIEW_W: 1280,
  VIEW_H: 800,

  CYCLE_SECONDS: 240,       // full day+night loop
  DAY_SECONDS: 150,         // daylight portion of the cycle
  DUSK_SECONDS: 18,         // sunset blend at the end of the day

  PLAYER_SPEED: 185,        // px per second
  PLAYER_RADIUS: 16,
  PLAYER_MAX_HEALTH: 100,
  PLAYER_MAX_HUNGER: 100,

  HUNGER_DRAIN_DAY: 0.42,   // hunger points per second
  HUNGER_DRAIN_NIGHT: 0.72,
  HUNGER_DRAIN_RAIN: 0.15,  // extra drain while it rains
  STARVE_DAMAGE: 2.0,       // health per second at zero hunger
  REGEN_NEAR_FIRE: 1.4,     // health per second near campfire / shelter
  REGEN_NEAR_SHELTER: 2.2,

  AXE_DAMAGE: 10,
  AXE_REACH: 78,
  SPEAR_DAMAGE: 17,
  SPEAR_REACH: 118,
  SWING_SECONDS: 0.32,

  TREE_HP: 3,               // chops to fell a tree (yields 3 wood)
  ROCK_HP: 4,               // hits to crack a rock (yields 2 stone)
  BUSH_BERRIES: 3,          // berries per bush, regrows over time
  BUSH_REGROW_SECONDS: 90,

  WOLF_HP: 30,
  WOLF_SPEED: 132,
  WOLF_BITE: 8,
  WOLF_BITE_COOLDOWN: 1.1,
  WOLF_MAX_NIGHT: 4,        // wolves alive at once, grows with the day count
  WOLF_SPAWN_RADIUS: 560,   // spawn distance from the player
  WOLF_MEAT_DROP: 2,

  LIGHT_CAMPFIRE: 235,
  LIGHT_TORCH: 175,
  LIGHT_PLAYER: 70,

  BERRY_FOOD: 14,           // hunger restored by one berry
  COOKED_FOOD: 42,
  RAW_FOOD: 8,              // eating raw meat costs a little health

  COST_CAMPFIRE: { wood: 5, stone: 3 },
  COST_SHELTER: { wood: 8, stone: 0 },
  COST_SPEAR: { wood: 3, stone: 2 },
  COST_TORCH: { wood: 2, stone: 1 },
};

EW.CFG.WORLD_PX = EW.CFG.TILE * EW.CFG.WORLD_TILES;
