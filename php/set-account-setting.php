<?php

require_once(__DIR__ . "/util/getConn.php");
$conn = getConn();

// get data from POST
$user = $_POST["user"];
$pwd = $_POST["pwd"];
$key = $_POST["setting"];
$value = $_POST["value"];

// check password
require "verifyPassword.php";
verifyPassword($conn, $user, $pwd, false);

$validateSettings = [
    "default_language" => [ "english", "spanish", "french" ],
    "allow_stranger_games" => [ "true", "false" ]
];
if (!array_key_exists($key, $validateSettings)) {
    $res = [ "errorLevel" => 2, "message" => "$key not recognized as account setting" ];
    echo json_encode($res);
    exit;
}
if (!in_array($value, $validateSettings[$key])) {
    $res = [ "errorLevel" => 2, "message" => "$value not valid value for $key" ];
    echo json_encode($res);
    exit;
}

$dbVal = $value === "true" ? true : ($value === "false" ? false : $value);
$sql = "UPDATE accounts SET $key=? WHERE id=?";
$result = mysqli_execute_query($conn, $sql, [ $dbVal, $user ]);
if (!$result) {
    $res = [ "errorLevel" => 2, "message" => "Failed to set $key to $value" ];
    echo json_encode($res);
    exit;
}

$res = [ "errorLevel" => 0, "message" => "$key set to $value." ];
echo json_encode($res);

// close the connection
$conn->close();