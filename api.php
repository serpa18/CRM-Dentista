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

const ADMINS_FILE = __DIR__ . '/data/admins.json';
const CRM_FILE = __DIR__ . '/data/crm.json';
const GCAL_TOKENS_FILE = __DIR__ . '/data/google_tokens.json';
const PHOTOS_DIR = __DIR__ . '/uploads/photos';

$action = (string)($_GET['action'] ?? '');

if (!in_array($action, ['photo', 'appointment_ics'], true)) {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate');
}

function json_response(array $data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

function read_json_file(string $path, array $fallback = []): array {
    if (!file_exists($path)) {
        return $fallback;
    }
    $raw = file_get_contents($path);
    if ($raw === false) {
        return $fallback;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : $fallback;
}

function write_json_file(string $path, array $data): bool {
    $dir = dirname($path);
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $encoded = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    if ($encoded === false) {
        return false;
    }
    return file_put_contents($path, $encoded . "\n", LOCK_EX) !== false;
}

function get_json_input(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function normalize_phone(string $raw): string {
    $digits = preg_replace('/\D+/', '', $raw);
    if ($digits === null) {
        return '';
    }
    if (strlen($digits) >= 12 && strpos($digits, '55') === 0) {
        $digits = substr($digits, 2);
    }
    return $digits;
}

function verify_admin_password(string $plain, array &$admin): bool {
    $hash = (string)($admin['password_hash'] ?? '');
    if ($hash === '') {
        return false;
    }
    if (strpos($hash, 'sha256:') === 0) {
        $parts = explode(':', $hash, 3);
        if (count($parts) === 3) {
            $salt = $parts[1];
            $expected = $parts[2];
            $actual = hash('sha256', $salt . $plain);
            if (hash_equals($expected, $actual)) {
                $admin['password_hash'] = password_hash($plain, PASSWORD_DEFAULT);
                return true;
            }
        }
        return false;
    }
    return password_verify($plain, $hash);
}

function sanitize_admin_public(array $u): array {
    return [
        'id' => (string)($u['id'] ?? ''),
        'name' => (string)($u['name'] ?? ''),
        'phone' => (string)($u['phone'] ?? ''),
        'username' => (string)($u['username'] ?? ''),
        'role' => (string)($u['role'] ?? 'admin'),
        'active' => (bool)($u['active'] ?? true),
        'createdAt' => $u['createdAt'] ?? null,
    ];
}

function require_auth(): array {
    $uid = $_SESSION['hof_crm_user_id'] ?? null;
    if (!$uid) {
        json_response(['ok' => false, 'error' => 'Não autenticado.'], 401);
    }
    $admins = read_json_file(ADMINS_FILE, []);
    foreach ($admins as $u) {
        if (($u['id'] ?? '') === $uid) {
            if (!($u['active'] ?? true)) {
                $_SESSION = [];
                session_destroy();
                json_response(['ok' => false, 'error' => 'Seu acesso ao CRM está desativado.'], 403);
            }
            return $u;
        }
    }
    $_SESSION = [];
    session_destroy();
    json_response(['ok' => false, 'error' => 'Sessão inválida.'], 401);
}

function require_post(): void {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        json_response(['ok' => false, 'error' => 'Método não permitido.'], 405);
    }
}

function default_crm_data(): array {
    return [
        'settings' => [
            'brandName' => 'Dra. Israely Borges',
            'brandSubtitle' => 'Harmonização Orofacial',
            'clinicPhone' => '',
            'clinicAddress' => '',
            'clinicCro' => '',
            'reminderConfig' => [
                'postOpDays' => 1,
                'reviewAdvanceDays' => 3,
                'reactivationAdvanceDays' => 15,
                'appointmentReminderDays' => 1,
            ],
            'procedures' => [
                [
                    'id' => 'proc_toxina',
                    'name' => 'Toxina Botulínica (3 Áreas)',
                    'price' => 1400,
                    'materialCost' => 380,
                    'reviewDays' => 15,
                    'maintenanceDays' => 120,
                    'durationMin' => 45,
                ],
                [
                    'id' => 'proc_labial',
                    'name' => 'Preenchimento Labial (1ml)',
                    'price' => 1500,
                    'materialCost' => 420,
                    'reviewDays' => 15,
                    'maintenanceDays' => 300,
                    'durationMin' => 60,
                ],
                [
                    'id' => 'proc_facial',
                    'name' => 'Preenchimento Facial (1ml)',
                    'price' => 1500,
                    'materialCost' => 420,
                    'reviewDays' => 15,
                    'maintenanceDays' => 365,
                    'durationMin' => 60,
                ],
                [
                    'id' => 'proc_bioestimulador',
                    'name' => 'Bioestimulador de Colágeno',
                    'price' => 2400,
                    'materialCost' => 850,
                    'reviewDays' => 30,
                    'maintenanceDays' => 365,
                    'durationMin' => 60,
                ],
                [
                    'id' => 'proc_rino',
                    'name' => 'Rinomodelação',
                    'price' => 1800,
                    'materialCost' => 420,
                    'reviewDays' => 15,
                    'maintenanceDays' => 365,
                    'durationMin' => 60,
                ],
                [
                    'id' => 'proc_skinbooster',
                    'name' => 'Skinbooster',
                    'price' => 950,
                    'materialCost' => 280,
                    'reviewDays' => 30,
                    'maintenanceDays' => 180,
                    'durationMin' => 45,
                ],
                [
                    'id' => 'proc_fios',
                    'name' => 'Fios de PDO',
                    'price' => 2200,
                    'materialCost' => 700,
                    'reviewDays' => 15,
                    'maintenanceDays' => 365,
                    'durationMin' => 60,
                ],
                [
                    'id' => 'proc_avaliacao',
                    'name' => 'Avaliação Harmonização',
                    'price' => 200,
                    'materialCost' => 0,
                    'reviewDays' => 0,
                    'maintenanceDays' => 0,
                    'durationMin' => 40,
                ],
            ],
            'templates' => [
                'leadFollowup' => 'Olá {nome}! Tudo bem? Aqui é da clínica da {clinica}. Passando para saber se ficou alguma dúvida sobre sua avaliação de {procedimento}. Vamos agendar seu horário?',
                'appointmentConfirm' => 'Olá {nome}! Tudo bem? Confirmando seu atendimento na clínica da {clinica} em {data} às {hora} ({procedimento}). Posso confirmar sua presença?',
                'postOpCheck' => 'Oi {nome}, tudo bem? Passando para saber como está sua recuperação após o seu {procedimento}! Qualquer dúvida sobre o pós, pode me chamar por aqui.',
                'reviewReminder' => 'Olá {nome}! Já está chegando a data do seu retorno de revisão do {procedimento} (previsto para {retorno}). Vamos deixar seu horário reservado?',
                'reactivationReminder' => 'Olá {nome}, tudo bem? Faz um tempinho desde o seu último {procedimento} com a {clinica} e já está na janela ideal de manutenção (prevista para {retorno}). Quer que eu veja os horários disponíveis para você?',
                'anamnesisInvite' => 'Olá {nome}! Para agilizar seu atendimento com a {clinica}, preparamos uma ficha rápida de pré-anamnese digital. É só preencher pelo celular antes da consulta: {link}',
                'quoteSend' => 'Olá {nome}! Segue o seu plano personalizado de Harmonização Orofacial preparado pela {clinica}. Você pode visualizar todos os detalhes e opções de pagamento aqui: {link}',
                'birthdayWish' => 'Parabéns, {nome}! A {clinica} deseja um novo ciclo incrível, cheio de saúde e autoestima! Que tal celebrar se cuidando com um mimo especial este mês?',
            ],
            'googleCalendar' => [
                'clientId' => '',
                'clientSecret' => '',
                'calendarId' => 'primary',
            ],
        ],
        'leads' => [],
        'patients' => [],
        'sessions' => [],
        'photos' => [],
        'quotes' => [],
        'appointments' => [],
        'inventory' => [],
        'inventoryMovements' => [],
        'expenses' => [],
    ];
}

function load_crm_data(): array {
    $defaults = default_crm_data();
    $crm = read_json_file(CRM_FILE, $defaults);

    if (!isset($crm['settings']) || !is_array($crm['settings'])) {
        $crm['settings'] = $defaults['settings'];
    } else {
        $crm['settings'] = array_merge($defaults['settings'], $crm['settings']);
    }

    $crm['settings']['reminderConfig'] = array_merge(
        $defaults['settings']['reminderConfig'],
        is_array($crm['settings']['reminderConfig'] ?? null) ? $crm['settings']['reminderConfig'] : []
    );

    if (empty($crm['settings']['procedures']) || !is_array($crm['settings']['procedures'])) {
        $crm['settings']['procedures'] = $defaults['settings']['procedures'];
    }

    $crm['settings']['templates'] = array_merge(
        $defaults['settings']['templates'],
        is_array($crm['settings']['templates'] ?? null) ? $crm['settings']['templates'] : []
    );

    $crm['settings']['googleCalendar'] = array_merge(
        $defaults['settings']['googleCalendar'],
        is_array($crm['settings']['googleCalendar'] ?? null) ? $crm['settings']['googleCalendar'] : []
    );

    foreach (['leads', 'patients', 'sessions', 'photos', 'quotes', 'appointments', 'inventory', 'inventoryMovements', 'expenses'] as $col) {
        if (!isset($crm[$col]) || !is_array($crm[$col])) {
            $crm[$col] = [];
        }
    }

    return $crm;
}

function sanitize_crm_for_client(array $crm): array {
    $out = $crm;
    $gcal = $out['settings']['googleCalendar'] ?? [];
    $hasSecret = trim((string)($gcal['clientSecret'] ?? '')) !== '';
    $tokens = read_json_file(GCAL_TOKENS_FILE, []);
    $connected = !empty($tokens['refresh_token']);

    $out['settings']['googleCalendar'] = [
        'clientId' => (string)($gcal['clientId'] ?? ''),
        'clientSecret' => '',
        'hasClientSecret' => $hasSecret,
        'calendarId' => (string)($gcal['calendarId'] ?? 'primary'),
        'connected' => $connected,
        'email' => (string)($tokens['email'] ?? ''),
        'connectedAt' => $tokens['connected_at'] ?? null,
    ];
    return $out;
}

function find_procedure(array $crm, string $procId): ?array {
    foreach (($crm['settings']['procedures'] ?? []) as $p) {
        if (($p['id'] ?? '') === $procId) {
            return $p;
        }
    }
    return $crm['settings']['procedures'][0] ?? null;
}

function is_valid_date(string $date): bool {
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        return false;
    }
    $dt = DateTime::createFromFormat('Y-m-d', $date);
    return $dt !== false && $dt->format('Y-m-d') === $date;
}

function is_valid_time(string $time): bool {
    return (bool)preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $time);
}

function add_days_to_date(string $baseDate, int $days): string {
    if ($days <= 0) {
        return '';
    }
    $safeBase = is_valid_date($baseDate) ? $baseDate : date('Y-m-d');
    $dt = DateTime::createFromFormat('Y-m-d', $safeBase);
    if ($dt === false) {
        $dt = new DateTime('today');
    }
    $dt->modify('+' . $days . ' days');
    return $dt->format('Y-m-d');
}

function add_months_to_date(string $baseDate, int $months): string {
    $safeBase = is_valid_date($baseDate) ? $baseDate : date('Y-m-d');
    if ($months === 0) {
        return $safeBase;
    }
    $parts = explode('-', $safeBase);
    $year = (int)$parts[0];
    $month = (int)$parts[1];
    $day = (int)$parts[2];

    $totalMonths = ($year * 12) + ($month - 1) + $months;
    $newYear = (int)floor($totalMonths / 12);
    $newMonth = ($totalMonths % 12) + 1;
    if ($newMonth <= 0) {
        $newMonth += 12;
        $newYear -= 1;
    }
    $maxDay = (int)(new DateTime(sprintf('%04d-%02d-01', $newYear, $newMonth)))->format('t');
    $newDay = min($day, $maxDay);
    return sprintf('%04d-%02d-%02d', $newYear, $newMonth, $newDay);
}

function find_inventory_index(array $crm, string $invId): int {
    if ($invId === '' || empty($crm['inventory']) || !is_array($crm['inventory'])) {
        return -1;
    }
    foreach ($crm['inventory'] as $idx => $item) {
        if (($item['id'] ?? '') === $invId) {
            return (int)$idx;
        }
    }
    return -1;
}

function append_inventory_movement(
    array &$crm,
    string $inventoryId,
    string $inventoryName,
    string $type,
    float $deltaQty,
    float $balanceAfter,
    string $note,
    string $actorName,
    string $sessionId = '',
    string $patientId = ''
): void {
    if (!isset($crm['inventoryMovements']) || !is_array($crm['inventoryMovements'])) {
        $crm['inventoryMovements'] = [];
    }
    array_unshift($crm['inventoryMovements'], [
        'id' => 'mov_' . bin2hex(random_bytes(5)),
        'inventoryId' => $inventoryId,
        'inventoryName' => $inventoryName,
        'type' => $type,
        'deltaQty' => round($deltaQty, 3),
        'balanceAfter' => round($balanceAfter, 3),
        'note' => $note,
        'sessionId' => $sessionId,
        'patientId' => $patientId,
        'by' => $actorName,
        'at' => date('c'),
    ]);
    if (count($crm['inventoryMovements']) > 600) {
        $crm['inventoryMovements'] = array_slice($crm['inventoryMovements'], 0, 600);
    }
}

function sync_session_stock_usage(
    array &$crm,
    string $sessionId,
    string $patientId,
    string $patientName,
    array $oldSession,
    array $newItems,
    string $actorName
): array {
    $oldLedger = [];
    if (!empty($oldSession['stockLedger']) && is_array($oldSession['stockLedger'])) {
        foreach ($oldSession['stockLedger'] as $k => $v) {
            if ((float)$v > 0) {
                $oldLedger[(string)$k] = round((float)$v, 3);
            }
        }
    } elseif (!empty($oldSession['items']) && is_array($oldSession['items'])) {
        foreach ($oldSession['items'] as $it) {
            $iid = trim((string)($it['inventoryId'] ?? ''));
            $iq = max(0.0, (float)($it['inventoryQty'] ?? 0));
            if ($iid !== '' && $iq > 0) {
                $oldLedger[$iid] = round(($oldLedger[$iid] ?? 0.0) + $iq, 3);
            }
        }
    }

    $wantLedger = [];
    foreach ($newItems as $it) {
        $iid = trim((string)($it['inventoryId'] ?? ''));
        $iq = max(0.0, (float)($it['inventoryQty'] ?? 0));
        if ($iid !== '' && $iq > 0) {
            $wantLedger[$iid] = round(($wantLedger[$iid] ?? 0.0) + $iq, 3);
        }
    }

    $allIds = array_values(array_unique(array_merge(array_keys($oldLedger), array_keys($wantLedger))));
    $appliedLedger = [];
    $warnings = [];

    foreach ($allIds as $invId) {
        $oldAmt = (float)($oldLedger[$invId] ?? 0.0);
        $wantAmt = (float)($wantLedger[$invId] ?? 0.0);
        $diff = round($wantAmt - $oldAmt, 3);
        $idx = find_inventory_index($crm, $invId);

        if ($idx < 0) {
            if ($wantAmt > 0) {
                $appliedLedger[$invId] = $wantAmt;
            }
            continue;
        }

        $invName = (string)($crm['inventory'][$idx]['name'] ?? 'Insumo');
        $invUnit = (string)($crm['inventory'][$idx]['unit'] ?? 'un');
        $curr = max(0.0, (float)($crm['inventory'][$idx]['quantity'] ?? 0.0));
        $minQty = max(0.0, (float)($crm['inventory'][$idx]['minQty'] ?? 0.0));

        if ($diff > 0) {
            $take = min($curr, $diff);
            $newBal = max(0.0, round($curr - $take, 3));
            $crm['inventory'][$idx]['quantity'] = $newBal;
            $crm['inventory'][$idx]['updatedAt'] = date('c');
            $finalApplied = round($oldAmt + $take, 3);
            if ($finalApplied > 0) {
                $appliedLedger[$invId] = $finalApplied;
            }
            if ($take > 0) {
                $movType = empty($oldSession) ? 'atendimento_saida' : 'atendimento_ajuste_saida';
                $note = ($patientName !== '' ? $patientName . ' · ' : '') . 'Baixa automática em atendimento';
                append_inventory_movement($crm, $invId, $invName, $movType, -$take, $newBal, $note, $actorName, $sessionId, $patientId);
            }
            if ($take < $diff) {
                $warnings[] = 'Estoque insuficiente de ' . $invName . ' (solicitado ' . $diff . ' ' . $invUnit . ', disponível ' . $curr . ' ' . $invUnit . ').';
            } elseif ($newBal <= 0 || ($minQty > 0 && $newBal <= $minQty)) {
                $warnings[] = 'Estoque baixo: ' . $invName . ' (restam ' . $newBal . ' ' . $invUnit . ').';
            }
        } elseif ($diff < 0) {
            $giveBack = abs($diff);
            $newBal = round($curr + $giveBack, 3);
            $crm['inventory'][$idx]['quantity'] = $newBal;
            $crm['inventory'][$idx]['updatedAt'] = date('c');
            if ($wantAmt > 0) {
                $appliedLedger[$invId] = $wantAmt;
            }
            $note = empty($newItems)
                ? (($patientName !== '' ? $patientName . ' · ' : '') . 'Estorno por exclusão de atendimento')
                : (($patientName !== '' ? $patientName . ' · ' : '') . 'Estorno parcial de atendimento');
            append_inventory_movement($crm, $invId, $invName, 'atendimento_estorno', $giveBack, $newBal, $note, $actorName, $sessionId, $patientId);
        } elseif ($wantAmt > 0) {
            $appliedLedger[$invId] = $wantAmt;
        }
    }

    return [
        'stockLedger' => $appliedLedger,
        'warnings' => $warnings,
    ];
}

function stage_label(string $stage): string {
    $map = [
        'novo' => 'Novo Lead',
        'conversa' => 'Em Conversa',
        'avaliacao' => 'Avaliação Agendada',
        'orcamento' => 'Orçamento Enviado',
        'fechado' => 'Fechado',
        'perdido' => 'Perdido',
    ];
    return $map[$stage] ?? $stage;
}

function payment_method_label(string $method): string {
    $map = [
        'pix' => 'Pix',
        'credito' => 'Cartão de Crédito',
        'debito' => 'Cartão de Débito',
        'dinheiro' => 'Dinheiro',
        'boleto' => 'Boleto / Transferência',
        'misto' => 'Misto',
    ];
    return $map[$method] ?? $method;
}

function make_history_entry(string $text, string $byName): array {
    return [
        'id' => 'his_' . bin2hex(random_bytes(4)),
        'date' => date('c'),
        'text' => $text,
        'by' => $byName,
    ];
}

function append_patient_history(array &$crm, string $patientId, string $text, string $byName): void {
    foreach ($crm['patients'] as $idx => $p) {
        if (($p['id'] ?? '') === $patientId) {
            $history = is_array($p['history'] ?? null) ? $p['history'] : [];
            $history[] = make_history_entry($text, $byName);
            $crm['patients'][$idx]['history'] = $history;
            $crm['patients'][$idx]['updatedAt'] = date('c');
            return;
        }
    }
}

function get_base_url(): string {
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || ((int)($_SERVER['SERVER_PORT'] ?? 0) === 443)
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    $scheme = $https ? 'https' : 'http';
    $host = (string)($_SERVER['HTTP_HOST'] ?? 'crm.lumenagency.com.br');
    $scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
    return $scheme . '://' . $host . ($scriptDir === '' ? '' : $scriptDir);
}

// --- Google Calendar Helpers (PHP 7.4 cURL) ---
function gcal_http_request(string $method, string $url, array $headers = [], ?string $body = null): array {
    if (!function_exists('curl_init')) {
        return ['status' => 0, 'error' => 'Extensão cURL não disponível no servidor.', 'data' => null];
    }
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    if (!empty($headers)) {
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    }
    if ($body !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
    }
    $raw = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($raw === false) {
        return ['status' => $status, 'error' => $curlErr ?: 'Erro de rede ao conectar ao Google.', 'data' => null];
    }
    $decoded = json_decode($raw, true);
    return [
        'status' => $status,
        'error' => ($status >= 400) ? ((string)($decoded['error']['message'] ?? $decoded['error_description'] ?? $decoded['error'] ?? ('HTTP ' . $status))) : '',
        'data' => is_array($decoded) ? $decoded : null,
    ];
}

function gcal_get_valid_access_token(array $crm): array {
    $tokens = read_json_file(GCAL_TOKENS_FILE, []);
    $refreshToken = (string)($tokens['refresh_token'] ?? '');
    if ($refreshToken === '') {
        return ['token' => null, 'error' => 'Google Agenda não conectado.'];
    }
    $accessToken = (string)($tokens['access_token'] ?? '');
    $expiresAt = (int)($tokens['expires_at'] ?? 0);
    if ($accessToken !== '' && $expiresAt > (time() + 60)) {
        return ['token' => $accessToken, 'error' => ''];
    }

    $gcal = $crm['settings']['googleCalendar'] ?? [];
    $clientId = trim((string)($gcal['clientId'] ?? ''));
    $clientSecret = trim((string)($gcal['clientSecret'] ?? ''));
    if ($clientId === '' || $clientSecret === '') {
        return ['token' => null, 'error' => 'Client ID ou Client Secret não configurados.'];
    }

    $postBody = http_build_query([
        'client_id' => $clientId,
        'client_secret' => $clientSecret,
        'refresh_token' => $refreshToken,
        'grant_type' => 'refresh_token',
    ]);
    $res = gcal_http_request(
        'POST',
        'https://oauth2.googleapis.com/token',
        ['Content-Type: application/x-www-form-urlencoded'],
        $postBody
    );

    if ($res['status'] >= 200 && $res['status'] < 300 && !empty($res['data']['access_token'])) {
        $tokens['access_token'] = (string)$res['data']['access_token'];
        $tokens['expires_at'] = time() + (int)($res['data']['expires_in'] ?? 3600);
        write_json_file(GCAL_TOKENS_FILE, $tokens);
        return ['token' => $tokens['access_token'], 'error' => ''];
    }

    return ['token' => null, 'error' => $res['error'] ?: 'Falha ao renovar token do Google.'];
}

function gcal_sync_appointment(array $crm, array &$appt): array {
    $auth = gcal_get_valid_access_token($crm);
    if (!$auth['token']) {
        return ['synced' => false, 'error' => $auth['error']];
    }
    $calId = trim((string)($crm['settings']['googleCalendar']['calendarId'] ?? 'primary'));
    if ($calId === '') {
        $calId = 'primary';
    }

    $date = (string)($appt['date'] ?? date('Y-m-d'));
    $startTime = substr(trim((string)($appt['startTime'] ?? '09:00')), 0, 5);
    $durationMin = max(10, (int)($appt['durationMin'] ?? 60));

    $startDt = DateTime::createFromFormat('Y-m-d H:i', $date . ' ' . $startTime, new DateTimeZone('America/Cuiaba'));
    if ($startDt === false) {
        $startDt = new DateTime('now', new DateTimeZone('America/Cuiaba'));
    }
    $endDt = clone $startDt;
    $endDt->modify('+' . $durationMin . ' minutes');

    $typeLabels = [
        'avaliacao' => 'Avaliação',
        'procedimento' => 'Procedimento',
        'retorno' => 'Retorno / Revisão',
        'bloqueio' => 'Bloqueio',
    ];
    $typeLabel = $typeLabels[$appt['type'] ?? 'procedimento'] ?? 'Atendimento';
    $title = (string)($appt['title'] ?? '');
    if ($title === '') {
        $pName = trim((string)($appt['patientName'] ?? 'Paciente'));
        $procName = trim((string)($appt['procedureName'] ?? ''));
        $title = $typeLabel . ' — ' . $pName . ($procName !== '' ? (' (' . $procName . ')') : '');
    }

    $descParts = [];
    if (!empty($appt['procedureName'])) {
        $descParts[] = 'Procedimento: ' . $appt['procedureName'];
    }
    if (!empty($appt['phone'])) {
        $descParts[] = 'WhatsApp: ' . $appt['phone'];
    }
    if (!empty($appt['notes'])) {
        $descParts[] = 'Obs: ' . $appt['notes'];
    }
    $descParts[] = 'Criado via CRM Dra. Israely Borges';

    $payload = [
        'summary' => $title,
        'description' => implode("\n", $descParts),
        'status' => 'confirmed',
        'start' => [
            'dateTime' => $startDt->format('c'),
            'timeZone' => 'America/Cuiaba',
        ],
        'end' => [
            'dateTime' => $endDt->format('c'),
            'timeZone' => 'America/Cuiaba',
        ],
    ];
    if (!empty($crm['settings']['clinicAddress'])) {
        $payload['location'] = (string)$crm['settings']['clinicAddress'];
    }

    $existingId = trim((string)($appt['googleEventId'] ?? ''));
    $baseApi = 'https://www.googleapis.com/calendar/v3/calendars/' . rawurlencode($calId) . '/events';
    $url = $existingId !== '' ? ($baseApi . '/' . rawurlencode($existingId)) : $baseApi;
    $method = $existingId !== '' ? 'PATCH' : 'POST';

    $res = gcal_http_request(
        $method,
        $url,
        [
            'Authorization: Bearer ' . $auth['token'],
            'Content-Type: application/json',
        ],
        json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
    );

    if ($existingId !== '' && ($res['status'] === 404 || $res['status'] === 410 || (($res['data']['status'] ?? '') === 'cancelled'))) {
        $res = gcal_http_request(
            'POST',
            $baseApi,
            [
                'Authorization: Bearer ' . $auth['token'],
                'Content-Type: application/json',
            ],
            json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
        );
    }

    if ($res['status'] >= 200 && $res['status'] < 300 && !empty($res['data']['id'])) {
        $appt['googleEventId'] = (string)$res['data']['id'];
        $appt['googleHtmlLink'] = (string)($res['data']['htmlLink'] ?? '');
        $appt['syncedAt'] = date('c');
        return ['synced' => true, 'error' => ''];
    }

    return ['synced' => false, 'error' => $res['error'] ?: 'Falha ao sincronizar com Google Agenda.'];
}

function gcal_delete_event(array $crm, string $eventId): void {
    if ($eventId === '') {
        return;
    }
    $auth = gcal_get_valid_access_token($crm);
    if (!$auth['token']) {
        return;
    }
    $calId = trim((string)($crm['settings']['googleCalendar']['calendarId'] ?? 'primary'));
    if ($calId === '') {
        $calId = 'primary';
    }
    $url = 'https://www.googleapis.com/calendar/v3/calendars/' . rawurlencode($calId) . '/events/' . rawurlencode($eventId);
    gcal_http_request('DELETE', $url, ['Authorization: Bearer ' . $auth['token']]);
}

function find_patient(array $crm, string $patientId): ?array {
    foreach (($crm['patients'] ?? []) as $p) {
        if (($p['id'] ?? '') === $patientId) {
            return $p;
        }
    }
    return null;
}

switch ($action) {
    case 'me':
        $uid = $_SESSION['hof_crm_user_id'] ?? null;
        if (!$uid) {
            json_response(['ok' => true, 'authenticated' => false]);
        }
        $admins = read_json_file(ADMINS_FILE, []);
        foreach ($admins as $u) {
            if (($u['id'] ?? '') === $uid && ($u['active'] ?? true)) {
                json_response([
                    'ok' => true,
                    'authenticated' => true,
                    'user' => sanitize_admin_public($u),
                    'crm' => sanitize_crm_for_client(load_crm_data()),
                ]);
            }
        }
        $_SESSION = [];
        json_response(['ok' => true, 'authenticated' => false]);
        break;

    case 'login':
        require_post();
        $input = get_json_input();
        $identifier = trim((string)($input['identifier'] ?? ($input['phone'] ?? '')));
        $password = (string)($input['password'] ?? '');
        if ($identifier === '' || $password === '') {
            json_response(['ok' => false, 'error' => 'Informe seu usuário (ou WhatsApp) e sua senha.'], 400);
        }

        $identPhone = normalize_phone($identifier);
        $identUser = strtolower($identifier);
        $admins = read_json_file(ADMINS_FILE, []);
        $matchedIdx = null;

        foreach ($admins as $idx => $u) {
            $uPhone = normalize_phone((string)($u['phone'] ?? ''));
            $uName = strtolower(trim((string)($u['username'] ?? '')));
            if (($uName !== '' && $uName === $identUser) || ($uPhone !== '' && $identPhone !== '' && $uPhone === $identPhone)) {
                $matchedIdx = $idx;
                break;
            }
        }

        if ($matchedIdx === null) {
            json_response(['ok' => false, 'error' => 'Usuário não autorizado ou senha incorreta.'], 401);
        }
        $user = $admins[$matchedIdx];
        if (!($user['active'] ?? true)) {
            json_response(['ok' => false, 'error' => 'Seu acesso ao CRM está desativado.'], 403);
        }
        if (!verify_admin_password($password, $user)) {
            json_response(['ok' => false, 'error' => 'Usuário não autorizado ou senha incorreta.'], 401);
        }
        $admins[$matchedIdx] = $user;
        write_json_file(ADMINS_FILE, $admins);
        session_regenerate_id(true);
        $_SESSION['hof_crm_user_id'] = $user['id'];
        json_response([
            'ok' => true,
            'user' => sanitize_admin_public($user),
            'crm' => sanitize_crm_for_client(load_crm_data()),
        ]);
        break;

    case 'logout':
        require_post();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], (bool)$params['secure'], (bool)$params['httponly']);
        }
        session_destroy();
        json_response(['ok' => true]);
        break;

    // --- LEADS ---
    case 'save_lead':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $crm = load_crm_data();

        $id = trim((string)($input['id'] ?? ''));
        $name = trim((string)($input['name'] ?? ''));
        $phone = normalize_phone((string)($input['phone'] ?? ''));
        $source = trim((string)($input['source'] ?? 'Instagram'));
        $procedureId = trim((string)($input['procedureId'] ?? ''));
        $proc = $procedureId !== '' ? find_procedure($crm, $procedureId) : null;
        $procedureName = trim((string)($input['procedureName'] ?? ($proc['name'] ?? '')));
        $stage = trim((string)($input['stage'] ?? 'novo'));
        $validStages = ['novo', 'conversa', 'avaliacao', 'orcamento', 'fechado', 'perdido'];
        if (!in_array($stage, $validStages, true)) {
            $stage = 'novo';
        }
        $nextFollowUp = trim((string)($input['nextFollowUp'] ?? ''));
        if ($nextFollowUp !== '' && !is_valid_date($nextFollowUp)) {
            $nextFollowUp = '';
        }
        $notes = trim((string)($input['notes'] ?? ''));
        $instagram = trim((string)($input['instagram'] ?? ''));

        if ($name === '' || ($phone !== '' && (strlen($phone) < 10 || strlen($phone) > 11))) {
            json_response(['ok' => false, 'error' => 'Informe o nome e um WhatsApp válido com DDD.'], 400);
        }

        $value = isset($input['value']) && is_numeric($input['value'])
            ? max(0, (float)$input['value'])
            : (float)($proc['price'] ?? 0);

        $savedLead = null;
        if ($id !== '') {
            $found = false;
            foreach ($crm['leads'] as $idx => $lead) {
                if (($lead['id'] ?? '') === $id) {
                    $history = is_array($lead['history'] ?? null) ? $lead['history'] : [];
                    if (($lead['stage'] ?? 'novo') !== $stage) {
                        $history[] = make_history_entry('Etapa alterada para ' . stage_label($stage), (string)$actor['name']);
                    }
                    $crm['leads'][$idx] = array_merge($lead, [
                        'name' => $name,
                        'phone' => $phone,
                        'instagram' => $instagram,
                        'source' => $source,
                        'procedureId' => $proc['id'] ?? $procedureId,
                        'procedureName' => $procedureName,
                        'value' => $value,
                        'stage' => $stage,
                        'nextFollowUp' => $nextFollowUp,
                        'notes' => $notes,
                        'history' => $history,
                        'updatedAt' => date('c'),
                    ]);
                    $savedLead = $crm['leads'][$idx];
                    $found = true;
                    break;
                }
            }
            if (!$found) {
                json_response(['ok' => false, 'error' => 'Lead não encontrado.'], 404);
            }
        } else {
            $savedLead = [
                'id' => 'lead_' . bin2hex(random_bytes(5)),
                'name' => $name,
                'phone' => $phone,
                'instagram' => $instagram,
                'source' => $source,
                'procedureId' => $proc['id'] ?? $procedureId,
                'procedureName' => $procedureName,
                'value' => $value,
                'stage' => $stage,
                'nextFollowUp' => $nextFollowUp,
                'notes' => $notes,
                'history' => [
                    make_history_entry('Lead cadastrado na etapa ' . stage_label($stage), (string)$actor['name']),
                ],
                'createdAt' => date('c'),
                'updatedAt' => date('c'),
            ];
            array_unshift($crm['leads'], $savedLead);
        }

        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'lead' => $savedLead]);
        break;

    case 'move_lead':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        $stage = trim((string)($input['stage'] ?? ''));
        $validStages = ['novo', 'conversa', 'avaliacao', 'orcamento', 'fechado', 'perdido'];
        if ($id === '' || !in_array($stage, $validStages, true)) {
            json_response(['ok' => false, 'error' => 'Parâmetros inválidos.'], 400);
        }
        $crm = load_crm_data();
        $found = false;
        foreach ($crm['leads'] as $idx => $lead) {
            if (($lead['id'] ?? '') === $id) {
                if (($lead['stage'] ?? '') !== $stage) {
                    $history = is_array($lead['history'] ?? null) ? $lead['history'] : [];
                    $history[] = make_history_entry('Movido para ' . stage_label($stage), (string)$actor['name']);
                    $crm['leads'][$idx]['stage'] = $stage;
                    $crm['leads'][$idx]['history'] = $history;
                    $crm['leads'][$idx]['updatedAt'] = date('c');
                }
                $found = true;
                break;
            }
        }
        if (!$found) {
            json_response(['ok' => false, 'error' => 'Lead não encontrado.'], 404);
        }
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    case 'add_lead_note':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        $text = trim((string)($input['text'] ?? ''));
        if ($id === '' || $text === '') {
            json_response(['ok' => false, 'error' => 'Escreva uma anotação antes de salvar.'], 400);
        }
        $crm = load_crm_data();
        $found = false;
        foreach ($crm['leads'] as $idx => $lead) {
            if (($lead['id'] ?? '') === $id) {
                $history = is_array($lead['history'] ?? null) ? $lead['history'] : [];
                $history[] = make_history_entry($text, (string)$actor['name']);
                $crm['leads'][$idx]['history'] = $history;
                $crm['leads'][$idx]['updatedAt'] = date('c');
                $found = true;
                break;
            }
        }
        if (!$found) {
            json_response(['ok' => false, 'error' => 'Lead não encontrado.'], 404);
        }
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    case 'delete_lead':
        require_post();
        require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        if ($id === '') {
            json_response(['ok' => false, 'error' => 'Lead inválido.'], 400);
        }
        $crm = load_crm_data();
        $crm['leads'] = array_values(array_filter($crm['leads'], function ($l) use ($id) {
            return ($l['id'] ?? '') !== $id;
        }));
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    case 'convert_lead':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        if ($id === '') {
            json_response(['ok' => false, 'error' => 'Lead inválido.'], 400);
        }
        $crm = load_crm_data();
        $leadIdx = null;
        foreach ($crm['leads'] as $idx => $l) {
            if (($l['id'] ?? '') === $id) {
                $leadIdx = $idx;
                break;
            }
        }
        if ($leadIdx === null) {
            json_response(['ok' => false, 'error' => 'Lead não encontrado.'], 404);
        }
        $lead = $crm['leads'][$leadIdx];

        $patientId = 'pat_' . bin2hex(random_bytes(5));
        $anamnesisToken = bin2hex(random_bytes(12));
        $patient = [
            'id' => $patientId,
            'name' => (string)$lead['name'],
            'phone' => (string)$lead['phone'],
            'instagram' => (string)($lead['instagram'] ?? ''),
            'birthDate' => trim((string)($input['birthDate'] ?? '')),
            'cpf' => trim((string)($input['cpf'] ?? '')),
            'referredBy' => (string)($lead['source'] ?? ''),
            'specialConditions' => trim((string)($input['specialConditions'] ?? '')),
            'allergies' => trim((string)($input['allergies'] ?? '')),
            'medications' => trim((string)($input['medications'] ?? '')),
            'imageConsent' => 'pendente',
            'notes' => (string)($lead['notes'] ?? ''),
            'anamnesisToken' => $anamnesisToken,
            'anamnesisCompletedAt' => null,
            'leadId' => $id,
            'history' => [
                make_history_entry('Convertida de lead (' . ($lead['source'] ?? 'Direto') . ') para Ficha de Paciente', (string)$actor['name']),
            ],
            'createdAt' => date('c'),
            'updatedAt' => date('c'),
        ];
        array_unshift($crm['patients'], $patient);

        $leadHistory = is_array($lead['history'] ?? null) ? $lead['history'] : [];
        $leadHistory[] = make_history_entry('Fechado e convertido em Ficha de Paciente', (string)$actor['name']);
        $crm['leads'][$leadIdx]['stage'] = 'fechado';
        $crm['leads'][$leadIdx]['convertedPatientId'] = $patientId;
        $crm['leads'][$leadIdx]['history'] = $leadHistory;
        $crm['leads'][$leadIdx]['updatedAt'] = date('c');

        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'patient' => $patient]);
        break;

    // --- PATIENTS ---
    case 'save_patient':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $crm = load_crm_data();

        $id = trim((string)($input['id'] ?? ''));
        $name = trim((string)($input['name'] ?? ''));
        $phone = normalize_phone((string)($input['phone'] ?? ''));
        if ($name === '' || ($phone !== '' && (strlen($phone) < 10 || strlen($phone) > 11))) {
            json_response(['ok' => false, 'error' => 'Informe o nome e um WhatsApp válido com DDD.'], 400);
        }

        $birthDate = trim((string)($input['birthDate'] ?? ''));
        if ($birthDate !== '' && !is_valid_date($birthDate)) {
            $birthDate = '';
        }
        $imageConsent = trim((string)($input['imageConsent'] ?? 'pendente'));
        if (!in_array($imageConsent, ['autorizado', 'nao_autorizado', 'pendente'], true)) {
            $imageConsent = 'pendente';
        }

        $fields = [
            'name' => $name,
            'phone' => $phone,
            'instagram' => trim((string)($input['instagram'] ?? '')),
            'birthDate' => $birthDate,
            'cpf' => trim((string)($input['cpf'] ?? '')),
            'referredBy' => trim((string)($input['referredBy'] ?? '')),
            'specialConditions' => trim((string)($input['specialConditions'] ?? '')),
            'allergies' => trim((string)($input['allergies'] ?? '')),
            'medications' => trim((string)($input['medications'] ?? '')),
            'imageConsent' => $imageConsent,
            'notes' => trim((string)($input['notes'] ?? '')),
            'updatedAt' => date('c'),
        ];

        $savedPatient = null;
        if ($id !== '') {
            $found = false;
            foreach ($crm['patients'] as $idx => $p) {
                if (($p['id'] ?? '') === $id) {
                    $token = trim((string)($p['anamnesisToken'] ?? ''));
                    if ($token === '') {
                        $token = bin2hex(random_bytes(12));
                    }
                    $crm['patients'][$idx] = array_merge($p, $fields, ['anamnesisToken' => $token]);
                    $savedPatient = $crm['patients'][$idx];
                    $found = true;
                    break;
                }
            }
            if (!$found) {
                json_response(['ok' => false, 'error' => 'Paciente não encontrada.'], 404);
            }
        } else {
            $savedPatient = array_merge([
                'id' => 'pat_' . bin2hex(random_bytes(5)),
                'anamnesisToken' => bin2hex(random_bytes(12)),
                'anamnesisCompletedAt' => null,
                'history' => [
                    make_history_entry('Ficha da paciente cadastrada', (string)$actor['name']),
                ],
                'createdAt' => date('c'),
            ], $fields);
            array_unshift($crm['patients'], $savedPatient);
        }

        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'patient' => $savedPatient]);
        break;

    case 'import_patients':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $incoming = is_array($input['patients'] ?? null) ? $input['patients'] : [];
        if (count($incoming) === 0) {
            json_response(['ok' => false, 'error' => 'Nenhuma paciente enviada para importação.'], 400);
        }

        $crm = load_crm_data();
        $lowerNorm = function ($s) {
            $clean = preg_replace('/\s+/u', ' ', trim((string)$s));
            return function_exists('mb_strtolower') ? mb_strtolower($clean, 'UTF-8') : strtolower($clean);
        };

        $seenCpfs = [];
        $seenPhones = [];
        $seenNames = [];
        foreach ($crm['patients'] as $existing) {
            $eCpf = preg_replace('/\D+/', '', (string)($existing['cpf'] ?? ''));
            if (strlen($eCpf) === 11) {
                $seenCpfs[$eCpf] = true;
            }
            $ePhone = normalize_phone((string)($existing['phone'] ?? ''));
            if (strlen($ePhone) >= 10 && strlen($ePhone) <= 11) {
                $seenPhones[$ePhone] = true;
            }
            $eName = $lowerNorm($existing['name'] ?? '');
            if ($eName !== '') {
                $seenNames[$eName] = true;
            }
        }

        $importedCount = 0;
        $skipped = [];
        foreach ($incoming as $item) {
            if (!is_array($item)) {
                continue;
            }
            $name = preg_replace('/\s+/u', ' ', trim((string)($item['name'] ?? '')));
            if ($name === '') {
                continue;
            }
            $phone = normalize_phone((string)($item['phone'] ?? ''));
            if ($phone !== '' && (strlen($phone) < 10 || strlen($phone) > 11)) {
                $phone = '';
            }
            $cpfRaw = preg_replace('/\D+/', '', (string)($item['cpf'] ?? ''));
            $cpf = strlen($cpfRaw) === 11 ? $cpfRaw : trim((string)($item['cpf'] ?? ''));
            $normName = $lowerNorm($name);

            if (($cpfRaw !== '' && isset($seenCpfs[$cpfRaw]))
                || ($phone !== '' && isset($seenPhones[$phone]))
                || isset($seenNames[$normName])) {
                $skipped[] = $name;
                continue;
            }

            $birthDate = trim((string)($item['birthDate'] ?? ''));
            if ($birthDate !== '' && !is_valid_date($birthDate)) {
                $birthDate = '';
            }
            $imageConsent = trim((string)($item['imageConsent'] ?? 'pendente'));
            if (!in_array($imageConsent, ['autorizado', 'nao_autorizado', 'pendente'], true)) {
                $imageConsent = 'pendente';
            }
            $historyNote = trim((string)($item['historyNote'] ?? ''));
            if ($historyNote === '') {
                $historyNote = 'Importado do Clinicorp';
            }

            $newPatient = [
                'id' => 'pat_' . bin2hex(random_bytes(5)),
                'anamnesisToken' => bin2hex(random_bytes(12)),
                'anamnesisCompletedAt' => null,
                'history' => [
                    make_history_entry($historyNote, (string)$actor['name']),
                ],
                'createdAt' => date('c'),
                'name' => $name,
                'phone' => $phone,
                'instagram' => trim((string)($item['instagram'] ?? '')),
                'birthDate' => $birthDate,
                'cpf' => $cpf,
                'referredBy' => trim((string)($item['referredBy'] ?? '')),
                'specialConditions' => trim((string)($item['specialConditions'] ?? '')),
                'allergies' => trim((string)($item['allergies'] ?? '')),
                'medications' => trim((string)($item['medications'] ?? '')),
                'imageConsent' => $imageConsent,
                'notes' => trim((string)($item['notes'] ?? '')),
                'updatedAt' => date('c'),
            ];

            $crm['patients'][] = $newPatient;
            if (strlen($cpfRaw) === 11) {
                $seenCpfs[$cpfRaw] = true;
            }
            if ($phone !== '') {
                $seenPhones[$phone] = true;
            }
            $seenNames[$normName] = true;
            $importedCount++;
        }

        write_json_file(CRM_FILE, $crm);
        json_response([
            'ok' => true,
            'imported' => $importedCount,
            'skipped' => $skipped,
            'crm' => sanitize_crm_for_client($crm),
        ]);
        break;

    case 'import_clinicorp_history':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $crm = load_crm_data();

        $lowerNorm = function ($s) {
            $clean = preg_replace('/\s+/u', ' ', trim((string)$s));
            return function_exists('mb_strtolower') ? mb_strtolower($clean, 'UTF-8') : strtolower($clean);
        };

        $indexByName = [];
        foreach ($crm['patients'] as $idx => $pt) {
            $k = $lowerNorm($pt['name'] ?? '');
            if ($k !== '' && !isset($indexByName[$k])) {
                $indexByName[$k] = $idx;
            }
        }

        $addedPatients = 0;
        $rawNewPatients = is_array($input['newPatients'] ?? null) ? $input['newPatients'] : [];
        foreach ($rawNewPatients as $np) {
            if (!is_array($np)) {
                continue;
            }
            $name = preg_replace('/\s+/u', ' ', trim((string)($np['name'] ?? '')));
            $norm = $lowerNorm($name);
            if ($name === '' || isset($indexByName[$norm])) {
                continue;
            }
            $phone = normalize_phone((string)($np['phone'] ?? ''));
            if ($phone !== '' && (strlen($phone) < 10 || strlen($phone) > 11)) {
                $phone = '';
            }
            $birthDate = trim((string)($np['birthDate'] ?? ''));
            if ($birthDate !== '' && !is_valid_date($birthDate)) {
                $birthDate = '';
            }
            $consent = trim((string)($np['imageConsent'] ?? 'pendente'));
            if (!in_array($consent, ['autorizado', 'nao_autorizado', 'pendente'], true)) {
                $consent = 'pendente';
            }
            $histNote = trim((string)($np['historyNote'] ?? ''));
            if ($histNote === '') {
                $histNote = 'Importado da planilha Finanças Israely 2026';
            }
            $newPt = [
                'id' => 'pat_' . bin2hex(random_bytes(5)),
                'anamnesisToken' => bin2hex(random_bytes(12)),
                'anamnesisCompletedAt' => null,
                'history' => [
                    make_history_entry($histNote, (string)$actor['name']),
                ],
                'createdAt' => date('c'),
                'name' => $name,
                'phone' => $phone,
                'instagram' => trim((string)($np['instagram'] ?? '')),
                'birthDate' => $birthDate,
                'cpf' => trim((string)($np['cpf'] ?? '')),
                'referredBy' => trim((string)($np['referredBy'] ?? '')),
                'specialConditions' => trim((string)($np['specialConditions'] ?? '')),
                'allergies' => trim((string)($np['allergies'] ?? '')),
                'medications' => trim((string)($np['medications'] ?? '')),
                'imageConsent' => $consent,
                'notes' => trim((string)($np['notes'] ?? '')),
                'updatedAt' => date('c'),
            ];
            $crm['patients'][] = $newPt;
            $indexByName[$norm] = count($crm['patients']) - 1;
            $addedPatients++;
        }

        $enrichedCount = 0;
        $rawEnrichments = is_array($input['patientEnrichments'] ?? null) ? $input['patientEnrichments'] : [];
        foreach ($rawEnrichments as $enr) {
            if (!is_array($enr)) {
                continue;
            }
            $norm = $lowerNorm($enr['patientName'] ?? '');
            if ($norm === '' || !isset($indexByName[$norm])) {
                continue;
            }
            $idx = $indexByName[$norm];
            $changed = false;

            $appendNotes = trim((string)($enr['appendNotes'] ?? ''));
            if ($appendNotes !== '') {
                $curNotes = trim((string)($crm['patients'][$idx]['notes'] ?? ''));
                $linesToAdd = [];
                foreach (preg_split('/\r?\n/', $appendNotes) as $ln) {
                    $lnTrim = trim((string)$ln);
                    if ($lnTrim !== '' && ($curNotes === '' || strpos($curNotes, $lnTrim) === false)) {
                        $linesToAdd[] = $lnTrim;
                    }
                }
                if (count($linesToAdd) > 0) {
                    $block = implode("\n", $linesToAdd);
                    $crm['patients'][$idx]['notes'] = $curNotes !== '' ? ($curNotes . "\n" . $block) : $block;
                    $changed = true;
                }
            }

            $meds = trim((string)($enr['medications'] ?? ''));
            if ($meds !== '' && trim((string)($crm['patients'][$idx]['medications'] ?? '')) === '') {
                $crm['patients'][$idx]['medications'] = $meds;
                $changed = true;
            }
            $allergies = trim((string)($enr['allergies'] ?? ''));
            if ($allergies !== '' && trim((string)($crm['patients'][$idx]['allergies'] ?? '')) === '') {
                $crm['patients'][$idx]['allergies'] = $allergies;
                $changed = true;
            }
            $consent = trim((string)($enr['imageConsent'] ?? ''));
            if (in_array($consent, ['autorizado', 'nao_autorizado'], true)
                && trim((string)($crm['patients'][$idx]['imageConsent'] ?? 'pendente')) === 'pendente') {
                $crm['patients'][$idx]['imageConsent'] = $consent;
                $changed = true;
            }
            $anaAt = trim((string)($enr['anamnesisCompletedAt'] ?? ''));
            if ($anaAt !== '' && empty($crm['patients'][$idx]['anamnesisCompletedAt'])) {
                $crm['patients'][$idx]['anamnesisCompletedAt'] = $anaAt;
                $changed = true;
            }

            $histArr = is_array($enr['history'] ?? null) ? $enr['history'] : [];
            if (count($histArr) > 0) {
                $curHist = is_array($crm['patients'][$idx]['history'] ?? null) ? $crm['patients'][$idx]['history'] : [];
                $seenHist = [];
                foreach ($curHist as $ch) {
                    $seenHist[((string)($ch['text'] ?? '')) . '|' . substr((string)($ch['date'] ?? ''), 0, 10)] = true;
                }
                $addedHist = false;
                foreach ($histArr as $nh) {
                    if (!is_array($nh)) {
                        continue;
                    }
                    $hText = trim((string)($nh['text'] ?? ''));
                    $hDate = trim((string)($nh['date'] ?? date('c')));
                    if ($hText === '') {
                        continue;
                    }
                    $hKey = $hText . '|' . substr($hDate, 0, 10);
                    if (isset($seenHist[$hKey])) {
                        continue;
                    }
                    $seenHist[$hKey] = true;
                    $curHist[] = [
                        'id' => trim((string)($nh['id'] ?? '')) !== '' ? trim((string)$nh['id']) : ('his_' . bin2hex(random_bytes(4))),
                        'date' => $hDate,
                        'text' => $hText,
                        'by' => trim((string)($nh['by'] ?? 'Clinicorp')) ?: 'Clinicorp',
                    ];
                    $addedHist = true;
                }
                if ($addedHist) {
                    usort($curHist, function ($a, $b) {
                        return strcmp((string)($a['date'] ?? ''), (string)($b['date'] ?? ''));
                    });
                    $crm['patients'][$idx]['history'] = $curHist;
                    $changed = true;
                }
            }

            if ($changed) {
                $crm['patients'][$idx]['updatedAt'] = date('c');
                $enrichedCount++;
            }
        }

        $seenSesKeys = [];
        foreach ($crm['sessions'] as $exS) {
            $k = trim((string)($exS['importKey'] ?? ''));
            if ($k !== '') {
                $seenSesKeys[$k] = true;
            }
        }
        $addedSessions = 0;
        $rawSessions = is_array($input['sessions'] ?? null) ? $input['sessions'] : [];
        foreach ($rawSessions as $rs) {
            if (!is_array($rs)) {
                continue;
            }
            $importKey = trim((string)($rs['importKey'] ?? ''));
            if ($importKey !== '' && isset($seenSesKeys[$importKey])) {
                continue;
            }
            $norm = $lowerNorm($rs['patientName'] ?? '');
            if ($norm === '' || !isset($indexByName[$norm])) {
                continue;
            }
            $pt = $crm['patients'][$indexByName[$norm]];
            $patientId = (string)$pt['id'];
            $date = trim((string)($rs['date'] ?? date('Y-m-d')));
            if (!is_valid_date($date)) {
                $date = date('Y-m-d');
            }

            $items = [];
            $subtotal = 0.0;
            $totalMat = 0.0;
            foreach ((is_array($rs['items'] ?? null) ? $rs['items'] : []) as $it) {
                if (!is_array($it)) {
                    continue;
                }
                $procId = trim((string)($it['procedureId'] ?? ''));
                $procName = trim((string)($it['procedureName'] ?? ''));
                if ($procName === '') {
                    continue;
                }
                $price = isset($it['price']) && is_numeric($it['price']) ? max(0.0, (float)$it['price']) : 0.0;
                $matCost = isset($it['materialCost']) && is_numeric($it['materialCost']) ? max(0.0, (float)$it['materialCost']) : 0.0;
                $items[] = [
                    'procedureId' => $procId,
                    'procedureName' => $procName,
                    'region' => trim((string)($it['region'] ?? '')),
                    'brand' => trim((string)($it['brand'] ?? '')),
                    'lot' => trim((string)($it['lot'] ?? '')),
                    'quantity' => trim((string)($it['quantity'] ?? '')),
                    'price' => $price,
                    'materialCost' => $matCost,
                ];
                $subtotal += $price;
                $totalMat += $matCost;
            }
            if (count($items) === 0) {
                continue;
            }

            $discount = isset($rs['discount']) && is_numeric($rs['discount']) ? max(0.0, (float)$rs['discount']) : 0.0;
            $totalValue = isset($rs['totalValue']) && is_numeric($rs['totalValue']) ? max(0.0, (float)$rs['totalValue']) : max(0.0, $subtotal - $discount);
            $pm = trim((string)($rs['paymentMethod'] ?? 'pix'));
            if (!in_array($pm, ['pix', 'credito', 'debito', 'dinheiro', 'boleto', 'misto'], true)) {
                $pm = 'pix';
            }
            $inst = max(1, min(24, (int)($rs['installments'] ?? 1)));
            $pStatus = trim((string)($rs['paymentStatus'] ?? 'paid'));
            if (!in_array($pStatus, ['paid', 'partial', 'pending'], true)) {
                $pStatus = 'paid';
            }
            $paidAmt = isset($rs['paidAmount']) && is_numeric($rs['paidAmount']) ? max(0.0, (float)$rs['paidAmount']) : ($pStatus === 'paid' ? $totalValue : 0.0);

            $postOpDate = trim((string)($rs['postOpDate'] ?? ''));
            if ($postOpDate !== '' && !is_valid_date($postOpDate)) {
                $postOpDate = '';
            }
            $reviewDate = trim((string)($rs['reviewDate'] ?? ''));
            if ($reviewDate !== '' && !is_valid_date($reviewDate)) {
                $reviewDate = '';
            }
            $maintDate = trim((string)($rs['maintenanceDate'] ?? ''));
            if ($maintDate !== '' && !is_valid_date($maintDate)) {
                $maintDate = '';
            }

            $newSes = [
                'id' => 'ses_' . bin2hex(random_bytes(5)),
                'importKey' => $importKey,
                'patientId' => $patientId,
                'patientName' => (string)$pt['name'],
                'date' => $date,
                'items' => $items,
                'subtotal' => $subtotal,
                'discount' => $discount,
                'totalValue' => $totalValue,
                'totalMaterialCost' => $totalMat,
                'paymentMethod' => $pm,
                'installments' => $inst,
                'paymentDetails' => trim((string)($rs['paymentDetails'] ?? '')),
                'paymentStatus' => $pStatus,
                'paidAmount' => $paidAmt,
                'specialConditionSnapshot' => (string)($pt['specialConditions'] ?? ''),
                'postOpDate' => $postOpDate,
                'reviewDate' => $reviewDate,
                'maintenanceDate' => $maintDate,
                'postOpSentAt' => null,
                'reviewSentAt' => null,
                'maintenanceSentAt' => null,
                'notes' => trim((string)($rs['notes'] ?? '')),
                'createdAt' => $date . 'T12:00:00-04:00',
                'updatedAt' => date('c'),
            ];
            $crm['sessions'][] = $newSes;
            if ($importKey !== '') {
                $seenSesKeys[$importKey] = true;
            }
            $addedSessions++;
        }
        usort($crm['sessions'], function ($a, $b) {
            return strcmp((string)($b['date'] ?? ''), (string)($a['date'] ?? ''));
        });

        $seenQuoteKeys = [];
        foreach ($crm['quotes'] as $exQ) {
            $k = trim((string)($exQ['importKey'] ?? ''));
            if ($k !== '') {
                $seenQuoteKeys[$k] = true;
            }
        }
        $addedQuotes = 0;
        $rawQuotes = is_array($input['quotes'] ?? null) ? $input['quotes'] : [];
        foreach ($rawQuotes as $rq) {
            if (!is_array($rq)) {
                continue;
            }
            $importKey = trim((string)($rq['importKey'] ?? ''));
            if ($importKey !== '' && isset($seenQuoteKeys[$importKey])) {
                continue;
            }
            $norm = $lowerNorm($rq['patientName'] ?? '');
            if ($norm === '' || !isset($indexByName[$norm])) {
                continue;
            }
            $pt = $crm['patients'][$indexByName[$norm]];
            $items = [];
            $subtotal = 0.0;
            foreach ((is_array($rq['items'] ?? null) ? $rq['items'] : []) as $it) {
                if (!is_array($it)) {
                    continue;
                }
                $procName = trim((string)($it['procedureName'] ?? ''));
                if ($procName === '') {
                    continue;
                }
                $price = isset($it['price']) && is_numeric($it['price']) ? max(0.0, (float)$it['price']) : 0.0;
                $items[] = [
                    'procedureId' => trim((string)($it['procedureId'] ?? '')),
                    'procedureName' => $procName,
                    'region' => trim((string)($it['region'] ?? '')),
                    'quantity' => trim((string)($it['quantity'] ?? '')),
                    'price' => $price,
                ];
                $subtotal += $price;
            }
            if (count($items) === 0) {
                continue;
            }
            $discount = isset($rq['discount']) && is_numeric($rq['discount']) ? max(0.0, (float)$rq['discount']) : 0.0;
            $totalValue = isset($rq['totalValue']) && is_numeric($rq['totalValue']) ? max(0.0, (float)$rq['totalValue']) : max(0.0, $subtotal - $discount);
            $validUntil = trim((string)($rq['validUntil'] ?? date('Y-m-d')));
            if (!is_valid_date($validUntil)) {
                $validUntil = date('Y-m-d');
            }
            $status = trim((string)($rq['status'] ?? 'enviado'));
            if (!in_array($status, ['rascunho', 'enviado', 'aprovado', 'recusado'], true)) {
                $status = 'enviado';
            }
            $newQuote = [
                'id' => 'quo_' . bin2hex(random_bytes(5)),
                'importKey' => $importKey,
                'token' => bin2hex(random_bytes(10)),
                'convertedSessionId' => null,
                'patientId' => (string)$pt['id'],
                'patientName' => (string)$pt['name'],
                'title' => trim((string)($rq['title'] ?? 'Orçamento Clinicorp')),
                'items' => $items,
                'subtotal' => $subtotal,
                'discount' => $discount,
                'totalValue' => $totalValue,
                'cashPrice' => isset($rq['cashPrice']) && is_numeric($rq['cashPrice']) ? max(0.0, (float)$rq['cashPrice']) : $totalValue,
                'installmentPlan' => trim((string)($rq['installmentPlan'] ?? 'À vista / cartão')),
                'validUntil' => $validUntil,
                'notes' => trim((string)($rq['notes'] ?? '')),
                'status' => $status,
                'by' => 'Clinicorp',
                'createdAt' => trim((string)($rq['createdAt'] ?? date('c'))) ?: date('c'),
                'updatedAt' => date('c'),
            ];
            $crm['quotes'][] = $newQuote;
            if ($importKey !== '') {
                $seenQuoteKeys[$importKey] = true;
            }
            $addedQuotes++;
        }

        $seenAptKeys = [];
        foreach ($crm['appointments'] as $exA) {
            $k = trim((string)($exA['importKey'] ?? ''));
            if ($k !== '') {
                $seenAptKeys[$k] = true;
            }
        }
        $addedApts = 0;
        $rawApts = is_array($input['futureAppointments'] ?? null) ? $input['futureAppointments'] : [];
        foreach ($rawApts as $fa) {
            if (!is_array($fa)) {
                continue;
            }
            $importKey = trim((string)($fa['importKey'] ?? ''));
            if ($importKey !== '' && isset($seenAptKeys[$importKey])) {
                continue;
            }
            $norm = $lowerNorm($fa['patientName'] ?? '');
            if ($norm === '' || !isset($indexByName[$norm])) {
                continue;
            }
            $pt = $crm['patients'][$indexByName[$norm]];
            $date = trim((string)($fa['date'] ?? ''));
            $startTime = substr(trim((string)($fa['startTime'] ?? $fa['time'] ?? '09:00')), 0, 5);
            if (!is_valid_date($date) || !is_valid_time($startTime)) {
                continue;
            }
            $procName = trim((string)($fa['procedureName'] ?? 'Harmonização Orofacial'));
            $aType = trim((string)($fa['type'] ?? ''));
            if (!in_array($aType, ['avaliacao', 'procedimento', 'retorno', 'bloqueio'], true)) {
                $aType = stripos($procName, 'retorno') !== false ? 'retorno' : 'procedimento';
            }
            $status = trim((string)($fa['status'] ?? 'agendado'));
            if (!in_array($status, ['agendado', 'confirmado', 'concluido', 'cancelado'], true)) {
                $status = 'agendado';
            }
            $newApt = [
                'id' => 'apt_' . bin2hex(random_bytes(5)),
                'importKey' => $importKey,
                'googleEventId' => '',
                'googleHtmlLink' => '',
                'reminderSentAt' => null,
                'patientId' => (string)$pt['id'],
                'leadId' => '',
                'patientName' => (string)$pt['name'],
                'phone' => (string)($pt['phone'] ?? ''),
                'title' => '',
                'type' => $aType,
                'procedureId' => trim((string)($fa['procedureId'] ?? '')),
                'procedureName' => $procName,
                'date' => $date,
                'startTime' => $startTime,
                'durationMin' => max(15, min(480, (int)($fa['durationMin'] ?? 30))),
                'status' => $status,
                'notes' => trim((string)($fa['notes'] ?? 'Importado do Clinicorp')),
                'createdAt' => date('c'),
                'updatedAt' => date('c'),
            ];
            $crm['appointments'][] = $newApt;
            if ($importKey !== '') {
                $seenAptKeys[$importKey] = true;
            }
            $addedApts++;
        }

        write_json_file(CRM_FILE, $crm);
        json_response([
            'ok' => true,
            'counts' => [
                'newPatients' => $addedPatients,
                'enriched' => $enrichedCount,
                'sessions' => $addedSessions,
                'quotes' => $addedQuotes,
                'appointments' => $addedApts,
            ],
            'crm' => sanitize_crm_for_client($crm),
        ]);
        break;

    case 'add_patient_note':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        $text = trim((string)($input['text'] ?? ''));
        if ($id === '' || $text === '') {
            json_response(['ok' => false, 'error' => 'Escreva uma anotação antes de salvar.'], 400);
        }
        $crm = load_crm_data();
        $found = false;
        foreach ($crm['patients'] as $idx => $p) {
            if (($p['id'] ?? '') === $id) {
                $history = is_array($p['history'] ?? null) ? $p['history'] : [];
                $history[] = make_history_entry($text, (string)$actor['name']);
                $crm['patients'][$idx]['history'] = $history;
                $crm['patients'][$idx]['updatedAt'] = date('c');
                $found = true;
                break;
            }
        }
        if (!$found) {
            json_response(['ok' => false, 'error' => 'Paciente não encontrada.'], 404);
        }
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    case 'delete_patient':
        require_post();
        require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        if ($id === '') {
            json_response(['ok' => false, 'error' => 'Paciente inválida.'], 400);
        }
        $crm = load_crm_data();
        $crm['patients'] = array_values(array_filter($crm['patients'], function ($p) use ($id) {
            return ($p['id'] ?? '') !== $id;
        }));
        $crm['sessions'] = array_values(array_filter($crm['sessions'], function ($s) use ($id) {
            return ($s['patientId'] ?? '') !== $id;
        }));
        $crm['quotes'] = array_values(array_filter($crm['quotes'], function ($q) use ($id) {
            return ($q['patientId'] ?? '') !== $id;
        }));
        foreach ($crm['photos'] as $ph) {
            if (($ph['patientId'] ?? '') === $id && !empty($ph['filename'])) {
                $path = PHOTOS_DIR . '/' . basename((string)$ph['filename']);
                if (file_exists($path)) {
                    @unlink($path);
                }
            }
        }
        $crm['photos'] = array_values(array_filter($crm['photos'], function ($ph) use ($id) {
            return ($ph['patientId'] ?? '') !== $id;
        }));
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    // --- SESSIONS (ATENDIMENTOS / PROCEDIMENTOS REALIZADOS) ---
    case 'save_session':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $crm = load_crm_data();

        $id = trim((string)($input['id'] ?? ''));
        $patientId = trim((string)($input['patientId'] ?? ''));
        $patient = find_patient($crm, $patientId);
        if (!$patient) {
            json_response(['ok' => false, 'error' => 'Paciente não encontrada.'], 404);
        }

        $date = trim((string)($input['date'] ?? date('Y-m-d')));
        if (!is_valid_date($date)) {
            $date = date('Y-m-d');
        }

        $rawItems = is_array($input['items'] ?? null) ? $input['items'] : [];
        $items = [];
        $subtotal = 0.0;
        $totalMaterialCost = 0.0;
        $maxReviewDays = 0;
        $minMaintenanceDays = 0;

        foreach ($rawItems as $it) {
            if (!is_array($it)) {
                continue;
            }
            $procId = trim((string)($it['procedureId'] ?? ''));
            $proc = $procId !== '' ? find_procedure($crm, $procId) : null;
            $procName = trim((string)($it['procedureName'] ?? ($proc['name'] ?? '')));
            if ($procName === '') {
                continue;
            }
            $price = isset($it['price']) && is_numeric($it['price']) ? max(0, (float)$it['price']) : (float)($proc['price'] ?? 0);
            $matCost = isset($it['materialCost']) && is_numeric($it['materialCost']) ? max(0, (float)$it['materialCost']) : (float)($proc['materialCost'] ?? 0);

            $revD = (int)($proc['reviewDays'] ?? 0);
            $maintD = (int)($proc['maintenanceDays'] ?? 0);
            if ($revD > $maxReviewDays) {
                $maxReviewDays = $revD;
            }
            if ($maintD > 0 && ($minMaintenanceDays === 0 || $maintD < $minMaintenanceDays)) {
                $minMaintenanceDays = $maintD;
            }

            $invId = trim((string)($it['inventoryId'] ?? ''));
            $invQty = max(0.0, round((float)($it['inventoryQty'] ?? 0), 3));
            $invUnit = trim((string)($it['inventoryUnit'] ?? ''));
            $invName = trim((string)($it['inventoryName'] ?? ''));
            if ($invId !== '') {
                $invIdx = find_inventory_index($crm, $invId);
                if ($invIdx >= 0) {
                    if ($invName === '') {
                        $invName = (string)($crm['inventory'][$invIdx]['name'] ?? '');
                    }
                    if ($invUnit === '') {
                        $invUnit = (string)($crm['inventory'][$invIdx]['unit'] ?? '');
                    }
                }
            }
            $items[] = [
                'procedureId' => $proc['id'] ?? $procId,
                'procedureName' => $procName,
                'region' => trim((string)($it['region'] ?? '')),
                'brand' => trim((string)($it['brand'] ?? '')),
                'lot' => trim((string)($it['lot'] ?? '')),
                'quantity' => trim((string)($it['quantity'] ?? '')),
                'price' => $price,
                'materialCost' => $matCost,
                'inventoryId' => $invId,
                'inventoryName' => $invName,
                'inventoryQty' => $invQty,
                'inventoryUnit' => $invUnit,
            ];
            $subtotal += $price;
            $totalMaterialCost += $matCost;
        }

        if (count($items) === 0) {
            json_response(['ok' => false, 'error' => 'Adicione pelo menos um procedimento realizado.'], 400);
        }

        $discount = isset($input['discount']) && is_numeric($input['discount']) ? max(0, (float)$input['discount']) : 0.0;
        $totalValue = isset($input['totalValue']) && is_numeric($input['totalValue'])
            ? max(0, (float)$input['totalValue'])
            : max(0, $subtotal - $discount);

        $paymentMethod = trim((string)($input['paymentMethod'] ?? 'pix'));
        if (!in_array($paymentMethod, ['pix', 'credito', 'debito', 'dinheiro', 'boleto', 'misto'], true)) {
            $paymentMethod = 'pix';
        }
        $installments = max(1, min(24, (int)($input['installments'] ?? 1)));
        $paymentStatus = trim((string)($input['paymentStatus'] ?? 'paid'));
        if (!in_array($paymentStatus, ['paid', 'partial', 'pending'], true)) {
            $paymentStatus = 'paid';
        }
        $paidAmount = isset($input['paidAmount']) && is_numeric($input['paidAmount'])
            ? max(0, (float)$input['paidAmount'])
            : ($paymentStatus === 'paid' ? $totalValue : 0.0);

        $postOpDays = max(0, (int)($crm['settings']['reminderConfig']['postOpDays'] ?? 1));
        $postOpDate = trim((string)($input['postOpDate'] ?? ''));
        if ($postOpDate !== '' && !is_valid_date($postOpDate)) {
            $postOpDate = '';
        }
        if ($postOpDate === '' && !isset($input['postOpDate']) && $postOpDays > 0) {
            $postOpDate = add_days_to_date($date, $postOpDays);
        }

        $reviewDate = trim((string)($input['reviewDate'] ?? ''));
        if ($reviewDate !== '' && !is_valid_date($reviewDate)) {
            $reviewDate = '';
        }
        if ($reviewDate === '' && !isset($input['reviewDate']) && $maxReviewDays > 0) {
            $reviewDate = add_days_to_date($date, $maxReviewDays);
        }

        $maintenanceDate = trim((string)($input['maintenanceDate'] ?? ''));
        if ($maintenanceDate !== '' && !is_valid_date($maintenanceDate)) {
            $maintenanceDate = '';
        }
        if ($maintenanceDate === '' && !isset($input['maintenanceDate']) && $minMaintenanceDays > 0) {
            $maintenanceDate = add_days_to_date($date, $minMaintenanceDays);
        }

        $payload = [
            'patientId' => $patientId,
            'patientName' => (string)$patient['name'],
            'date' => $date,
            'items' => $items,
            'subtotal' => $subtotal,
            'discount' => $discount,
            'totalValue' => $totalValue,
            'totalMaterialCost' => $totalMaterialCost,
            'paymentMethod' => $paymentMethod,
            'installments' => $installments,
            'paymentDetails' => trim((string)($input['paymentDetails'] ?? '')),
            'paymentStatus' => $paymentStatus,
            'paidAmount' => $paidAmount,
            'specialConditionSnapshot' => trim((string)($input['specialConditionSnapshot'] ?? ($patient['specialConditions'] ?? ''))),
            'postOpDate' => $postOpDate,
            'reviewDate' => $reviewDate,
            'maintenanceDate' => $maintenanceDate,
            'notes' => trim((string)($input['notes'] ?? '')),
            'updatedAt' => date('c'),
        ];

        $savedSession = null;
        $stockWarnings = [];
        if ($id !== '') {
            $foundIdx = -1;
            $oldSession = [];
            foreach ($crm['sessions'] as $idx => $s) {
                if (($s['id'] ?? '') === $id) {
                    $foundIdx = (int)$idx;
                    $oldSession = $s;
                    break;
                }
            }
            if ($foundIdx < 0) {
                json_response(['ok' => false, 'error' => 'Atendimento não encontrado.'], 404);
            }
            $stockSync = sync_session_stock_usage($crm, $id, $patientId, (string)$patient['name'], $oldSession, $items, (string)$actor['name']);
            $stockWarnings = $stockSync['warnings'];
            $payload['stockLedger'] = $stockSync['stockLedger'];
            $crm['sessions'][$foundIdx] = array_merge($oldSession, $payload);
            $savedSession = $crm['sessions'][$foundIdx];
            append_patient_history($crm, $patientId, 'Atendimento atualizado (' . date('d/m/Y', strtotime($date)) . ' · R$ ' . number_format($totalValue, 2, ',', '.') . ')', (string)$actor['name']);
        } else {
            $newSessionId = 'ses_' . bin2hex(random_bytes(5));
            $stockSync = sync_session_stock_usage($crm, $newSessionId, $patientId, (string)$patient['name'], [], $items, (string)$actor['name']);
            $stockWarnings = $stockSync['warnings'];
            $payload['stockLedger'] = $stockSync['stockLedger'];
            $savedSession = array_merge([
                'id' => $newSessionId,
                'postOpSentAt' => null,
                'reviewSentAt' => null,
                'maintenanceSentAt' => null,
                'createdAt' => date('c'),
            ], $payload);
            array_unshift($crm['sessions'], $savedSession);

            $procNames = array_map(function ($x) {
                return $x['procedureName'];
            }, $items);
            append_patient_history(
                $crm,
                $patientId,
                'Atendimento registrado: ' . implode(', ', $procNames) . ' · R$ ' . number_format($totalValue, 2, ',', '.') . ' (' . payment_method_label($paymentMethod) . ($installments > 1 ? ' ' . $installments . 'x' : '') . ')',
                (string)$actor['name']
            );
        }

        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'session' => $savedSession, 'stockWarnings' => $stockWarnings]);
        break;

    case 'delete_session':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        if ($id === '') {
            json_response(['ok' => false, 'error' => 'Atendimento inválido.'], 400);
        }
        $crm = load_crm_data();
        $targetSession = null;
        foreach ($crm['sessions'] as $s) {
            if (($s['id'] ?? '') === $id) {
                $targetSession = $s;
                break;
            }
        }
        if ($targetSession !== null) {
            sync_session_stock_usage(
                $crm,
                $id,
                (string)($targetSession['patientId'] ?? ''),
                (string)($targetSession['patientName'] ?? ''),
                $targetSession,
                [],
                (string)$actor['name']
            );
        }
        $crm['sessions'] = array_values(array_filter($crm['sessions'], function ($s) use ($id) {
            return ($s['id'] ?? '') !== $id;
        }));
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    case 'mark_reminder_sent':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $kind = trim((string)($input['kind'] ?? '')); // postOp | review | maintenance | appointment
        $targetId = trim((string)($input['id'] ?? ''));
        $crm = load_crm_data();

        if (in_array($kind, ['postOp', 'review', 'maintenance'], true)) {
            $fieldMap = [
                'postOp' => 'postOpSentAt',
                'review' => 'reviewSentAt',
                'maintenance' => 'maintenanceSentAt',
            ];
            $labelMap = [
                'postOp' => 'Lembrete de Pós-Procedimento enviado via WhatsApp',
                'review' => 'Lembrete de Retorno/Revisão enviado via WhatsApp',
                'maintenance' => 'Mensagem de Reativação/Manutenção enviada via WhatsApp',
            ];
            $found = false;
            foreach ($crm['sessions'] as $idx => $s) {
                if (($s['id'] ?? '') === $targetId) {
                    $crm['sessions'][$idx][$fieldMap[$kind]] = date('c');
                    $crm['sessions'][$idx]['updatedAt'] = date('c');
                    append_patient_history($crm, (string)$s['patientId'], $labelMap[$kind], (string)$actor['name']);
                    $found = true;
                    break;
                }
            }
            if (!$found) {
                json_response(['ok' => false, 'error' => 'Atendimento não encontrado.'], 404);
            }
        } elseif ($kind === 'appointment') {
            $found = false;
            foreach ($crm['appointments'] as $idx => $a) {
                if (($a['id'] ?? '') === $targetId) {
                    $crm['appointments'][$idx]['reminderSentAt'] = date('c');
                    $crm['appointments'][$idx]['updatedAt'] = date('c');
                    if (!empty($a['patientId'])) {
                        append_patient_history($crm, (string)$a['patientId'], 'Confirmação de horário (' . date('d/m/Y', strtotime((string)$a['date'])) . ' ' . ($a['startTime'] ?? '') . ') enviada via WhatsApp', (string)$actor['name']);
                    }
                    $found = true;
                    break;
                }
            }
            if (!$found) {
                json_response(['ok' => false, 'error' => 'Agendamento não encontrado.'], 404);
            }
        } else {
            json_response(['ok' => false, 'error' => 'Tipo de lembrete inválido.'], 400);
        }

        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    // --- PHOTOS (ANTES & DEPOIS) ---
    case 'upload_photo':
        require_post();
        $actor = require_auth();
        $crm = load_crm_data();

        $patientId = '';
        $sessionId = '';
        $phase = 'antes';
        $label = '';
        $date = date('Y-m-d');
        $rawBytes = null;
        $ext = 'jpg';

        if (!empty($_FILES['file'])) {
            $patientId = trim((string)($_POST['patientId'] ?? ''));
            $sessionId = trim((string)($_POST['sessionId'] ?? ''));
            $phase = trim((string)($_POST['phase'] ?? 'antes'));
            $label = trim((string)($_POST['label'] ?? ''));
            $date = trim((string)($_POST['date'] ?? date('Y-m-d')));

            $tmp = $_FILES['file']['tmp_name'] ?? '';
            if ($tmp === '' || !is_uploaded_file($tmp)) {
                json_response(['ok' => false, 'error' => 'Arquivo de imagem inválido.'], 400);
            }
            $rawBytes = file_get_contents($tmp);
        } else {
            $input = get_json_input();
            $patientId = trim((string)($input['patientId'] ?? ''));
            $sessionId = trim((string)($input['sessionId'] ?? ''));
            $phase = trim((string)($input['phase'] ?? 'antes'));
            $label = trim((string)($input['label'] ?? ''));
            $date = trim((string)($input['date'] ?? date('Y-m-d')));
            $dataUrl = (string)($input['dataUrl'] ?? '');

            if (preg_match('/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i', $dataUrl, $m)) {
                $rawBytes = base64_decode($m[2], true);
                $ext = strtolower($m[1]) === 'jpeg' ? 'jpg' : strtolower($m[1]);
            }
        }

        if (!find_patient($crm, $patientId)) {
            json_response(['ok' => false, 'error' => 'Paciente não encontrada.'], 404);
        }
        if ($rawBytes === false || $rawBytes === null || strlen($rawBytes) < 100) {
            json_response(['ok' => false, 'error' => 'Imagem vazia ou corrompida.'], 400);
        }
        if (strlen($rawBytes) > 8 * 1024 * 1024) {
            json_response(['ok' => false, 'error' => 'A foto excede o limite de 8 MB.'], 400);
        }

        $imgInfo = @getimagesizefromstring($rawBytes);
        if ($imgInfo === false) {
            json_response(['ok' => false, 'error' => 'O arquivo enviado não é uma imagem válida.'], 400);
        }
        $mimeToExt = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];
        $detectedMime = (string)($imgInfo['mime'] ?? '');
        if (!isset($mimeToExt[$detectedMime])) {
            json_response(['ok' => false, 'error' => 'Formato não suportado. Use JPG, PNG ou WebP.'], 400);
        }
        $ext = $mimeToExt[$detectedMime];

        if (!in_array($phase, ['antes', 'imediato', 'retorno', 'depois'], true)) {
            $phase = 'antes';
        }
        if (!is_valid_date($date)) {
            $date = date('Y-m-d');
        }

        if (!is_dir(PHOTOS_DIR)) {
            mkdir(PHOTOS_DIR, 0755, true);
        }
        $photoId = 'pho_' . bin2hex(random_bytes(5));
        $filename = $patientId . '_' . $photoId . '.' . $ext;
        $fullPath = PHOTOS_DIR . '/' . $filename;
        if (file_put_contents($fullPath, $rawBytes, LOCK_EX) === false) {
            json_response(['ok' => false, 'error' => 'Falha ao gravar foto no servidor.'], 500);
        }

        $photoRecord = [
            'id' => $photoId,
            'patientId' => $patientId,
            'sessionId' => $sessionId,
            'phase' => $phase,
            'label' => $label,
            'date' => $date,
            'filename' => $filename,
            'mime' => $detectedMime,
            'createdAt' => date('c'),
            'by' => (string)$actor['name'],
        ];
        array_unshift($crm['photos'], $photoRecord);
        append_patient_history($crm, $patientId, 'Foto "' . ucfirst($phase) . '" adicionada à galeria' . ($label !== '' ? ' (' . $label . ')' : ''), (string)$actor['name']);
        write_json_file(CRM_FILE, $crm);

        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'photo' => $photoRecord]);
        break;

    case 'photo':
        require_auth();
        $id = trim((string)($_GET['id'] ?? ''));
        $crm = load_crm_data();
        $found = null;
        foreach ($crm['photos'] as $ph) {
            if (($ph['id'] ?? '') === $id) {
                $found = $ph;
                break;
            }
        }
        if (!$found || empty($found['filename'])) {
            http_response_code(404);
            exit;
        }
        $path = PHOTOS_DIR . '/' . basename((string)$found['filename']);
        if (!file_exists($path)) {
            http_response_code(404);
            exit;
        }
        header('Content-Type: ' . ($found['mime'] ?? 'image/jpeg'));
        header('Cache-Control: private, max-age=86400');
        readfile($path);
        exit;

    case 'delete_photo':
        require_post();
        require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        $crm = load_crm_data();
        foreach ($crm['photos'] as $ph) {
            if (($ph['id'] ?? '') === $id && !empty($ph['filename'])) {
                $path = PHOTOS_DIR . '/' . basename((string)$ph['filename']);
                if (file_exists($path)) {
                    @unlink($path);
                }
            }
        }
        $crm['photos'] = array_values(array_filter($crm['photos'], function ($ph) use ($id) {
            return ($ph['id'] ?? '') !== $id;
        }));
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    // --- QUOTES (ORÇAMENTOS FULL FACE) ---
    case 'save_quote':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $crm = load_crm_data();

        $id = trim((string)($input['id'] ?? ''));
        $patientId = trim((string)($input['patientId'] ?? ''));
        $patient = find_patient($crm, $patientId);
        if (!$patient) {
            json_response(['ok' => false, 'error' => 'Paciente não encontrada.'], 404);
        }

        $rawItems = is_array($input['items'] ?? null) ? $input['items'] : [];
        $items = [];
        $subtotal = 0.0;
        foreach ($rawItems as $it) {
            if (!is_array($it)) {
                continue;
            }
            $procId = trim((string)($it['procedureId'] ?? ''));
            $proc = $procId !== '' ? find_procedure($crm, $procId) : null;
            $procName = trim((string)($it['procedureName'] ?? ($proc['name'] ?? '')));
            if ($procName === '') {
                continue;
            }
            $price = isset($it['price']) && is_numeric($it['price']) ? max(0, (float)$it['price']) : (float)($proc['price'] ?? 0);
            $items[] = [
                'procedureId' => $proc['id'] ?? $procId,
                'procedureName' => $procName,
                'region' => trim((string)($it['region'] ?? '')),
                'quantity' => trim((string)($it['quantity'] ?? '')),
                'price' => $price,
            ];
            $subtotal += $price;
        }
        if (count($items) === 0) {
            json_response(['ok' => false, 'error' => 'Adicione pelo menos um procedimento ao orçamento.'], 400);
        }

        $discount = isset($input['discount']) && is_numeric($input['discount']) ? max(0, (float)$input['discount']) : 0.0;
        $totalValue = isset($input['totalValue']) && is_numeric($input['totalValue'])
            ? max(0, (float)$input['totalValue'])
            : max(0, $subtotal - $discount);
        $validUntil = trim((string)($input['validUntil'] ?? add_days_to_date(date('Y-m-d'), 15)));
        if (!is_valid_date($validUntil)) {
            $validUntil = add_days_to_date(date('Y-m-d'), 15);
        }
        $status = trim((string)($input['status'] ?? 'enviado'));
        if (!in_array($status, ['rascunho', 'enviado', 'aprovado', 'recusado'], true)) {
            $status = 'enviado';
        }

        $payload = [
            'patientId' => $patientId,
            'patientName' => (string)$patient['name'],
            'title' => trim((string)($input['title'] ?? 'Plano de Harmonização Orofacial')),
            'items' => $items,
            'subtotal' => $subtotal,
            'discount' => $discount,
            'totalValue' => $totalValue,
            'cashPrice' => isset($input['cashPrice']) && is_numeric($input['cashPrice']) ? max(0, (float)$input['cashPrice']) : $totalValue,
            'installmentPlan' => trim((string)($input['installmentPlan'] ?? 'Até 10x no cartão')),
            'validUntil' => $validUntil,
            'notes' => trim((string)($input['notes'] ?? '')),
            'status' => $status,
            'updatedAt' => date('c'),
        ];

        $savedQuote = null;
        if ($id !== '') {
            $found = false;
            foreach ($crm['quotes'] as $idx => $q) {
                if (($q['id'] ?? '') === $id) {
                    $crm['quotes'][$idx] = array_merge($q, $payload);
                    $savedQuote = $crm['quotes'][$idx];
                    $found = true;
                    break;
                }
            }
            if (!$found) {
                json_response(['ok' => false, 'error' => 'Orçamento não encontrado.'], 404);
            }
        } else {
            $savedQuote = array_merge([
                'id' => 'quo_' . bin2hex(random_bytes(5)),
                'token' => bin2hex(random_bytes(10)),
                'convertedSessionId' => null,
                'createdAt' => date('c'),
                'by' => (string)$actor['name'],
            ], $payload);
            array_unshift($crm['quotes'], $savedQuote);
            append_patient_history($crm, $patientId, 'Orçamento "' . $payload['title'] . '" criado (R$ ' . number_format($totalValue, 2, ',', '.') . ')', (string)$actor['name']);
        }

        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'quote' => $savedQuote]);
        break;

    case 'approve_quote':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        $createSession = (bool)($input['createSession'] ?? true);
        $crm = load_crm_data();

        $qIdx = null;
        foreach ($crm['quotes'] as $idx => $q) {
            if (($q['id'] ?? '') === $id) {
                $qIdx = $idx;
                break;
            }
        }
        if ($qIdx === null) {
            json_response(['ok' => false, 'error' => 'Orçamento não encontrado.'], 404);
        }
        $q = $crm['quotes'][$qIdx];
        $patient = find_patient($crm, (string)$q['patientId']);
        if (!$patient) {
            json_response(['ok' => false, 'error' => 'Paciente não encontrada.'], 404);
        }

        $crm['quotes'][$qIdx]['status'] = 'aprovado';
        $crm['quotes'][$qIdx]['updatedAt'] = date('c');

        $newSession = null;
        if ($createSession) {
            $date = trim((string)($input['date'] ?? date('Y-m-d')));
            if (!is_valid_date($date)) {
                $date = date('Y-m-d');
            }
            $paymentMethod = trim((string)($input['paymentMethod'] ?? 'pix'));
            if (!in_array($paymentMethod, ['pix', 'credito', 'debito', 'dinheiro', 'boleto', 'misto'], true)) {
                $paymentMethod = 'pix';
            }
            $installments = max(1, min(24, (int)($input['installments'] ?? 1)));
            $paymentStatus = trim((string)($input['paymentStatus'] ?? 'paid'));
            if (!in_array($paymentStatus, ['paid', 'partial', 'pending'], true)) {
                $paymentStatus = 'paid';
            }

            $items = [];
            $totalMat = 0.0;
            $maxRev = 0;
            $minMaint = 0;
            foreach (($q['items'] ?? []) as $it) {
                $proc = find_procedure($crm, (string)($it['procedureId'] ?? ''));
                $mat = (float)($proc['materialCost'] ?? 0);
                $revD = (int)($proc['reviewDays'] ?? 0);
                $maintD = (int)($proc['maintenanceDays'] ?? 0);
                if ($revD > $maxRev) {
                    $maxRev = $revD;
                }
                if ($maintD > 0 && ($minMaint === 0 || $maintD < $minMaint)) {
                    $minMaint = $maintD;
                }
                $items[] = [
                    'procedureId' => (string)($it['procedureId'] ?? ''),
                    'procedureName' => (string)($it['procedureName'] ?? ''),
                    'region' => (string)($it['region'] ?? ''),
                    'brand' => '',
                    'lot' => '',
                    'quantity' => (string)($it['quantity'] ?? ''),
                    'price' => (float)($it['price'] ?? 0),
                    'materialCost' => $mat,
                ];
                $totalMat += $mat;
            }
            $totalVal = (float)($q['totalValue'] ?? 0);
            $postOpDays = max(0, (int)($crm['settings']['reminderConfig']['postOpDays'] ?? 1));
            $sesId = 'ses_' . bin2hex(random_bytes(5));
            $newSession = [
                'id' => $sesId,
                'patientId' => (string)$patient['id'],
                'patientName' => (string)$patient['name'],
                'date' => $date,
                'items' => $items,
                'subtotal' => (float)($q['subtotal'] ?? $totalVal),
                'discount' => (float)($q['discount'] ?? 0),
                'totalValue' => $totalVal,
                'totalMaterialCost' => $totalMat,
                'paymentMethod' => $paymentMethod,
                'installments' => $installments,
                'paymentDetails' => '',
                'paymentStatus' => $paymentStatus,
                'paidAmount' => $paymentStatus === 'paid' ? $totalVal : 0.0,
                'specialConditionSnapshot' => (string)($patient['specialConditions'] ?? ''),
                'postOpDate' => $postOpDays > 0 ? add_days_to_date($date, $postOpDays) : '',
                'reviewDate' => $maxRev > 0 ? add_days_to_date($date, $maxRev) : '',
                'maintenanceDate' => $minMaint > 0 ? add_days_to_date($date, $minMaint) : '',
                'notes' => 'Originado do orçamento: ' . ($q['title'] ?? ''),
                'postOpSentAt' => null,
                'reviewSentAt' => null,
                'maintenanceSentAt' => null,
                'createdAt' => date('c'),
                'updatedAt' => date('c'),
            ];
            array_unshift($crm['sessions'], $newSession);
            $crm['quotes'][$qIdx]['convertedSessionId'] = $sesId;
            append_patient_history($crm, (string)$patient['id'], 'Orçamento aprovado e convertido em atendimento (R$ ' . number_format($totalVal, 2, ',', '.') . ')', (string)$actor['name']);
        }

        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'session' => $newSession]);
        break;

    case 'delete_quote':
        require_post();
        require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        $crm = load_crm_data();
        $crm['quotes'] = array_values(array_filter($crm['quotes'], function ($q) use ($id) {
            return ($q['id'] ?? '') !== $id;
        }));
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    // --- PUBLIC ENDPOINTS (ANAMNESE & ORÇAMENTO) ---
    case 'public_quote_get':
        $id = trim((string)($_GET['id'] ?? ''));
        $token = trim((string)($_GET['t'] ?? ''));
        if ($id === '' || $token === '') {
            json_response(['ok' => false, 'error' => 'Link de orçamento inválido.'], 400);
        }
        $crm = load_crm_data();
        $quote = null;
        foreach ($crm['quotes'] as $q) {
            if (($q['id'] ?? '') === $id && hash_equals((string)($q['token'] ?? ''), $token)) {
                $quote = $q;
                break;
            }
        }
        if (!$quote) {
            json_response(['ok' => false, 'error' => 'Orçamento não encontrado.'], 404);
        }
        json_response([
            'ok' => true,
            'clinic' => [
                'brandName' => (string)($crm['settings']['brandName'] ?? 'Dra. Israely Borges'),
                'brandSubtitle' => (string)($crm['settings']['brandSubtitle'] ?? 'Harmonização Orofacial'),
                'clinicPhone' => (string)($crm['settings']['clinicPhone'] ?? ''),
                'clinicAddress' => (string)($crm['settings']['clinicAddress'] ?? ''),
                'clinicCro' => (string)($crm['settings']['clinicCro'] ?? ''),
            ],
            'quote' => [
                'id' => $quote['id'],
                'patientName' => $quote['patientName'],
                'title' => $quote['title'],
                'items' => $quote['items'],
                'subtotal' => $quote['subtotal'],
                'discount' => $quote['discount'],
                'totalValue' => $quote['totalValue'],
                'cashPrice' => $quote['cashPrice'] ?? $quote['totalValue'],
                'installmentPlan' => $quote['installmentPlan'] ?? '',
                'validUntil' => $quote['validUntil'] ?? '',
                'notes' => $quote['notes'] ?? '',
                'status' => $quote['status'] ?? 'enviado',
                'createdAt' => $quote['createdAt'] ?? '',
            ],
        ]);
        break;

    case 'public_anamnesis_get':
        $token = trim((string)($_GET['t'] ?? ''));
        if ($token === '') {
            json_response(['ok' => false, 'error' => 'Link de anamnese inválido.'], 400);
        }
        $crm = load_crm_data();
        $patient = null;
        foreach ($crm['patients'] as $p) {
            if (hash_equals((string)($p['anamnesisToken'] ?? ''), $token)) {
                $patient = $p;
                break;
            }
        }
        if (!$patient) {
            json_response(['ok' => false, 'error' => 'Ficha de anamnese não encontrada.'], 404);
        }
        $parts = preg_split('/\s+/', trim((string)$patient['name']));
        json_response([
            'ok' => true,
            'clinic' => [
                'brandName' => (string)($crm['settings']['brandName'] ?? 'Dra. Israely Borges'),
                'brandSubtitle' => (string)($crm['settings']['brandSubtitle'] ?? 'Harmonização Orofacial'),
                'clinicCro' => (string)($crm['settings']['clinicCro'] ?? ''),
            ],
            'patient' => [
                'firstName' => $parts[0] ?? 'Paciente',
                'completedAt' => $patient['anamnesisCompletedAt'] ?? null,
            ],
        ]);
        break;

    case 'public_anamnesis_submit':
        require_post();
        $input = get_json_input();
        $token = trim((string)($input['t'] ?? ''));
        if ($token === '') {
            json_response(['ok' => false, 'error' => 'Link inválido.'], 400);
        }
        $crm = load_crm_data();
        $idxFound = null;
        foreach ($crm['patients'] as $idx => $p) {
            if (hash_equals((string)($p['anamnesisToken'] ?? ''), $token)) {
                $idxFound = $idx;
                break;
            }
        }
        if ($idxFound === null) {
            json_response(['ok' => false, 'error' => 'Ficha de paciente não encontrada.'], 404);
        }

        $birthDate = trim((string)($input['birthDate'] ?? ''));
        if ($birthDate !== '' && is_valid_date($birthDate)) {
            $crm['patients'][$idxFound]['birthDate'] = $birthDate;
        }
        $cpf = trim((string)($input['cpf'] ?? ''));
        if ($cpf !== '') {
            $crm['patients'][$idxFound]['cpf'] = $cpf;
        }
        $instagram = trim((string)($input['instagram'] ?? ''));
        if ($instagram !== '') {
            $crm['patients'][$idxFound]['instagram'] = $instagram;
        }

        $flags = is_array($input['flags'] ?? null) ? $input['flags'] : [];
        $flagTexts = [];
        foreach ($flags as $f) {
            $clean = trim((string)$f);
            if ($clean !== '') {
                $flagTexts[] = $clean;
            }
        }
        $extraCond = trim((string)($input['specialConditions'] ?? ''));
        $combinedCond = implode(' · ', array_filter(array_merge($flagTexts, $extraCond !== '' ? [$extraCond] : [])));
        if ($combinedCond !== '') {
            $crm['patients'][$idxFound]['specialConditions'] = $combinedCond;
        }

        $allergies = trim((string)($input['allergies'] ?? ''));
        if ($allergies !== '') {
            $crm['patients'][$idxFound]['allergies'] = $allergies;
        }
        $meds = trim((string)($input['medications'] ?? ''));
        if ($meds !== '') {
            $crm['patients'][$idxFound]['medications'] = $meds;
        }
        $consent = trim((string)($input['imageConsent'] ?? 'pendente'));
        if (in_array($consent, ['autorizado', 'nao_autorizado', 'pendente'], true)) {
            $crm['patients'][$idxFound]['imageConsent'] = $consent;
        }

        $prevProc = trim((string)($input['previousProcedures'] ?? ''));
        $expectation = trim((string)($input['expectations'] ?? ''));
        $summaryParts = [];
        if ($prevProc !== '') {
            $summaryParts[] = 'Procedimentos prévios: ' . $prevProc;
        }
        if ($expectation !== '') {
            $summaryParts[] = 'Queixa/Objetivo: ' . $expectation;
        }
        if (!empty($summaryParts)) {
            $existingNotes = trim((string)($crm['patients'][$idxFound]['notes'] ?? ''));
            $newNote = '[Pré-Anamnese ' . date('d/m/Y') . '] ' . implode(' | ', $summaryParts);
            $crm['patients'][$idxFound]['notes'] = $existingNotes !== '' ? ($existingNotes . "\n\n" . $newNote) : $newNote;
        }

        $crm['patients'][$idxFound]['anamnesisCompletedAt'] = date('c');
        $crm['patients'][$idxFound]['updatedAt'] = date('c');
        $history = is_array($crm['patients'][$idxFound]['history'] ?? null) ? $crm['patients'][$idxFound]['history'] : [];
        $history[] = make_history_entry('Pré-anamnese digital preenchida pela paciente', 'Paciente (Link Digital)');
        $crm['patients'][$idxFound]['history'] = $history;

        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true]);
        break;

    // --- APPOINTMENTS & GOOGLE CALENDAR ---
    case 'save_appointment':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $crm = load_crm_data();

        $id = trim((string)($input['id'] ?? ''));
        $patientId = trim((string)($input['patientId'] ?? ''));
        $leadId = trim((string)($input['leadId'] ?? ''));
        $patient = $patientId !== '' ? find_patient($crm, $patientId) : null;

        $patientName = trim((string)($input['patientName'] ?? ($patient['name'] ?? '')));
        $phone = normalize_phone((string)($input['phone'] ?? ($patient['phone'] ?? '')));
        $date = trim((string)($input['date'] ?? date('Y-m-d')));
        $startTime = substr(trim((string)($input['startTime'] ?? '09:00')), 0, 5);
        $durationMin = max(15, min(480, (int)($input['durationMin'] ?? 60)));
        $type = trim((string)($input['type'] ?? 'procedimento'));
        if (!in_array($type, ['avaliacao', 'procedimento', 'retorno', 'bloqueio'], true)) {
            $type = 'procedimento';
        }
        $procedureId = trim((string)($input['procedureId'] ?? ''));
        $proc = $procedureId !== '' ? find_procedure($crm, $procedureId) : null;
        $procedureName = trim((string)($input['procedureName'] ?? ($proc['name'] ?? '')));
        $title = trim((string)($input['title'] ?? ''));
        $status = trim((string)($input['status'] ?? 'agendado'));
        if (!in_array($status, ['agendado', 'confirmado', 'concluido', 'cancelado'], true)) {
            $status = 'agendado';
        }
        $notes = trim((string)($input['notes'] ?? ''));

        if ($patientName === '' && $type !== 'bloqueio') {
            json_response(['ok' => false, 'error' => 'Informe o nome da paciente ou selecione uma ficha.'], 400);
        }
        if ($type === 'bloqueio' && $title === '') {
            $title = 'Horário Bloqueado';
        }
        if (!is_valid_date($date) || !is_valid_time($startTime)) {
            json_response(['ok' => false, 'error' => 'Informe uma data e horário válidos.'], 400);
        }

        $appt = null;
        $idxFound = null;
        if ($id !== '') {
            foreach ($crm['appointments'] as $idx => $a) {
                if (($a['id'] ?? '') === $id) {
                    $idxFound = $idx;
                    $appt = $a;
                    break;
                }
            }
            if ($idxFound === null) {
                json_response(['ok' => false, 'error' => 'Agendamento não encontrado.'], 404);
            }
        } else {
            $appt = [
                'id' => 'apt_' . bin2hex(random_bytes(5)),
                'googleEventId' => trim((string)($input['googleEventId'] ?? '')),
                'googleHtmlLink' => '',
                'reminderSentAt' => null,
                'createdAt' => date('c'),
            ];
        }

        $appt = array_merge($appt, [
            'patientId' => $patientId,
            'leadId' => $leadId,
            'patientName' => $patientName !== '' ? $patientName : $title,
            'phone' => $phone,
            'title' => $title,
            'type' => $type,
            'procedureId' => $proc['id'] ?? $procedureId,
            'procedureName' => $procedureName,
            'date' => $date,
            'startTime' => $startTime,
            'durationMin' => $durationMin,
            'status' => $status,
            'notes' => $notes,
            'updatedAt' => date('c'),
        ]);

        $syncResult = ['synced' => false, 'error' => ''];
        $tokens = read_json_file(GCAL_TOKENS_FILE, []);
        if (!empty($tokens['refresh_token'])) {
            if ($status === 'cancelado' && !empty($appt['googleEventId'])) {
                gcal_delete_event($crm, (string)$appt['googleEventId']);
                $appt['googleEventId'] = '';
            } elseif ($status !== 'cancelado') {
                $syncResult = gcal_sync_appointment($crm, $appt);
            }
        }

        if ($idxFound !== null) {
            $crm['appointments'][$idxFound] = $appt;
        } else {
            array_unshift($crm['appointments'], $appt);
            if ($patientId !== '') {
                append_patient_history($crm, $patientId, 'Agendado: ' . ($procedureName ?: $type) . ' em ' . date('d/m/Y', strtotime($date)) . ' às ' . $startTime, (string)$actor['name']);
            }
        }

        write_json_file(CRM_FILE, $crm);
        json_response([
            'ok' => true,
            'crm' => sanitize_crm_for_client($crm),
            'appointment' => $appt,
            'gcalSync' => $syncResult,
        ]);
        break;

    case 'update_appointment_status':
        require_post();
        require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        $status = trim((string)($input['status'] ?? ''));
        if ($id === '' || !in_array($status, ['agendado', 'confirmado', 'concluido', 'cancelado'], true)) {
            json_response(['ok' => false, 'error' => 'Dados inválidos.'], 400);
        }
        $crm = load_crm_data();
        $found = false;
        foreach ($crm['appointments'] as $idx => $a) {
            if (($a['id'] ?? '') === $id) {
                $crm['appointments'][$idx]['status'] = $status;
                $crm['appointments'][$idx]['updatedAt'] = date('c');
                if ($status === 'cancelado' && !empty($a['googleEventId'])) {
                    gcal_delete_event($crm, (string)$a['googleEventId']);
                    $crm['appointments'][$idx]['googleEventId'] = '';
                }
                $found = true;
                break;
            }
        }
        if (!$found) {
            json_response(['ok' => false, 'error' => 'Agendamento não encontrado.'], 404);
        }
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    case 'delete_appointment':
        require_post();
        require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        $crm = load_crm_data();
        foreach ($crm['appointments'] as $a) {
            if (($a['id'] ?? '') === $id && !empty($a['googleEventId'])) {
                gcal_delete_event($crm, (string)$a['googleEventId']);
            }
        }
        $crm['appointments'] = array_values(array_filter($crm['appointments'], function ($a) use ($id) {
            return ($a['id'] ?? '') !== $id;
        }));
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    case 'appointment_ics':
        require_auth();
        $id = trim((string)($_GET['id'] ?? ''));
        $crm = load_crm_data();
        $appt = null;
        foreach ($crm['appointments'] as $a) {
            if (($a['id'] ?? '') === $id) {
                $appt = $a;
                break;
            }
        }
        if (!$appt) {
            http_response_code(404);
            exit;
        }
        $startDt = DateTime::createFromFormat('Y-m-d H:i', $appt['date'] . ' ' . $appt['startTime'], new DateTimeZone('America/Cuiaba'));
        if ($startDt === false) {
            $startDt = new DateTime('now', new DateTimeZone('America/Cuiaba'));
        }
        $endDt = clone $startDt;
        $endDt->modify('+' . max(15, (int)($appt['durationMin'] ?? 60)) . ' minutes');
        $startUtc = (clone $startDt)->setTimezone(new DateTimeZone('UTC'))->format('Ymd\THis\Z');
        $endUtc = (clone $endDt)->setTimezone(new DateTimeZone('UTC'))->format('Ymd\THis\Z');
        $summary = ($appt['procedureName'] ? ($appt['procedureName'] . ' — ') : '') . ($appt['patientName'] ?? 'Atendimento');

        header('Content-Type: text/calendar; charset=utf-8');
        header('Content-Disposition: attachment; filename="agenda-' . preg_replace('/[^a-zA-Z0-9_-]/', '', $id) . '.ics"');
        echo "BEGIN:VCALENDAR\r\n";
        echo "VERSION:2.0\r\n";
        echo "PRODID:-//Dra Israely Borges//HOF CRM//PT-BR\r\n";
        echo "BEGIN:VEVENT\r\n";
        echo 'UID:' . $id . "@crm.lumenagency.com.br\r\n";
        echo 'DTSTAMP:' . gmdate('Ymd\THis\Z') . "\r\n";
        echo 'DTSTART:' . $startUtc . "\r\n";
        echo 'DTEND:' . $endUtc . "\r\n";
        echo 'SUMMARY:' . str_replace(["\r", "\n"], ' ', $summary) . "\r\n";
        if (!empty($appt['notes'])) {
            echo 'DESCRIPTION:' . str_replace(["\r", "\n"], ' ', (string)$appt['notes']) . "\r\n";
        }
        if (!empty($crm['settings']['clinicAddress'])) {
            echo 'LOCATION:' . str_replace(["\r", "\n"], ' ', (string)$crm['settings']['clinicAddress']) . "\r\n";
        }
        echo "END:VEVENT\r\n";
        echo "END:VCALENDAR\r\n";
        exit;

    case 'google_auth_url':
        require_auth();
        $crm = load_crm_data();
        $gcal = $crm['settings']['googleCalendar'] ?? [];
        $clientId = trim((string)($gcal['clientId'] ?? ''));
        $clientSecret = trim((string)($gcal['clientSecret'] ?? ''));
        if ($clientId === '' || $clientSecret === '') {
            json_response(['ok' => false, 'error' => 'Preencha e salve o Client ID e o Client Secret antes de conectar.'], 400);
        }
        $state = bin2hex(random_bytes(16));
        $_SESSION['gcal_oauth_state'] = $state;
        $redirectUri = get_base_url() . '/google-callback.php';
        $params = [
            'client_id' => $clientId,
            'redirect_uri' => $redirectUri,
            'response_type' => 'code',
            'scope' => 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/userinfo.email',
            'access_type' => 'offline',
            'prompt' => 'consent',
            'state' => $state,
        ];
        $url = 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query($params);
        json_response(['ok' => true, 'url' => $url, 'redirectUri' => $redirectUri]);
        break;

    case 'google_disconnect':
        require_post();
        require_auth();
        if (file_exists(GCAL_TOKENS_FILE)) {
            @unlink(GCAL_TOKENS_FILE);
        }
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client(load_crm_data())]);
        break;

    case 'gcal_events':
        require_auth();
        $start = trim((string)($_GET['start'] ?? date('Y-m-d')));
        $end = trim((string)($_GET['end'] ?? add_days_to_date(date('Y-m-d'), 7)));
        $forceSync = (string)($_GET['sync'] ?? '0') === '1';
        if (!is_valid_date($start)) {
            $start = date('Y-m-d');
        }
        if (!is_valid_date($end)) {
            $end = add_days_to_date($start, 7);
        }
        $crm = load_crm_data();
        $auth = gcal_get_valid_access_token($crm);
        if (!$auth['token']) {
            json_response(['ok' => true, 'connected' => false, 'events' => [], 'crm' => sanitize_crm_for_client($crm)]);
        }
        $calId = trim((string)($crm['settings']['googleCalendar']['calendarId'] ?? 'primary'));
        if ($calId === '') {
            $calId = 'primary';
        }
        $crmDirty = false;
        $pushedCount = 0;
        $pulledChanges = 0;
        $syncErrors = [];

        if ($forceSync) {
            $todayDate = date('Y-m-d');
            foreach ($crm['appointments'] as $idx => $a) {
                $aDate = (string)($a['date'] ?? '');
                if (($a['status'] ?? '') !== 'cancelado' && empty($a['googleEventId']) && (($aDate >= $start && $aDate <= $end) || $aDate >= $todayDate)) {
                    $syncRes = gcal_sync_appointment($crm, $crm['appointments'][$idx]);
                    if ($syncRes['synced']) {
                        $pushedCount++;
                        $crmDirty = true;
                    } elseif (!empty($syncRes['error'])) {
                        $syncErrors[] = $syncRes['error'];
                    }
                }
            }
        }

        $tMin = (new DateTime($start . ' 00:00:00', new DateTimeZone('America/Cuiaba')))->format('c');
        $tMax = (new DateTime($end . ' 23:59:59', new DateTimeZone('America/Cuiaba')))->format('c');
        $url = 'https://www.googleapis.com/calendar/v3/calendars/' . rawurlencode($calId) . '/events?' . http_build_query([
            'timeMin' => $tMin,
            'timeMax' => $tMax,
            'singleEvents' => 'true',
            'orderBy' => 'startTime',
            'maxResults' => 250,
        ]);
        $res = gcal_http_request('GET', $url, ['Authorization: Bearer ' . $auth['token']]);
        if ($res['status'] < 200 || $res['status'] >= 300) {
            json_response(['ok' => false, 'error' => $res['error'] ?: 'Erro ao consultar Google Agenda.'], 502);
        }

        $events = [];
        $eventsById = [];
        foreach (($res['data']['items'] ?? []) as $item) {
            if (($item['status'] ?? '') === 'cancelled') {
                continue;
            }
            $evId = (string)($item['id'] ?? '');
            $sRaw = (string)($item['start']['dateTime'] ?? ($item['start']['date'] ?? ''));
            $eRaw = (string)($item['end']['dateTime'] ?? ($item['end']['date'] ?? ''));
            $events[] = [
                'googleEventId' => $evId,
                'summary' => (string)($item['summary'] ?? '(Sem título)'),
                'start' => $sRaw,
                'end' => $eRaw,
                'allDay' => empty($item['start']['dateTime']),
                'htmlLink' => (string)($item['htmlLink'] ?? ''),
            ];
            if ($evId !== '') {
                $eventsById[$evId] = $item;
            }
        }

        $tz = new DateTimeZone('America/Cuiaba');
        $baseEvUrl = 'https://www.googleapis.com/calendar/v3/calendars/' . rawurlencode($calId) . '/events/';
        foreach ($crm['appointments'] as $idx => $a) {
            $gid = trim((string)($a['googleEventId'] ?? ''));
            if (($a['status'] ?? '') === 'cancelado' || $gid === '') {
                continue;
            }
            $gItem = $eventsById[$gid] ?? null;
            $aDate = (string)($a['date'] ?? '');
            if ($gItem === null && (($aDate >= $start && $aDate <= $end) || $forceSync)) {
                $evRes = gcal_http_request('GET', $baseEvUrl . rawurlencode($gid), ['Authorization: Bearer ' . $auth['token']]);
                if ($evRes['status'] === 404 || $evRes['status'] === 410 || (($evRes['data']['status'] ?? '') === 'cancelled')) {
                    $crm['appointments'][$idx]['status'] = 'cancelado';
                    $crm['appointments'][$idx]['googleEventId'] = '';
                    $crm['appointments'][$idx]['updatedAt'] = date('c');
                    $pulledChanges++;
                    $crmDirty = true;
                    continue;
                }
                if ($evRes['status'] >= 200 && $evRes['status'] < 300 && is_array($evRes['data'])) {
                    $gItem = $evRes['data'];
                }
            }
            if ($gItem !== null && !empty($gItem['start']['dateTime']) && !empty($gItem['end']['dateTime'])) {
                try {
                    $gStart = new DateTime((string)$gItem['start']['dateTime']);
                    $gStart->setTimezone($tz);
                    $gEnd = new DateTime((string)$gItem['end']['dateTime']);
                    $gEnd->setTimezone($tz);
                    $gDate = $gStart->format('Y-m-d');
                    $gTime = $gStart->format('H:i');
                    $gDur = max(15, min(480, (int)round(($gEnd->getTimestamp() - $gStart->getTimestamp()) / 60)));
                    $gUpdatedTs = !empty($gItem['updated']) ? (int)strtotime((string)$gItem['updated']) : 0;
                    $localTs = !empty($a['syncedAt']) ? (int)strtotime((string)$a['syncedAt']) : (!empty($a['updatedAt']) ? (int)strtotime((string)$a['updatedAt']) : 0);

                    if (($gDate !== $aDate || $gTime !== (string)($a['startTime'] ?? '') || $gDur !== (int)($a['durationMin'] ?? 60))
                        && ($gUpdatedTs === 0 || $localTs === 0 || $gUpdatedTs >= ($localTs - 2))) {
                        $crm['appointments'][$idx]['date'] = $gDate;
                        $crm['appointments'][$idx]['startTime'] = $gTime;
                        $crm['appointments'][$idx]['durationMin'] = $gDur;
                        $crm['appointments'][$idx]['syncedAt'] = date('c');
                        $crm['appointments'][$idx]['updatedAt'] = date('c');
                        $pulledChanges++;
                        $crmDirty = true;
                    }
                } catch (Exception $ex) {
                    // ignore malformed external event date
                }
            }
        }

        if ($crmDirty) {
            write_json_file(CRM_FILE, $crm);
        }

        json_response([
            'ok' => true,
            'connected' => true,
            'events' => $events,
            'crm' => sanitize_crm_for_client($crm),
            'pulledChanges' => $pulledChanges,
            'pushedCount' => $pushedCount,
            'syncErrors' => $syncErrors,
        ]);
        break;

    case 'sync_all_appointments_gcal':
        require_post();
        require_auth();
        $crm = load_crm_data();
        $tokens = read_json_file(GCAL_TOKENS_FILE, []);
        if (empty($tokens['refresh_token'])) {
            json_response(['ok' => false, 'error' => 'Conecte o Google Agenda primeiro.'], 400);
        }
        $today = date('Y-m-d');
        $syncedCount = 0;
        $errors = [];
        foreach ($crm['appointments'] as $idx => $a) {
            if (($a['status'] ?? '') !== 'cancelado' && ($a['date'] ?? '') >= $today) {
                $r = gcal_sync_appointment($crm, $crm['appointments'][$idx]);
                if ($r['synced']) {
                    $syncedCount++;
                } elseif (!empty($r['error'])) {
                    $errors[] = $r['error'];
                }
            }
        }
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'syncedCount' => $syncedCount, 'errors' => $errors, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    // --- INVENTORY & EXPENSES ---
    case 'save_inventory_item':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $crm = load_crm_data();

        $id = trim((string)($input['id'] ?? ''));
        $name = trim((string)($input['name'] ?? ''));
        if ($name === '') {
            json_response(['ok' => false, 'error' => 'Informe o nome do produto/insumo.'], 400);
        }

        $quantity = max(0.0, round((float)($input['quantity'] ?? 0), 3));
        $minQty = max(0.0, round((float)($input['minQty'] ?? 0), 3));
        $unitCost = max(0.0, round((float)($input['unitCost'] ?? 0), 2));
        $expiryRaw = trim((string)($input['expiryDate'] ?? ''));
        $expiryDate = is_valid_date($expiryRaw) ? $expiryRaw : '';
        $unit = trim((string)($input['unit'] ?? 'un'));
        if ($unit === '') {
            $unit = 'un';
        }

        $payload = [
            'name' => $name,
            'category' => trim((string)($input['category'] ?? 'outros')),
            'brand' => trim((string)($input['brand'] ?? '')),
            'lot' => trim((string)($input['lot'] ?? '')),
            'expiryDate' => $expiryDate,
            'unit' => $unit,
            'quantity' => $quantity,
            'minQty' => $minQty,
            'unitCost' => $unitCost,
            'supplier' => trim((string)($input['supplier'] ?? '')),
            'procedureId' => trim((string)($input['procedureId'] ?? '')),
            'notes' => trim((string)($input['notes'] ?? '')),
            'updatedAt' => date('c'),
        ];

        $savedItem = null;
        if ($id !== '') {
            $idx = find_inventory_index($crm, $id);
            if ($idx < 0) {
                json_response(['ok' => false, 'error' => 'Produto não encontrado no estoque.'], 404);
            }
            $oldItem = $crm['inventory'][$idx];
            $oldQty = max(0.0, round((float)($oldItem['quantity'] ?? 0), 3));
            $crm['inventory'][$idx] = array_merge($oldItem, $payload);
            $savedItem = $crm['inventory'][$idx];
            if (abs($quantity - $oldQty) > 0.0001) {
                append_inventory_movement(
                    $crm,
                    $id,
                    $name,
                    'ajuste',
                    round($quantity - $oldQty, 3),
                    $quantity,
                    'Ajuste manual na ficha do produto',
                    (string)$actor['name']
                );
            }
        } else {
            $newId = 'inv_' . bin2hex(random_bytes(5));
            $savedItem = array_merge([
                'id' => $newId,
                'createdAt' => date('c'),
            ], $payload);
            array_unshift($crm['inventory'], $savedItem);

            if ($quantity > 0) {
                append_inventory_movement(
                    $crm,
                    $newId,
                    $name,
                    'entrada',
                    $quantity,
                    $quantity,
                    'Cadastro inicial em estoque',
                    (string)$actor['name']
                );
            }

            if (!empty($input['createExpense'])) {
                $totalExp = round($quantity * $unitCost, 2);
                if ($totalExp > 0) {
                    $expDateRaw = trim((string)($input['expenseDate'] ?? ''));
                    $expDate = is_valid_date($expDateRaw) ? $expDateRaw : date('Y-m-d');
                    $expStatus = ($input['expenseStatus'] ?? 'pago') === 'pendente' ? 'pendente' : 'pago';
                    array_unshift($crm['expenses'], [
                        'id' => 'exp_' . bin2hex(random_bytes(5)),
                        'title' => 'Compra estoque: ' . $name . ' (' . $quantity . ' ' . $unit . ')',
                        'scope' => 'clinica',
                        'category' => 'insumos',
                        'amount' => $totalExp,
                        'date' => $expDate,
                        'dueDate' => $expDate,
                        'status' => $expStatus,
                        'paidAt' => $expStatus === 'pago' ? $expDate : null,
                        'paymentMethod' => trim((string)($input['expensePaymentMethod'] ?? 'pix')),
                        'recurring' => false,
                        'installmentIndex' => 1,
                        'installmentTotal' => 1,
                        'installmentGroup' => '',
                        'supplier' => $payload['supplier'],
                        'notes' => trim((string)($input['lot'] ?? '')) !== '' ? 'Lote: ' . trim((string)$input['lot']) : '',
                        'inventoryId' => $newId,
                        'createdBy' => (string)$actor['name'],
                        'createdAt' => date('c'),
                        'updatedAt' => date('c'),
                    ]);
                }
            }
        }

        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'item' => $savedItem]);
        break;

    case 'adjust_inventory':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $crm = load_crm_data();

        $id = trim((string)($input['id'] ?? ''));
        $idx = find_inventory_index($crm, $id);
        if ($idx < 0) {
            json_response(['ok' => false, 'error' => 'Produto não encontrado no estoque.'], 404);
        }

        $type = trim((string)($input['type'] ?? 'entrada'));
        if (!in_array($type, ['entrada', 'saida', 'ajuste'], true)) {
            $type = 'entrada';
        }
        $qtyVal = max(0.0, round((float)($input['quantity'] ?? 0), 3));
        $curr = max(0.0, round((float)($crm['inventory'][$idx]['quantity'] ?? 0), 3));
        $note = trim((string)($input['note'] ?? ''));

        if ($type === 'entrada') {
            if ($qtyVal <= 0) {
                json_response(['ok' => false, 'error' => 'Informe uma quantidade maior que zero para entrada.'], 400);
            }
            $newBal = round($curr + $qtyVal, 3);
            $delta = $qtyVal;
            if (isset($input['lot']) && trim((string)$input['lot']) !== '') {
                $crm['inventory'][$idx]['lot'] = trim((string)$input['lot']);
            }
            if (isset($input['expiryDate']) && is_valid_date(trim((string)$input['expiryDate']))) {
                $crm['inventory'][$idx]['expiryDate'] = trim((string)$input['expiryDate']);
            }
            if (isset($input['unitCost']) && (float)$input['unitCost'] > 0) {
                $crm['inventory'][$idx]['unitCost'] = round((float)$input['unitCost'], 2);
            }
        } elseif ($type === 'saida') {
            if ($qtyVal <= 0) {
                json_response(['ok' => false, 'error' => 'Informe uma quantidade maior que zero para saída.'], 400);
            }
            $take = min($curr, $qtyVal);
            $newBal = max(0.0, round($curr - $take, 3));
            $delta = -$take;
        } else {
            $newBal = $qtyVal;
            $delta = round($newBal - $curr, 3);
        }

        $crm['inventory'][$idx]['quantity'] = $newBal;
        $crm['inventory'][$idx]['updatedAt'] = date('c');
        $invName = (string)($crm['inventory'][$idx]['name'] ?? 'Insumo');
        $invUnit = (string)($crm['inventory'][$idx]['unit'] ?? 'un');

        $defaultNote = $type === 'entrada' ? 'Reposição de estoque' : ($type === 'saida' ? 'Baixa manual de estoque' : 'Balanço/ajuste de estoque');
        append_inventory_movement(
            $crm,
            $id,
            $invName,
            $type,
            $delta,
            $newBal,
            $note !== '' ? $note : $defaultNote,
            (string)$actor['name']
        );

        if ($type === 'entrada' && !empty($input['createExpense'])) {
            $uCost = isset($input['unitCost']) && (float)$input['unitCost'] > 0
                ? round((float)$input['unitCost'], 2)
                : round((float)($crm['inventory'][$idx]['unitCost'] ?? 0), 2);
            $totalExp = round($qtyVal * $uCost, 2);
            if ($totalExp > 0) {
                $expDateRaw = trim((string)($input['expenseDate'] ?? ''));
                $expDate = is_valid_date($expDateRaw) ? $expDateRaw : date('Y-m-d');
                $expStatus = ($input['expenseStatus'] ?? 'pago') === 'pendente' ? 'pendente' : 'pago';
                array_unshift($crm['expenses'], [
                    'id' => 'exp_' . bin2hex(random_bytes(5)),
                    'title' => 'Reposição estoque: ' . $invName . ' (+' . $qtyVal . ' ' . $invUnit . ')',
                    'scope' => 'clinica',
                    'category' => 'insumos',
                    'amount' => $totalExp,
                    'date' => $expDate,
                    'dueDate' => $expDate,
                    'status' => $expStatus,
                    'paidAt' => $expStatus === 'pago' ? $expDate : null,
                    'paymentMethod' => trim((string)($input['expensePaymentMethod'] ?? 'pix')),
                    'recurring' => false,
                    'installmentIndex' => 1,
                    'installmentTotal' => 1,
                    'installmentGroup' => '',
                    'supplier' => (string)($crm['inventory'][$idx]['supplier'] ?? ''),
                    'notes' => $note,
                    'inventoryId' => $id,
                    'createdBy' => (string)$actor['name'],
                    'createdAt' => date('c'),
                    'updatedAt' => date('c'),
                ]);
            }
        }

        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'item' => $crm['inventory'][$idx]]);
        break;

    case 'delete_inventory_item':
        require_post();
        require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        if ($id === '') {
            json_response(['ok' => false, 'error' => 'Produto inválido.'], 400);
        }
        $crm = load_crm_data();
        $crm['inventory'] = array_values(array_filter($crm['inventory'], function ($it) use ($id) {
            return ($it['id'] ?? '') !== $id;
        }));
        if (!empty($input['purgeMovements'])) {
            $crm['inventoryMovements'] = array_values(array_filter($crm['inventoryMovements'], function ($m) use ($id) {
                return ($m['inventoryId'] ?? '') !== $id;
            }));
        }
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    case 'save_expense':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $crm = load_crm_data();

        $id = trim((string)($input['id'] ?? ''));
        $title = trim((string)($input['title'] ?? ''));
        if ($title === '') {
            json_response(['ok' => false, 'error' => 'Informe a descrição do gasto.'], 400);
        }
        $scope = ($input['scope'] ?? 'clinica') === 'pessoal' ? 'pessoal' : 'clinica';
        $category = trim((string)($input['category'] ?? ($scope === 'clinica' ? 'outros_clinica' : 'outros_pessoal')));
        $amount = max(0.0, round((float)($input['amount'] ?? 0), 2));
        $dateRaw = trim((string)($input['date'] ?? ''));
        $date = is_valid_date($dateRaw) ? $dateRaw : date('Y-m-d');
        $dueRaw = trim((string)($input['dueDate'] ?? ''));
        $dueDate = is_valid_date($dueRaw) ? $dueRaw : $date;
        $status = ($input['status'] ?? 'pago') === 'pendente' ? 'pendente' : 'pago';
        $paymentMethod = trim((string)($input['paymentMethod'] ?? 'pix'));
        $recurring = !empty($input['recurring']);
        $supplier = trim((string)($input['supplier'] ?? ''));
        $notes = trim((string)($input['notes'] ?? ''));

        if ($id !== '') {
            $foundIdx = -1;
            foreach ($crm['expenses'] as $idx => $ex) {
                if (($ex['id'] ?? '') === $id) {
                    $foundIdx = (int)$idx;
                    break;
                }
            }
            if ($foundIdx < 0) {
                json_response(['ok' => false, 'error' => 'Despesa não encontrada.'], 404);
            }
            $existing = $crm['expenses'][$foundIdx];
            $paidAt = $status === 'pago' ? ($existing['paidAt'] ?? date('Y-m-d')) : null;
            $crm['expenses'][$foundIdx] = array_merge($existing, [
                'title' => $title,
                'scope' => $scope,
                'category' => $category,
                'amount' => $amount,
                'date' => $date,
                'dueDate' => $dueDate,
                'status' => $status,
                'paidAt' => $paidAt,
                'paymentMethod' => $paymentMethod,
                'recurring' => $recurring,
                'supplier' => $supplier,
                'notes' => $notes,
                'updatedAt' => date('c'),
            ]);
            write_json_file(CRM_FILE, $crm);
            json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'expense' => $crm['expenses'][$foundIdx]]);
            break;
        }

        $installments = max(1, min(36, (int)($input['installments'] ?? 1)));
        $created = [];
        if ($installments > 1) {
            $groupId = 'expgrp_' . bin2hex(random_bytes(4));
            $basePart = round($amount / $installments, 2);
            $accum = 0.0;
            $newEntries = [];
            for ($i = 0; $i < $installments; $i++) {
                $partAmount = ($i === $installments - 1) ? round($amount - $accum, 2) : $basePart;
                $accum = round($accum + $partAmount, 2);
                $instDue = add_months_to_date($dueDate, $i);
                $instStatus = $i === 0 ? $status : 'pendente';
                $entry = [
                    'id' => 'exp_' . bin2hex(random_bytes(5)),
                    'title' => $title . ' (' . ($i + 1) . '/' . $installments . ')',
                    'scope' => $scope,
                    'category' => $category,
                    'amount' => max(0.0, $partAmount),
                    'date' => $instDue,
                    'dueDate' => $instDue,
                    'status' => $instStatus,
                    'paidAt' => $instStatus === 'pago' ? $instDue : null,
                    'paymentMethod' => $paymentMethod,
                    'recurring' => $recurring,
                    'installmentIndex' => $i + 1,
                    'installmentTotal' => $installments,
                    'installmentGroup' => $groupId,
                    'supplier' => $supplier,
                    'notes' => $notes,
                    'inventoryId' => '',
                    'createdBy' => (string)$actor['name'],
                    'createdAt' => date('c'),
                    'updatedAt' => date('c'),
                ];
                $newEntries[] = $entry;
                $created[] = $entry;
            }
            for ($i = count($newEntries) - 1; $i >= 0; $i--) {
                array_unshift($crm['expenses'], $newEntries[$i]);
            }
        } else {
            $entry = [
                'id' => 'exp_' . bin2hex(random_bytes(5)),
                'title' => $title,
                'scope' => $scope,
                'category' => $category,
                'amount' => $amount,
                'date' => $date,
                'dueDate' => $dueDate,
                'status' => $status,
                'paidAt' => $status === 'pago' ? $date : null,
                'paymentMethod' => $paymentMethod,
                'recurring' => $recurring,
                'installmentIndex' => 1,
                'installmentTotal' => 1,
                'installmentGroup' => '',
                'supplier' => $supplier,
                'notes' => $notes,
                'inventoryId' => '',
                'createdBy' => (string)$actor['name'],
                'createdAt' => date('c'),
                'updatedAt' => date('c'),
            ];
            array_unshift($crm['expenses'], $entry);
            $created[] = $entry;
        }

        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'expense' => $created[0], 'created' => $created]);
        break;

    case 'toggle_expense_status':
        require_post();
        require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        if ($id === '') {
            json_response(['ok' => false, 'error' => 'Despesa inválida.'], 400);
        }
        $crm = load_crm_data();
        $found = null;
        foreach ($crm['expenses'] as $idx => $ex) {
            if (($ex['id'] ?? '') === $id) {
                $curr = ($ex['status'] ?? 'pago') === 'pendente' ? 'pendente' : 'pago';
                $next = isset($input['status']) && in_array($input['status'], ['pago', 'pendente'], true)
                    ? $input['status']
                    : ($curr === 'pago' ? 'pendente' : 'pago');
                $crm['expenses'][$idx]['status'] = $next;
                $crm['expenses'][$idx]['paidAt'] = $next === 'pago' ? date('Y-m-d') : null;
                $crm['expenses'][$idx]['updatedAt'] = date('c');
                $found = $crm['expenses'][$idx];
                break;
            }
        }
        if ($found === null) {
            json_response(['ok' => false, 'error' => 'Despesa não encontrada.'], 404);
        }
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'expense' => $found]);
        break;

    case 'duplicate_expense_next_month':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        if ($id === '') {
            json_response(['ok' => false, 'error' => 'Despesa inválida.'], 400);
        }
        $crm = load_crm_data();
        $source = null;
        foreach ($crm['expenses'] as $ex) {
            if (($ex['id'] ?? '') === $id) {
                $source = $ex;
                break;
            }
        }
        if ($source === null) {
            json_response(['ok' => false, 'error' => 'Despesa não encontrada.'], 404);
        }
        $nextDate = add_months_to_date((string)($source['date'] ?? date('Y-m-d')), 1);
        $nextDue = add_months_to_date((string)($source['dueDate'] ?? $source['date'] ?? date('Y-m-d')), 1);
        $copy = array_merge($source, [
            'id' => 'exp_' . bin2hex(random_bytes(5)),
            'date' => $nextDate,
            'dueDate' => $nextDue,
            'status' => 'pendente',
            'paidAt' => null,
            'installmentIndex' => 1,
            'installmentTotal' => 1,
            'installmentGroup' => '',
            'createdBy' => (string)$actor['name'],
            'createdAt' => date('c'),
            'updatedAt' => date('c'),
        ]);
        array_unshift($crm['expenses'], $copy);
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm), 'expense' => $copy]);
        break;

    case 'delete_expense':
        require_post();
        require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        if ($id === '') {
            json_response(['ok' => false, 'error' => 'Despesa inválida.'], 400);
        }
        $crm = load_crm_data();
        $deleteGroup = !empty($input['deleteGroup']);
        $groupId = '';
        if ($deleteGroup) {
            foreach ($crm['expenses'] as $ex) {
                if (($ex['id'] ?? '') === $id) {
                    $groupId = trim((string)($ex['installmentGroup'] ?? ''));
                    break;
                }
            }
        }
        $crm['expenses'] = array_values(array_filter($crm['expenses'], function ($ex) use ($id, $deleteGroup, $groupId) {
            if ($deleteGroup && $groupId !== '' && ($ex['installmentGroup'] ?? '') === $groupId) {
                return false;
            }
            return ($ex['id'] ?? '') !== $id;
        }));
        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    // --- SETTINGS & ADMINS ---
    case 'save_settings':
        require_post();
        require_auth();
        $input = get_json_input();
        $crm = load_crm_data();

        foreach (['brandName', 'brandSubtitle', 'clinicPhone', 'clinicAddress', 'clinicCro'] as $k) {
            if (isset($input[$k])) {
                $crm['settings'][$k] = trim((string)$input[$k]);
            }
        }

        if (isset($input['reminderConfig']) && is_array($input['reminderConfig'])) {
            $rc = $input['reminderConfig'];
            $crm['settings']['reminderConfig'] = [
                'postOpDays' => max(0, (int)($rc['postOpDays'] ?? 1)),
                'reviewAdvanceDays' => max(0, (int)($rc['reviewAdvanceDays'] ?? 3)),
                'reactivationAdvanceDays' => max(0, (int)($rc['reactivationAdvanceDays'] ?? 15)),
                'appointmentReminderDays' => max(0, (int)($rc['appointmentReminderDays'] ?? 1)),
            ];
        }

        if (isset($input['procedures']) && is_array($input['procedures'])) {
            $cleanProcs = [];
            foreach ($input['procedures'] as $idx => $p) {
                if (!is_array($p)) {
                    continue;
                }
                $pName = trim((string)($p['name'] ?? ''));
                if ($pName === '') {
                    continue;
                }
                $pId = trim((string)($p['id'] ?? ''));
                if ($pId === '') {
                    $pId = 'proc_' . ($idx + 1) . '_' . bin2hex(random_bytes(2));
                }
                $cleanProcs[] = [
                    'id' => $pId,
                    'name' => $pName,
                    'price' => max(0, (float)($p['price'] ?? 0)),
                    'materialCost' => max(0, (float)($p['materialCost'] ?? 0)),
                    'reviewDays' => max(0, (int)($p['reviewDays'] ?? 0)),
                    'maintenanceDays' => max(0, (int)($p['maintenanceDays'] ?? 0)),
                    'durationMin' => max(15, (int)($p['durationMin'] ?? 60)),
                ];
            }
            if (count($cleanProcs) > 0) {
                $crm['settings']['procedures'] = $cleanProcs;
            }
        }

        if (isset($input['templates']) && is_array($input['templates'])) {
            $tplKeys = [
                'leadFollowup', 'appointmentConfirm', 'postOpCheck', 'reviewReminder',
                'reactivationReminder', 'anamnesisInvite', 'quoteSend', 'birthdayWish',
            ];
            foreach ($tplKeys as $k) {
                if (isset($input['templates'][$k])) {
                    $crm['settings']['templates'][$k] = trim((string)$input['templates'][$k]);
                }
            }
        }

        if (isset($input['googleCalendar']) && is_array($input['googleCalendar'])) {
            $gIn = $input['googleCalendar'];
            if (isset($gIn['clientId'])) {
                $crm['settings']['googleCalendar']['clientId'] = trim((string)$gIn['clientId']);
            }
            if (!empty($gIn['clientSecret'])) {
                $crm['settings']['googleCalendar']['clientSecret'] = trim((string)$gIn['clientSecret']);
            } elseif (!empty($gIn['clearClientSecret'])) {
                $crm['settings']['googleCalendar']['clientSecret'] = '';
            }
            if (isset($gIn['calendarId'])) {
                $cal = trim((string)$gIn['calendarId']);
                $crm['settings']['googleCalendar']['calendarId'] = $cal !== '' ? $cal : 'primary';
            }
        }

        write_json_file(CRM_FILE, $crm);
        json_response(['ok' => true, 'crm' => sanitize_crm_for_client($crm)]);
        break;

    case 'list_admins':
        require_auth();
        $admins = read_json_file(ADMINS_FILE, []);
        json_response(['ok' => true, 'admins' => array_map('sanitize_admin_public', $admins)]);
        break;

    case 'save_admin':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        $name = trim((string)($input['name'] ?? ''));
        $phone = normalize_phone((string)($input['phone'] ?? ''));
        $username = strtolower(trim((string)($input['username'] ?? '')));
        $active = isset($input['active']) ? (bool)$input['active'] : true;
        $password = (string)($input['password'] ?? '');

        if ($name === '' || ($username === '' && (strlen($phone) < 10 || strlen($phone) > 11))) {
            json_response(['ok' => false, 'error' => 'Informe o nome e pelo menos um usuário ou WhatsApp válido.'], 400);
        }

        $admins = read_json_file(ADMINS_FILE, []);
        foreach ($admins as $u) {
            if (($u['id'] ?? '') === $id) {
                continue;
            }
            if ($phone !== '' && normalize_phone((string)($u['phone'] ?? '')) === $phone) {
                json_response(['ok' => false, 'error' => 'Já existe um administrador com este WhatsApp.'], 409);
            }
            if ($username !== '' && strtolower((string)($u['username'] ?? '')) === $username) {
                json_response(['ok' => false, 'error' => 'Já existe um administrador com este nome de usuário.'], 409);
            }
        }

        if ($id !== '') {
            $found = false;
            foreach ($admins as $idx => $u) {
                if (($u['id'] ?? '') === $id) {
                    if ($id === $actor['id'] && !$active) {
                        json_response(['ok' => false, 'error' => 'Você não pode desativar o seu próprio acesso.'], 400);
                    }
                    $admins[$idx]['name'] = $name;
                    $admins[$idx]['phone'] = $phone;
                    $admins[$idx]['username'] = $username;
                    $admins[$idx]['active'] = $active;
                    if ($password !== '') {
                        if (strlen($password) < 4) {
                            json_response(['ok' => false, 'error' => 'A senha deve ter pelo menos 4 caracteres.'], 400);
                        }
                        $admins[$idx]['password_hash'] = password_hash($password, PASSWORD_DEFAULT);
                    }
                    $found = true;
                    break;
                }
            }
            if (!$found) {
                json_response(['ok' => false, 'error' => 'Usuário não encontrado.'], 404);
            }
        } else {
            if (strlen($password) < 4) {
                json_response(['ok' => false, 'error' => 'Defina uma senha inicial com pelo menos 4 caracteres.'], 400);
            }
            $admins[] = [
                'id' => 'usr_' . bin2hex(random_bytes(5)),
                'name' => $name,
                'phone' => $phone,
                'username' => $username,
                'role' => 'admin',
                'active' => $active,
                'password_hash' => password_hash($password, PASSWORD_DEFAULT),
                'createdAt' => date('c'),
            ];
        }

        write_json_file(ADMINS_FILE, $admins);
        json_response(['ok' => true, 'admins' => array_map('sanitize_admin_public', $admins)]);
        break;

    case 'delete_admin':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $id = trim((string)($input['id'] ?? ''));
        if ($id === '' || $id === $actor['id']) {
            json_response(['ok' => false, 'error' => 'Você não pode excluir o seu próprio usuário.'], 400);
        }
        $admins = read_json_file(ADMINS_FILE, []);
        $filtered = array_values(array_filter($admins, function ($u) use ($id) {
            return ($u['id'] ?? '') !== $id;
        }));
        write_json_file(ADMINS_FILE, $filtered);
        json_response(['ok' => true, 'admins' => array_map('sanitize_admin_public', $filtered)]);
        break;

    case 'change_password':
        require_post();
        $actor = require_auth();
        $input = get_json_input();
        $newPass = (string)($input['newPassword'] ?? '');
        if (strlen($newPass) < 4) {
            json_response(['ok' => false, 'error' => 'A nova senha deve ter pelo menos 4 caracteres.'], 400);
        }
        $admins = read_json_file(ADMINS_FILE, []);
        foreach ($admins as $idx => $u) {
            if (($u['id'] ?? '') === $actor['id']) {
                $admins[$idx]['password_hash'] = password_hash($newPass, PASSWORD_DEFAULT);
                break;
            }
        }
        write_json_file(ADMINS_FILE, $admins);
        json_response(['ok' => true]);
        break;

    default:
        json_response(['ok' => false, 'error' => 'Ação desconhecida.'], 404);
}
