<?php

function getGamesList($conn, int $userId) {
    // get the data we need
    $sql = "SELECT games FROM accounts WHERE id=?";
    $result = mysqli_execute_query($conn, $sql, [ $userId ]);
    if (!$result) return false;
    $row = mysqli_fetch_assoc($result);
    $games = json_decode($row["games"], true);

    if (!$games) return [];

    // define empty variables
    $anyGameRemoved = false;
    $fullGamesList = Array();

    // $sql = "SELECT g.* FROM accounts a JOIN JSON_TABLE(a.games, '$[*]' COLUMNS (id INT PATH '$')) AS jt JOIN games g ON g.id = jt.id WHERE a.id = ?";
    $placeholders = implode(", ", array_fill(0, count($games), "?"));
    $sql = "SELECT * FROM games WHERE id IN ($placeholders)";
    $result = mysqli_execute_query($conn, $sql, array_values($games));
    if (!$result) return false;

    $namesToGet = [];

    while ($row = mysqli_fetch_assoc($result)) {
        $gameId = $row["id"];
        
        // if the game cannot be found
        if (!$row) {
            // remove it from the list (we will upload this later)
            unset($games[$i]);
            $anyGameRemoved = true;
            continue;
        }

        $inactive = (int)$row['inactive'] === 1 ? true : false;

        // get the players apart of the game
        $players = json_decode($row['players'], true);

        // get the chat
        $chat = json_decode($row['chat'], true);

        // get the end date of the game (or null if it hasn't ended yet)
        $endDate = $row['endDate'];
        if ($endDate === '0000-00-00') $endDate = null;

        $game = Array(
            "id" => (int)$gameId,
            "name" => $row['name'],
            "lang" => $row['lang'],
            "turn" => (int)$row['turn'],
            "inactive" => $inactive,
            "players" => Array(),
            "chatUnread" => false,
            "lastUpdate" => $row['lastUpdate'],
            "endDate" => $endDate
        );

        // add each player object to the game
        for ($j = 0; $j < count($players); $j++) {
            $player = $players[$j];
            $playerId = (int)$player['id'];

            if (!in_array($playerId, $namesToGet)) {
                $namesToGet[] = $playerId;
            }

            $playerObj = Array(
                "id" => $playerId,
                // names are gotten and inserted later
                "points" => (int)$player['points'],
                "endGameRequest" => $player['endGameRequest'] ?? false
            );

            $game['players'][] = $playerObj;

            // if this is the current player
            if ($playerId === (int)$userId) {
                // if the game has ended and hasn't been seen
                if ($inactive && array_key_exists('gameEndUnseen', $player) && $player["gameEndUnseen"]) {
                    // send this back with the game
                    $game['newlyInactive'] = true;

                    // set the game end as seen and upload it
                    $players[$j]['gameEndUnseen'] = false;
                    $playersJson = json_encode($players);
                    $sql = "UPDATE games SET players='$playersJson' WHERE id='$gameId'";
                    $query = mysqli_query($conn, $sql);
                }

                // if there are unread chat messages
                if (array_key_exists('chatRead', $player) && count($chat) - 1 > (int)$player['chatRead']) {
                    // send this back with the game
                    $game['chatUnread'] = true;
                }
            }
        }

        $winningPoints = 0;
        for ($j = 0; $j < count($players); $j++) {
            if ($players[$j]['points'] > $winningPoints) {
                $winningPoints = $players[$j]['points'];
            }
        }

        $winningPlayers = Array();
        for ($j = 0; $j < count($players); $j++) {
            if ($players[$j]['points'] === $winningPoints) {
                $winningPlayers[] = $j;
            }
        }

        $game['winnerIndices'] = $winningPlayers;

        // add the new game to the full list
        $fullGamesList[] = $game;
    }

    // get and add in the player names
    $placeholders = implode(", ", array_fill(0, count($namesToGet), "?"));
    $sql = "SELECT id, name FROM accounts WHERE id IN ($placeholders)";
    $result = mysqli_execute_query($conn, $sql, array_values($namesToGet));
    if ($result) {
        $playerNames = [];
        while ($row = mysqli_fetch_assoc($result)) {
            $playerNames[$row["id"]] = $row["name"];
        }
        for ($i = 0; $i < count($fullGamesList); $i++) {
            for ($j = 0; $j < count($fullGamesList[$i]["players"]); $j++) {
                $pid =  $fullGamesList[$i]["players"][$j]["id"];
                $fullGamesList[$i]["players"][$j]["name"] = $playerNames[$pid];
            }
        }
    }

    // if any game has been removed, upload the new games list
    if ($anyGameRemoved) {
        $games = array_values($games);
        $gamesJson = json_encode($games);
        $sql = "UPDATE accounts SET games='$gamesJson' WHERE id='$userId'";
        $query = mysqli_query($conn, $sql);
    }

    return $fullGamesList;
}