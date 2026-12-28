/**
 * 多分辨率图标容器封装：把分档 PNG 原样装进 ICO / ICNS。
 *
 * 为什么不用 electron-builder 的图标转换：它拿到单张 PNG 时会重新缩放生成容器，
 * 小尺寸分档精修就丢了；而源文件已是目标扩展名时它会原样使用（ICO ≥256 才放行）。
 * 纯 Node + 已装的 sharp 手写容器头，不依赖 iconutil / actool，win32 与 macOS 结果一致。
 */
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const BUILD = 'build';

/** ICO 帧清单：256 帧宽高字节写 0，512 不进 ICO */
export const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];

/** ICNS 的 Apple 标准 OSType 表（多档位复用同一 PNG，属容器规范） */
export const ICNS_CHUNKS = [
  ['icp4', 16],
  ['icp5', 32],
  ['icp6', 64],
  ['ic07', 128],
  ['ic08', 256],
  ['ic09', 512],
  ['ic10', 1024],
  ['ic11', 32],
  ['ic12', 64],
  ['ic13', 256],
  ['ic14', 512],
];

/** 统一编码为 32bit RGBA PNG，并断言尺寸与通道数 */
export async function readPng(dir, size) {
  const file = path.join(dir, `${size}.png`);
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .png({ compressionLevel: 9 })
    .toBuffer({ resolveWithObject: true });
  if (info.width !== size || info.height !== size || info.channels !== 4) {
    throw new Error(
      `图标帧不合规：${file} 实际 ${info.width}x${info.height}/${info.channels} 通道，期望 ${size}x${size}/4 通道`
    );
  }
  return data;
}

/** 7 帧 32bit RGBA PNG 的 ICO：ICONDIR 6B + 每帧 16B 目录项 + 帧数据 */
export async function buildIco(
  dir = path.join(BUILD, 'icons'),
  outFile = path.join(BUILD, 'icon.ico')
) {
  const frames = [];
  for (const size of ICO_SIZES) {
    frames.push({ size, data: await readPng(dir, size) });
  }
  const headerSize = 6 + frames.length * 16;
  const total = frames.reduce((sum, frame) => sum + frame.data.length, headerSize);
  const out = Buffer.alloc(total);

  out.writeUInt16LE(0, 0); // reserved
  out.writeUInt16LE(1, 2); // type: icon
  out.writeUInt16LE(frames.length, 4);

  let offset = headerSize;
  frames.forEach((frame, index) => {
    const at = 6 + index * 16;
    out[at] = frame.size === 256 ? 0 : frame.size;
    out[at + 1] = frame.size === 256 ? 0 : frame.size;
    out[at + 2] = 0; // 调色板色数：真彩 PNG 帧写 0
    out[at + 3] = 0; // reserved
    out.writeUInt16LE(1, at + 4); // planes
    out.writeUInt16LE(32, at + 6); // bitCount
    out.writeUInt32LE(frame.data.length, at + 8);
    out.writeUInt32LE(offset, at + 12);
    frame.data.copy(out, offset);
    offset += frame.data.length;
  });

  fs.writeFileSync(outFile, out);
  return outFile;
}

/** 11 chunk 的 ICNS：文件头 icns + BE32 总长；每 chunk 8B 头 + PNG 数据 */
export async function buildIcns(
  dir = path.join(BUILD, 'icons-mac'),
  outFile = path.join(BUILD, 'icon.icns')
) {
  const chunks = [];
  for (const [ostype, size] of ICNS_CHUNKS) {
    const data = await readPng(dir, size);
    const head = Buffer.alloc(8);
    head.write(ostype, 0, 4, 'ascii');
    head.writeUInt32BE(8 + data.length, 4);
    chunks.push(head, data);
  }
  const body = Buffer.concat(chunks);
  const head = Buffer.alloc(8);
  head.write('icns', 0, 4, 'ascii');
  head.writeUInt32BE(8 + body.length, 4);

  fs.writeFileSync(outFile, Buffer.concat([head, body]));
  return outFile;
}
