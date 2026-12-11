import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function run(cmd, options = {}) {
  return execSync(cmd, { stdio: options.capture ? 'pipe' : 'inherit', encoding: 'utf8' });
}

function summarizeLocalData() {
  try {
    const cfgPath = path.resolve('data', 'admin-config.json');
    if (!fs.existsSync(cfgPath)) return null;
    const c = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    const spaces = Array.isArray(c.spaces) ? c.spaces.length : 0;
    const devices = Array.isArray(c.spaces)
      ? c.spaces.reduce((acc, s) => acc + (Array.isArray(s.devices) ? s.devices.length : 0), 0)
      : 0;
    const scenes = Array.isArray(c.scenes) ? c.scenes.length : 0;
    const cameras = Array.isArray(c.cameras) ? c.cameras.length : 0;
    const deckPcs = Array.isArray(c.deckPcs) ? c.deckPcs.length : 0;
    const deckKeys = Array.isArray(c.deckPcs)
      ? c.deckPcs.reduce((acc, p) => acc + (Array.isArray(p.keys) ? p.keys.length : 0), 0)
      : 0;
    const iconsDir = path.resolve('data', 'deck-icons');
    const deckIcons = fs.existsSync(iconsDir)
      ? fs.readdirSync(iconsDir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).length
      : 0;
    return { spaces, devices, scenes, cameras, deckPcs, deckKeys, deckIcons };
  } catch {
    return null;
  }
}

try {
  // 1. Git deposu kontrolü
  try {
    run('git rev-parse --is-inside-work-tree', { capture: true });
  } catch {
    console.error('[push] Hata: Bu klasör henüz bir Git deposu değil. Önce "git init" yapılmalıdır.');
    process.exit(1);
  }

  // 2. Remote origin kontrolü
  const remotes = run('git remote', { capture: true }).trim().split(/\r?\n/).filter(Boolean);
  if (!remotes.includes('origin')) {
    console.error('[push] Hata: "origin" remote adresi tanımlı değil.');
    console.error('Örnek: git remote add origin https://github.com/KULLANICI/REPO.git');
    process.exit(1);
  }

  // 3. Tüm dosyaları sahneye al (.gitignore hariç — data/admin-config.json, layout.json ve deck-icons dahil)
  run('git add -A');

  const dataSummary = summarizeLocalData();
  if (dataSummary) {
    console.log(
      `[push] Local kayıt özeti: ${dataSummary.spaces} oda, ${dataSummary.devices} cihaz, ` +
        `${dataSummary.scenes} senaryo, ${dataSummary.cameras} kamera, ` +
        `${dataSummary.deckPcs} Deck PC (${dataSummary.deckKeys} tuş), ${dataSummary.deckIcons} özel ikon`
    );
  }

  // 4. Değişiklik varsa commit oluştur
  const status = run('git status --porcelain', { capture: true }).trim();
  if (status) {
    const changedDataFiles = status
      .split(/\r?\n/)
      .map((line) => line.slice(3).trim())
      .filter((f) => f.startsWith('data/'));
    if (changedDataFiles.length > 0) {
      console.log(`[push] Güncellenen veri dosyaları: ${changedDataFiles.join(', ')}`);
    }
    const customMsg = process.argv.slice(2).join(' ').trim();
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const message = customMsg || `chore: dashboard guncellemesi (${now})`;
    const safeMsg = message.replace(/"/g, '\\"');
    run(`git commit -m "${safeMsg}"`);
  } else {
    console.log('[push] Commit edilecek yeni değişiklik yok, mevcut dal gönderiliyor...');
  }

  // 5. GitHub'a gönder
  const branch = run('git branch --show-current', { capture: true }).trim() || 'main';
  run(`git push -u origin ${branch}`);
  console.log(`\n[push] Tüm dosyalar ve local kayıtlar başarıyla "origin/${branch}" dalına gönderildi.`);
  console.log('[push] Sunucuda güncellemek için: ./update.sh');
} catch (err) {
  console.error('[push] İşlem sırasında hata oluştu.');
  process.exit(err.status || 1);
}
