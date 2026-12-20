<?php

require_once(__DIR__ . "/../util/getConn.php");
$conn = getConn();

echo "Making method ids:<br>";

$sql = "SELECT id, name, notificationMethods FROM accounts";
$query = mysqli_query($conn, $sql);

while ($row = mysqli_fetch_assoc($query)) {
    $id = $row["id"];
    $name = $row["name"];
    $methods = json_decode($row["notificationMethods"], true);

    $updated = 0;
    for ($i = 0; $i < count($methods); $i++) {
        if (!array_key_exists("methodId", $methods[$i])) {
            require_once __DIR__ . "/../util/uuid.php";
            $methods[$i]["methodId"] = uuid();
            $updated++;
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