<?php
declare(strict_types=1);

date_default_timezone_set('America/Cuiaba');

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || ((int)($_SERVER['SERVER_PORT'] ?? 0) === 443)
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

session_name('HOF_CRM_SESS');
session_set_cookie_params([
    'lifetime' => 60 * 60 * 24 * 14,
    'path' => '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => $isHttps,
]);
session_start();

$crmFile = __DIR__ . '/data/crm.json';
$tokensFile = __DIR__ . '/data/google_tokens.json';

function redirect_back(string $query): void {
    header('Location: index.html?' . $query);
    exit;
}

if (!empty($_GET['error'])) {
    redirect_back('gcal=error&msg=' . rawurlencode((string)$_GET['error']));
}

$code = trim((string)($_GET['code'] ?? ''));
$state = trim((string)($_GET['state'] ?? ''));
$expectedState = (string)($_SESSION['gcal_oauth_state'] ?? '');
unset($_SESSION['gcal_oauth_state']);

if ($code === '' || $state === '' || $expectedState === '' || !hash_equals($expectedState, $state)) {
    redirect_back('gcal=error&msg=' . rawurlencode('Sessão de autorização inválida ou expirada. Tente conectar novamente.'));
}

if (!file_exists($crmFile)) {
    redirect_back('gcal=error&msg=' . rawurlencode('Arquivo de configuração não encontrado.'));
}

$crm = json_decode((string)file_get_contents($crmFile), true);
$gcal = $crm['settings']['googleCalendar'] ?? [];
$clientId = trim((string)($gcal['clientId'] ?? ''));
$clientSecret = trim((string)($gcal['clientSecret'] ?? ''));

if ($clientId === '' || $clientSecret === '') {
    redirect_back('gcal=error&msg=' . rawurlencode('Credenciais do Google não configuradas.'));
}

$scheme = $isHttps ? 'https' : 'http';
$host = (string)($_SERVER['HTTP_HOST'] ?? 'crm.lumenagency.com.br');
$scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
$redirectUri = $scheme . '://' . $host . ($scriptDir === '' ? '' : $scriptDir) . '/google-callback.php';

$ch = curl_init('https://oauth2.googleapis.com/token');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 15);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/x-www-form-urlencoded']);
curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query([
    'code' => $code,
    'client_id' => $clientId,
    'client_secret' => $clientSecret,
    'redirect_uri' => $redirectUri,
    'grant_type' => 'authorization_code',
]));
$raw = curl_exec($ch);
$status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

$data = is_string($raw) ? json_decode($raw, true) : null;
if ($status < 200 || $status >= 300 || empty($data['access_token'])) {
    $err = (string)($data['error_description'] ?? $data['error'] ?? 'Falha ao obter token do Google.');
    redirect_back('gcal=error&msg=' . rawurlencode($err));
}

$prev = file_exists($tokensFile) ? json_decode((string)file_get_contents($tokensFile), true) : [];
$refreshToken = (string)($data['refresh_token'] ?? ($prev['refresh_token'] ?? ''));
if ($refreshToken === '') {
    redirect_back('gcal=error&msg=' . rawurlencode('Google não retornou refresh_token. Remova a permissão anterior na conta Google e tente novamente.'));
}

$email = '';
$chInfo = curl_init('https://www.googleapis.com/oauth2/v2/userinfo');
curl_setopt($chInfo, CURLOPT_RETURNTRANSFER, true);
curl_setopt($chInfo, CURLOPT_TIMEOUT, 10);
curl_setopt($chInfo, CURLOPT_HTTPHEADER, ['Authorization: Bearer ' . $data['access_token']]);
$rawInfo = curl_exec($chInfo);
curl_close($chInfo);
if (is_string($rawInfo)) {
    $infoData = json_decode($rawInfo, true);
    $email = (string)($infoData['email'] ?? '');
}

$tokenPayload = [
    'access_token' => (string)$data['access_token'],
    'refresh_token' => $refreshToken,
    'expires_at' => time() + (int)($data['expires_in'] ?? 3600),
    'email' => $email,
    'connected_at' => date('c'),
];
file_put_contents($tokensFile, json_encode($tokenPayload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . "\n", LOCK_EX);

redirect_back('gcal=connected');
