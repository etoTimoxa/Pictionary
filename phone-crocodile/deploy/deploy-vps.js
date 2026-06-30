const { Client } = require('ssh2');
const fs = require('fs');
const path = require('path');

const HOST = process.env.DEPLOY_HOST || '130.49.149.152';
const USER = process.env.DEPLOY_USER || 'root';
const PASS = process.env.DEPLOY_PASS;
const REMOTE_DIR = '/var/www/phone-crocodile';
const ROOT = path.join(__dirname, '..');

const BACKEND_FILES = [
  'server.js',
  'gameRoom.js',
  'dictionary.js',
  'roomManager.js',
];

function collectFiles() {
  const files = BACKEND_FILES.map((name) => ({
    local: path.join(ROOT, name),
    remote: `${REMOTE_DIR}/${name}`,
  }));

  const distDir = path.join(ROOT, 'client', 'dist');
  if (!fs.existsSync(distDir)) {
    throw new Error('client/dist not found — run npm run build first');
  }

  function walk(dir, rel = '') {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const relPath = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(full, relPath);
      } else {
        files.push({
          local: full,
          remote: `${REMOTE_DIR}/client/dist/${relPath}`,
        });
      }
    }
  }
  walk(distDir);

  files.push({
    local: path.join(__dirname, 'package.prod.json'),
    remote: `${REMOTE_DIR}/package.json`,
  });

  return files;
}

function exec(conn, cmd) {
  return new Promise((resolve, reject) => {
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      let errOut = '';
      stream.on('data', (d) => process.stdout.write(d));
      stream.stderr.on('data', (d) => {
        errOut += d;
        process.stderr.write(d);
      });
      stream.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Command failed (${code}): ${errOut}`));
      });
    });
  });
}

function ensureDir(sftp, dirPath) {
  const parts = dirPath.split('/').filter(Boolean);
  let current = '';
  return parts.reduce(
    (chain, part) =>
      chain.then(
        () =>
          new Promise((resolve, reject) => {
            current += `/${part}`;
            sftp.mkdir(current, (err) => {
              if (err && err.code !== 4) return reject(err);
              resolve();
            });
          })
      ),
    Promise.resolve()
  );
}

function upload(sftp, files) {
  return files.reduce(
    (chain, file) =>
      chain.then(async () => {
        await ensureDir(sftp, path.posix.dirname(file.remote));
        await new Promise((resolve, reject) => {
          sftp.fastPut(file.local, file.remote, (err) => (err ? reject(err) : resolve()));
        });
        console.log(`uploaded ${file.remote}`);
      }),
    Promise.resolve()
  );
}

async function main() {
  if (!PASS) {
    console.error('Set DEPLOY_PASS environment variable');
    process.exit(1);
  }

  const files = collectFiles();
  const conn = new Client();

  await new Promise((resolve, reject) => {
    conn.on('ready', resolve).on('error', reject).connect({
      host: HOST,
      port: 22,
      username: USER,
      password: PASS,
      readyTimeout: 30000,
    });
  });

  console.log('Connected to', HOST);

  const sftp = await new Promise((resolve, reject) => {
    conn.sftp((err, s) => (err ? reject(err) : resolve(s)));
  });

  await exec(conn, `mkdir -p ${REMOTE_DIR}`);
  console.log(`Uploading ${files.length} files...`);
  await upload(sftp, files);

  const setupScript = fs
    .readFileSync(path.join(__dirname, 'remote-setup-prod.sh'), 'utf8')
    .replace(/\r\n/g, '\n');

  await new Promise((resolve, reject) => {
    conn.exec(setupScript, (err, stream) => {
      if (err) return reject(err);
      let errOut = '';
      stream.on('data', (d) => process.stdout.write(d));
      stream.stderr.on('data', (d) => {
        errOut += d;
        process.stderr.write(d);
      });
      stream.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Setup failed (${code}): ${errOut}`));
      });
    });
  });

  conn.end();
  console.log(`\nDone!`);
  console.log(`  Cloud-Tags:      http://${HOST}/`);
  console.log(`  Phone Crocodile: http://${HOST}:8080/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
