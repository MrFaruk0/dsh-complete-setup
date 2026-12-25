"""Install a new local stack. Called by install.ps1 after prerequisite checks."""
import hashlib
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import urllib.request

REPO = Path(__file__).resolve().parent
AVENOX = 'https://codeload.github.com/avenoxai/avenoxbeyin/tar.gz/refs/tags/v3.28.0'
ARCHIVE = '00f8e736151648828190e6dd2d51b3288ad9554ac36b168847d9c5a14b0e26e2'
ORIGINAL = '8aac2ac208b17b9529a8a1ccbf96b6d4a904b7b01a6697dc70425544a9f08cbf'
GEMINI = 'sha512-wvOUB2+GXKtLnpvCHrvHCkkZ0IP44lF/ErUP35Oz5sW+u4zE+MJP7fONiNLp7ScYdsf9ez1Bx87U8sCaBXCIUQ=='


def require(ok):
    if not ok:
        raise RuntimeError('validation failed')


def install(root):
    require(root.is_absolute() and not root.is_relative_to(REPO) and not root.exists())
    root.mkdir(mode=0o700)
    home, vault, source = root / 'home', root / 'vault', root / 'avenox'
    for directory in (home, vault, source, root / 'workspace'):
        directory.mkdir()
    node = Path(shutil.which('node.exe')).resolve()
    npm = node.parent / 'node_modules/npm/bin/npm-cli.js'
    require(npm.is_file())
    env = {k: os.environ[k] for k in ('SYSTEMROOT', 'WINDIR', 'SYSTEMDRIVE', 'PROGRAMDATA',
           'PATH', 'PATHEXT', 'COMSPEC', 'PROGRAMFILES', 'PROCESSOR_ARCHITECTURE') if k in os.environ}
    env.update(HOME=str(home), USERPROFILE=str(home), LOCALAPPDATA=str(home / 'local'),
               APPDATA=str(home / 'app'), TEMP=str(home), TMP=str(home), PYTHONUTF8='1',
               BEYIN_V3_NO_SPAWN='1', BEYIN_UPDATES_OFF='1', DSH_HOME=str(root / 'profile'),
               DSH_SETUP_HOME=str(root), DSH_BRAIN_VAULT=str(vault), DSH_BRAIN_PYTHON=sys.executable,
               npm_config_cache=str(home / 'cache'), npm_config_logs_max='0', npm_config_ignore_scripts='true')

    def run(*args, cwd=root):
        return subprocess.run(args, cwd=cwd, env=env, capture_output=True, check=True,
                              timeout=600, stdin=subprocess.DEVNULL).stdout

    print('1/5  Verifying AvenoxBeyin v3.28.0', flush=True)
    with urllib.request.urlopen(AVENOX, timeout=60) as response:
        data = response.read(16 * 1024 * 1024)
    require(hashlib.sha256(data).hexdigest() == ARCHIVE)
    with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as archive:
        for member in archive:
            name = member.name.partition('/')[2]
            if not member.isfile() or not (name.startswith(('scripts/', 'template/')) or
                                           name in ('VERSION', 'LICENSE', 'README.md')):
                continue
            dest = (source / name).resolve()
            require(dest.is_relative_to(source))
            dest.parent.mkdir(parents=True, exist_ok=True)
            with dest.open('xb') as out:
                shutil.copyfileobj(archive.extractfile(member), out)
    require((source / 'LICENSE').is_file())
    print('2/5  Initializing a new vault and checking the DSH hook', flush=True)
    run(sys.executable, 'scripts/install_v3.py', '--vault', vault, '--state', root / 'state',
        '--version', '3.28.0', cwd=source)
    hook = vault / '.claude/scripts/beyin_v3_hook.py'
    require(not hook.is_symlink() and hook.resolve().is_relative_to(vault))
    require(hashlib.sha256(hook.read_bytes().replace(b'\r\n', b'\n')).hexdigest() == ORIGINAL)
    run(node, REPO / 'prepare-hook.mjs')
    shutil.copyfile(root / hook.name, hook)
    run(sys.executable, vault / 'beyin.py', '--vault', vault, '--state', root / 'state', 'sync')
    run(node, REPO / 'prepare-bridge.mjs')
    print('3/5  Verifying Usage and running its tests', flush=True)
    usage = root / 'dsh-usage'
    run(node, REPO / 'prepare-usage-locked.mjs')
    run(node, npm, 'ci', '--ignore-scripts', '--no-audit', '--no-fund', cwd=usage)
    run(node, '--test', cwd=usage)
    print('4/5  Installing DSH and the Antigravity provider', flush=True)
    (root / 'package.json').write_text('{"private":true}', encoding='utf8')
    run(node, npm, 'install', '--save-exact', '--ignore-scripts', '--no-fund', '--no-audit',
        '@deepseek-ai/dsh@0.3.0-rc.4', '@muou000/dsh-antigravity@2.3.0', 'pnpm@11.8.0')
    env['PATH'] = str(root / 'node_modules/.bin') + os.pathsep + env['PATH']
    lock = json.loads((root / 'package-lock.json').read_bytes())
    ag = 'node_modules/@muou000/dsh-antigravity'
    require(lock['packages'][ag]['integrity'] == GEMINI)
    print('5/5  Registering all three plugins in the new web profile', flush=True)
    cli = root / 'node_modules/@deepseek-ai/dsh/lib/bin.js'
    run(node, cli, 'complete', '--from-default-profile', 'web', '--dump-config')
    run(node, cli, 'plugin', '--profile', 'complete', 'add', '--ignore-scripts',
        *('link:' + str(p) for p in (root / 'dsh-localbrain', usage, root / ag)))
    config = run(node, cli, 'complete', '--dump-config')
    for key in (b'@local/dsh-localbrain', b'@muou000/dsh-antigravity', b'dsh-usage',
                b'openai-codex', b'portable-gemini-preset', b'dsh-llm-deepseek'):
        require(key in config)
    with (root / 'Start DSH.cmd').open('x', encoding='ascii', newline='\r\n') as out:
        out.write('@echo off\nsetlocal\nset "PATH=%~dp0node_modules\\.bin;%PATH%"\nset "DSH_HOME=%~dp0profile"\ncd /d "%~dp0workspace" || exit /b 1\n')
        out.write('node "%~dp0node_modules\\@deepseek-ai\\dsh\\lib\\bin.js" complete\nif errorlevel 1 pause\n')
    print('Profile verified. Launch Start DSH.cmd in the destination. Sign in yourself.')


if __name__ == '__main__':
    try:
        install(Path(sys.argv[1]).resolve())
    except Exception as error:
        print('Setup stopped:', type(error).__name__, 'at the last stage above. Use a fresh destination to retry.')
        sys.exit(1)
