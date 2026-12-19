<?php

// get data from GET/POST
$user = $_POST['user'];
$pwd = $_POST['pwd'];
$mid = $_POST['mid'];

require_once(__DIR__ . "/../util/getConn.php");
$conn = getConn();

// check password
require "../verifyPassword.php";
verifyPassword($conn, $user, $pwd);

// get the current list
$sql = "SELECT notificationMethods FROM accounts WHERE id='$user'";
$query = mysqli_query($conn, $sql);
$row = mysqli_fetch_assoc($query);
$methods = json_decode($row["notificationMethods"], true);

// remove method by methodId
$removed = false;
if ($mid) for ($i = 0; $i < count($methods); $i++) {
    if ($methods[$i]["methodId"] === $mid) {
        $removed = true;
        unset($methods[$i]);
        $methods = array_values($methods);
    }
}

// re-upload the list
if ($removed) {
    $methodsJson = json_encode($methods);
    $sql = "UPDATE accounts SET notificationMethods='$methodsJson' WHERE id='$user'";
    $query = mysqli_query($conn, $sql);
}

// close the connection
$conn->close();

// return the success response
$res = Array(
    "errorLevel" => 0,
    "message" => $removed ? "Notification method removed." : "Notification method not present."
);
echo json_encode($res);