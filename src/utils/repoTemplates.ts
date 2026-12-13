export function buildSyncWorkflowYaml(filePath = 'data/faraid-sync.json', branch = 'main'): string {
  return `name: Sinkronisasi & Validasi Data Faraid Otomatis

on:
  push:
    branches:
      - ${branch}
    paths:
      - '${filePath}'
  schedule:
    # Backup snapshot mingguan setiap hari Ahad pukul 00:00 UTC
    - cron: '0 0 * * 0'
  workflow_dispatch:

permissions:
  contents: write

jobs:
  validate-and-snapshot:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Validasi Struktur JSON & Ringkasan Kasus Faraid
        run: |
          node -e '
            const fs = require("fs");
            const file = "${filePath}";
            if (!fs.existsSync(file)) {
              console.error("File sinkronisasi tidak ditemukan:", file);
              process.exit(1);
            }
            const data = JSON.parse(fs.readFileSync(file, "utf8"));
            if (!Array.isArray(data.savedCases)) {
              console.error("Format savedCases tidak valid.");
              process.exit(1);
            }
            console.log("Sinkronisasi valid. Jumlah kasus tersimpan:", data.savedCases.length);
            console.log("Pembaruan terakhir:", data.updatedAt || "-");
          '

      - name: Buat Snapshot Arsip Berkala (Schedule / Manual)
        if: github.event_name == 'schedule' || github.event_name == 'workflow_dispatch'
        run: |
          mkdir -p backups
          DATE_TAG=$(date -u +"%Y-%m-%d")
          cp "${filePath}" "backups/faraid-backup-\${DATE_TAG}.json"
          git config user.name "Faraid Auto-Sync Bot"
          git config user.email "actions@users.noreply.github.com"
          git add "backups/faraid-backup-\${DATE_TAG}.json"
          if ! git diff --cached --quiet; then
            git commit -m "chore: snapshot arsip faraid \${DATE_TAG}"
            git push
          else
            echo "Tidak ada perubahan snapshot baru."
          fi
`;
}

export function buildRepoReadmeMd(repoName: string, filePath = 'data/faraid-sync.json'): string {
  return `# ${repoName}

Repository penyimpanan cloud dan sinkronisasi otomatis untuk aplikasi **Kalkulator Waris Faraid [Mazhab Imam Syafi'ie]**.

## Struktur Repository

- \`${filePath}\` — Berkas JSON utama yang menyimpan kasus aktif dan seluruh riwayat perhitungan waris dari aplikasi offline/PWA.
- \`.github/workflows/faraid-auto-sync.yml\` — GitHub Actions untuk memvalidasi integritas JSON setiap kali aplikasi melakukan sinkronisasi dan membuat snapshot cadangan berkala ke folder \`backups/\`.
- \`backups/\` — Arsip cadangan otomatis mingguan.

## Cara Kerja Sinkronisasi Otomatis

1. **Offline-First**: Setiap perhitungan dan riwayat kasus disimpan langsung di perangkat pengguna (\`localStorage\`) dan tetap dapat diakses tanpa koneksi internet.
2. **Antrean Sinkronisasi**: Perubahan yang dibuat saat offline ditandai sebagai tertunda (*pending sync*).
3. **Auto-Sync ke GitHub**: Saat perangkat terhubung ke internet dan akun GitHub OAuth aktif, aplikasi otomatis mendorong pembaruan ke \`${filePath}\` melalui GitHub Contents API.
4. **Validasi Otomatis**: GitHub Actions akan memverifikasi validitas berkas JSON setiap kali commit sinkronisasi masuk.
`;
}

export const DEPLOY_PAGES_WORKFLOW_YAML = `name: Build & Deploy PWA Faraid ke GitHub Pages

on:
  push:
    branches:
      - main
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist

  deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
`;
