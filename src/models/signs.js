import * as THREE from 'three';

const FAMILY = '"Baloo 2","Trebuchet MS",sans-serif';
const live = new Set();
export const font = (weight, size) => `${weight} ${size}px ${FAMILY}`;

/** A painted canvas as a material. Signs are redrawn once the web font arrives. */
export function sign(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new THREE.MeshLambertMaterial({ map: texture });
  const paint = () => {
    draw(canvas.getContext('2d'), width, height);
    texture.needsUpdate = true;
  };
  paint();
  live.add(paint);
  material.addEventListener('dispose', () => {
    live.delete(paint);
    texture.dispose();
  });
  return material;
}
export const repaintSigns = () => live.forEach((paint) => paint());

/** Largest size at which `text` fits the width. */
export function fitText(c, text, weight, size, width) {
  c.font = font(weight, size);
  const actual = c.measureText(text).width;
  if (actual > width) c.font = font(weight, (size * width) / actual);
}
