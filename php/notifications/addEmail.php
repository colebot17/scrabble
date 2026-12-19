<?php

// get data from GET/POST
$user = $_POST['user'];
$pwd = $_POST['pwd'];
$address = $_POST['address'];
$mid = $_POST['methodId'];

require_once(__DIR__ . "/../util/getConn.php");
$conn = getConn();

// check password
require "../verifyPassword.php";
verifyPassword($conn, $user, $pwd, false);

// get the current list
$sql = "SELECT notificationMethods FROM accounts WHERE id='$user'";
$query = mysqli_query($conn, $sql);
$row = mysqli_fetch_assoc($query);
$methods = json_decode($row['notificationMethods'], true);

// make sure there isn't already a method with this email (and update it if there is)
$exists = false;
for ($i = 0; $i < count($methods); $i++) {
    $isEmail = $methods[$i]["type"] === "email";
    $matchingAddresses = $methods[$i]["address"] === $address;
    $matchingMids = $methods[$i]["methodId"] === $mid;
    if ($isEmail && ($matchingAddresses || $matchingMids)) {
        $exists = true;
        $methods[$i]["enabled"] = true;
        $methods[$i]["address"] = $address;
        $methods[$i]["methodId"] = $mid;
    }
}

if (!$exists) {
    $methods[] = Array(
        "type" => "email",
        "enabled" => true,
        "address" => $address,
        "methodId" => $mid
    );
}

// re-upload the list
$methodsJson = json_encode($methods);
$sql = "UPDATE accounts SET notificationMethods='$methodsJson' WHERE id='$user'";
$query = mysqli_query($conn, $sql);

// get the user's name
$sql = "SELECT name FROM accounts WHERE id='$user'";
$query = mysqli_query($conn, $sql);
$row = mysqli_fetch_assoc($query);
$un = $row['name'];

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
    "message" => "Email added."
);
echo json_encode($res);