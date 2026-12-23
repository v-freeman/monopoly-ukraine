<?php
/**
 * Монополія: Міста України — Autonomous PHP Room Backend for Shared Hosting (FTP + PHP 7.4+)
 * Domain target: https://monopoly.bmva.pp.ua/
 */

error_reporting(0);
ini_set('display_errors', '0');

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

function send_json($payload, $code = 200) {
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function safe_substr($str, $len = 18) {
    if (function_exists('mb_substr')) {
        return mb_substr($str, 0, $len, 'UTF-8');
    }
    if (preg_match('/^.{0,' . (int)$len . '}/us', $str, $m)) {
        return $m[0];
    }
    return substr($str, 0, $len * 2);
}

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$op = isset($_GET['op']) ? $_GET['op'] : '';
$rawBody = file_get_contents('php://input');
$input = array();
if ($rawBody !== false && strlen($rawBody) > 0) {
    $decoded = json_decode($rawBody, true);
    if (is_array($decoded)) {
        $input = $decoded;
    }
}
if ($op === '' && isset($input['op'])) {
    $op = (string)$input['op'];
}

if ($op === 'ping') {
    send_json(array('ok' => true, 'transport' => 'php'));
}

function get_storage_dir() {
    $localDir = __DIR__ . '/rooms_data';
    if (!is_dir($localDir)) {
        @mkdir($localDir, 0755, true);
    }
    if (is_dir($localDir) && is_writable($localDir)) {
        $htFile = $localDir . '/.htaccess';
        if (!file_exists($htFile)) {
            @file_put_contents(
                $htFile,
                "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n"
            );
        }
        $idxFile = $localDir . '/index.php';
        if (!file_exists($idxFile)) {
            @file_put_contents($idxFile, "<?php http_response_code(403); exit;\n");
        }
        return $localDir;
    }

    $tmpDir = rtrim(sys_get_temp_dir(), '/\\') . '/monopoly_ua_rooms';
    if (!is_dir($tmpDir)) {
        @mkdir($tmpDir, 0755, true);
    }
    return $tmpDir;
}

function clean_room_code($code) {
    return substr(preg_replace('/[^A-Z0-9]/', '', strtoupper(trim((string)$code))), 0, 8);
}

function room_file_path($dir, $roomCode) {
    return $dir . '/room_' . $roomCode . '.json';
}

function prune_old_rooms($dir) {
    if (mt_rand(1, 25) !== 1) {
        return;
    }
    $files = @glob($dir . '/room_*.json');
    if (!is_array($files)) {
        return;
    }
    $cutoff = time() - 43200; // 12 hours
    foreach ($files as $f) {
        $mtime = @filemtime($f);
        if ($mtime !== false && $mtime < $cutoff) {
            @unlink($f);
        }
    }
}

function refresh_presence(&$room, $callerToken = '') {
    $now = time();
    $changed = false;

    foreach ($room['seats'] as &$seat) {
        if (!empty($seat['isBot'])) {
            $seat['isConnected'] = true;
            continue;
        }
        if ($callerToken !== '' && isset($seat['sessionToken']) && $seat['sessionToken'] === $callerToken) {
            $seat['lastSeen'] = $now;
        }
        $lastSeen = isset($seat['lastSeen']) ? (int)$seat['lastSeen'] : 0;
        $onlineNow = ($now - $lastSeen) <= 18;
        $prevOnline = isset($seat['isConnected']) ? (bool)$seat['isConnected'] : true;
        if ($onlineNow !== $prevOnline) {
            $seat['isConnected'] = $onlineNow;
            $changed = true;
        }
    }
    unset($seat);

    if ($changed && isset($room['gameState']) && is_array($room['gameState']) && isset($room['gameState']['players'])) {
        $connMap = array();
        foreach ($room['seats'] as $s) {
            $connMap[$s['playerId']] = !empty($s['isConnected']);
        }
        foreach ($room['gameState']['players'] as &$gp) {
            if (empty($gp['isBot']) && isset($connMap[$gp['id']])) {
                $gp['isConnected'] = $connMap[$gp['id']];
            }
        }
        unset($gp);
        $room['version'] = (int)$room['version'] + 1;
    }

    return $changed;
}

function compute_bot_driver_id($room) {
    $hostId = $room['hostPlayerId'];
    foreach ($room['seats'] as $s) {
        if ($s['playerId'] === $hostId && empty($s['isBot']) && !empty($s['isConnected'])) {
            return $hostId;
        }
    }
    foreach ($room['seats'] as $s) {
        if (empty($s['isBot']) && !empty($s['isConnected'])) {
            return $s['playerId'];
        }
    }
    return $hostId;
}

function public_lobby($room) {
    $publicSeats = array();
    foreach ($room['seats'] as $s) {
        $seatOut = array(
            'playerId' => $s['playerId'],
            'name' => $s['name'],
            'color' => $s['color'],
            'avatar' => $s['avatar'],
            'isBot' => !empty($s['isBot']),
            'isHost' => !empty($s['isHost']),
            'isConnected' => !empty($s['isConnected']),
        );
        if (isset($s['botPersonality'])) {
            $seatOut['botPersonality'] = $s['botPersonality'];
        }
        $publicSeats[] = $seatOut;
    }

    return array(
        'roomCode' => $room['roomCode'],
        'status' => $room['status'],
        'hostPlayerId' => $room['hostPlayerId'],
        'seats' => $publicSeats,
        'settings' => $room['settings'],
        'lanIpv4List' => array(),
    );
}

function pick_unused($seats, $field, $defaults, $preferred = '') {
    $used = array();
    foreach ($seats as $s) {
        if (isset($s[$field])) {
            $used[$s[$field]] = true;
        }
    }
    if ($preferred !== '' && !isset($used[$preferred])) {
        return $preferred;
    }
    foreach ($defaults as $candidate) {
        if (!isset($used[$candidate])) {
            return $candidate;
        }
    }
    return $defaults[0];
}

function with_room_lock($dir, $roomCode, $createIfMissing, $callback) {
    $clean = clean_room_code($roomCode);
    if ($clean === '') {
        send_json(array('ok' => false, 'error' => 'Некоректний код кімнати'));
    }
    $path = room_file_path($dir, $clean);
    if (!$createIfMissing && !file_exists($path)) {
        send_json(array('ok' => false, 'error' => 'Кімнату #' . $clean . ' не знайдено'));
    }

    $fp = @fopen($path, 'c+');
    if (!$fp) {
        send_json(array('ok' => false, 'error' => 'Помилка запису файлу кімнати на хостингу'));
    }

    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        send_json(array('ok' => false, 'error' => 'Сервер зайнятий, спробуйте ще раз'));
    }

    $raw = stream_get_contents($fp);
    $room = null;
    if ($raw !== false && strlen(trim($raw)) > 0) {
        $parsed = json_decode($raw, true);
        if (is_array($parsed)) {
            $room = $parsed;
        }
    }

    if (!$createIfMissing && $room === null) {
        flock($fp, LOCK_UN);
        fclose($fp);
        send_json(array('ok' => false, 'error' => 'Кімнату #' . $clean . ' більше не активна'));
    }

    $actionResult = $callback($room, $clean);

    if (isset($actionResult['__delete_room']) && $actionResult['__delete_room'] === true) {
        flock($fp, LOCK_UN);
        fclose($fp);
        @unlink($path);
        unset($actionResult['__delete_room']);
        return $actionResult;
    }

    if ($room !== null) {
        rewind($fp);
        ftruncate($fp, 0);
        fwrite($fp, json_encode($room, JSON_UNESCAPED_UNICODE));
        fflush($fp);
    }

    flock($fp, LOCK_UN);
    fclose($fp);

    return $actionResult;
}

$storageDir = get_storage_dir();
prune_old_rooms($storageDir);

$DEFAULT_COLORS = array('#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#A855F7', '#EC4899', '#F8FAFC');
$DEFAULT_AVATARS = array('car', 'plane', 'ship', 'crown', 'rocket', 'cosack', 'rook', 'coin');
$BOT_NAMES = array('Бот Богдан', 'Бот Софія', 'Бот Тарас', 'Бот Леся', 'Бот Остап');

$sessionToken = isset($input['sessionToken']) ? trim((string)$input['sessionToken']) : '';
$roomCodeInput = isset($input['roomCode']) ? (string)$input['roomCode'] : '';

switch ($op) {
    case 'create_room': {
        if ($sessionToken === '') {
            send_json(array('ok' => false, 'error' => 'Відсутній токен сесії'));
        }
        $code = '';
        for ($i = 0; $i < 50; $i++) {
            $tryCode = (string)mt_rand(1000, 9999);
            if (!file_exists(room_file_path($storageDir, $tryCode))) {
                $code = $tryCode;
                break;
            }
        }
        if ($code === '') {
            $code = substr((string)time(), -4);
        }

        $name = isset($input['name']) ? trim((string)$input['name']) : '';
        if ($name === '') {
            $name = 'Ведучий';
        }
        $name = safe_substr($name, 18);
        $color = isset($input['color']) && $input['color'] !== '' ? (string)$input['color'] : $DEFAULT_COLORS[0];
        $avatar = isset($input['avatar']) && $input['avatar'] !== '' ? (string)$input['avatar'] : $DEFAULT_AVATARS[0];

        $res = with_room_lock($storageDir, $code, true, function (&$room, $cleanCode) use ($sessionToken, $name, $color, $avatar) {
            $now = time();
            $room = array(
                'roomCode' => $cleanCode,
                'status' => 'LOBBY',
                'hostPlayerId' => 'p-1',
                'nextSeatSeq' => 2,
                'version' => 1,
                'settings' => array(
                    'startingCash' => 1500,
                    'salary' => 200,
                    'enableAuctions' => true,
                    'doubleRentOnMonopoly' => true,
                    'freeParkingJackpot' => false,
                    'houseBuildMode' => 'ANYWHERE',
                    'houseBuildLimit' => 'ONE_PER_CELL',
                    'jailRentRule' => 'COLLECT',
                    'fastMode' => false,
                    'starterDraft' => false,
                    'turnTimerSeconds' => 0,
                    'seasonalEvents' => false,
                    'gameTimeLimitMinutes' => 0,
                    'limitTradesPerTurn' => false,
                    'allowTradeMortgaged' => true,
                    'enableBankLoan' => false,
                ),
                'seats' => array(
                    array(
                        'playerId' => 'p-1',
                        'name' => $name,
                        'color' => $color,
                        'avatar' => $avatar,
                        'isBot' => false,
                        'isHost' => true,
                        'isConnected' => true,
                        'sessionToken' => $sessionToken,
                        'lastSeen' => $now,
                    ),
                ),
                'gameState' => null,
                'lastActionType' => null,
            );

            return array(
                'ok' => true,
                'data' => array(
                    'lobby' => public_lobby($room),
                    'myPlayerId' => 'p-1',
                    'gameState' => null,
                    'version' => 1,
                    'botDriverId' => 'p-1',
                ),
            );
        });
        send_json($res);
        break;
    }

    case 'join_room': {
        if ($sessionToken === '') {
            send_json(array('ok' => false, 'error' => 'Відсутній токен сесії'));
        }
        $name = isset($input['name']) ? trim((string)$input['name']) : '';
        $prefColor = isset($input['color']) ? (string)$input['color'] : '';
        $prefAvatar = isset($input['avatar']) ? (string)$input['avatar'] : '';

        $res = with_room_lock($storageDir, $roomCodeInput, false, function (&$room) use ($sessionToken, $name, $prefColor, $prefAvatar, $DEFAULT_COLORS, $DEFAULT_AVATARS) {
            refresh_presence($room, $sessionToken);

            // Check existing seat reconnect
            foreach ($room['seats'] as $s) {
                if (empty($s['isBot']) && isset($s['sessionToken']) && $s['sessionToken'] === $sessionToken) {
                    return array(
                        'ok' => true,
                        'data' => array(
                            'lobby' => public_lobby($room),
                            'myPlayerId' => $s['playerId'],
                            'gameState' => $room['gameState'],
                            'version' => (int)$room['version'],
                            'botDriverId' => compute_bot_driver_id($room),
                        ),
                    );
                }
            }

            if ($room['status'] !== 'LOBBY' || count($room['seats']) >= 6) {
                // Allow joining as a live spectator
                return array(
                    'ok' => true,
                    'data' => array(
                        'lobby' => public_lobby($room),
                        'myPlayerId' => 'spectator',
                        'gameState' => $room['gameState'],
                        'version' => (int)$room['version'],
                        'botDriverId' => compute_bot_driver_id($room),
                    ),
                );
            }

            $pid = 'p-' . (int)$room['nextSeatSeq'];
            $room['nextSeatSeq'] = (int)$room['nextSeatSeq'] + 1;
            $finalName = $name !== '' ? safe_substr($name, 18) : ('Гравець ' . (count($room['seats']) + 1));

            $room['seats'][] = array(
                'playerId' => $pid,
                'name' => $finalName,
                'color' => pick_unused($room['seats'], 'color', $DEFAULT_COLORS, $prefColor),
                'avatar' => pick_unused($room['seats'], 'avatar', $DEFAULT_AVATARS, $prefAvatar),
                'isBot' => false,
                'isHost' => false,
                'isConnected' => true,
                'sessionToken' => $sessionToken,
                'lastSeen' => time(),
            );
            $room['version'] = (int)$room['version'] + 1;

            return array(
                'ok' => true,
                'data' => array(
                    'lobby' => public_lobby($room),
                    'myPlayerId' => $pid,
                    'gameState' => null,
                    'version' => (int)$room['version'],
                    'botDriverId' => compute_bot_driver_id($room),
                ),
            );
        });
        send_json($res);
        break;
    }

    case 'reconnect_room': {
        $res = with_room_lock($storageDir, $roomCodeInput, false, function (&$room) use ($sessionToken) {
            refresh_presence($room, $sessionToken);
            foreach ($room['seats'] as $s) {
                if (empty($s['isBot']) && isset($s['sessionToken']) && $s['sessionToken'] === $sessionToken) {
                    return array(
                        'ok' => true,
                        'data' => array(
                            'lobby' => public_lobby($room),
                            'myPlayerId' => $s['playerId'],
                            'gameState' => $room['gameState'],
                            'version' => (int)$room['version'],
                            'botDriverId' => compute_bot_driver_id($room),
                        ),
                    );
                }
            }
            return array('ok' => false, 'error' => 'Сесію гравця у цій кімнаті не знайдено');
        });
        send_json($res);
        break;
    }

    case 'poll': {
        $knownVersion = isset($input['knownVersion']) ? (int)$input['knownVersion'] : -1;
        $res = with_room_lock($storageDir, $roomCodeInput, false, function (&$room) use ($sessionToken, $knownVersion) {
            refresh_presence($room, $sessionToken);
            $botDriverId = compute_bot_driver_id($room);
            $curVer = (int)$room['version'];

            if ($curVer === $knownVersion) {
                return array(
                    'ok' => true,
                    'unchanged' => true,
                    'version' => $curVer,
                    'botDriverId' => $botDriverId,
                );
            }

            return array(
                'ok' => true,
                'unchanged' => false,
                'version' => $curVer,
                'botDriverId' => $botDriverId,
                'lobby' => public_lobby($room),
                'gameState' => $room['gameState'],
                'lastActionType' => $room['lastActionType'],
            );
        });
        send_json($res);
        break;
    }

    case 'leave_room': {
        $res = with_room_lock($storageDir, $roomCodeInput, false, function (&$room) use ($sessionToken) {
            if ($room['status'] !== 'LOBBY') {
                return array('ok' => true);
            }
            $newSeats = array();
            $removedHost = false;
            foreach ($room['seats'] as $s) {
                if (!empty($s['sessionToken']) && $s['sessionToken'] === $sessionToken) {
                    if (!empty($s['isHost'])) {
                        $removedHost = true;
                    }
                    continue;
                }
                $newSeats[] = $s;
            }
            $room['seats'] = $newSeats;

            $humanCount = 0;
            foreach ($room['seats'] as $s) {
                if (empty($s['isBot'])) {
                    $humanCount++;
                }
            }
            if ($humanCount === 0) {
                return array('ok' => true, '__delete_room' => true);
            }

            if ($removedHost) {
                foreach ($room['seats'] as &$s) {
                    if (empty($s['isBot'])) {
                        $s['isHost'] = true;
                        $room['hostPlayerId'] = $s['playerId'];
                        break;
                    }
                }
                unset($s);
            }
            $room['version'] = (int)$room['version'] + 1;
            return array('ok' => true);
        });
        send_json($res);
        break;
    }

    case 'lobby_update_profile': {
        $res = with_room_lock($storageDir, $roomCodeInput, false, function (&$room) use ($sessionToken, $input) {
            if ($room['status'] !== 'LOBBY') {
                return array('ok' => false, 'error' => 'Гра вже триває');
            }
            foreach ($room['seats'] as &$s) {
                if (!empty($s['sessionToken']) && $s['sessionToken'] === $sessionToken) {
                    if (isset($input['name'])) {
                        $trimmed = trim((string)$input['name']);
                        if ($trimmed !== '') {
                            $s['name'] = safe_substr($trimmed, 18);
                        }
                    }
                    if (isset($input['color'])) {
                        $nextColor = (string)$input['color'];
                        $colorTaken = false;
                        foreach ($room['seats'] as $other) {
                            if ($other['playerId'] !== $s['playerId'] && $other['color'] === $nextColor) {
                                $colorTaken = true;
                                break;
                            }
                        }
                        if (!$colorTaken) {
                            $s['color'] = $nextColor;
                        }
                    }
                    if (isset($input['avatar'])) {
                        $nextAvatar = (string)$input['avatar'];
                        $avatarTaken = false;
                        foreach ($room['seats'] as $other) {
                            if ($other['playerId'] !== $s['playerId'] && $other['avatar'] === $nextAvatar) {
                                $avatarTaken = true;
                                break;
                            }
                        }
                        if (!$avatarTaken) {
                            $s['avatar'] = $nextAvatar;
                        }
                    }
                    $s['lastSeen'] = time();
                    $room['version'] = (int)$room['version'] + 1;
                    break;
                }
            }
            unset($s);
            return array('ok' => true, 'lobby' => public_lobby($room), 'version' => (int)$room['version']);
        });
        send_json($res);
        break;
    }

    case 'lobby_add_bot': {
        $res = with_room_lock($storageDir, $roomCodeInput, false, function (&$room) use ($sessionToken, $DEFAULT_COLORS, $DEFAULT_AVATARS, $BOT_NAMES) {
            if ($room['status'] !== 'LOBBY' || count($room['seats']) >= 6) {
                return array('ok' => false, 'error' => 'Неможливо додати бота');
            }
            $isHost = false;
            foreach ($room['seats'] as $s) {
                if ($s['playerId'] === $room['hostPlayerId'] && isset($s['sessionToken']) && $s['sessionToken'] === $sessionToken) {
                    $isHost = true;
                }
            }
            if (!$isHost) {
                return array('ok' => false, 'error' => 'Тільки ведучий може додавати ботів');
            }

            $botCount = 0;
            foreach ($room['seats'] as $s) {
                if (!empty($s['isBot'])) {
                    $botCount++;
                }
            }
            $pid = 'p-' . (int)$room['nextSeatSeq'];
            $room['nextSeatSeq'] = (int)$room['nextSeatSeq'] + 1;

            $room['seats'][] = array(
                'playerId' => $pid,
                'name' => $BOT_NAMES[$botCount % count($BOT_NAMES)],
                'color' => pick_unused($room['seats'], 'color', $DEFAULT_COLORS),
                'avatar' => pick_unused($room['seats'], 'avatar', $DEFAULT_AVATARS),
                'isBot' => true,
                'botPersonality' => 'balanced',
                'isHost' => false,
                'isConnected' => true,
            );
            $room['version'] = (int)$room['version'] + 1;
            return array('ok' => true, 'lobby' => public_lobby($room), 'version' => (int)$room['version']);
        });
        send_json($res);
        break;
    }

    case 'lobby_update_bot': {
        $res = with_room_lock($storageDir, $roomCodeInput, false, function (&$room) use ($sessionToken, $input) {
            if ($room['status'] !== 'LOBBY') {
                return array('ok' => false, 'error' => 'Гра вже триває');
            }
            $isHost = false;
            foreach ($room['seats'] as $s) {
                if ($s['playerId'] === $room['hostPlayerId'] && isset($s['sessionToken']) && $s['sessionToken'] === $sessionToken) {
                    $isHost = true;
                }
            }
            if (!$isHost) {
                return array('ok' => false, 'error' => 'Недостатньо прав');
            }

            $botId = isset($input['botPlayerId']) ? (string)$input['botPlayerId'] : '';
            foreach ($room['seats'] as &$s) {
                if ($s['playerId'] === $botId && !empty($s['isBot'])) {
                    if (isset($input['name'])) {
                        $trimmed = trim((string)$input['name']);
                        if ($trimmed !== '') {
                            $s['name'] = safe_substr($trimmed, 18);
                        }
                    }
                    if (isset($input['color'])) {
                        $nextColor = (string)$input['color'];
                        $colorTaken = false;
                        foreach ($room['seats'] as $other) {
                            if ($other['playerId'] !== $s['playerId'] && $other['color'] === $nextColor) {
                                $colorTaken = true;
                                break;
                            }
                        }
                        if (!$colorTaken) {
                            $s['color'] = $nextColor;
                        }
                    }
                    if (isset($input['avatar'])) {
                        $nextAvatar = (string)$input['avatar'];
                        $avatarTaken = false;
                        foreach ($room['seats'] as $other) {
                            if ($other['playerId'] !== $s['playerId'] && $other['avatar'] === $nextAvatar) {
                                $avatarTaken = true;
                                break;
                            }
                        }
                        if (!$avatarTaken) {
                            $s['avatar'] = $nextAvatar;
                        }
                    }
                    if (isset($input['botPersonality'])) {
                        $s['botPersonality'] = (string)$input['botPersonality'];
                    }
                    $room['version'] = (int)$room['version'] + 1;
                    break;
                }
            }
            unset($s);
            return array('ok' => true, 'lobby' => public_lobby($room), 'version' => (int)$room['version']);
        });
        send_json($res);
        break;
    }

    case 'lobby_remove_seat': {
        $res = with_room_lock($storageDir, $roomCodeInput, false, function (&$room) use ($sessionToken, $input) {
            if ($room['status'] !== 'LOBBY') {
                return array('ok' => false, 'error' => 'Гра вже триває');
            }
            $isHost = false;
            foreach ($room['seats'] as $s) {
                if ($s['playerId'] === $room['hostPlayerId'] && isset($s['sessionToken']) && $s['sessionToken'] === $sessionToken) {
                    $isHost = true;
                }
            }
            $targetId = isset($input['targetPlayerId']) ? (string)$input['targetPlayerId'] : '';
            if (!$isHost || $targetId === $room['hostPlayerId']) {
                return array('ok' => false, 'error' => 'Неможливо видалити місце');
            }

            $filtered = array();
            foreach ($room['seats'] as $s) {
                if ($s['playerId'] !== $targetId) {
                    $filtered[] = $s;
                }
            }
            $room['seats'] = $filtered;
            $room['version'] = (int)$room['version'] + 1;
            return array('ok' => true, 'lobby' => public_lobby($room), 'version' => (int)$room['version']);
        });
        send_json($res);
        break;
    }

    case 'lobby_update_settings': {
        $res = with_room_lock($storageDir, $roomCodeInput, false, function (&$room) use ($sessionToken, $input) {
            if ($room['status'] !== 'LOBBY') {
                return array('ok' => false, 'error' => 'Гра вже триває');
            }
            $isHost = false;
            foreach ($room['seats'] as $s) {
                if ($s['playerId'] === $room['hostPlayerId'] && isset($s['sessionToken']) && $s['sessionToken'] === $sessionToken) {
                    $isHost = true;
                }
            }
            if (!$isHost) {
                return array('ok' => false, 'error' => 'Тільки ведучий змінює правила');
            }
            $allowedSettingKeys = array(
                'startingCash',
                'salary',
                'enableAuctions',
                'doubleRentOnMonopoly',
                'freeParkingJackpot',
                'houseBuildMode',
                'houseBuildLimit',
                'jailRentRule',
                'fastMode',
                'starterDraft',
                'turnTimerSeconds',
                'seasonalEvents',
                'gameTimeLimitMinutes',
                'limitTradesPerTurn',
                'allowTradeMortgaged',
                'enableBankLoan',
            );
            if (isset($input['settings']) && is_array($input['settings'])) {
                foreach ($input['settings'] as $k => $v) {
                    if (in_array($k, $allowedSettingKeys, true)) {
                        $room['settings'][$k] = $v;
                    }
                }
                $room['version'] = (int)$room['version'] + 1;
            }
            return array('ok' => true, 'lobby' => public_lobby($room), 'version' => (int)$room['version']);
        });
        send_json($res);
        break;
    }

    case 'lobby_start_game': {
        $res = with_room_lock($storageDir, $roomCodeInput, false, function (&$room) use ($sessionToken, $input) {
            if ($room['status'] !== 'LOBBY') {
                return array('ok' => false, 'error' => 'Гру вже розпочато');
            }
            $isHost = false;
            foreach ($room['seats'] as $s) {
                if ($s['playerId'] === $room['hostPlayerId'] && isset($s['sessionToken']) && $s['sessionToken'] === $sessionToken) {
                    $isHost = true;
                }
            }
            if (!$isHost) {
                return array('ok' => false, 'error' => 'Тільки ведучий може почати гру');
            }
            if (count($room['seats']) < 2) {
                return array('ok' => false, 'error' => 'Потрібно щонайменше 2 учасники');
            }
            if (!isset($input['initialGameState']) || !is_array($input['initialGameState'])) {
                return array('ok' => false, 'error' => 'Відсутній стартовий стан гри');
            }

            $room['status'] = 'IN_GAME';
            $room['gameState'] = $input['initialGameState'];
            $room['lastActionType'] = null;
            $room['version'] = (int)$room['version'] + 1;

            return array(
                'ok' => true,
                'lobby' => public_lobby($room),
                'gameState' => $room['gameState'],
                'version' => (int)$room['version'],
                'botDriverId' => compute_bot_driver_id($room),
            );
        });
        send_json($res);
        break;
    }

    case 'commit_game_state': {
        $res = with_room_lock($storageDir, $roomCodeInput, false, function (&$room) use ($sessionToken, $input) {
            refresh_presence($room, $sessionToken);
            if ($room['status'] !== 'IN_GAME' || !is_array($room['gameState'])) {
                return array('ok' => false, 'error' => 'Активну гру не знайдено');
            }

            $actorId = isset($input['actorId']) ? (string)$input['actorId'] : '';
            $actionType = isset($input['actionType']) ? (string)$input['actionType'] : '';

            $callerId = '';
            foreach ($room['seats'] as $s) {
                if (empty($s['isBot']) && isset($s['sessionToken']) && $s['sessionToken'] === $sessionToken) {
                    $callerId = $s['playerId'];
                    break;
                }
            }
            $isSpectatorChat = ($callerId === '' && $actorId === 'spectator' && $actionType === 'SEND_CHAT');
            if ($callerId === '' && !$isSpectatorChat) {
                return array('ok' => false, 'error' => 'Недійсна сесія гравця');
            }

            $expectedVersion = isset($input['expectedVersion']) ? (int)$input['expectedVersion'] : -1;
            if ($expectedVersion !== (int)$room['version']) {
                return array(
                    'ok' => false,
                    'conflict' => true,
                    'version' => (int)$room['version'],
                    'gameState' => $room['gameState'],
                    'botDriverId' => compute_bot_driver_id($room),
                );
            }

            $nextState = isset($input['nextGameState']) ? $input['nextGameState'] : null;
            if (!is_array($nextState)) {
                return array('ok' => false, 'error' => 'Некоректний стан гри');
            }

            $botDriverId = compute_bot_driver_id($room);
            $actorIsBot = false;
            if (isset($room['gameState']['players']) && is_array($room['gameState']['players'])) {
                foreach ($room['gameState']['players'] as $gp) {
                    if ($gp['id'] === $actorId && !empty($gp['isBot'])) {
                        $actorIsBot = true;
                        break;
                    }
                }
            }

            $authorized = false;
            if ($isSpectatorChat || $actorId === $callerId) {
                $authorized = true;
            } elseif ($actorIsBot && $callerId === $botDriverId) {
                $authorized = true;
            } elseif ($actionType === 'HOST_TOGGLE_BOT' && $callerId === $room['hostPlayerId']) {
                $authorized = true;
            }

            if (!$authorized) {
                return array('ok' => false, 'error' => 'Дія дозволена лише активному гравцю');
            }

            // Preserve authoritative connection flags on players
            $connMap = array();
            foreach ($room['seats'] as $s) {
                $connMap[$s['playerId']] = !empty($s['isConnected']);
            }
            if (isset($nextState['players']) && is_array($nextState['players'])) {
                foreach ($nextState['players'] as &$np) {
                    if (empty($np['isBot']) && isset($connMap[$np['id']])) {
                        $np['isConnected'] = $connMap[$np['id']];
                    }
                }
                unset($np);
            }

            $room['gameState'] = $nextState;
            $room['lastActionType'] = $actionType;
            $room['version'] = (int)$room['version'] + 1;

            return array(
                'ok' => true,
                'version' => (int)$room['version'],
                'gameState' => $room['gameState'],
                'lastActionType' => $actionType,
                'botDriverId' => $botDriverId,
            );
        });
        send_json($res);
        break;
    }

    default:
        send_json(array('ok' => false, 'error' => 'Невідома команда API'), 400);
}
