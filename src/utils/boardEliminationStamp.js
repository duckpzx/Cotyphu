export function createEliminationStamp(scene, { x, y, width, height, depth, status = "bankrupt", animate = false }) {
  const surrendered = status === "surrendered";
  const ink = surrendered ? 0xffbd54 : 0xff503e;
  const textColor = surrendered ? "#ffd78b" : "#ff6953";
  const scale = height / 44;
  const left = -width / 2;
  const top = -height / 2;
  const frame = scene.add.graphics();

  frame.fillStyle(0x100c10, 0.92);
  frame.fillRoundedRect(left + 2 * scale, top + 3 * scale, width, height, 5 * scale);
  frame.fillStyle(surrendered ? 0x2e1b0b : 0x330e15, 0.98);
  frame.fillRoundedRect(left, top, width, height, 5 * scale);
  frame.lineStyle(2.6 * scale, ink, 1);
  frame.strokeRoundedRect(left, top, width, height, 5 * scale);
  frame.lineStyle(scale, ink, 0.58);
  frame.strokeRoundedRect(left + 4 * scale, top + 4 * scale, width - 8 * scale, height - 8 * scale, 2.5 * scale);
  // Small offset lines give the border the character of an ink stamp.
  frame.lineBetween(left + 10 * scale, top + 7 * scale, left + 24 * scale, top + 7 * scale);
  frame.lineBetween(-left - 24 * scale, -top - 7 * scale, -left - 10 * scale, -top - 7 * scale);

  const label = scene.add.text(0, 0, surrendered ? "ĐẦU HÀNG" : "PHÁ SẢN", {
    fontFamily: "Signika, sans-serif", fontSize: `${Math.round(27 * scale)}px`,
    fontStyle: "bold", color: textColor, stroke: "#21090b",
    strokeThickness: 2 * scale, resolution: 2,
  }).setOrigin(0.5);
  label.setScale(Math.min(1, (width - 22 * scale) / label.width));

  const stamp = scene.add.container(x, y, [frame, label]).setAngle(-8).setDepth(depth);
  if (animate) {
    stamp.setAlpha(0).setScale(1.22);
    scene.tweens.add({ targets: stamp, alpha: 1, scale: 1, duration: 250, ease: "Back.Out" });
  }
  return stamp;
}
