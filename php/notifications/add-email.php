<?php

// get data from GET/POST
$user = $_POST["user"];
$pwd = $_POST["pwd"];
$address = strtolower(trim($_POST["address"]));

if (!preg_match("/.+\@.+\..+/", "i")) {
    $res = [ "errorLevel" => 1, "message" => "Invalid Email Address" ];
}

require_once(__DIR__ . "/../util/getConn.php");
$conn = getConn();

// check password
require "../verifyPassword.php";
verifyPassword($conn, $user, $pwd, false);

// get the current list
$sql = "SELECT name, notificationMethods FROM accounts WHERE id=?";
$result = mysqli_execute_query($conn, $sql, [ $user ]);
$row = mysqli_fetch_assoc($result);
$name = $row["name"]; // for confirmation email later
$methods = json_decode($row["notificationMethods"], true);

// make sure there isn't already a method with this email (and update it if there is)
$exists = false;
for ($i = 0; $i < count($methods); $i++) {
    $isEmail = $methods[$i]["type"] === "email";
    $matchingAddresses = $methods[$i]["address"] === $address;
    if ($isEmail && $matchingAddresses) {
        $exists = true;
        $methods[$i]["enabled"] = true;
        $methods[$i]["address"] = $address;
        $mid = $methods[$i]["mid"];
    }
}

if (!$exists) {
    require_once __DIR__ . "/../util/uuid.php";
    $mid = uuid();
    $methods[] = Array(
        "type" => "email",
        "enabled" => true,
        "address" => $address,
        "mid" => $mid
    );
}

// re-upload the list
$methodsJson = json_encode($methods);
$sql = "UPDATE accounts SET notificationMethods=? WHERE id=?";
$result = mysqli_execute_query($conn, $sql, [ $methodsJson, $user ]);

// close the connection
$conn->close();

// send the confirmation email
require "sendEmail.php";
require "templates/confirmationEmail.php";

$body = confirmationEmail($un, $address, $user);
sendEmail($address, "Email address added", $body);

// return the success response
$res = Array(
    "errorLevel" => 0,
    "message" => "Email added",
    "mid" => $mid
);
echo json_encode($res);