import { WING_ANCHORS } from "./wingAnchors.js";
import { fetchPlayerWings } from "./playerWings.js";

export const WING_TEXTURE = "wing_cosmetics_v2";
const FRAME_WIDTH = 144;
const FRAME_HEIGHT = 112;
const FRAMES_PER_WING = 13;
const FLAP_FRAMES = FRAMES_PER_WING - 1;
const PIVOT_Y = 84 / FRAME_HEIGHT;
const sceneWings = new WeakMap();

export function preloadWingAnimation(scene) {
  if (!scene.textures.exists(WING_TEXTURE)) {
    scene.load.spritesheet(WING_TEXTURE, "assets/atlases/wings/wing-cosmetics-v2.webp", {
      frameWidth: FRAME_WIDTH,
      frameHeight: FRAME_HEIGHT,
    });
  }
}

export function wingCardFrame(id) {
  return (id - 1) * FRAMES_PER_WING + FLAP_FRAMES;
}

function createWingAnimation(scene, id, actor, character, skin) {
  const firstFrame = (id - 1) * FRAMES_PER_WING;
  if (!scene.textures.exists(WING_TEXTURE) || !scene.textures.get(WING_TEXTURE).has(firstFrame)) return null;
  const image = scene.add.image(actor.x, actor.y, WING_TEXTURE, firstFrame).setOrigin(0.5, PIVOT_Y);
  if (actor.mask) image.setMask(actor.mask);
  if (actor.parentContainer) {
    const container = actor.parentContainer;
    container.addAt(image, container.getIndex(actor));
  }
  const wing = { id, image, firstFrame, progress: 0, lastFrame: firstFrame, anchors: WING_ANCHORS[`${character}_${skin}`] };
  updateWingAnimation(wing, actor, 0);
  return wing;
}

function updateWingAnimation(wing, actor, delta) {
  const { image, anchors } = wing;
  const visible = actor.visible && actor.alpha > 0;
  if (image.visible !== visible) image.setVisible(visible);
  if (!visible) return;

  const animation = actor.anims?.currentAnim?.key || "";
  const pose = animation.endsWith("_run_throw") ? "run_throw" : animation.endsWith("_hurt") ? "hurt" : "idle";
  const poseIndex = (actor.anims?.currentFrame?.index || 1) - 1;
  const [anchorX, anchorY] = anchors?.[pose]?.[poseIndex] || [99, 151];
  wing.progress = (wing.progress + delta * (pose === "run_throw" ? 19 : 14) / 1000) % FLAP_FRAMES;
  const frame = wing.firstFrame + Math.floor(wing.progress);
  if (frame !== wing.lastFrame) {
    image.setFrame(frame);
    wing.lastFrame = frame;
  }

  const mirrored = actor.flipX;
  const localX = ((mirrored ? 1 - anchorX / 224 : anchorX / 224) - actor.originX) * actor.displayWidth;
  const localY = (anchorY / 224 - actor.originY) * actor.displayHeight;
  const cos = Math.cos(actor.rotation);
  const sin = Math.sin(actor.rotation);
  image.setPosition(actor.x + localX * cos - localY * sin, actor.y + localX * sin + localY * cos);
  image.setScale(actor.displayWidth / 172, actor.displayHeight / 172);
  image.setFlipX(mirrored).setRotation(actor.rotation).setAlpha(actor.alpha);
  const depth = actor.depth - 0.1;
  if (image.depth !== depth) image.setDepth(depth);
}

// All character views share one update handler per scene. The wing's lifetime
// follows the sprite, including sprites that are rebuilt when a panel changes.
export function setCharacterWing(scene, actor, character, skin, wingId, userId) {
  if (!actor?.scene) return;
  if (wingId != null && !(Number(wingId) > 0)) {
    const entries = sceneWings.get(scene);
    entries?.get(actor)?.animation?.image.destroy();
    entries?.delete(actor);
    return;
  }
  if (wingId == null && !userId) return;

  let entries = sceneWings.get(scene);
  if (!entries) {
    entries = new Map();
    sceneWings.set(scene, entries);
    const update = (_time, delta) => {
      for (const [sprite, entry] of entries) {
        if (sprite.active && entry.animation?.image.active) updateWingAnimation(entry.animation, sprite, delta);
      }
    };
    scene.events.on("postupdate", update);
    scene.events.once("shutdown", () => {
      scene.events.off("postupdate", update);
      sceneWings.delete(scene);
      entries.clear();
    });
  }

  const previous = entries.get(actor);
  const id = wingId == null ? null : Number(wingId);
  if (previous?.id === id && previous.userId === userId) return;
  previous?.animation?.image.destroy();
  if (!previous) actor.once("destroy", () => {
    entries.get(actor)?.animation?.image.destroy();
    entries.delete(actor);
  });

  const entry = { id, userId, animation: null };
  entries.set(actor, entry);
  const show = (activeId) => {
    if (entries.get(actor) !== entry || !actor.scene) return;
    if (activeId > 0) entry.animation = createWingAnimation(scene, activeId, actor, character, skin);
  };
  if (id != null) {
    show(id);
  } else {
    fetchPlayerWings(userId)
      .then(data => show(Number(data.active_wing_id)))
      .catch(() => {});
  }
}
