import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Sube los 1,324 GIFs animados (videos/) y 1,324 miniaturas (images/) del dataset local
 * a un bucket público de Supabase Storage para servirlos con CDN global desde Vercel.
 *
 * Variables requeridas en backend/.env:
 * - SUPABASE_URL=https://<tu-proyecto>.supabase.co
 * - SUPABASE_SERVICE_ROLE_KEY=<tu-service-role-key>
 * - SUPABASE_STORAGE_BUCKET=exercises-media
 */
const DATASET_DIR = path.resolve(process.cwd(), 'storage', 'exercises-dataset');

const supabaseUrl = process.env['SUPABASE_URL']?.replace(/\/+$/, '') ?? '';
const serviceRoleKey = process.env['SUPABASE_SERVICE_ROLE_KEY']?.trim() ?? '';
const bucket = process.env['SUPABASE_STORAGE_BUCKET']?.trim() || 'exercises-media';

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    '❌ Configura SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en backend/.env antes de ejecutar este script.',
  );
  process.exit(1);
}

async function ensurePublicBucket(): Promise<void> {
  const res = await fetch(`${supabaseUrl}/storage/v1/bucket`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceRoleKey}`,
      apikey: serviceRoleKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      id: bucket,
      name: bucket,
      public: true,
    }),
  });

  if (res.ok) {
    console.log(`🪣 Bucket público "${bucket}" creado en Supabase Storage.`);
    return;
  }

  // 409 / Duplicate significa que ya existe
  if (res.status === 409 || res.status === 400) {
    console.log(`🪣 Usando bucket existente "${bucket}".`);
    return;
  }

  throw new Error(
    `No se pudo crear/verificar el bucket (${res.status}): ${await res.text()}`,
  );
}

async function uploadFolder(
  subDir: 'images' | 'videos',
  contentType: string,
): Promise<number> {
  const dirPath = path.join(DATASET_DIR, subDir);
  const files = (await fs.readdir(dirPath)).filter(
    (f) => f.endsWith('.jpg') || f.endsWith('.gif'),
  );

  console.log(`📤 Subiendo ${files.length} archivos desde ${subDir}/...`);

  const concurrency = 12;
  let uploaded = 0;
  let failed = 0;

  for (let i = 0; i < files.length; i += concurrency) {
    const chunk = files.slice(i, i + concurrency);
    await Promise.all(
      chunk.map(async (fileName) => {
        const buffer = await fs.readFile(path.join(dirPath, fileName));
        const objectPath = `${subDir}/${fileName}`;
        const url = `${supabaseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath}`;

        const res = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${serviceRoleKey}`,
            apikey: serviceRoleKey,
            'Content-Type': contentType,
            'x-upsert': 'true',
            'cache-control': '31536000',
          },
          body: buffer,
        });

        if (res.ok) {
          uploaded += 1;
        } else {
          failed += 1;
        }
      }),
    );

    if ((i + concurrency) % 240 === 0 || i + concurrency >= files.length) {
      console.log(`   → ${subDir}: ${uploaded}/${files.length} subidos (fallos: ${failed})`);
    }
  }

  return uploaded;
}

async function main(): Promise<void> {
  await ensurePublicBucket();
  const imagesCount = await uploadFolder('images', 'image/jpeg');
  const videosCount = await uploadFolder('videos', 'image/gif');

  const publicBaseUrl = `${supabaseUrl}/storage/v1/object/public/${bucket}`;
  console.log('\n✅ Subida completada!');
  console.log(`   Miniaturas JPG: ${imagesCount}`);
  console.log(`   GIFs animados:  ${videosCount}`);
  console.log('\n👉 Configura esta variable en Vercel (Production & Preview):');
  console.log(`   MEDIA_BASE_URL=${publicBaseUrl}`);
}

main().catch((err) => {
  console.error('❌ Error subiendo medios a Supabase Storage:', err);
  process.exit(1);
});
