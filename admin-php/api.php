<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
boot();
$a = $_GET['a'] ?? '';
$post = $_SERVER['REQUEST_METHOD'] === 'POST';

if ($a === 'me') out(['state' => state(), 'csrf' => $_SESSION['csrf']]);
if (!$post && $a !== 'cfg') fail('Метод не поддерживается', 405);

if ($a === 'setup') {                       // первый вход: код установки + новый пароль
    need_csrf(); check_locked();
    $in = body(); $auth = auth_read();
    if (empty($auth['setup_hash']) || !empty($auth['hash'])) fail('Установка уже выполнена', 409);
    if (!password_verify((string)($in['code'] ?? ''), $auth['setup_hash'])) { register_fail(); fail('Неверный код установки', 403); }
    $pw = (string)($in['password'] ?? '');
    if (mb_strlen($pw) < 10) fail('Пароль должен быть не короче 10 символов');
    auth_write(['hash' => password_hash($pw, PASSWORD_DEFAULT)]);
    register_ok(); session_regenerate_id(true); $_SESSION['ok'] = true; $_SESSION['csrf'] = bin2hex(random_bytes(24));
    out(['ok' => true, 'csrf' => $_SESSION['csrf']]);
}
if ($a === 'login') {
    need_csrf(); check_locked();
    $auth = auth_read();
    if (empty($auth['hash']) || !password_verify((string)(body()['password'] ?? ''), $auth['hash'])) { register_fail(); fail('Неверный пароль', 403); }
    register_ok(); session_regenerate_id(true); $_SESSION['ok'] = true; $_SESSION['csrf'] = bin2hex(random_bytes(24));
    out(['ok' => true, 'csrf' => $_SESSION['csrf']]);
}
if ($a === 'logout') { need_csrf(); $_SESSION = []; session_destroy(); out(['ok' => true]); }

need_auth();
if ($a === 'cfg') out(cfg_read());
need_csrf();
if ($a === 'save') {
    $old = cfg_read(); $new = sanitize(body(), $old);
    cfg_write($new); cleanup_files($new);
    out(['ok' => true, 'cfg' => $new]);
}
if ($a === 'upload') {
    $kind = ($_POST['kind'] ?? '') === 'photo' ? 'photo' : 'work';
    if (empty($_FILES['file'])) fail('Файл не получен');
    out(['path' => save_image($_FILES['file'], $kind)]);
}
if ($a === 'password') {
    $in = body(); $auth = auth_read();
    if (!password_verify((string)($in['old'] ?? ''), $auth['hash'] ?? '')) { register_fail(); fail('Текущий пароль неверный', 403); }
    $pw = (string)($in['new'] ?? ''); if (mb_strlen($pw) < 10) fail('Новый пароль должен быть не короче 10 символов');
    auth_write(['hash' => password_hash($pw, PASSWORD_DEFAULT)]); out(['ok' => true]);
}
fail('Неизвестное действие', 404);
