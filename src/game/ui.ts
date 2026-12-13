import Phaser from "phaser";

export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  enabled = true,
): Phaser.GameObjects.Text {
  const t = scene.add
    .text(x, y, label, {
      fontFamily: "monospace",
      fontSize: "28px",
      color: enabled ? "#ffffff" : "#666677",
      backgroundColor: "#2a2a4a",
      padding: { x: 20, y: 10 },
    })
    .setOrigin(0.5);
  if (enabled) {
    t.setInteractive({ useHandCursor: true });
    t.on("pointerover", () => t.setColor("#ffd34d"));
    t.on("pointerout", () => t.setColor("#ffffff"));
    t.on("pointerdown", onClick);
  }
  return t;
}
