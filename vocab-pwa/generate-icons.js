#!/usr/bin/env node
// generate-icons.js — 用 Canvas 產生 PWA 圖示
// 執行：node generate-icons.js
// 需要：npm install canvas

const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'icons');
if (!fs.existsSync(dir)) fs.mkdirSync(dir);

function drawIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const r = size * 0.18; // corner radius

  // Background
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(size - r, 0);
  ctx.quadraticCurveTo(size, 0, size, r);
  ctx.lineTo(size, size - r);
  ctx.quadraticCurveTo(size, size, size - r, size);
  ctx.lineTo(r, size);
  ctx.quadraticCurveTo(0, size, 0, size - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#4338CA');
  grad.addColorStop(1, '#7c73f0');
  ctx.fillStyle = grad;
  ctx.fill();

  // Book icon
  const s = size * 0.55;
  const ox = (size - s) / 2;
  const oy = (size - s) / 2;
  const lw = size * 0.045;

  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Book outline
  ctx.beginPath();
  ctx.moveTo(ox + s * 0.15, oy + s);
  ctx.lineTo(ox + s * 0.15, oy + s * 0.15);
  ctx.quadraticCurveTo(ox + s * 0.15, oy, ox + s * 0.35, oy);
  ctx.lineTo(ox + s, oy);
  ctx.lineTo(ox + s, oy + s);
  ctx.lineTo(ox + s * 0.35, oy + s);
  ctx.quadraticCurveTo(ox + s * 0.15, oy + s, ox + s * 0.15, oy + s);
  ctx.stroke();

  // Spine
  ctx.beginPath();
  ctx.moveTo(ox + s * 0.15, oy + s * 0.15);
  ctx.lineTo(ox + s * 0.15, oy + s);
  ctx.stroke();

  // Lines on book
  ctx.lineWidth = lw * 0.7;
  ctx.globalAlpha = 0.7;
  [[0.38, 0.28, 0.85, 0.28],[0.38, 0.45, 0.85, 0.45],[0.38, 0.62, 0.65, 0.62]].forEach(([x1,y1,x2,y2]) => {
    ctx.beginPath();
    ctx.moveTo(ox + s * x1, oy + s * y1);
    ctx.lineTo(ox + s * x2, oy + s * y2);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  return canvas.toBuffer('image/png');
}

[192, 512].forEach(size => {
  const buf = drawIcon(size);
  const p = path.join(dir, `icon-${size}.png`);
  fs.writeFileSync(p, buf);
  console.log(`✓ icons/icon-${size}.png`);
});

console.log('\n圖示產生完成！');
