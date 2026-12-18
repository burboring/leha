<?php
declare(strict_types=1);
// Общие функции админки: сессия, защита от подбора пароля, чтение и проверка данных визитки.

const ROOT = __DIR__ . '/..';
const DATA = ROOT . '/data';
const CONFIG_FILE = ROOT . '/config.js';
const SOCIAL_IDS = ['instagram' => 'Instagram', 'threads' => 'Threads', 'telegram' => 'Telegram', 'max' => 'MAX', 'vk' => 'ВКонтакте'];
const MAX_TRIES = 5;
const LOCK_SECONDS = 900;

function is_https(): bool {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
}

function boot(): void {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex, nofollow');
    header('X-Frame-Options: DENY');
    header('X-Content-Type-Options: nosniff');
    session_name('vzsid');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Strict']);
    session_start();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
}

function out(array $data, int $code = 200): never {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function fail(string $msg, int $code = 400): never { out(['error' => $msg], $code); }

function body(): array {
    $raw = file_get_contents('php://input');
    $j = json_decode($raw ?: '', true);
    return is_array($j) ? $j : [];
}

// ---------- пароль ----------
function auth_read(): array {
    $f = DATA . '/auth.json';
    if (!is_file($f)) return [];
    $j = json_decode((string)file_get_contents($f), true);
    return is_array($j) ? $j : [];
}
function auth_write(array $a): void {
    $f = DATA . '/auth.json'; $tmp = $f . '.tmp';
    file_put_contents($tmp, json_encode($a), LOCK_EX); chmod($tmp, 0600); rename($tmp, $f);
}
function state(): string {
    $a = auth_read();
    if (!empty($a['hash'])) return !empty($_SESSION['ok']) ? 'ok' : 'login';
    return !empty($a['setup_hash']) ? 'setup' : 'broken';
}
function need_auth(): void {
    if (state() !== 'ok') fail('Нужно войти', 401);
}
function need_csrf(): void {
    $h = $_SERVER['HTTP_X_CSRF'] ?? '';
    if (!hash_equals($_SESSION['csrf'], $h)) fail('Сессия устарела, обновите страницу', 403);
}

// ---------- защита от подбора ----------
function ip(): string { return $_SERVER['REMOTE_ADDR'] ?? '0'; }
function tries_read(): array {
    $f = DATA . '/tries.json';
    $j = is_file($f) ? json_decode((string)file_get_contents($f), true) : [];
    return is_array($j) ? $j : [];
}
function tries_write(array $t): void {
    $now = time(); foreach ($t as $k => $v) if (($v['until'] ?? 0) < $now && ($v['n'] ?? 0) < MAX_TRIES && ($v['t'] ?? 0) < $now - 3600) unset($t[$k]);
    file_put_contents(DATA . '/tries.json', json_encode($t), LOCK_EX);
}
function check_locked(): void {
    $t = tries_read(); $me = $t[ip()] ?? [];
    if (($me['until'] ?? 0) > time()) fail('Слишком много попыток. Подождите ' . (int)ceil((($me['until'] - time()) / 60)) . ' мин.', 429);
}
function register_fail(): void {
    $t = tries_read(); $me = $t[ip()] ?? ['n' => 0];
    $me['n'] = ($me['n'] ?? 0) + 1; $me['t'] = time();
    if ($me['n'] >= MAX_TRIES) { $me['until'] = time() + LOCK_SECONDS; $me['n'] = 0; }
    $t[ip()] = $me; tries_write($t);
    sleep(1);
}
function register_ok(): void { $t = tries_read(); unset($t[ip()]); tries_write($t); }

// ---------- данные визитки ----------
function cfg_read(): array {
    $s = (string)file_get_contents(CONFIG_FILE);
    $s = preg_replace('/^[^{]*/', '', $s, 1); $s = preg_replace('/;\s*$/', '', (string)$s);
    $j = json_decode((string)$s, true);
    if (!is_array($j)) fail('Не удалось прочитать config.js', 500);
    return $j;
}
function str($v, int $max): string {
    $v = is_string($v) ? trim($v) : '';
    return mb_substr(str_replace("\0", '', $v), 0, $max);
}
function url($v): string {
    $v = str($v, 600);
    return ($v === '' || preg_match('#^https?://[^\s<>"\']+$#i', $v)) ? $v : '';
}
function work_path($v): ?string {
    return (is_string($v) && preg_match('#^assets/works/[a-f0-9]{16}\.jpg$#', $v) && is_file(ROOT . '/' . $v)) ? $v : null;
}

function sanitize(array $in, array $old): array {
    $o = [];
    $o['name'] = str($in['name'] ?? '', 80) ?: $old['name'];
    $o['role'] = str($in['role'] ?? '', 80) ?: $old['role'];
    $ph = preg_replace('/[^\d+]/', '', (string)($in['phone'] ?? ''));
    $o['phone'] = preg_match('/^\+?\d{10,15}$/', $ph) ? $ph : '';
    $o['booking'] = url($in['booking'] ?? '');
    $photo = $in['photo'] ?? '';
    $o['photo'] = (is_string($photo) && preg_match('#^assets/(photo|photo-[a-f0-9]{16})\.jpg$#', $photo) && is_file(ROOT . '/' . $photo)) ? $photo : ($old['photo'] ?? 'assets/photo.jpg');
    $soc = []; $given = [];
    foreach (($in['socials'] ?? []) as $s) if (is_array($s) && isset($s['id'])) $given[$s['id']] = $s;
    foreach (SOCIAL_IDS as $id => $label) {
        $s = $given[$id] ?? [];
        $soc[] = ['id' => $id, 'label' => $label, 'handle' => str($s['handle'] ?? '', 80), 'url' => url($s['url'] ?? ''), 'meta' => !empty($s['meta'])];
    }
    $o['socials'] = $soc;
    $o['metaNote'] = str($in['metaNote'] ?? '', 400);
    $o['about'] = str($in['about'] ?? '', 4000);
    $works = [];
    foreach (array_slice((array)($in['works'] ?? []), 0, 60) as $w) if (($p = work_path($w)) !== null) $works[] = $p;
    $o['works'] = array_values(array_unique($works));
    $faq = [];
    foreach (array_slice((array)($in["faq"] ?? []), 0, 30) as $f) { if (!is_array($f)) continue;
        $q = str($f['q'] ?? '', 200); $a = str($f['a'] ?? '', 1500);
        if ($q !== '' && $a !== '') $faq[] = ['q' => $q, 'a' => $a];
    }
    $o['faq'] = $faq;
    $p = (array)($in['place'] ?? []);
    $ll = str($p['ll'] ?? '', 40);
    $o['place'] = [
        'name' => str($p['name'] ?? '', 100), 'address' => str($p['address'] ?? '', 200), 'url' => url($p['url'] ?? ''),
        'orgId' => preg_match('/^\d{1,20}$/', (string)($p['orgId'] ?? '')) ? (string)$p['orgId'] : '',
        'll' => preg_match('/^-?\d{1,3}(\.\d+)?,-?\d{1,3}(\.\d+)?$/', $ll) ? $ll : '',
    ];
    $t = (array)($in['tips'] ?? []);
    $banks = [];
    foreach (array_slice((array)($t['banks'] ?? []), 0, 20) as $b) if (($b = str($b, 60)) !== '') $banks[] = $b;
    $o['tips'] = ['recipient' => str($t['recipient'] ?? '', 60), 'sberUrl' => url($t['sberUrl'] ?? ''), 'sbpUrl' => url($t['sbpUrl'] ?? ''),
                  'comment' => str($t['comment'] ?? '', 30) ?: 'Чаевые', 'banks' => $banks];
    return $o;
}

function cfg_write(array $c): void {
    $js = "// Файл редактируется админкой (/admin/). Можно править и руками, но оставляйте формат JSON.\nwindow.CARD = "
        . json_encode($c, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . ";\n";
    $tmp = CONFIG_FILE . '.tmp';
    if (file_put_contents($tmp, $js, LOCK_EX) === false) fail('Нет прав на запись config.js', 500);
    if (!rename($tmp, CONFIG_FILE)) fail('Не удалось сохранить config.js', 500);
}

function cleanup_files(array $cfg): void {
    foreach (glob(ROOT . '/assets/works/*.jpg') ?: [] as $f) {
        if (!in_array('assets/works/' . basename($f), $cfg['works'], true)) @unlink($f);
    }
    foreach (glob(ROOT . '/assets/photo-*.jpg') ?: [] as $f) {
        if ('assets/' . basename($f) !== $cfg['photo']) @unlink($f);
    }
}

// Картинка: проверяем, что это изображение, уменьшаем и перекодируем в JPEG (так из неё пропадает всё лишнее)
function save_image(array $file, string $kind): string {
    if (($file['error'] ?? 1) !== UPLOAD_ERR_OK || $file['size'] > 12 * 1024 * 1024) fail('Файл не загрузился или слишком большой (до 12 МБ)');
    $info = @getimagesize($file['tmp_name']);
    if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) fail('Нужна картинка JPG, PNG или WebP');
    if (!function_exists('imagecreatefromjpeg')) fail('На хостинге не включено расширение GD', 500);
    $src = match ($info[2]) { IMAGETYPE_JPEG => imagecreatefromjpeg($file['tmp_name']), IMAGETYPE_PNG => imagecreatefrompng($file['tmp_name']), default => imagecreatefromwebp($file['tmp_name']) };
    if (!$src) fail('Не удалось прочитать картинку');
    if ($info[2] === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
        $ex = @exif_read_data($file['tmp_name']); $o = (int)($ex['Orientation'] ?? 1);
        $src = match ($o) { 3 => imagerotate($src, 180, 0), 6 => imagerotate($src, -90, 0), 8 => imagerotate($src, 90, 0), default => $src };
    }
    [$mw, $mh] = $kind === 'photo' ? [1100, 1650] : [1400, 1800];
    $w = imagesx($src); $h = imagesy($src); $k = min(1, $mw / $w, $mh / $h);
    $nw = max(1, (int)round($w * $k)); $nh = max(1, (int)round($h * $k));
    $dst = imagecreatetruecolor($nw, $nh); imagefill($dst, 0, 0, imagecolorallocate($dst, 255, 255, 255));
    imagecopyresampled($dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $h);
    $name = bin2hex(random_bytes(8));
    $rel = $kind === 'photo' ? "assets/photo-$name.jpg" : "assets/works/$name.jpg";
    if (!is_dir(ROOT . '/assets/works')) @mkdir(ROOT . '/assets/works', 0755, true);
    if (!imagejpeg($dst, ROOT . '/' . $rel, 82)) fail('Нет прав на запись в папку assets', 500);
    return $rel;
}
