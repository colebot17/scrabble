<?php

// get data from GET/POST
$user = $_POST['user'];
$pwd = $_POST['pwd'];
$newName = $_POST['newName'];

require_once(__DIR__ . "/util/getConn.php");
$conn = getConn();

// check password
require "verifyPassword.php";
verifyPassword($conn, $user, $pwd, false);

// process new name
$newName = trim($newName);

// validate username length
if (strlen($newName) < 2) {
	$res = [ "errorLevel" => 1, "message" => "Username must be at least two characters", "field" => "--username" ];
	echo json_encode($res);
	exit;
}

// make sure username isn't taken
$sql = "SELECT 1 FROM accounts WHERE name=? LIMIT 1";
$result = mysqli_execute_query($conn, $sql, [ $newName ]);
if (mysqli_num_rows($result) > 0) {
	$res = [ "errorLevel" => 1, "message" => "Username taken", "field" => "--username" ];
	echo json_encode($res);
	exit;
}

// change the username
$sql = "UPDATE accounts SET name=? WHERE id=?";
$result = mysqli_execute_query($conn, $sql, [ $newName, $user ]);
$res = [ "errorLevel" => 0, "message" => "Username changed" ];
echo json_encode($res);

// close the connection
$conn->close();

?>