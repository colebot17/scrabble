<?php

// get data from GET/POST
$user = $_POST["user"];
$pwd = $_POST["pwd"];
$mid = $_POST["mid"];

require_once(__DIR__ . "/../util/getConn.php");
$conn = getConn();

// check password
require "../verifyPassword.php";
verifyPassword($conn, $user, $pwd);

// get the current list
$sql = "SELECT notificationMethods FROM accounts WHERE id=?";
$result = mysqli_execute_query($conn, $sql, [ $user ]);
$row = mysqli_fetch_assoc($result);
$methods = json_decode($row["notificationMethods"], true);

// remove method by id
$removed = false;
if ($mid) for ($i = 0; $i < count($methods); $i++) {
    if ($methods[$i]["mid"] === $mid) {
        $removed = true;
        unset($methods[$i]);
        $methods = array_values($methods);
    }
}

// re-upload the list
if ($removed) {
    $methodsJson = json_encode($methods);
    $sql = "UPDATE accounts SET notificationMethods=? WHERE id=?";
    $result = mysqli_execute_query($conn, $sql, [ $methodsJson, $user ]);
}

// close the connection
$conn->close();

// return the success response
$res = [
    "errorLevel" => 0,
    "message" => $removed ? "Notification method removed" : "Notification method not present"
];
echo json_encode($res);