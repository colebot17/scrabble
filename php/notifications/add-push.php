<?php

// get data from GET/POST
$user = $_POST["user"];
$pwd = $_POST["pwd"];
$subscription = json_decode($_POST["subscription"], true);
$platform = $_POST["platform"];
$did = $_POST["did"];

require_once(__DIR__ . "/../util/getConn.php");
$conn = getConn();

// check password
require "../verifyPassword.php";
verifyPassword($conn, $user, $pwd, false);

// get the current list
$sql = "SELECT notificationMethods FROM accounts WHERE id=?";
$result = mysqli_execute_query($conn, $sql, [ $user ]);
$row = mysqli_fetch_assoc($result);
$methods = json_decode($row["notificationMethods"], true);

// handle duplicate methods
$exists = false;
for ($i = 0; $i < count($methods); $i++) {
    $isPush = $methods[$i]["type"] === "push";
    $matchingEndpoints = $methods[$i]["subscription"]["endpoint"] === $subscription["endpoint"];
    $matchingDids = $methods[$i]["did"] === $did;
    if ($isPush && ($matchingEndpoints || $matchingDids)) {
        $exists = true;
        $methods[$i]["enabled"] = true;
        $methods[$i]["subscription"] = $subscription;
        $methods[$i]["platform"] = $platform;
        $methods[$i]["did"] = $did;
        $mid = $methods[$i]["mid"];
    }
}

if (!$exists) {
    require_once __DIR__ . "/../util/uuid.php";
    $methods[] = Array(
        "type" => "push",
        "enabled" => true,
        "subscription" => $subscription,
        "platform" => $platform,
        "did" => $did,
        "mid" => uuid()
    );
}

// re-upload the list
$methodsJson = json_encode($methods);
$sql = "UPDATE accounts SET notificationMethods=? WHERE id=?";
$result = mysqli_execute_query($conn, $sql, [ $methodsJson, $user ]);

// close the connection
$conn->close();

// send the confirmation message
require "templates/push.php";
$messageObj = $pushTemplates["confirmation"](null, null, null);
require "sendPush.php";
sendPush($subscription, $messageObj);

// return the success response
$res = [
    "errorLevel" => 0,
    "message" => "Push method added",
    "mid" => $mid
];
echo json_encode($res);