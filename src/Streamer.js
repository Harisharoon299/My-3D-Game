/**
 * Streams the world in and out around the player, GTA-style: only the grid
 * cells inside the draw distance stay in the scene. Far cells give back their
 * GPU buffers and come back when the player returns.
 */
export const CELL_SIZE = 48;

export class Streamer {
  constructor({ loadRadius = 150, unloadRadius = 190, budget = 2, snapBudget = 48 } = {}) {
    this.loadRadius = loadRadius;
    this.unloadRadius = unloadRadius;
    this.budget = budget;
    this.snapBudget = snapBudget;
    this.items = [];
    this.timer = 0;
    this.loadedCount = 0;
    this.loads = 0;
    this.unloads = 0;
  }

  add(item) {
    item.loaded = false;
    item.r = item.r ?? 0;
    item.x = item.x ?? 0;
    item.z = item.z ?? 0;
    this.items.push(item);
    return item;
  }

  /**
   * @param {number} px player x
   * @param {number} pz player z
   * @param {number} dt seconds since the last call
   * @param {boolean} snap load the area at once (start, teleport)
   */
  update(px, pz, dt = 0, snap = false) {
    this.timer -= dt;
    if (!snap && this.timer > 0) return;
    this.timer = 0.25;

    for (const it of this.items) {
      if (!it.loaded) continue;
      const d = Math.hypot(it.x - px, it.z - pz);
      if (d > this.unloadRadius + it.r) {
        it.unload(it);
        it.loaded = false;
        this.loadedCount--;
        this.unloads++;
      }
    }

    const near = [];
    for (const it of this.items) {
      if (it.loaded) continue;
      const d = Math.hypot(it.x - px, it.z - pz);
      if (d <= this.loadRadius + it.r) {
        it._d = d;
        near.push(it);
      }
    }
    if (!near.length) return;
    near.sort((a, b) => a._d - b._d);
    const max = snap ? Math.max(this.budget, this.snapBudget) : this.budget;
    const n = Math.min(max, near.length);
    for (let i = 0; i < n; i++) {
      const it = near[i];
      it.load(it);
      it.loaded = true;
      this.loadedCount++;
      this.loads++;
    }
  }
}
