import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import OSS from 'ali-oss';
import { config, isOssEnabled } from '../config.js';

let ossClient = null;

function getOssClient() {
  if (ossClient) return ossClient;
  ossClient = new OSS({
    region: config.oss.region,
    bucket: config.oss.bucket,
    accessKeyId: config.oss.accessKeyId,
    accessKeySecret: config.oss.accessKeySecret,
    secure: true
  });
  return ossClient;
}

export async function saveUploadedImage(buffer, ext) {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const filename = `${crypto.randomUUID()}.${ext}`;

  if (isOssEnabled()) {
    const objectKey = `${config.oss.prefix}${ym}/${filename}`;
    const result = await getOssClient().put(objectKey, buffer, {
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable'
      }
    });
    const url = config.oss.publicBaseUrl
      ? `${config.oss.publicBaseUrl}/${objectKey}`
      : result.url;
    return { url, storage: 'aliyun-oss', key: objectKey };
  }

  const dir = path.join(config.uploadsDir, ym);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, filename), buffer);
  return {
    url: `/uploads/${ym}/${filename}`,
    storage: 'local',
    key: `${ym}/${filename}`
  };
}
