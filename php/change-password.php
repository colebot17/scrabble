<?php

// get data from GET/POST
$user = $_POST['user'];
$pwd = $_POST['pwd'];
$newPwd = $_POST['newPwd'];

require_once(__DIR__ . "/util/getConn.php");
$conn = getConn();

// check current password
require "verifyPassword.php";
verifyPassword($conn, $user, $pwd, false);

// validate password length
if (strlen($newPwd) > 72) { // # of bytes, not chars
	$res = [ "errorLevel" => 1, "message" => "Password cannot be longer than 72 bytes", "field" => "--new" ];
	echo json_encode($res);
	exit;
}
if (mb_strlen($newPwd) < 8) { // # of chars, not bytes
	$res = [ "errorLevel" => 1, "message" => "Password must be at least 8 characters", "field" => "--new" ];
	echo json_encode($res);
	exit;
}

// hash the password
$hash = password_hash($newPwd, PASSWORD_DEFAULT);

// change the password
$sql = "UPDATE accounts SET pwd=? WHERE id=?";
$result = mysqli_execute_query($conn, $sql, [ $hash, $user ]);
$res = [ "errorLevel" => 0, "message" => "Password changed" ];
echo json_encode($res);

// close the connection
$conn->close();

?>