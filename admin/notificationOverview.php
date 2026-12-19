<?php require "verify.php" ?>

<!DOCTYPE html>
<html lang="en">
<head>
    <link rel="icon" type="image/x-icon" href="favicon.ico"/>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Notification Overview - Scrabble Admin Panel</title>
</head>
<body>
    <h3>This is the admin panel for scrabble.colebot.com<br><a href="index.php">Admin Home</a></h3>
    <h1>Notification Overview</h1>
    <?php

    require_once(__DIR__ . "/../php/util/getConn.php");
    $conn = getConn();

    $sql = "SELECT id, name, notificationMethods FROM accounts";
    $query = mysqli_query($conn, $sql);

    echo '<p>These are all the users with notification methods:</p>';

    echo '<ul>';
    while ($row = mysqli_fetch_assoc($query)) {
        $uid = $row["id"];
        $un = $row["name"];
        $methods = json_decode($row["notificationMethods"], true);

        if (count($methods) === 0) continue;

        $methodTypeCounts = [];
        for ($i = 0; $i < count($methods); $i++) {
            $type = $methods[$i]["type"];   
            if (!$methods[$i]["enabled"]) $type = "disabled " . $type;
            if (!array_key_exists($type, $methodTypeCounts)) {
                $methodTypeCounts[$type] = 1;
            } else {
                $methodTypeCounts[$type]++;
            }
        }

        echo '<li><a href="manageNotifications.php?user=' . $uid . '">' . $un . '</a> - ';
        $types = array_keys($methodTypeCounts);
        for ($i = 0; $i < count($types); $i++) {
            echo $methodTypeCounts[$types[$i]] . ' ' . $types[$i];
            if ($i < count($types) - 1) echo ', ';
        }
        echo '</li>';
    }
    echo '</ul>';

    ?>
</body>
</html>