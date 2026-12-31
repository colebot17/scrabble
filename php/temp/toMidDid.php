<?php

require_once(__DIR__ . "/../util/getConn.php");
$conn = getConn();

$sql = "SELECT id, name, notificationMethods FROM accounts";
$query = mysqli_query($conn, $sql);

while ($row = mysqli_fetch_assoc($query)) {
    $id = $row["id"];
    $name = $row["name"];
    $methods = json_decode($row["notificationMethods"], true);

    $updated = 0;
    for ($i = 0; $i < count($methods); $i++) {
        $nextUpdated = $updated + 1;
        if (array_key_exists("methodId", $methods[$i])) {
            $methods[$i]["mid"] = $methods[$i]["methodId"];
            unset($methods[$i]["methodId"]);
            $updated = $nextUpdated;
        }
        if (array_key_exists("deviceId", $methods[$i])) {
            $methods[$i]["did"] = $methods[$i]["deviceId"];
            unset($methods[$i]["deviceId"]);
            $updated = $nextUpdated;
        }
    }

    if ($updated > 0) {
        $methodsJson = json_encode($methods);
        $sql2 = "UPDATE accounts SET notificationMethods='$methodsJson' WHERE id='$id'";
        $query2 = mysqli_query($conn, $sql2);
        echo "$name: $updated methods updated<br>";
    }
}

$conn->close();

echo "<br>Done :)";